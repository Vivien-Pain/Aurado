<?php

namespace App\Service;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;

class ProfileManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly NotificationService $notificationService
    ) {}

    public function formatProfile(User $user, ?User $currentUser): array
    {
        $retweetsCount = $this->entityManager->createQuery(
            'SELECT COUNT(p.id) FROM App\Entity\Post p WHERE p.author = :user AND p.originalPost IS NOT NULL'
        )
            ->setParameter('user', $user)
            ->getSingleScalarResult();

        return [
            'id' => $user->getId(),
            'email' => $user->getEmail(),
            'displayName' => $user->getDisplayName() ?? $user->getEmail(),
            'avatar' => $user->getAvatar(),
            'banner' => $user->getBanner(),
            'bio' => $user->getBio(),
            'location' => $user->getLocation(),
            'website' => $user->getWebsite(),
            'isReadOnly' => $user->isReadOnly(),
            'followersOnlyReplies' => $user->isFollowersOnlyReplies(),
            'followersCount' => $user->getFollowers()->count(),
            'followingCount' => $user->getFollowing()->count(),
            'postsCount' => $user->getPosts()->count(),
            'retweetsCount' => (int) $retweetsCount,
            'isFollowing' => $currentUser ? $user->getFollowers()->contains($currentUser) : false,
            'isBlocked' => $currentUser ? $currentUser->getBlockedUsers()->contains($user) : false,
        ];
    }

    public function updateProfile(User $user, array $data): void
    {
        if (isset($data['bio'])) {
            $user->setBio($data['bio']);
        }
        if (isset($data['displayName'])) {
            $user->setDisplayName($data['displayName']);
        }
        if (isset($data['location'])) {
            $user->setLocation($data['location']);
        }
        if (isset($data['website'])) {
            $user->setWebsite($data['website']);
        }
        if (isset($data['avatar'])) {
            $user->setAvatar($data['avatar']);
        }
        if (isset($data['banner'])) {
            $user->setBanner($data['banner']);
        }
        if (isset($data['isReadOnly'])) {
            $user->setIsReadOnly(filter_var($data['isReadOnly'], FILTER_VALIDATE_BOOLEAN));
        }
        if (isset($data['followersOnlyReplies'])) {
            $user->setFollowersOnlyReplies(filter_var($data['followersOnlyReplies'], FILTER_VALIDATE_BOOLEAN));
        }

        $this->entityManager->persist($user);
        $this->entityManager->flush();
    }

    public function toggleFollow(User $currentUser, User $userToFollow): array
    {
        if ($currentUser->getFollowing()->contains($userToFollow)) {
            $currentUser->removeFollowing($userToFollow);
            $isFollowing = false;
        } else {
            $currentUser->addFollowing($userToFollow);
            $isFollowing = true;
        }

        $this->entityManager->flush();

        if ($isFollowing) {
            $this->notificationService->notify($userToFollow, $currentUser, 'follow');
        }

        return [
            'isFollowing' => $isFollowing,
            'followersCount' => $userToFollow->getFollowers()->count()
        ];
    }

    public function toggleBlock(User $currentUser, User $userToBlock): array
    {
        if ($currentUser->getBlockedUsers()->contains($userToBlock)) {
            $currentUser->removeBlockedUser($userToBlock);
            $isBlocked = false;
        } else {
            $currentUser->addBlockedUser($userToBlock);
            $isBlocked = true;
            $currentUser->removeFollowing($userToBlock);
        }

        $this->entityManager->flush();

        return [
            'isBlocked' => $isBlocked,
            'isFollowing' => false,
            'followersCount' => $userToBlock->getFollowers()->count()
        ];
    }

    public function getBlockedUsersData(User $user): array
    {
        return array_map(fn(User $blocked) => [
            'id' => $blocked->getId(),
            'displayName' => $blocked->getDisplayName() ?? $blocked->getEmail(),
            'avatar' => $blocked->getAvatar()
        ], $user->getBlockedUsers()->toArray());
    }
}
