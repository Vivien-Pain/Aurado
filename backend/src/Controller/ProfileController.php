<?php

namespace App\Controller;

use App\Entity\User;
use App\Repository\PostRepository;
use App\Repository\UserRepository;
use App\Service\ProfileManager;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Exception;

#[Route('/api/profiles')]
class ProfileController extends AbstractController
{
    public function __construct(private ProfileManager $profileManager) {}

    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(int $id, UserRepository $userRepository, PostRepository $postRepository): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) {
            return $this->json(['error' => 'Utilisateur introuvable'], 404);
        }

        $currentUser = $this->getUser();

        $isFollowing = $currentUser instanceof User && $currentUser->getFollowing() ? $currentUser->getFollowing()->contains($user) : false;
        $isBlocked = $currentUser instanceof User && $currentUser->getBlockedUsers() ? $currentUser->getBlockedUsers()->contains($user) : false;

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
            'followersCount' => $user->getFollowers() ? $user->getFollowers()->count() : 0,
            'followingCount' => $user->getFollowing() ? $user->getFollowing()->count() : 0,
            'isFollowing' => $isFollowing,
            'isBlocked' => $isBlocked,
            'postsCount' => $postRepository->count(['author' => $user]),
        ]);
    }

    #[Route('/{id}/edit', name: 'api_profile_edit', methods: ['PUT'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function edit(int $id, Request $request, UserRepository $userRepository): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) return $this->json(['error' => 'Utilisateur introuvable'], 404);
        if ($this->getUser()->getId() !== $user->getId()) return $this->json(['error' => 'Non autorisé'], 403);

        try {
            $data = json_decode($request->getContent(), true);
            $this->profileManager->updateProfile($user, $data);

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
        } catch (Exception $e) {
            return $this->json(['error' => 'Erreur serveur'], 500);
        }
    }

    #[Route('/{id}/follow', name: 'api_profile_toggle_follow', methods: ['POST'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function toggleFollow(int $id, UserRepository $userRepository): JsonResponse
    {
        try {
            $targetUser = $userRepository->find($id);
            if (!$targetUser) return $this->json(['error' => 'Introuvable'], 404);

            return $this->json($this->profileManager->toggleFollow($this->getUser(), $targetUser));
        } catch (Exception $e) {
            return $this->json(['error' => $e->getMessage()], $e->getCode() ?: 400);
        }
    }

    #[Route('/{id}/block', name: 'api_profile_toggle_block', methods: ['POST'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function toggleBlock(int $id, UserRepository $userRepository): JsonResponse
    {
        try {
            $targetUser = $userRepository->find($id);
            if (!$targetUser) return $this->json(['error' => 'Introuvable'], 404);

            return $this->json($this->profileManager->toggleBlock($this->getUser(), $targetUser));
        } catch (Exception $e) {
            return $this->json(['error' => $e->getMessage()], $e->getCode() ?: 400);
        }
    }

    #[Route('/{id}/blocked', name: 'api_profile_blocked_users', methods: ['GET'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function getBlockedUsers(int $id, UserRepository $userRepository): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) return $this->json(['error' => 'Utilisateur introuvable'], 404);
        if ($this->getUser()->getId() !== $user->getId()) return $this->json(['error' => 'Non autorisé.'], 403);

        $result = array_map(fn($blockedUser) => [
            'id' => $blockedUser->getId(),
            'displayName' => $blockedUser->getDisplayName() ?? explode('@', $blockedUser->getEmail())[0],
            'avatar' => $blockedUser->getAvatar(),
        ], $user->getBlockedUsers()->toArray());

        return $this->json($result);
    }
}
