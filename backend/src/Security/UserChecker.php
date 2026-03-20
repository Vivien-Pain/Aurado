<?php

namespace App\Security;

use App\Entity\User;
use Symfony\Component\Security\Core\Exception\CustomUserMessageAccountStatusException;
use Symfony\Component\Security\Core\User\UserCheckerInterface;
use Symfony\Component\Security\Core\User\UserInterface;

class UserChecker implements UserCheckerInterface
{
    public function checkPreAuth(UserInterface $user): void
    {
        if (!$user instanceof User) {
            return;
        }

        // On utilise isBanned() pour vérifier le statut de modération
        if ($user->isBanned()) {
            throw new CustomUserMessageAccountStatusException('Ce compte a été bloqué pour non respect des conditions d\'utilisation.');
        }
    }

    public function checkPostAuth(UserInterface $user): void
    {
    }
}
