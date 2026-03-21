<?php

namespace App\Service;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Exception;

class ProfileManager
{
    public function __construct(private EntityManagerInterface $entityManager) {}

    public function updateProfile(User $user, array $data): void
    {
        if (array_key_exists('bio', $data)) $user->setBio($data['bio']);
        if (array_key_exists('avatar', $data)) $user->setAvatar($data['avatar']);
        if (array_key_exists('banner', $data)) $user->setBanner($data['banner']);
        if (array_key_exists('location', $data)) $user->setLocation($data['location']);
        if (array_key_exists('website', $data)) $user->setWebsite($data['website']);

        $this->entityManager->flush();
    }

    public function toggleFollow(User $currentUser, User $targetUser): array
    {
        if ($currentUser === $targetUser) {
            throw new Exception('Vous ne pouvez pas vous suivre vous-même.', 400);
        }

        if ($targetUser->getBlockedUsers()->contains($currentUser)) {
            throw new Exception('Vous ne pouvez pas suivre un utilisateur qui vous a bloqué.', 403);
        }

        if ($currentUser->getBlockedUsers()->contains($targetUser)) {
            throw new Exception('Veuillez débloquer cet utilisateur pour le suivre.', 403);
        }

        $isFollowing = false;
        if ($currentUser->getFollowing() && $currentUser->getFollowing()->contains($targetUser)) {
            $currentUser->removeFollowing($targetUser);
        } else {
            if ($currentUser->getFollowing()) {
                $currentUser->addFollowing($targetUser);
            }
            $isFollowing = true;
        }

        $this->entityManager->flush();

        return [
            'isFollowing' => $isFollowing,
            'followersCount' => $targetUser->getFollowers() ? $targetUser->getFollowers()->count() : 0
        ];
    }

    public function toggleBlock(User $currentUser, User $targetUser): array
    {
        if ($currentUser === $targetUser) {
            throw new Exception('Vous ne pouvez pas vous bloquer vous-même.', 400);
        }

        $isBlocked = false;

        if ($currentUser->getBlockedUsers() && $currentUser->getBlockedUsers()->contains($targetUser)) {
            $currentUser->removeBlockedUser($targetUser);
        } else {
            $currentUser->addBlockedUser($targetUser);
            $isBlocked = true;

            if ($currentUser->getFollowing()->contains($targetUser)) {
                $currentUser->removeFollowing($targetUser);
            }
            if ($targetUser->getFollowing()->contains($currentUser)) {
                $targetUser->removeFollowing($currentUser);
            }
        }

        $this->entityManager->flush();

        return [
            'isBlocked' => $isBlocked,
            'isFollowing' => $currentUser->getFollowing()->contains($targetUser),
            'followersCount' => $targetUser->getFollowers() ? $targetUser->getFollowers()->count() : 0
        ];
    }
}
