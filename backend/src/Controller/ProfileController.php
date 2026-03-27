<?php

namespace App\Controller;

use App\Entity\User;
use App\Service\ProfileManager;
use App\Service\FileUploader;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/profiles')]
class ProfileController extends AbstractController
{
    public function __construct(
        private readonly ProfileManager $profileManager,
        private readonly FileUploader $fileUploader
    ) {}

    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(User $user): JsonResponse
    {
        return $this->json($this->profileManager->formatProfile($user, $this->getUser()));
    }

    #[Route('/{id}/edit', name: 'api_profile_edit', methods: ['POST'])]
    public function edit(User $user, Request $request): JsonResponse
    {
        if ($user !== $this->getUser()) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        $data = $request->request->all();

        $avatarFile = $request->files->get('avatar');
        if ($avatarFile) {
            $data['avatar'] = $this->fileUploader->uploadFile($avatarFile, 'profiles/avatars');
        }

        $bannerFile = $request->files->get('banner');
        if ($bannerFile) {
            $data['banner'] = $this->fileUploader->uploadFile($bannerFile, 'profiles/banners');
        }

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
        return $this->json($this->profileManager->toggleFollow($currentUser, $userToFollow));
    }

    #[Route('/{id}/block', name: 'api_profile_block', methods: ['POST'])]
    public function toggleBlock(User $userToBlock): JsonResponse
    {
        $currentUser = $this->getUser();
        if (!$currentUser || $currentUser === $userToBlock) {
            return $this->json(['error' => 'Action impossible'], Response::HTTP_BAD_REQUEST);
        }
        return $this->json($this->profileManager->toggleBlock($currentUser, $userToBlock));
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
