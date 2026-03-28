<?php

namespace App\Controller;

use App\Entity\User;
use App\Repository\UserRepository;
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
        private readonly UserRepository $userRepository
    ) {}

    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(string $id): JsonResponse
    {
        // US 3.5 : Permet de trouver un profil par son ID numérique ou par son Nom d'utilisateur (displayName)
        $user = is_numeric($id) ? $this->userRepository->find((int)$id) : $this->userRepository->findOneBy(['displayName' => $id]);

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

        if (str_starts_with($contentType, 'application/json')) {
            $data = json_decode($request->getContent(), true) ?? [];
        } else {
            $data = $request->request->all();

            // Gestion de l'Avatar
            $avatarFile = $request->files->get('avatar');
            if ($avatarFile) {
                $data['avatar'] = $fileUploader->uploadFile($avatarFile, 'avatars');
            } elseif ($request->request->has('avatarUrl') && $request->request->get('avatarUrl') !== '') {
                $data['avatar'] = $request->request->get('avatarUrl');
            }

            // Gestion de la Bannière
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
