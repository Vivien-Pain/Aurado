<?php

namespace App\Service;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Exception;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class RegistrationManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly ValidatorInterface $validator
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
            $messages = array_map(fn($error) => $error->getMessage(), iterator_to_array($errors));
            throw new Exception(implode(', ', $messages), Response::HTTP_BAD_REQUEST);
        }
    }

    private function validatePassword(string $password, string $username): void
    {
        $constraints = [
            new Assert\NotBlank(['message' => 'Le mot de passe est obligatoire.']),
            new Assert\Length(['min' => 8, 'minMessage' => 'Le mot de passe doit faire au moins 8 caractères.']),
            new Assert\Regex(['pattern' => '/[A-Z]/', 'message' => 'Le mot de passe doit contenir au moins une majuscule.']),
            new Assert\Regex(['pattern' => '/[a-z]/', 'message' => 'Le mot de passe doit contenir au moins une minuscule.']),
            new Assert\Regex(['pattern' => '/[0-9]/', 'message' => 'Le mot de passe doit contenir au moins un chiffre.']),
            new Assert\Regex(['pattern' => '/[@$!%*?&_#-]/', 'message' => 'Le mot de passe doit contenir au moins un caractère spécial.']),
        ];

        $errors = $this->validator->validate($password, $constraints);

        if (count($errors) > 0) {
            $messages = array_map(fn($error) => $error->getMessage(), iterator_to_array($errors));
            throw new Exception(implode(', ', $messages), Response::HTTP_BAD_REQUEST);
        }

        if ($username !== '' && stripos($password, $username) !== false) {
            throw new Exception("Le mot de passe ne doit pas contenir votre nom d'utilisateur.", Response::HTTP_BAD_REQUEST);
        }
    }
}
