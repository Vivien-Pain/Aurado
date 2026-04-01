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
            'isPrivate' => $user->isPrivate(),
            'followersCount' => $user->getFollowers()->count(),
            'followingCount' => $user->getFollowing()->count(),
            'postsCount' => $user->getPosts()->count(),
            'retweetsCount' => (int) $retweetsCount,
            'isFollowing' => $currentUser ? $user->getFollowers()->contains($currentUser) : false,
            'hasPendingFollowRequest' => $currentUser ? $user->getPendingFollowers()->contains($currentUser) : false,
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
        if (isset($data['isPrivate'])) {
            $user->setIsPrivate(filter_var($data['isPrivate'], FILTER_VALIDATE_BOOLEAN));
        }

        $this->entityManager->persist($user);
        $this->entityManager->flush();
    }

    public function toggleFollow(User $currentUser, User $userToFollow): array
    {
        $status = 'none';

        if ($currentUser->getFollowing()->contains($userToFollow)) {
            $currentUser->removeFollowing($userToFollow);
            $isFollowing = false;
            $status = 'unfollowed';
        } elseif ($userToFollow->getPendingFollowers()->contains($currentUser)) {
            $userToFollow->removePendingFollower($currentUser);
            $isFollowing = false;
            $status = 'request_cancelled';
        } else {
            if ($userToFollow->isPrivate()) {
                $userToFollow->addPendingFollower($currentUser);
                $isFollowing = false;
                $status = 'requested';
                $this->notificationService->notify($userToFollow, $currentUser, 'follow_request');
            } else {
                $currentUser->addFollowing($userToFollow);
                $isFollowing = true;
                $status = 'followed';
                $this->notificationService->notify($userToFollow, $currentUser, 'follow');
            }
        }

        $this->entityManager->flush();

        return [
            'isFollowing' => $isFollowing,
            'status' => $status,
            'followersCount' => $userToFollow->getFollowers()->count(),
            'hasPendingFollowRequest' => $status === 'requested'
        ];
    }

    public function acceptFollowRequest(User $currentUser, User $requester): void
    {
        if ($currentUser->getPendingFollowers()->contains($requester)) {
            $currentUser->removePendingFollower($requester);
            $requester->addFollowing($currentUser);
            $this->entityManager->flush();
            $this->notificationService->notify($requester, $currentUser, 'follow_accepted');
        }
    }

    public function rejectFollowRequest(User $currentUser, User $requester): void
    {
        if ($currentUser->getPendingFollowers()->contains($requester)) {
            $currentUser->removePendingFollower($requester);
            $this->entityManager->flush();
            $this->notificationService->notify($requester, $currentUser, 'follow_rejected');
        }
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
            if ($userToBlock->getPendingFollowers()->contains($currentUser)) {
                $userToBlock->removePendingFollower($currentUser);
            }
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
