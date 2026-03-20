<?php

namespace App\Controller;

use App\Entity\Post;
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
    // RETRAIT DE SerializerInterface DU CONSTRUCTEUR
    public function __construct(
        private EntityManagerInterface $entityManager,
        private PostRepository $postRepository,
        private LoggerInterface $logger
    ) {}

    /**
     * Formate un Post pour le frontend en respectant la modération (Bannissement)
     */
    private function formatPost(Post $post): array
    {
        $user = $this->getUser();
        $author = $post->getAuthor();
        $isBanned = $author->isBanned();

        return [
            'id' => $post->getId(),
            // Censure du contenu si l'utilisateur est banni
            'content' => $isBanned ? 'Ce compte a été bloqué pour non respect des conditions d\'utilisation.' : $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('Y-m-d\TH:i:s\Z'),
            'author' => [
                'id' => $author->getId(),
                'displayName' => $author->getDisplayName(),
                'avatar' => $author->getAvatar()
            ],
            // Masquage des likes si banni
            'likeCount' => $isBanned ? 0 : $post->getLikedBy()->count(),
            'isLiked' => $isBanned ? false : (clone $user ? $post->getLikedBy()->contains($user) : false),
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

        if ($userId) {
            $posts = $this->postRepository->findBy(
                ['author' => $userId],
                ['createdAt' => 'DESC'],
                $limit,
                $offset
            );
        } elseif ($feedType === 'following') {
            $qb = $this->postRepository->createQueryBuilder('p')
                ->innerJoin('p.author', 'u')
                ->innerJoin('u.followers', 'f')
                ->where('f.id = :userId')
                ->setParameter('userId', $user->getId())
                ->orderBy('p.createdAt', 'DESC')
                ->setMaxResults($limit)
                ->setFirstResult($offset);

            $posts = $qb->getQuery()->getResult();
        } else {
            $posts = $this->postRepository->findBy(
                [],
                ['createdAt' => 'DESC'],
                $limit,
                $offset
            );
        }

        $formattedPosts = array_map([$this, 'formatPost'], $posts);

        return new JsonResponse($formattedPosts, 200);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function create(Request $request, ValidatorInterface $validator): JsonResponse
    {
        try {
            $user = $this->getUser();

            // Empêche un utilisateur banni de publier (même avec un vieux token)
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

            $errors = $validator->validate($post);
            if (count($errors) > 0) {
                return $this->json(['error' => (string) $errors], 400);
            }

            $this->entityManager->persist($post);
            $this->entityManager->flush();

            return new JsonResponse($this->formatPost($post), 201);
        } catch (\Exception $e) {
            $this->logger->error('Erreur lors de la création du post : ' . $e->getMessage());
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
            $this->logger->error('Erreur lors de la suppression du post : ' . $e->getMessage());
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }

    #[Route('/{id}/like', name: 'like', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function like(Post $post): JsonResponse
    {
        try {
            $user = $this->getUser();

            if ($post->getAuthor()->isBanned()) {
                return $this->json(['error' => 'Impossible de liker ce contenu.'], 403);
            }

            if ($post->getLikedBy()->contains($user)) {
                $post->removeLikedBy($user);
                $isLiked = false;
            } else {
                $post->addLikedBy($user);
                $isLiked = true;
            }

            $this->entityManager->flush();

            return $this->json([
                'isLiked' => $isLiked,
                'likeCount' => $post->getLikedBy()->count()
            ], 200);
        } catch (\Exception $e) {
            $this->logger->error('Erreur lors du like : ' . $e->getMessage());
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }
}
