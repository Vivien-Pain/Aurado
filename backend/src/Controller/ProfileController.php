<?php

namespace App\Controller;

use App\Entity\User;
use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api/profiles')]
class ProfileController extends AbstractController
{
    #[Route('/{id}', name: 'api_profile_show', methods: ['GET'])]
    public function show(int $id, UserRepository $userRepository): JsonResponse
    {
        $user = $userRepository->find($id);

        if (!$user) {
            return $this->json(['error' => 'Utilisateur introuvable'], 404);
        }

        /** @var User|null $currentUser */
        $currentUser = $this->getUser();

        // Sécurité anti-crash si ArrayCollection n'est pas initialisé
        $followers = $user->getFollowers();
        $following = $user->getFollowing();

        $followersCount = $followers ? $followers->count() : 0;
        $followingCount = $following ? $following->count() : 0;

        $isFollowing = false;
        if ($currentUser && $currentUser->getFollowing()) {
            $isFollowing = $currentUser->getFollowing()->contains($user);
        }

        return $this->json([
            'id' => $user->getId(),
            'email' => $user->getEmail(),
            'displayName' => $user->getDisplayName() ?? explode('@', $user->getEmail())[0],
            'bio' => $user->getBio(),
            'avatar' => $user->getAvatar() ?? 'https://i.pinimg.com/736x/7a/9c/51/7a9c5126a655aa763c4f7e830c03a2f5.jpg',
            'banner' => $user->getBanner() ?? 'https://i.pinimg.com/736x/ec/64/34/ec6434e09188ea6fc27afe214c2b3377.jpg',
            'location' => $user->getLocation(),
            'website' => $user->getWebsite(),
            'createdAt' => $user->getCreatedAt() ? $user->getCreatedAt()->format('c') : null,
            'followersCount' => $followersCount,
            'followingCount' => $followingCount,
            'isFollowing' => $isFollowing,
        ]);
    }

    #[Route('/{id}/follow', name: 'api_profile_toggle_follow', methods: ['POST'])]
    #[IsGranted('IS_AUTHENTICATED_FULLY')]
    public function toggleFollow(int $id, UserRepository $userRepository, EntityManagerInterface $em): JsonResponse
    {
        $targetUser = $userRepository->find($id);
        if (!$targetUser) return $this->json(['error' => 'Introuvable'], 404);

        /** @var User $currentUser */
        $currentUser = $this->getUser();

        if ($currentUser === $targetUser) {
            return $this->json(['error' => 'Vous ne pouvez pas vous suivre vous-même.'], 400);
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
}
