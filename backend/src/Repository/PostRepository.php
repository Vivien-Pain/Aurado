<?php

namespace App\Repository;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Post>
 */
class PostRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Post::class);
    }

    /**
     * Récupère les posts des utilisateurs suivis par l'utilisateur courant
     * @param User $user
     * @return Post[]
     */
    public function findFeedForUser(User $user): array
    {
        return $this->createQueryBuilder('p')
            ->innerJoin('p.author', 'u')
            ->innerJoin('u.followers', 'f')
            ->where('f.id = :userId')
            ->setParameter('userId', $user->getId())
            ->orderBy('p.createdAt', 'DESC')
            ->getQuery()
            ->getResult();
    }


}
