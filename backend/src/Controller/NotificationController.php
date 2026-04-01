<?php

namespace App\Controller;

use App\Entity\Notification;
use App\Repository\NotificationRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Throwable;

#[Route('/api/notifications')]
class NotificationController extends AbstractController
{
    #[Route('', name: 'api_notifications_index', methods: ['GET'])]
    #[IsGranted('ROLE_USER')]
    public function index(NotificationRepository $notificationRepository): JsonResponse
    {
        $user = $this->getUser();

        $notifications = $notificationRepository->findBy(
            ['recipient' => $user],
            ['createdAt' => 'DESC'],
            50
        );

        $formattedNotifications = array_map(function (Notification $notif) {
            $sender = $notif->getSender();
            $post = $notif->getPost();

            return [
                'id' => $notif->getId(),
                'type' => $notif->getType(),
                'isRead' => $notif->isRead(),
                'createdAt' => $notif->getCreatedAt()->format('c'),
                'sender' => [
                    'id' => $sender->getId(),
                    'displayName' => $sender->getDisplayName() ?? $sender->getEmail(),
                    'avatar' => $sender->getAvatar(),
                ],
                'post' => $post ? [
                    'id' => $post->getId(),
                    'content' => $post->getContent(),
                ] : null,
            ];
        }, $notifications);

        return $this->json($formattedNotifications);
    }

    #[Route('/{id}/read', name: 'api_notifications_read', methods: ['PATCH', 'POST'])]
    #[IsGranted('ROLE_USER')]
    public function markAsRead(
        Notification $notification,
        EntityManagerInterface $em,
        LoggerInterface $logger
    ): JsonResponse {
        try {
            if ($notification->getRecipient() !== $this->getUser()) {
                return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
            }

            $notification->setIsRead(true);
            $em->flush();

            return $this->json(['success' => true]);
        } catch (Throwable $e) {
            $logger->error('Erreur lors de la mise à jour de la notification: ' . $e->getMessage());
            return $this->json(['error' => 'Une erreur est survenue lors de la mise à jour'], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }

    #[Route('/{id}', name: 'api_notifications_delete', methods: ['DELETE'])]
    #[IsGranted('ROLE_USER')]
    public function delete(
        Notification $notification,
        EntityManagerInterface $em,
        LoggerInterface $logger
    ): JsonResponse {
        try {
            if ($notification->getRecipient() !== $this->getUser()) {
                return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
            }

            $em->remove($notification);
            $em->flush();

            return $this->json(null, Response::HTTP_NO_CONTENT);
        } catch (Throwable $e) {
            $logger->error('Erreur lors de la suppression de la notification: ' . $e->getMessage());
            return $this->json(['error' => 'Erreur lors de la suppression'], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }
}
