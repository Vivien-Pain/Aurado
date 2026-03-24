<?php

namespace App\Controller;

use App\Entity\User;
use App\Service\ProfileManager;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/profiles')]
class ProfileController extends AbstractController
{
    public function __construct(
        private readonly ProfileManager $profileManager
    ) {}

    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(User $user): JsonResponse
    {
        return $this->json($this->profileManager->formatProfile($user, $this->getUser()));
    }

    #[Route('/{id}/edit', name: 'api_profile_edit', methods: ['PUT'])]
    public function edit(User $user, Request $request): JsonResponse
    {
        if ($user !== $this->getUser()) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        $data = json_decode($request->getContent(), true);
        $this->profileManager->updateProfile($user, $data);

        return $this->json([
            'message' => 'Profil mis à jour',
            'user' => $this->profileManager->formatProfile($user, $user)
        ]);
    }

    #[Route('/{id}/follow', name: 'api_profile_follow', methods: ['POST'])]
    public function toggleFollow(User $userToFollow): JsonResponse
    {
        $currentUser = $this->getUser();
        if (!$currentUser || $currentUser === $userToFollow) {
            return $this->json(['error' => 'Action impossible'], Response::HTTP_BAD_REQUEST);
        }

        $result = $this->profileManager->toggleFollow($currentUser, $userToFollow);

        return $this->json($result);
    }

    #[Route('/{id}/block', name: 'api_profile_block', methods: ['POST'])]
    public function toggleBlock(User $userToBlock): JsonResponse
    {
        $currentUser = $this->getUser();
        if (!$currentUser || $currentUser === $userToBlock) {
            return $this->json(['error' => 'Action impossible'], Response::HTTP_BAD_REQUEST);
        }

        $result = $this->profileManager->toggleBlock($currentUser, $userToBlock);

        return $this->json($result);
    }

    #[Route('/{id}/blocked', name: 'api_profile_blocked_list', methods: ['GET'])]
    public function getBlockedUsers(User $user): JsonResponse
    {
        if ($user !== $this->getUser()) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        return $this->json($this->profileManager->getBlockedUsersData($user));
    }
}
