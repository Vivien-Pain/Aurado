<?php

namespace App\Service;

use App\Entity\Notification;
use App\Entity\Post;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;

class NotificationService
{
    public function __construct(private readonly EntityManagerInterface $entityManager) {}

    public function notify(User $recipient, User $sender, string $type, ?Post $post = null): void
    {
        if ($recipient === $sender) {
            return;
        }

        $notification = new Notification();
        $notification->setRecipient($recipient);
        $notification->setSender($sender);
        $notification->setType($type);

        if ($post) {
            $notification->setPost($post);
        }

        $this->entityManager->persist($notification);
        $this->entityManager->flush();
    }
}
