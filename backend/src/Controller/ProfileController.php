<?php

namespace App\Controller;

use App\Entity\User;
use App\Repository\UserRepository;
use App\Repository\PostRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api/profiles')]
class ProfileController extends AbstractController
{
    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(int $id, UserRepository $userRepository, PostRepository $postRepository): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) {
            return $this->json(['error' => 'Utilisateur introuvable'], 404);
        }

        $currentUser = $this->getUser();

        $followers = $user->getFollowers();
        $following = $user->getFollowing();

        $followersCount = $followers ? $followers->count() : 0;
        $followingCount = $following ? $following->count() : 0;

        $isFollowing = false;
        $isBlocked = false;

        if ($currentUser instanceof User) {
            if ($currentUser->getFollowing()) {
                $isFollowing = $currentUser->getFollowing()->contains($user);
            }
            if ($currentUser->getBlockedUsers()) {
                $isBlocked = $currentUser->getBlockedUsers()->contains($user);
            }
        }

        $postsCount = $postRepository->count(['author' => $user]);

        return $this->json([
            'id' => $user->getId(),
            'email' => $user->getEmail(),
            'displayName' => $user->getDisplayName() ?? explode('@', $user->getEmail())[0],
            'bio' => $user->getBio(),
            'avatar' => $user->getAvatar(),
            'banner' => $user->getBanner() ?? 'https://i.pinimg.com/736x/ec/64/34/ec6434e09188ea6fc27afe214c2b3377.jpg',
            'location' => $user->getLocation(),
            'website' => $user->getWebsite(),
            'createdAt' => $user->getCreatedAt() ? $user->getCreatedAt()->format('c') : null,
            'followersCount' => $followersCount,
            'followingCount' => $followingCount,
            'isFollowing' => $isFollowing,
            'isBlocked' => $isBlocked,
            'postsCount' => $postsCount,
        ]);
    }

    #[Route('/{id}/edit', name: 'api_profile_edit', methods: ['PUT'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function edit(int $id, Request $request, UserRepository $userRepository, EntityManagerInterface $em, LoggerInterface $logger): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) {
            return $this->json(['error' => 'Utilisateur introuvable'], 404);
        }

        $currentUser = $this->getUser();

        if ($currentUser->getId() !== $user->getId()) {
            return $this->json(['error' => 'Vous n\'êtes pas autorisé à modifier ce profil.'], 403);
        }

        try {
            $data = json_decode($request->getContent(), true);

            if (array_key_exists('bio', $data)) {
                $user->setBio($data['bio']);
            }
            if (array_key_exists('avatar', $data)) {
                $user->setAvatar($data['avatar']);
            }
            if (array_key_exists('banner', $data)) {
                $user->setBanner($data['banner']);
            }
            if (array_key_exists('location', $data)) {
                $user->setLocation($data['location']);
            }
            if (array_key_exists('website', $data)) {
                $user->setWebsite($data['website']);
            }

            $em->flush();

            return $this->json([
                'message' => 'Profil mis à jour avec succès.',
                'user' => [
                    'id' => $user->getId(),
                    'bio' => $user->getBio(),
                    'avatar' => $user->getAvatar(),
                    'banner' => $user->getBanner(),
                    'location' => $user->getLocation(),
                    'website' => $user->getWebsite(),
                ]
            ]);
        } catch (\Exception $e) {
            return $this->json(['error' => 'Une erreur est survenue lors de la mise à jour.'], 500);
        }
    }

    #[Route('/{id}/follow', name: 'api_profile_toggle_follow', methods: ['POST'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function toggleFollow(int $id, UserRepository $userRepository, EntityManagerInterface $em): JsonResponse
    {
        $targetUser = $userRepository->find($id);
        if (!$targetUser) return $this->json(['error' => 'Introuvable'], 404);

        $currentUser = $this->getUser();

        if ($currentUser === $targetUser) {
            return $this->json(['error' => 'Vous ne pouvez pas vous suivre vous-même.'], 400);
        }

        if ($targetUser->getBlockedUsers()->contains($currentUser)) {
            return $this->json(['error' => 'Vous ne pouvez pas suivre un utilisateur qui vous a bloqué.'], 403);
        }

        if ($currentUser->getBlockedUsers()->contains($targetUser)) {
            return $this->json(['error' => 'Veuillez débloquer cet utilisateur pour le suivre.'], 403);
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

        $em->flush();

        return $this->json([
            'isFollowing' => $isFollowing,
            'followersCount' => $targetUser->getFollowers() ? $targetUser->getFollowers()->count() : 0
        ]);
    }

    #[Route('/{id}/block', name: 'api_profile_toggle_block', methods: ['POST'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function toggleBlock(int $id, UserRepository $userRepository, EntityManagerInterface $em): JsonResponse
    {
        $targetUser = $userRepository->find($id);
        if (!$targetUser) return $this->json(['error' => 'Introuvable'], 404);

        $currentUser = $this->getUser();

        if ($currentUser === $targetUser) {
            return $this->json(['error' => 'Vous ne pouvez pas vous bloquer vous-même.'], 400);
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

        $em->flush();

        return $this->json([
            'isBlocked' => $isBlocked,
            'isFollowing' => $currentUser->getFollowing()->contains($targetUser),
            'followersCount' => $targetUser->getFollowers() ? $targetUser->getFollowers()->count() : 0
        ]);
    }

    #[Route('/{id}/blocked', name: 'api_profile_blocked_users', methods: ['GET'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function getBlockedUsers(int $id, UserRepository $userRepository): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) {
            return $this->json(['error' => 'Utilisateur introuvable'], 404);
        }

        $currentUser = $this->getUser();

        if ($currentUser->getId() !== $user->getId()) {
            return $this->json(['error' => 'Non autorisé.'], 403);
        }

        $blockedUsers = $user->getBlockedUsers();
        $result = [];

        foreach ($blockedUsers as $blockedUser) {
            $result[] = [
                'id' => $blockedUser->getId(),
                'displayName' => $blockedUser->getDisplayName() ?? explode('@', $blockedUser->getEmail())[0],
                'avatar' => $blockedUser->getAvatar(),
            ];
        }

        return $this->json($result);
    }
}
