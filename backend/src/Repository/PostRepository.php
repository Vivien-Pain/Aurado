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
     * Récupère les posts avec leur auteur pré-chargé pour éviter le problème N+1,
     * et intègre la gestion des fils d'abonnements.
     */
    public function getPaginatedPosts(int $limit, int $offset, ?string $userId, ?User $currentUser = null, string $feedType = 'global'): array
    {
        $qb = $this->createQueryBuilder('p')
            ->select('p', 'a') // Pré-charge l'auteur (évite N+1)
            ->leftJoin('p.author', 'a')
            ->where('p.parent IS NULL') // Uniquement les posts parents
            ->orderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        if ($userId) {
            $qb->andWhere('p.author = :userId')
                ->setParameter('userId', $userId);
        } elseif ($feedType === 'following' && $currentUser) {
            $qb->innerJoin('a.followers', 'f')
                ->andWhere('f.id = :currentUserId')
                ->setParameter('currentUserId', $currentUser->getId());
        }

        return $qb->getQuery()->getResult();
    }
}
