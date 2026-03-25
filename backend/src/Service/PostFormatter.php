<?php

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;

class PostFormatter
{
    public function formatPosts(iterable $posts, ?User $currentUser = null): array
    {
        $result = [];
        foreach ($posts as $post) {
            $result[] = $this->formatPost($post, $currentUser);
        }
        return $result;
    }

    public function formatPost(Post $post, ?User $currentUser = null): array
    {
        $author = $post->getAuthor();
        $isBanned = $author->isBanned();
        $isCensored = $post->getIsCensored();

        $content = $post->getContent();
        if ($isBanned) {
            $content = 'Ce compte a été bloqué pour non respect des conditions d\'utilisation.';
        } elseif ($isCensored) {
            $content = 'Ce message enfreint les conditions d\'utilisation de la plateforme';
        }

        return [
            'id' => $post->getId(),
            'content' => $content,
            'createdAt' => $post->getCreatedAt()?->format('c'),
            'likeCount' => ($isBanned || $isCensored) ? 0 : $post->getLikedBy()->count(),
            'isLiked' => ($isBanned || $isCensored) ? false : ($currentUser ? $post->getLikedBy()->contains($currentUser) : false),
            'mediaUrls' => $isCensored ? [] : $post->getMediaUrls(),
            'author' => [
                'id' => $author->getId(),
                'displayName' => $author->getDisplayName() ?? $author->getEmail(),
                'avatar' => $author->getAvatar(),
            ],
            'replies' => $isCensored ? [] : $this->formatPosts($post->getReplies()->toArray(), $currentUser),
            'parentId' => $post->getParent()?->getId(),
        ];
    }
}
