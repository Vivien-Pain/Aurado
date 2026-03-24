<?php

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;
use App\Repository\PostRepository;
use Doctrine\ORM\EntityManagerInterface;

class PostManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly PostRepository $postRepository,
        private readonly FileUploader $fileUploader
    ) {}

    public function getPosts(int $limit, int $offset, string $feedType, ?string $userId, ?User $currentUser = null): array
    {
        return $this->postRepository->findWithFilters($limit, $offset, $feedType, $userId, $currentUser);
    }

    public function createPost(User $author, string $content, ?int $parentId, array $files): Post
    {
        $post = new Post();
        $post->setAuthor($author);
        $post->setContent($content);
        $post->setCreatedAt(new \DateTimeImmutable());

        if ($parentId) {
            $parent = $this->entityManager->getRepository(Post::class)->find($parentId);
            if ($parent) {
                $parentAuthor = $parent->getAuthor();

                if ($parentAuthor->isBanned()) {
                    throw new \Exception('Impossible de répondre à ce contenu. L\'auteur est banni.');
                }

                if ($parentAuthor->getBlockedUsers()->contains($author)) {
                    throw new \Exception('Impossible de répondre : cet utilisateur vous a bloqué.');
                }

                $post->setParent($parent);
            }
        }

        foreach ($files as $file) {
            $fileUrl = $this->fileUploader->uploadFile($file, 'media');
            $post->addMediaUrl($fileUrl);
        }

        $this->entityManager->persist($post);
        $this->entityManager->flush();

        return $post;
    }

    public function updatePost(Post $post, string $content, array $newFiles, array $removedMedia): Post
    {
        $post->setContent($content);

        $currentMedia = $post->getMediaUrls() ?? [];
        $post->setMediaUrls(array_values(array_diff($currentMedia, $removedMedia)));

        foreach ($newFiles as $file) {
            $fileUrl = $this->fileUploader->uploadFile($file, 'media');
            $post->addMediaUrl($fileUrl);
        }

        $this->entityManager->flush();

        return $post;
    }

    public function deletePost(Post $post): void
    {
        $this->entityManager->remove($post);
        $this->entityManager->flush();
    }

    public function toggleLike(Post $post, User $user): array
    {
        if ($post->getAuthor()->isBanned()) {
            throw new \Exception('Impossible de liker ce contenu. L\'auteur est banni.');
        }

        if ($post->getAuthor()->getBlockedUsers()->contains($user)) {
            throw new \Exception('Impossible de liker : cet utilisateur vous a bloqué.');
        }

        if ($post->getLikedBy()->contains($user)) {
            $post->removeLikedBy($user);
            $isLiked = false;
        } else {
            $post->addLikedBy($user);
            $isLiked = true;
        }

        $this->entityManager->flush();

        return [
            'isLiked' => $isLiked,
            'likeCount' => $post->getLikedBy()->count()
        ];
    }
}
