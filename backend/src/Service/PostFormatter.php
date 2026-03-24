<?php

namespace App\Service;

use App\Entity\Post;
use Symfony\Bundle\SecurityBundle\Security;

class PostFormatter
{
    public function __construct(private readonly Security $security) {}

    public function formatPosts(array $posts): array
    {
        return array_map(function (Post $post) {
            return $this->formatPost($post);
        }, $posts);
    }

    public function formatPost(Post $post): array
    {
        $currentUser = $this->security->getUser();
        $author = $post->getAuthor();
        $isBanned = method_exists($author, 'isBanned') ? $author->isBanned() : false;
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
            'createdAt' => $post->getCreatedAt()->format('c'),
            'likeCount' => ($isBanned || $isCensored) ? 0 : $post->getLikedBy()->count(),
            'isLiked' => ($isBanned || $isCensored) ? false : ($currentUser ? $post->getLikedBy()->contains($currentUser) : false),
            'mediaUrls' => $isCensored ? [] : $post->getMediaUrls(),
            'author' => [
                'id' => $author->getId(),
                'displayName' => $author->getDisplayName() ?? $author->getEmail(),
                'avatar' => $author->getAvatar(),
            ],
            'replies' => $isCensored ? [] : $this->formatPosts($post->getReplies()->toArray()),
            'parentId' => $post->getParent() ? $post->getParent()->getId() : null,
        ];
    }
}
