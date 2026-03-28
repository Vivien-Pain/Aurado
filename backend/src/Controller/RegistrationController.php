<?php

namespace App\Controller;

use App\Service\RegistrationManager;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Exception;

#[Route('/api', name: 'api_')]
class RegistrationController extends AbstractController
{
    public function __construct(private readonly RegistrationManager $registrationManager) {}

    #[Route('/register', name: 'register', methods: ['POST'])]
    public function register(Request $request): JsonResponse
    {
        try {
            $data = json_decode($request->getContent(), true) ?? [];
            $this->registrationManager->registerUser($data);

            return $this->json(['message' => 'Inscription réussie.'], Response::HTTP_CREATED);
        } catch (Exception $e) {
            return $this->json(
                ['errors' => explode(', ', $e->getMessage())],
                $e->getCode() ?: Response::HTTP_BAD_REQUEST
            );
        }
    }
}
