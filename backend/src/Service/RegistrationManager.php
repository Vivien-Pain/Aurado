<?php

namespace App\Service;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;
use Exception;

class RegistrationManager
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private UserPasswordHasherInterface $passwordHasher,
        private ValidatorInterface $validator
    ) {}

    public function registerUser(array $data): void
    {
        $user = new User();
        $user->setEmail($data['email'] ?? '');
        $user->setDisplayName($data['username'] ?? '');

        $this->validateUserEntity($user);
        $this->validatePassword($data['password'] ?? '', $data['username'] ?? '');

        $user->setPassword($this->passwordHasher->hashPassword($user, $data['password'] ?? ''));

        if (method_exists($user, 'setIsVerified')) {
            $user->setIsVerified(true);
        }

        $this->entityManager->persist($user);
        $this->entityManager->flush();
    }

    private function validateUserEntity(User $user): void
    {
        $errors = $this->validator->validate($user);
        if (count($errors) > 0) {
            $errorMessages = [];
            foreach ($errors as $error) {
                $errorMessages[] = $error->getMessage();
            }
            throw new Exception(implode(', ', $errorMessages), 400);
        }
    }

    private function validatePassword(string $password, string $username): void
    {
        $passwordErrors = [];
        if (strlen($password) < 8) $passwordErrors[] = "Le mot de passe doit faire au moins 8 caracteres.";
        if (!preg_match('/[A-Z]/', $password)) $passwordErrors[] = "Le mot de passe doit contenir au moins une majuscule.";
        if (!preg_match('/[a-z]/', $password)) $passwordErrors[] = "Le mot de passe doit contenir au moins une minuscule.";
        if (!preg_match('/[0-9]/', $password)) $passwordErrors[] = "Le mot de passe doit contenir au moins un chiffre.";
        if (!preg_match('/[@$!%*?&_#-]/', $password)) $passwordErrors[] = "Le mot de passe doit contenir au moins un caractere special (@$!%*?&_#-).";
        if (!empty($username) && stripos($password, $username) !== false) $passwordErrors[] = "Le mot de passe ne doit pas contenir votre nom d'utilisateur.";

        if (!empty($passwordErrors)) {
            throw new Exception(implode(', ', $passwordErrors), 400);
        }
    }
}
