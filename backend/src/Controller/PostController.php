<?php

namespace App\Controller;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/posts', name: 'api_posts_')]
class PostController extends AbstractController
{
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(EntityManagerInterface $em, Request $request): JsonResponse
    {
        $limit = $request->query->getInt('limit', 10);
        $offset = $request->query->getInt('offset', 0);
        // 1. On récupère le paramètre "user" dans l'URL envoyé par le frontend
        $userId = $request->query->get('user');

        $qb = $em->getRepository(Post::class)->createQueryBuilder('p')
            ->orderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        // 2. Si un userId est fourni, on filtre les posts pour ne garder que les siens
        if ($userId) {
            $qb->andWhere('p.author = :userId')
                ->setParameter('userId', $userId);
        }

        $posts = $qb->getQuery()->getResult();

        $response = [];
        foreach ($posts as $post) {
            $author = $post->getAuthor();
            $response[] = [
                'id' => $post->getId(),
                'content' => $post->getContent(),
                'createdAt' => $post->getCreatedAt()->format('c'),
                'author' => [
                    // 3. On DOIT renvoyer l'ID de l'auteur pour que le clic sur le post fonctionne en front !
                    'id' => $author ? $author->getId() : null,
                    'username' => $author ? $author->getDisplayName() : 'Anonyme',
                    'email' => $author ? $author->getEmail() : null,
                    'avatar' => $author ? $author->getAvatar() : null,
                ]
            ];
        }

        return $this->json($response);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(
        Request $request,
        EntityManagerInterface $em,
        ValidatorInterface $validator
    ): JsonResponse {
        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Non autorisé - Token invalide'], Response::HTTP_UNAUTHORIZED);
        }

        $data = json_decode($request->getContent(), true);
        $post = new Post();
        $post->setContent($data['content'] ?? '');
        $post->setAuthor($user);

        $errors = $validator->validate($post);
        if (count($errors) > 0) {
            $errorMessages = [];
            foreach ($errors as $error) {
                $errorMessages[] = $error->getMessage();
            }
            return $this->json(['errors' => $errorMessages], Response::HTTP_BAD_REQUEST);
        }

        $em->persist($post);
        $em->flush();

        return $this->json([
            'id' => $post->getId(),
            'content' => $post->getContent(),
            'createdAt' => $post->getCreatedAt()->format('c'),
            'author' => [
                'id' => $user->getId(),
                'username' => $user->getDisplayName(),
                'email' => $user->getEmail(),
                'avatar' => $user->getAvatar()
            ]
        ], Response::HTTP_CREATED);
    }
}
