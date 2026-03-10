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
        $user->setDisplayName($data['username'] ?? '');

        // 1. Validation de l'entité (Email unique, format email, username unique)
        $errors = $validator->validate($user);
        if (count($errors) > 0) {
            $errorMessages = [];
            foreach ($errors as $error) {
                $errorMessages[] = $error->getMessage();
            }
            return $this->json(['errors' => $errorMessages], Response::HTTP_BAD_REQUEST);
        }

        // 2. Vérification détaillée de la sécurité du mot de passe
        $password = $data['password'] ?? '';
        $username = $data['username'] ?? '';
        $passwordErrors = [];

        if (strlen($password) < 8) {
            $passwordErrors[] = "Le mot de passe doit faire au moins 8 caractères.";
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
        // Liste de caractères spéciaux autorisés incluant ceux testés précédemment
        if (!preg_match('/[@$!%*?&_#-]/', $password)) {
            $passwordErrors[] = "Le mot de passe doit contenir au moins un caractère spécial (@$!%*?&_#-).";
        }
        // Sécurité supplémentaire : le mot de passe ne doit pas contenir le nom d'utilisateur
        if (!empty($username) && stripos($password, $username) !== false) {
            $passwordErrors[] = "Le mot de passe ne doit pas contenir votre nom d'utilisateur.";
        }

        if (!empty($passwordErrors)) {
            return $this->json(['errors' => $passwordErrors], Response::HTTP_BAD_REQUEST);
        }

        // 3. Hachage du mot de passe et enregistrement
        $user->setPassword($userPasswordHasher->hashPassword($user, $password));

        // Par défaut, l'utilisateur est marqué comme vérifié car l'envoi de mail est désactivé
        if (method_exists($user, 'setIsVerified')) {
            $user->setIsVerified(true);
        }

        $entityManager->persist($user);
        $entityManager->flush();

        return $this->json([
            'message' => 'Inscription réussie.'
        ], Response::HTTP_CREATED);
    }
}
