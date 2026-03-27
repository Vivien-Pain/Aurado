<?php

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;

class PostFormatter
{
    public function formatPosts(array $posts, ?User $currentUser = null): array
    {
        return array_map(fn($post) => $this->formatPost($post, $currentUser), $posts);
    }

    public function formatPost(Post $post, ?User $currentUser = null): array
    {
        $author = $post->getAuthor();

        $data = [
            'id' => $post->getId(),
            'content' => $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('c'),
            'likeCount' => $post->getLikes()->count(),
            'isLiked' => $currentUser ? $post->getLikes()->contains($currentUser) : false,
            'retweetCount' => $post->getRetweetCount(),
            'originalPostId' => $post->getOriginalPost() ? $post->getOriginalPost()->getId() : null,
            'mediaUrls' => $post->getMediaUrls(),
            'isPinned' => $post->isPinned(),
            'author' => [
                'id' => $author->getId(),
                'email' => $author->getEmail(),
                'displayName' => $author->getDisplayName() ?? $author->getEmail(),
                'avatar' => $author->getAvatar(),
                'isReadOnly' => $author->isReadOnly(),
            ],
            'parentId' => $post->getParent() ? $post->getParent()->getId() : null,
        ];

        if ($post->getReplies()->count() > 0) {
            $data['replies'] = $this->formatPosts($post->getReplies()->toArray(), $currentUser);
        } else {
            $data['replies'] = [];
        }

        return $data;
    }
}
