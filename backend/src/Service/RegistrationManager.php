<?php

namespace App\Service;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;
use Symfony\Component\Validator\Constraints as Assert;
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

        $user->setPassword($this->passwordHasher->hashPassword($user, $data['password']));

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
            $messages = [];
            foreach ($errors as $error) {
                $messages[] = $error->getMessage();
            }
            throw new Exception(implode(', ', $messages), 400);
        }
    }

    private function validatePassword(string $password, string $username): void
    {
        $constraints = [
            new Assert\NotBlank(['message' => 'Le mot de passe est obligatoire.']),
            new Assert\Length(['min' => 8, 'minMessage' => 'Le mot de passe doit faire au moins 8 caractères.']),
            new Assert\Regex([
                'pattern' => '/[A-Z]/',
                'message' => 'Le mot de passe doit contenir au moins une majuscule.'
            ]),
            new Assert\Regex([
                'pattern' => '/[a-z]/',
                'message' => 'Le mot de passe doit contenir au moins une minuscule.'
            ]),
            new Assert\Regex([
                'pattern' => '/[0-9]/',
                'message' => 'Le mot de passe doit contenir au moins un chiffre.'
            ]),
            new Assert\Regex([
                'pattern' => '/[@$!%*?&_#-]/',
                'message' => 'Le mot de passe doit contenir au moins un caractère spécial.'
            ]),
        ];

        $errors = $this->validator->validate($password, $constraints);

        if (count($errors) > 0) {
            $messages = [];
            foreach ($errors as $error) {
                $messages[] = $error->getMessage();
            }
            throw new Exception(implode(', ', $messages), 400);
        }

        if (!empty($username) && stripos($password, $username) !== false) {
            throw new Exception("Le mot de passe ne doit pas contenir votre nom d'utilisateur.", 400);
        }
    }
}
