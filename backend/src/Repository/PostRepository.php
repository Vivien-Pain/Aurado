<?php

namespace App\Repository;

use App\Entity\Post;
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
     * Récupère les posts avec leur auteur pré-chargé pour éviter le problème N+1.
     *
     * @param int $limit
     * @param int $offset
     * @param string|null $userId
     * @return Post[]
     */
    public function getPaginatedPosts(int $limit, int $offset, ?string $userId): array
    {
        $qb = $this->createQueryBuilder('p')
            ->select('p', 'a') // Pré-charge l'auteur (évite N+1)
            ->leftJoin('p.author', 'a')
            ->orderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        if ($userId) {
            $qb->andWhere('p.author = :userId')
                ->setParameter('userId', $userId);
        }

        return $qb->getQuery()->getResult();
    }
}
