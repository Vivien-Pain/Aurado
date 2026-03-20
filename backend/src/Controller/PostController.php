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
use Symfony\Component\Serializer\SerializerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/posts', name: 'api_posts_')]
class PostController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private PostRepository $postRepository,
        private SerializerInterface $serializer,
        private LoggerInterface $logger
    ) {}

    #[Route('', name: 'index', methods: ['GET'])]
    public function index(Request $request): JsonResponse
    {
        // 1. On cherche d'abord uniquement les posts parents
        $criteria = ['parent' => null];

        // 2. Si on demande un utilisateur précis (pour le profil), on filtre
        $userId = $request->query->get('user');
        if ($userId) {
            $criteria['author'] = $userId;
        }

        // 3. On récupère la pagination dynamique du front
        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);

        // 4. On trouve les posts avec les critères
        $posts = $this->postRepository->findBy(
            $criteria,
            ['createdAt' => 'DESC'],
            $limit,
            $offset
        );

        $json = $this->serializer->serialize($posts, 'json', ['groups' => 'post:read']);

        return new JsonResponse($json, 200, [], true);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(Request $request, ValidatorInterface $validator): JsonResponse
    {
        try {
            $user = $this->getUser();
            if (!$user) {
                return $this->json(['error' => 'Non autorisé'], 401);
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
                    $post->setParent($parent);
                }
            }

            $errors = $validator->validate($post);
            if (count($errors) > 0) {
                return $this->json(['error' => (string) $errors], 400);
            }

            $this->entityManager->persist($post);
            $this->entityManager->flush();

            $json = $this->serializer->serialize($post, 'json', ['groups' => 'post:read']);
            return new JsonResponse($json, 201, [], true);
        } catch (\Exception $e) {
            $this->logger->error('Erreur lors de la création du post : ' . $e->getMessage());
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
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
    public function like(Post $post): JsonResponse
    {
        try {
            $user = $this->getUser();
            if (!$user) {
                return $this->json(['error' => 'Non autorisé'], 401);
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
            $this->logger->error('Erreur lors du like : ' . $e->getMessage());
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }
}
