<?php

namespace App\Controller;

use App\Entity\Post;
use App\Repository\PostRepository;
use App\Service\PostFormatter;
use App\Service\PostManager;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/posts')]
class PostController extends AbstractController
{
    public function __construct(
        private readonly PostManager $postManager,
        private readonly PostFormatter $postFormatter,
        private readonly PostRepository $postRepository
    ) {}

    #[Route('', name: 'api_posts_index', methods: ['GET'])]
    public function index(Request $request): JsonResponse
    {
        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);
        $feedType = $request->query->get('feedType', 'global');
        $userId = $request->query->get('user');

        $currentUser = $this->getUser();
        $posts = $this->postRepository->findWithFilters($limit, $offset, $feedType, $userId, $currentUser);

        return $this->json($this->postFormatter->formatPosts($posts, $currentUser));
    }

    #[Route('', name: 'api_posts_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        try {
            $user = $this->getUser();
            if (!$user) return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);

            $data = $request->request->all();
            if (empty($data)) {
                $data = json_decode($request->getContent(), true) ?? [];
            }

            $content = $data['content'] ?? '';
            $parentId = $data['parentId'] ?? null;
            $files = $request->files->get('media') ?? [];

            if ($parentId) {
                $parentPost = $this->postRepository->find($parentId);
                if ($parentPost && $parentPost->getAuthor()->isReadOnly()) {
                    return $this->json(['error' => 'Cet utilisateur a désactivé les réponses.'], Response::HTTP_FORBIDDEN);
                }
            }

            $post = $this->postManager->createPost($user, $content, $parentId, $files);

            return $this->json($this->postFormatter->formatPost($post, $user), Response::HTTP_CREATED);
        } catch (\Exception $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/{id}', name: 'api_posts_update', methods: ['POST'])]
    public function update(Post $post, Request $request): JsonResponse
    {
        $user = $this->getUser();
        if ($post->getAuthor() !== $user) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        try {
            $content = $request->request->get('content', $post->getContent());
            $newFiles = $request->files->get('newMedia', []);
            $removedMedia = $request->request->all('removedMedia') ?? [];

            $updatedPost = $this->postManager->updatePost($post, $content, $newFiles, $removedMedia);

            return $this->json($this->postFormatter->formatPost($updatedPost, $user));
        } catch (\Exception $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/{id}', name: 'api_posts_delete', methods: ['DELETE'])]
    public function delete(Post $post): JsonResponse
    {
        if ($post->getAuthor() !== $this->getUser()) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        $this->postManager->deletePost($post);
        return $this->json(null, Response::HTTP_NO_CONTENT);
    }

    #[Route('/{id}/like', name: 'api_posts_like', methods: ['POST'])]
    public function toggleLike(Post $post): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);

        if ($post->getAuthor()->isReadOnly() && $post->getAuthor() !== $user) {
            return $this->json(['error' => 'Cet utilisateur est en mode lecture seule.'], Response::HTTP_FORBIDDEN);
        }

        try {
            $result = $this->postManager->toggleLike($post, $user);
            return $this->json($result);
        } catch (\Exception $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_FORBIDDEN);
        }
    }

    #[Route('/{id}/pin', name: 'api_posts_pin', methods: ['POST'])]
    public function togglePin(Post $post): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);

        try {
            $result = $this->postManager->togglePin($post, $user);
            return $this->json($result);
        } catch (\Exception $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_FORBIDDEN);
        }
    }

    #[Route('/{id}/retweet', name: 'api_posts_retweet', methods: ['POST'])]
    public function retweet(Post $post, Request $request): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);

        if ($post->getAuthor()->isReadOnly() && $post->getAuthor() !== $user) {
            return $this->json(['error' => 'Impossible de retweeter, cet utilisateur est en mode lecture seule.'], Response::HTTP_FORBIDDEN);
        }

        $data = json_decode($request->getContent(), true) ?? [];
        $comment = $data['comment'] ?? null;

        try {
            $newPost = $this->postManager->retweetPost($post, $user, $comment);
            return $this->json($this->postFormatter->formatPost($newPost, $user), Response::HTTP_CREATED);
        } catch (\Exception $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        }
    }
}
