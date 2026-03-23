<?php

namespace App\Controller;

use App\Entity\Post;
use App\Repository\PostRepository;
use App\Service\PostFormatter;
use App\Service\PostManager;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Exception;

#[Route('/api/posts', name: 'api_posts_')]
class PostController extends AbstractController
{
    public function __construct(
        private PostRepository $postRepository,
        private PostFormatter $postFormatter,
        private PostManager $postManager
    ) {}

    #[Route('', name: 'index', methods: ['GET'])]
    #[IsGranted('ROLE_USER')]
    public function index(Request $request): JsonResponse
    {
        $userId = $request->query->get('user');
        $feedType = $request->query->get('feedType', 'global');
        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);

        $posts = $this->postRepository->getPaginatedPosts($limit, $offset, $userId, $this->getUser(), $feedType);
        $formattedPosts = array_map([$this->postFormatter, 'format'], $posts);

        return new JsonResponse($formattedPosts, 200);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function create(Request $request): JsonResponse
    {
        try {
            $user = $this->getUser();

            if (method_exists($user, 'isBanned') && $user->isBanned()) {
                return $this->json(['error' => 'Action impossible. Compte bloqué.'], 403);
            }

            $isMultipart = str_contains($request->headers->get('Content-Type', ''), 'multipart/form-data');
            $contentStr = $isMultipart ? $request->request->get('content') : (json_decode($request->getContent(), true)['content'] ?? null);
            $parentId = $isMultipart ? $request->request->get('parentId') : (json_decode($request->getContent(), true)['parentId'] ?? null);

            $fileData = $request->files->all();
            $files = $fileData['media'] ?? [];
            if (!is_array($files)) {
                $files = $files ? [$files] : [];
            }

            if (empty($contentStr) && empty($files)) {
                return $this->json(['error' => 'Le contenu ou un média est requis'], 400);
            }

            $post = $this->postManager->createPost($user, $contentStr, $parentId, $files);

            return new JsonResponse($this->postFormatter->format($post), 201);
        } catch (Exception $e) {
            return $this->json(['error' => $e->getMessage()], $e->getCode() ?: 500);
        }
    }

    #[Route('/{id}/edit', name: 'edit', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function edit(Post $post, Request $request): JsonResponse
    {
        try {
            $isMultipart = str_contains($request->headers->get('Content-Type', ''), 'multipart/form-data');
            $contentStr = $isMultipart ? $request->request->get('content') : (json_decode($request->getContent(), true)['content'] ?? null);

            $requestData = $request->request->all();
            $removedMedia = $requestData['removedMedia'] ?? [];
            if (!is_array($removedMedia)) {
                $removedMedia = $removedMedia ? [$removedMedia] : [];
            }

            $fileData = $request->files->all();
            $newFiles = $fileData['newMedia'] ?? [];
            if (!is_array($newFiles)) {
                $newFiles = $newFiles ? [$newFiles] : [];
            }

            $updatedPost = $this->postManager->editPost($post, $this->getUser(), $this->isGranted('ROLE_ADMIN'), $contentStr, $removedMedia, $newFiles);

            return new JsonResponse($this->postFormatter->format($updatedPost), 200);
        } catch (Exception $e) {
            return $this->json(['error' => $e->getMessage()], $e->getCode() ?: 500);
        }
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    #[IsGranted('ROLE_USER')]
    public function delete(Post $post): JsonResponse
    {
        try {
            $this->postManager->deletePost($post, $this->getUser(), $this->isGranted('ROLE_ADMIN'));
            return $this->json(null, 204);
        } catch (Exception $e) {
            return $this->json(['error' => $e->getMessage()], $e->getCode() ?: 500);
        }
    }

    #[Route('/{id}/like', name: 'like', methods: ['POST'])]
    #[IsGranted('ROLE_USER')]
    public function like(Post $post): JsonResponse
    {
        try {
            return $this->json($this->postManager->toggleLike($post, $this->getUser()), 200);
        } catch (Exception $e) {
            return $this->json(['error' => $e->getMessage()], $e->getCode() ?: 500);
        }
    }
}
