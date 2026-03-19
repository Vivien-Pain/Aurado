<?php

namespace App\Controller;

use App\Entity\Post;
use App\Entity\User;
use App\Repository\PostRepository;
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
    public function list(PostRepository $postRepository, Request $request): JsonResponse
    {
        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);
        $userId = $request->query->get('user');

        $currentUser = $this->getUser();
        $posts = $postRepository->getPaginatedPosts($limit, $offset, $userId);

        $response = [];
        foreach ($posts as $post) {
            $author = $post->getAuthor();
            $isAuthorBanned = $author && $author->isBanned();

            // Logique de masquage pour l'US 7.2
            $content = $isAuthorBanned
                ? "Ce compte a été bloqué pour non respect des conditions d’utilisation"
                : $post->getContent();

            $likeCount = $isAuthorBanned ? 0 : $post->getLikedBy()->count();
            $isLiked = (!$isAuthorBanned && $currentUser instanceof User)
                ? $post->getLikedBy()->contains($currentUser)
                : false;

            $response[] = [
                'id' => $post->getId(),
                'content' => $content,
                'createdAt' => $post->getCreatedAt()->format('c'),
                'likeCount' => $likeCount,
                'isLiked' => $isLiked,
                'author' => [
                    'id' => $author ? $author->getId() : null,
                    'username' => $author ? $author->getDisplayName() : 'Anonyme',
                    'email' => $author ? $author->getEmail() : null,
                    'avatar' => $author ? $author->getAvatar() : null,
                    'isBanned' => $isAuthorBanned // Utile pour le front-end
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

        // Sécurité supplémentaire : un banni ne peut pas créer de post
        if (!$user instanceof User || $user->isBanned()) {
            return $this->json(['message' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        $data = json_decode($request->getContent(), true);

        $post = new Post();
        $post->setContent($data['content'] ?? '');
        $post->setAuthor($user);

        $errors = $validator->validate($post);
        if (count($errors) > 0) {
            $errorMessages = array_map(fn($error) => $error->getMessage(), iterator_to_array($errors));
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

        if (!$user instanceof User || $user->isBanned()) {
            return $this->json(['message' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        if ($post->getAuthor() !== $user) {
            return $this->json([
                'message' => 'Action refusée.'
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

        // Un banni ne peut pas liker, et on ne peut pas liker le post d'un banni
        if (!$user instanceof User || $user->isBanned() || $post->getAuthor()->isBanned()) {
            return $this->json(['message' => 'Action impossible'], Response::HTTP_UNAUTHORIZED);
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
