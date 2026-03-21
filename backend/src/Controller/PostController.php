<?php

namespace App\Controller;

use App\Entity\Post;
use App\Entity\User;
use App\Repository\PostRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api/posts', name: 'api_posts_')]
class PostController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private PostRepository $postRepository,
        private LoggerInterface $logger
    ) {}

    private function formatPost(Post $post): array
    {
        $user = $this->getUser();
        $author = $post->getAuthor();
        $isBanned = method_exists($author, 'isBanned') ? $author->isBanned() : false;

        $formattedReplies = [];
        foreach ($post->getReplies() as $reply) {
            $formattedReplies[] = $this->formatPost($reply);
        }

        return [
            'id' => $post->getId(),
            'content' => $isBanned ? 'Ce compte a été bloqué pour non respect des conditions d\'utilisation.' : $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('Y-m-d\TH:i:s\Z'),
            'author' => [
                'id' => $author->getId(),
                'displayName' => $author->getDisplayName(),
                'avatar' => $author->getAvatar()
            ],
            'likeCount' => $isBanned ? 0 : $post->getLikes()->count(),
            'isLiked' => $isBanned ? false : ($user ? $post->getLikes()->contains($user) : false),
            'parentId' => $post->getParent() ? $post->getParent()->getId() : null,
            'replies' => $formattedReplies,
        ];
    }

    #[Route('', name: 'index', methods: ['GET'])]
    #[IsGranted('ROLE_USER')]
    public function index(Request $request): JsonResponse
    {
        $user = $this->getUser();
        $userId = $request->query->get('user');
        $feedType = $request->query->get('feedType', 'global');

        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);

        $posts = $this->postRepository->getPaginatedPosts($limit, $offset, $userId, $user, $feedType);

        $formattedPosts = array_map([$this, 'formatPost'], $posts);

        return new JsonResponse($formattedPosts, 200);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function create(Request $request, ValidatorInterface $validator): JsonResponse
    {
        try {
            $user = $this->getUser();

            if (method_exists($user, 'isBanned') && $user->isBanned()) {
                return $this->json(['error' => 'Action impossible. Compte bloqué.'], 403);
            }

            $data = json_decode($request->getContent(), true);

            if (empty($data['content'])) {
                return $this->json(['error' => 'Le contenu est requis'], 400);
            }

            $post = new Post();
            $post->setContent($data['content']);
            $post->setAuthor($user);

            if (!empty($data['parentId'])) {
                $parent = $this->postRepository->find($data['parentId']);
                if ($parent) {
                    if ($user instanceof User && ($parent->getAuthor()->getBlockedUsers()->contains($user) || $user->getBlockedUsers()->contains($parent->getAuthor()))) {
                        return $this->json(['error' => 'Vous ne pouvez pas interagir avec ce contenu.'], 403);
                    }
                    $post->setParent($parent);
                }
            }

            $errors = $validator->validate($post);
            if (count($errors) > 0) {
                return $this->json(['error' => (string) $errors], 400);
            }

            $this->entityManager->persist($post);
            $this->entityManager->flush();

            return new JsonResponse($this->formatPost($post), 201);
        } catch (\Exception $e) {
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    #[IsGranted('ROLE_USER')]
    public function delete(Post $post): JsonResponse
    {
        try {
            if ($post->getAuthor() !== $this->getUser() && !$this->isGranted('ROLE_ADMIN')) {
                return $this->json(['error' => 'Non autorisé'], 403);
            }

            $this->entityManager->remove($post);
            $this->entityManager->flush();

            return $this->json(null, 204);
        } catch (\Exception $e) {
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }

    #[Route('/{id}/like', name: 'like', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function like(Post $post): JsonResponse
    {
        try {
            $user = $this->getUser();

            if (method_exists($post->getAuthor(), 'isBanned') && $post->getAuthor()->isBanned()) {
                return $this->json(['error' => 'Impossible de liker ce contenu.'], 403);
            }

            if ($user instanceof User && ($post->getAuthor()->getBlockedUsers()->contains($user) || $user->getBlockedUsers()->contains($post->getAuthor()))) {
                return $this->json(['error' => 'Vous ne pouvez pas interagir avec ce contenu.'], 403);
            }

            if ($post->getLikes()->contains($user)) {
                $post->removeLike($user);
                $isLiked = false;
            } else {
                $post->addLike($user);
                $isLiked = true;
            }

            $this->entityManager->flush();

            return $this->json([
                'isLiked' => $isLiked,
                'likeCount' => $post->getLikes()->count()
            ], 200);
        } catch (\Exception $e) {
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }
}
