<?php

namespace App\Controller;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api', name: 'api_')]
class RegistrationController extends AbstractController
{
    #[Route('/register', name: 'register', methods: ['POST'])]
    public function register(
        Request $request,
        UserPasswordHasherInterface $userPasswordHasher,
        EntityManagerInterface $entityManager,
        ValidatorInterface $validator
    ): JsonResponse {
        $data = json_decode($request->getContent(), true);

        $user = new User();
        $user->setEmail($data['email'] ?? '');
        // On récupère bien 'username' envoyé par React
        $user->setDisplayName($data['username'] ?? '');

        $errors = $validator->validate($user);
        if (count($errors) > 0) {
            $errorMessages = [];
            foreach ($errors as $error) {
                $errorMessages[] = $error->getMessage();
            }
            return $this->json(['errors' => $errorMessages], Response::HTTP_BAD_REQUEST);
        }

        $password = $data['password'] ?? '';
        // On récupère bien 'username' envoyé par React ici aussi
        $username = $data['username'] ?? '';
        $passwordErrors = [];

        // J'ai enlevé les accents pour éviter le crash JSON UTF-8
        if (strlen($password) < 8) {
            $passwordErrors[] = "Le mot de passe doit faire au moins 8 caracteres.";
        }
        if (!preg_match('/[A-Z]/', $password)) {
            $passwordErrors[] = "Le mot de passe doit contenir au moins une majuscule.";
        }
        if (!preg_match('/[a-z]/', $password)) {
            $passwordErrors[] = "Le mot de passe doit contenir au moins une minuscule.";
        }
        if (!preg_match('/[0-9]/', $password)) {
            $passwordErrors[] = "Le mot de passe doit contenir au moins un chiffre.";
        }
        if (!preg_match('/[@$!%*?&_#-]/', $password)) {
            $passwordErrors[] = "Le mot de passe doit contenir au moins un caractere special (@$!%*?&_#-).";
        }
        if (!empty($username) && stripos($password, $username) !== false) {
            $passwordErrors[] = "Le mot de passe ne doit pas contenir votre nom d'utilisateur.";
        }

        if (!empty($passwordErrors)) {
            return $this->json(['errors' => $passwordErrors], Response::HTTP_BAD_REQUEST);
        }

        $user->setPassword($userPasswordHasher->hashPassword($user, $password));

        if (method_exists($user, 'setIsVerified')) {
            $user->setIsVerified(true);
        }

        $entityManager->persist($user);
        $entityManager->flush();

        return $this->json([
            // Pas d'accent ici non plus
            'message' => 'Inscription reussie.'
        ], Response::HTTP_CREATED);
    }
}
