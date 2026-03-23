<?php

namespace App\Service;

use App\Entity\Post;
use Symfony\Bundle\SecurityBundle\Security;

class PostFormatter
{
    public function __construct(private Security $security) {}

    public function format(Post $post): array
    {
        $currentUser = $this->security->getUser();
        $author = $post->getAuthor();
        $isBanned = method_exists($author, 'isBanned') ? $author->isBanned() : false;

        // On formate récursivement les réponses
        $formattedReplies = array_map([$this, 'format'], $post->getReplies()->toArray());

        return [
            'id' => $post->getId(),
            'content' => $isBanned ? 'Ce compte a été bloqué pour non respect des conditions d\'utilisation.' : $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('Y-m-d\TH:i:s\Z'),
            'author' => [
                'id' => $author->getId(),
                'displayName' => $author->getDisplayName(),
                'avatar' => $author->getAvatar()
            ],
            'likeCount' => $isBanned ? 0 : $post->getLikes()->count(),
            'isLiked' => $isBanned ? false : ($currentUser ? $post->getLikes()->contains($currentUser) : false),
            'parentId' => $post->getParent() ? $post->getParent()->getId() : null,
            'replies' => $formattedReplies,
            'mediaUrls' => $post->getMediaUrls(),
        ];
    }
}
