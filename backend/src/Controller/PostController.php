<?php

namespace App\Controller;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/posts', name: 'api_posts_')]
class PostController extends AbstractController
{
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(EntityManagerInterface $em, Request $request): JsonResponse
    {
        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);
        $userId = $request->query->get('user');

        // Récupérer l'utilisateur courant pour savoir s'il a liké tel ou tel post
        $currentUser = $this->getUser();

        $qb = $em->getRepository(Post::class)->createQueryBuilder('p')
            ->orderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        if ($userId) {
            $qb->andWhere('p.author = :userId')
                ->setParameter('userId', $userId);
        }

        $posts = $qb->getQuery()->getResult();

        $response = [];
        foreach ($posts as $post) {
            $author = $post->getAuthor();
            $response[] = [
                'id' => $post->getId(),
                'content' => $post->getContent(),
                'createdAt' => $post->getCreatedAt()->format('c'),
                // Nouvelles données pour les likes
                'likeCount' => $post->getLikedBy()->count(),
                'isLiked' => $currentUser ? $post->getLikedBy()->contains($currentUser) : false,
                'author' => [
                    'id' => $author ? $author->getId() : null,
                    'username' => $author ? $author->getDisplayName() : 'Anonyme',
                    'email' => $author ? $author->getEmail() : null,
                    'avatar' => $author ? $author->getAvatar() : null,
                ]
            ];
        }

        return $this->json($response);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(
        Request $request,
        EntityManagerInterface $em,
        ValidatorInterface $validator
    ): JsonResponse {
        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Non autorisé - Token invalide'], Response::HTTP_UNAUTHORIZED);
        }

        $data = json_decode($request->getContent(), true);
        $post = new Post();
        $post->setContent($data['content'] ?? '');
        $post->setAuthor($user);

        $errors = $validator->validate($post);
        if (count($errors) > 0) {
            $errorMessages = [];
            foreach ($errors as $error) {
                $errorMessages[] = $error->getMessage();
            }
            return $this->json(['errors' => $errorMessages], Response::HTTP_BAD_REQUEST);
        }

        $em->persist($post);
        $em->flush();

        return $this->json([
            'id' => $post->getId(),
            'content' => $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('c'),
            'likeCount' => 0,
            'isLiked' => false,
            'author' => [
                'id' => $user->getId(),
                'username' => $user->getDisplayName(),
                'email' => $user->getEmail(),
                'avatar' => $user->getAvatar()
            ]
        ], Response::HTTP_CREATED);
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    public function delete(Post $post, EntityManagerInterface $em): JsonResponse
    {
        $user = $this->getUser();

        if (!$user instanceof User) {
            return $this->json(['message' => 'Non autorisé - Token invalide'], Response::HTTP_UNAUTHORIZED);
        }

        if ($post->getAuthor() !== $user) {
            return $this->json([
                'message' => 'Action refusée : vous ne pouvez supprimer que vos propres publications.'
            ], Response::HTTP_FORBIDDEN);
        }

        $em->remove($post);
        $em->flush();

        return $this->json(null, Response::HTTP_NO_CONTENT);
    }

    #[Route('/{id}/like', name: 'like_toggle', methods: ['POST'])]
    public function toggleLike(Post $post, EntityManagerInterface $em): JsonResponse
    {
        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        if ($post->getLikedBy()->contains($user)) {
            $post->removeLikedBy($user);
            $isLiked = false;
        } else {
            $post->addLikedBy($user);
            $isLiked = true;
        }

        $em->flush();

        return $this->json([
            'isLiked' => $isLiked,
            'likeCount' => $post->getLikedBy()->count()
        ]);
    }
}
