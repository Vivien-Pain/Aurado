<?php

namespace App\Controller;

use App\Entity\User;
use App\Repository\UserRepository;
use App\Service\FileUploader;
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
        private readonly ProfileManager $profileManager,
        private readonly UserRepository $userRepository
    ) {}

    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(string $id): JsonResponse
    {
        $user = is_numeric($id)
            ? $this->userRepository->find((int)$id)
            : $this->userRepository->findOneBy(['displayName' => $id]);

        if (!$user) {
            return $this->json(['error' => 'Utilisateur introuvable'], Response::HTTP_NOT_FOUND);
        }

        return $this->json($this->profileManager->formatProfile($user, $this->getUser()));
    }

    #[Route('/{id}/edit', name: 'api_profile_edit', methods: ['POST', 'PUT'])]
    public function edit(User $user, Request $request, FileUploader $fileUploader): JsonResponse
    {
        if ($user !== $this->getUser()) {
            return $this->json(['error' => 'Accès refusé'], Response::HTTP_FORBIDDEN);
        }

        $contentType = $request->headers->get('Content-Type') ?? '';
        $data = str_starts_with($contentType, 'application/json')
            ? (json_decode($request->getContent(), true) ?? [])
            : $request->request->all();

        if (!str_starts_with($contentType, 'application/json')) {
            $avatarFile = $request->files->get('avatar');
            if ($avatarFile) {
                $data['avatar'] = $fileUploader->uploadFile($avatarFile, 'avatars');
            } elseif ($request->request->has('avatarUrl') && $request->request->get('avatarUrl') !== '') {
                $data['avatar'] = $request->request->get('avatarUrl');
            }

            $bannerFile = $request->files->get('banner');
            if ($bannerFile) {
                $data['banner'] = $fileUploader->uploadFile($bannerFile, 'banners');
            } elseif ($request->request->has('bannerUrl') && $request->request->get('bannerUrl') !== '') {
                $data['banner'] = $request->request->get('bannerUrl');
            }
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

    #[Route('/requests/{id}/accept', name: 'api_profile_accept_request', methods: ['POST'])]
    public function acceptRequest(User $requester): JsonResponse
    {
        $currentUser = $this->getUser();
        if (!$currentUser) {
            return $this->json(['error' => 'Action impossible'], Response::HTTP_BAD_REQUEST);
        }

        $this->profileManager->acceptFollowRequest($currentUser, $requester);
        return $this->json(['success' => true]);
    }

    #[Route('/requests/{id}/reject', name: 'api_profile_reject_request', methods: ['POST'])]
    public function rejectRequest(User $requester): JsonResponse
    {
        $currentUser = $this->getUser();
        if (!$currentUser) {
            return $this->json(['error' => 'Action impossible'], Response::HTTP_BAD_REQUEST);
        }

        $this->profileManager->rejectFollowRequest($currentUser, $requester);
        return $this->json(['success' => true]);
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
