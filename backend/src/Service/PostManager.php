<?php

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;

class PostManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly FileUploader $fileUploader
    ) {}

    public function createPost(User $user, string $content, ?int $parentId = null, array $files = []): Post
    {
        $post = new Post();
        $post->setAuthor($user);
        $post->setContent($content);

        if ($parentId) {
            $parent = $this->entityManager->getRepository(Post::class)->find($parentId);
            if ($parent) {
                $post->setParent($parent);
            }
        }

        $mediaUrls = [];
        foreach ($files as $file) {
            // CORRECTION: Ajout du 2ème paramètre 'posts' pour le dossier cible
            $mediaUrls[] = $this->fileUploader->uploadFile($file, 'posts');
        }
        $post->setMediaUrls($mediaUrls);

        $this->entityManager->persist($post);
        $this->entityManager->flush();

        return $post;
    }

    public function updatePost(Post $post, string $content, array $newFiles = [], array $removedMedia = []): Post
    {
        $post->setContent($content);

        $currentMedia = $post->getMediaUrls();

        foreach ($removedMedia as $urlToRemove) {
            $currentMedia = array_filter($currentMedia, fn($url) => $url !== $urlToRemove);

            // Remarque : Si ton FileUploader n'a pas de méthode remove(),
            // il faudra la créer ou ignorer cette ligne.
            if (method_exists($this->fileUploader, 'remove')) {
                $this->fileUploader->remove($urlToRemove);
            }
        }

        foreach ($newFiles as $file) {
            // CORRECTION: Ajout du 2ème paramètre 'posts' pour le dossier cible
            $currentMedia[] = $this->fileUploader->uploadFile($file, 'posts');
        }

        $post->setMediaUrls(array_values($currentMedia));

        $this->entityManager->flush();

        return $post;
    }

    public function deletePost(Post $post): void
    {
        foreach ($post->getMediaUrls() as $mediaUrl) {
            if (method_exists($this->fileUploader, 'remove')) {
                $this->fileUploader->remove($mediaUrl);
            }
        }

        $this->entityManager->remove($post);
        $this->entityManager->flush();
    }

    public function toggleLike(Post $post, User $user): array
    {
        if ($post->getLikes()->contains($user)) {
            $post->getLikes()->removeElement($user);
            $isLiked = false;
        } else {
            $post->getLikes()->add($user);
            $isLiked = true;
        }

        $this->entityManager->flush();

        return [
            'isLiked' => $isLiked,
            'likeCount' => $post->getLikes()->count(),
        ];
    }

    public function togglePin(Post $post, User $user): array
    {
        if ($post->getAuthor() !== $user) {
            throw new \Exception("Vous ne pouvez épingler que vos propres posts.");
        }

        if ($post->isPinned()) {
            $post->setIsPinned(false);
            $isPinned = false;
        } else {
            $this->entityManager->createQuery(
                'UPDATE App\Entity\Post p SET p.isPinned = false WHERE p.author = :author'
            )
                ->setParameter('author', $user)
                ->execute();

            $post->setIsPinned(true);
            $isPinned = true;
        }

        $this->entityManager->flush();

        return ['isPinned' => $isPinned];
    }

    public function retweetPost(Post $originalPost, User $user, ?string $comment = null): Post
    {
        $post = new Post();
        $post->setAuthor($user);
        $post->setOriginalPost($originalPost);

        $originalAuthorName = $originalPost->getAuthor()->getDisplayName() ?? $originalPost->getAuthor()->getEmail();

        $prefix = $comment ? $comment . "\n\n" : "";
        $rtPrefix = "🔄 RT @" . $originalAuthorName . " :\n";

        $post->setContent($prefix . $rtPrefix . $originalPost->getContent());
        $post->setMediaUrls($originalPost->getMediaUrls()); // Copie des médias existants

        // On incrémente le compteur du post original
        $originalPost->setRetweetCount($originalPost->getRetweetCount() + 1);

        $this->entityManager->persist($post);
        $this->entityManager->persist($originalPost);
        $this->entityManager->flush();

        return $post;
    }
}
