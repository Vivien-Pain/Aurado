<?php

namespace App\Service;

use App\Entity\User;
use App\Repository\PostRepository;
use Doctrine\ORM\EntityManagerInterface;

class ProfileManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly PostRepository $postRepository
    ) {}

    public function formatProfile(User $user, ?User $currentUser): array
    {
        // Compter spécifiquement le nombre de retweets de l'utilisateur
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
            'followersCount' => $user->getFollowers()->count(),
            'followingCount' => $user->getFollowing()->count(),
            'postsCount' => $this->postRepository->count(['author' => $user]),
            'retweetsCount' => (int) $retweetsCount, // Nouvel attribut
            'isFollowing' => $currentUser ? $user->getFollowers()->contains($currentUser) : false,
            'isBlocked' => $currentUser ? $currentUser->getBlockedUsers()->contains($user) : false,
        ];
    }

    public function updateProfile(User $user, array $data): void
    {
        if (array_key_exists('bio', $data)) $user->setBio($data['bio']);
        if (array_key_exists('displayName', $data)) $user->setDisplayName($data['displayName']);
        if (array_key_exists('location', $data)) $user->setLocation($data['location']);
        if (array_key_exists('website', $data)) $user->setWebsite($data['website']);
        if (array_key_exists('avatar', $data)) $user->setAvatar($data['avatar']);
        if (array_key_exists('banner', $data)) $user->setBanner($data['banner']);

        if (array_key_exists('isReadOnly', $data)) {
            $isReadOnly = filter_var($data['isReadOnly'], FILTER_VALIDATE_BOOLEAN);
            $user->setIsReadOnly($isReadOnly);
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
        return array_map(function(User $blocked) {
            return [
                'id' => $blocked->getId(),
                'displayName' => $blocked->getDisplayName() ?? $blocked->getEmail(),
                'avatar' => $blocked->getAvatar()
            ];
        }, $user->getBlockedUsers()->toArray());
    }
}
