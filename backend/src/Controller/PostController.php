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
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Symfony\Component\Validator\Validator\ValidatorInterface;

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
            'mediaUrl' => $post->getMediaUrl(),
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

            $contentType = $request->headers->get('Content-Type', '');

            if (str_contains($contentType, 'multipart/form-data')) {
                $contentStr = $request->request->get('content');
                $parentId = $request->request->get('parentId');
                $file = $request->files->get('media');
            } else {
                $data = json_decode($request->getContent(), true);
                $contentStr = $data['content'] ?? null;
                $parentId = $data['parentId'] ?? null;
                $file = null;
            }

            if (empty($contentStr) && empty($file)) {
                return $this->json(['error' => 'Le contenu ou un média est requis'], 400);
            }

            $post = new Post();
            $post->setContent($contentStr ?? '');
            $post->setAuthor($user);

            if (!empty($parentId)) {
                $parent = $this->postRepository->find($parentId);
                if ($parent) {
                    if ($user instanceof User && ($parent->getAuthor()->getBlockedUsers()->contains($user) || $user->getBlockedUsers()->contains($parent->getAuthor()))) {
                        return $this->json(['error' => 'Vous ne pouvez pas interagir avec ce contenu.'], 403);
                    }
                    $post->setParent($parent);
                }
            }

            if ($file) {
                $filename = uniqid() . '.' . $file->guessExtension();
                $uploadDir = $this->getParameter('kernel.project_dir') . '/public/uploads/posts';
                if (!is_dir($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }
                $file->move($uploadDir, $filename);
                $post->setMediaUrl('/uploads/posts/' . $filename);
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

    #[Route('/{id}/edit', name: 'edit', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function edit(Post $post, Request $request, ValidatorInterface $validator): JsonResponse
    {
        try {
            if ($post->getAuthor() !== $this->getUser() && !$this->isGranted('ROLE_ADMIN')) {
                return $this->json(['error' => 'Non autorisé'], 403);
            }

            $contentType = $request->headers->get('Content-Type', '');

            if (str_contains($contentType, 'multipart/form-data')) {
                $contentStr = $request->request->get('content');
                $removeMedia = $request->request->get('removeMedia') === 'true';
                $file = $request->files->get('media');
            } else {
                $data = json_decode($request->getContent(), true);
                $contentStr = $data['content'] ?? null;
                $removeMedia = ($data['removeMedia'] ?? false) === true;
                $file = null;
            }

            if ($contentStr !== null) {
                $post->setContent($contentStr);
            }

            if ($removeMedia) {
                $post->setMediaUrl(null);
            }

            if ($file) {
                $filename = uniqid() . '.' . $file->guessExtension();
                $uploadDir = $this->getParameter('kernel.project_dir') . '/public/uploads/posts';
                if (!is_dir($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }
                $file->move($uploadDir, $filename);
                $post->setMediaUrl('/uploads/posts/' . $filename);
            }

            $errors = $validator->validate($post);
            if (count($errors) > 0) {
                return $this->json(['error' => (string) $errors], 400);
            }

            $this->entityManager->flush();

            return new JsonResponse($this->formatPost($post), 200);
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
