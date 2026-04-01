<?php

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;

class PostManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly FileUploader $fileUploader,
        private readonly NotificationService $notificationService
    ) {}

    public function createPost(User $user, string $content, ?int $parentId = null, array $files = [], bool $isLocked = false): Post
    {
        $post = new Post();
        $post->setAuthor($user);
        $post->setContent($content);
        $post->setIsLocked($isLocked);

        $parent = null;
        if ($parentId) {
            $parent = $this->entityManager->getRepository(Post::class)->find($parentId);
            if ($parent) {
                if ($parent->getAuthor()->isReadOnly() && $parent->getAuthor() !== $user) {
                    throw new \Exception('Cet utilisateur a désactivé les réponses.');
                }
                if ($parent->isLocked() && $parent->getAuthor() !== $user) {
                    throw new \Exception('Les réponses à ce post sont verrouillées.');
                }
                if ($parent->getAuthor()->isFollowersOnlyReplies()) {
                    if ($user !== $parent->getAuthor() && !$parent->getAuthor()->getFollowers()->contains($user)) {
                        throw new \Exception('Seuls les abonnés peuvent répondre à ce post.');
                    }
                }
                $post->setParent($parent);
            }
        }

        $mediaUrls = [];
        foreach ($files as $file) {
            $mediaUrls[] = $this->fileUploader->uploadFile($file, 'posts');
        }
        $post->setMediaUrls($mediaUrls);

        $this->entityManager->persist($post);
        $this->entityManager->flush();

        if ($parent) {
            $this->notificationService->notify($parent->getAuthor(), $user, 'reply', $post);
        }

        preg_match_all('/@([a-zA-Z0-9_À-ÿ\-]+)/', $content, $matches);
        if (!empty($matches[1])) {
            $userRepo = $this->entityManager->getRepository(User::class);
            foreach (array_unique($matches[1]) as $mentionName) {
                $mentionedUser = $userRepo->findOneBy(['displayName' => $mentionName]);
                if ($mentionedUser) {
                    $this->notificationService->notify($mentionedUser, $user, 'mention', $post);
                }
            }
        }

        return $post;
    }

    public function updatePost(Post $post, string $content, array $newFiles = [], array $removedMedia = []): Post
    {
        $post->setContent($content);
        $currentMedia = $post->getMediaUrls();

        foreach ($removedMedia as $urlToRemove) {
            $currentMedia = array_filter($currentMedia, fn($url) => $url !== $urlToRemove);
            if (method_exists($this->fileUploader, 'remove')) {
                $this->fileUploader->remove($urlToRemove);
            }
        }

        foreach ($newFiles as $file) {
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

        if ($isLiked) {
            $this->notificationService->notify($post->getAuthor(), $user, 'like', $post);
        }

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

        $isPinned = !$post->isPinned();
        $post->setIsPinned($isPinned);

        $this->entityManager->flush();

        return ['isPinned' => $isPinned];
    }

    public function toggleLock(Post $post, User $user): array
    {
        if ($post->getAuthor() !== $user) {
            throw new \Exception("Vous ne pouvez verrouiller que vos propres posts.");
        }

        $post->setIsLocked(!$post->isLocked());
        $this->entityManager->flush();

        return ['isLocked' => $post->isLocked()];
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
        $post->setMediaUrls($originalPost->getMediaUrls());

        $originalPost->setRetweetCount($originalPost->getRetweetCount() + 1);

        $this->entityManager->persist($post);
        $this->entityManager->flush();

        $this->notificationService->notify($originalPost->getAuthor(), $user, 'retweet', $originalPost);

        return $post;
    }
}
