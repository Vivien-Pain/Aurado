<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Post;
use App\Entity\User;

class PostFormatter
{
    public function formatPosts(array $posts, ?User $currentUser = null): array
    {
        return array_map(fn(Post $post) => $this->formatPost($post, $currentUser), $posts);
    }

    public function formatPost(Post $post, ?User $currentUser = null): array
    {
        $author = $post->getAuthor();
        $isCensored = $post->isCensored();

        return [
            'id' => $post->getId(),
            'content' => $isCensored ? "Ce message enfreint les conditions d'utilisation de la plateforme" : $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('c'),
            'likeCount' => $isCensored ? 0 : $post->getLikes()->count(),
            'isLiked' => $isCensored ? false : ($currentUser ? $post->getLikes()->contains($currentUser) : false),
            'retweetCount' => $post->getRetweetCount(),
            'originalPostId' => $post->getOriginalPost()?->getId(),
            'mediaUrls' => $isCensored ? [] : $post->getMediaUrls(),
            'isPinned' => $post->isPinned(),
            'isLocked' => $post->isLocked(),
            'isCensored' => $isCensored,
            'author' => [
                'id' => $author->getId(),
                'email' => $author->getEmail(),
                'displayName' => $author->getDisplayName() ?? $author->getEmail(),
                'avatar' => $author->getAvatar(),
                'isReadOnly' => $author->isReadOnly(),
                'followersOnlyReplies' => $author->isFollowersOnlyReplies(),
                'isPrivate' => $author->isPrivate(),
                'isFollowing' => $currentUser ? $author->getFollowers()->contains($currentUser) : false,
            ],
            'parentId' => $post->getParent()?->getId(),
            'replies' => (!$post->isLocked() && !$isCensored && $post->getReplies()->count() > 0)
                ? $this->formatPosts($post->getReplies()->toArray(), $currentUser)
                : []
        ];
    }
}
