<?php

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;
use App\Repository\PostRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;
use Exception;

class PostManager
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private PostRepository $postRepository,
        private ValidatorInterface $validator,
        private FileUploader $fileUploader
    ) {}

    public function createPost(User $user, ?string $content, ?string $parentId, array $files = []): Post
    {
        $post = new Post();
        $post->setContent($content ?? '');
        $post->setAuthor($user);

        if ($parentId) {
            $parent = $this->postRepository->find($parentId);
            if ($parent) {
                $this->validateInteraction($user, $parent->getAuthor());
                $post->setParent($parent);
            }
        }

        foreach ($files as $file) {
            $post->addMediaUrl($this->fileUploader->uploadFile($file, 'posts'));
        }

        $this->validatePost($post);
        $this->entityManager->persist($post);
        $this->entityManager->flush();

        return $post;
    }

    // C'EST CETTE LIGNE QUI POSAIT PROBLÈME (Argument #5 est maintenant un array)
    public function editPost(Post $post, User $currentUser, bool $isAdmin, ?string $content, array $removedMediaUrls = [], array $newFiles = []): Post
    {
        $this->checkAuthorization($post, $currentUser, $isAdmin);

        if ($content !== null) {
            $post->setContent($content);
        }

        foreach ($removedMediaUrls as $url) {
            $post->removeMediaUrl($url);
        }

        foreach ($newFiles as $file) {
            $post->addMediaUrl($this->fileUploader->uploadFile($file, 'posts'));
        }

        $this->validatePost($post);
        $this->entityManager->flush();

        return $post;
    }

    public function deletePost(Post $post, User $currentUser, bool $isAdmin): void
    {
        $this->checkAuthorization($post, $currentUser, $isAdmin);
        $this->entityManager->remove($post);
        $this->entityManager->flush();
    }

    public function toggleLike(Post $post, User $user): array
    {
        if (method_exists($post->getAuthor(), 'isBanned') && $post->getAuthor()->isBanned()) {
            throw new Exception('Impossible de liker ce contenu.', 403);
        }

        $this->validateInteraction($user, $post->getAuthor());

        if ($post->getLikes()->contains($user)) {
            $post->removeLike($user);
            $isLiked = false;
        } else {
            $post->addLike($user);
            $isLiked = true;
        }

        $this->entityManager->flush();

        return ['isLiked' => $isLiked, 'likeCount' => $post->getLikes()->count()];
    }

    private function validateInteraction(User $currentUser, User $targetUser): void
    {
        if ($targetUser->getBlockedUsers()->contains($currentUser) || $currentUser->getBlockedUsers()->contains($targetUser)) {
            throw new Exception('Vous ne pouvez pas interagir avec ce contenu.', 403);
        }
    }

    private function checkAuthorization(Post $post, User $currentUser, bool $isAdmin): void
    {
        if ($post->getAuthor() !== $currentUser && !$isAdmin) {
            throw new Exception('Non autorisé', 403);
        }
    }

    private function validatePost(Post $post): void
    {
        $errors = $this->validator->validate($post);
        if (count($errors) > 0) {
            throw new Exception((string) $errors, 400);
        }
    }
}
