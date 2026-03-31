<?php

namespace App\Controller;

use App\Entity\Post;
use App\Repository\PostRepository;
use App\Service\PostFormatter;
use App\Service\PostManager;
use Psr\Log\LoggerInterface;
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
        private readonly PostRepository $postRepository,
        private readonly LoggerInterface $logger
    ) {}

    #[Route('', name: 'api_posts_index', methods: ['GET'])]
    public function index(Request $request): JsonResponse
    {
        try {
            $limit = $request->query->getInt('limit', 10);
            $offset = $request->query->getInt('offset', 0);
            $feedType = $request->query->get('feedType', 'global');
            $userId = $request->query->get('user');
            $searchQuery = $request->query->get('q');
            $searchType = $request->query->get('type');
            $searchDate = $request->query->get('date');

            $currentUser = $this->getUser();

            $posts = $this->postRepository->findWithFilters(
                $limit,
                $offset,
                $feedType,
                $userId,
                $currentUser,
                $searchQuery,
                $searchType,
                $searchDate
            );

            return $this->json($this->postFormatter->formatPosts($posts, $currentUser));
        } catch (\Exception $e) {
            $this->logger->error('Erreur lors de la récupération des posts : ' . $e->getMessage(), [
                'exception' => $e,
                'query' => $request->query->all(),
                'user' => $this->getUser()?->getUserIdentifier()
            ]);

            return $this->json([
                'error' => 'Une erreur est survenue lors du chargement des publications.',
                'details' => $e->getMessage()
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }

    #[Route('', name: 'api_posts_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        try {
            $user = $this->getUser();
            if (!$user) {
                return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
            }

            $data = $request->request->all() ?: json_decode($request->getContent(), true) ?? [];
            $content = $data['content'] ?? '';
            $parentId = $data['parentId'] ?? null;
            $isLocked = filter_var($data['isLocked'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $files = $request->files->get('media') ?? [];

            if ($parentId) {
                $parentPost = $this->postRepository->find($parentId);
                if ($parentPost) {
                    if ($parentPost->getAuthor()->isReadOnly()) {
                        return $this->json(['error' => 'Cet utilisateur a désactivé les réponses.'], Response::HTTP_FORBIDDEN);
                    }
                    if ($parentPost->isLocked()) {
                        return $this->json(['error' => 'Les réponses à ce post sont verrouillées.'], Response::HTTP_FORBIDDEN);
                    }
                    if ($parentPost->getAuthor()->isFollowersOnlyReplies()) {
                        if ($user !== $parentPost->getAuthor() && !$parentPost->getAuthor()->getFollowers()->contains($user)) {
                            return $this->json(['error' => 'Seuls les abonnés peuvent répondre à ce post.'], Response::HTTP_FORBIDDEN);
                        }
                    }
                }
            }

            $post = $this->postManager->createPost($user, $content, $parentId, $files, $isLocked);

            return $this->json($this->postFormatter->formatPost($post, $user), Response::HTTP_CREATED);
        } catch (\Exception $e) {
            $this->logger->error('Erreur création post : ' . $e->getMessage(), [
                'user' => $this->getUser()?->getUserIdentifier()
            ]);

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
            $this->logger->error('Erreur màj post : ' . $e->getMessage(), ['post_id' => $post->getId()]);
            return $this->json(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/{id}', name: 'api_posts_delete', methods: ['DELETE'])]
    public function delete(Post $post): JsonResponse
    {
        if ($post->getAuthor() !== $this->getUser()) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        try {
            $this->postManager->deletePost($post);
            return $this->json(null, Response::HTTP_NO_CONTENT);
        } catch (\Exception $e) {
            $this->logger->error('Erreur suppression post : ' . $e->getMessage(), ['post_id' => $post->getId()]);
            return $this->json(['error' => 'Erreur lors de la suppression.'], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }

    #[Route('/{id}/like', name: 'api_posts_like', methods: ['POST'])]
    public function toggleLike(Post $post): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) {
            return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        if ($post->getAuthor()->isReadOnly() && $post->getAuthor() !== $user) {
            return $this->json(['error' => 'Utilisateur en mode lecture seule.'], Response::HTTP_FORBIDDEN);
        }

        try {
            return $this->json($this->postManager->toggleLike($post, $user));
        } catch (\Exception $e) {
            $this->logger->error('Erreur toggle like : ' . $e->getMessage(), ['post_id' => $post->getId()]);
            return $this->json(['error' => $e->getMessage()], Response::HTTP_FORBIDDEN);
        }
    }

    #[Route('/{id}/pin', name: 'api_posts_pin', methods: ['POST'])]
    public function togglePin(Post $post): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) {
            return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        try {
            return $this->json($this->postManager->togglePin($post, $user));
        } catch (\Exception $e) {
            $this->logger->error('Erreur toggle pin : ' . $e->getMessage(), ['post_id' => $post->getId()]);
            return $this->json(['error' => $e->getMessage()], Response::HTTP_FORBIDDEN);
        }
    }

    #[Route('/{id}/lock', name: 'api_posts_lock', methods: ['POST'])]
    public function toggleLock(Post $post): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) {
            return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        try {
            return $this->json($this->postManager->toggleLock($post, $user));
        } catch (\Exception $e) {
            $this->logger->error('Erreur toggle lock : ' . $e->getMessage(), ['post_id' => $post->getId()]);
            return $this->json(['error' => $e->getMessage()], Response::HTTP_FORBIDDEN);
        }
    }

    #[Route('/{id}/retweet', name: 'api_posts_retweet', methods: ['POST'])]
    public function retweet(Post $post, Request $request): JsonResponse
    {
        $user = $this->getUser();
        if (!$user) {
            return $this->json(['error' => 'Non autorisé'], Response::HTTP_UNAUTHORIZED);
        }

        if ($post->getAuthor()->isReadOnly() && $post->getAuthor() !== $user) {
            return $this->json(['error' => 'Utilisateur en mode lecture seule.'], Response::HTTP_FORBIDDEN);
        }

        $data = json_decode($request->getContent(), true) ?? [];
        $comment = $data['comment'] ?? null;

        try {
            $newPost = $this->postManager->retweetPost($post, $user, $comment);
            return $this->json($this->postFormatter->formatPost($newPost, $user), Response::HTTP_CREATED);
        } catch (\Exception $e) {
            $this->logger->error('Erreur retweet : ' . $e->getMessage(), ['post_id' => $post->getId()]);
            return $this->json(['error' => $e->getMessage()], Response::HTTP_BAD_REQUEST);
        }
    }
}
