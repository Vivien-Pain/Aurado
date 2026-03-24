<?php

namespace App\Repository;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

class PostRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Post::class);
    }

    /**
     * @return Post[]
     */
    public function findWithFilters(int $limit, int $offset, string $feedType, ?string $userId, ?User $currentUser = null): array
    {
        $qb = $this->createQueryBuilder('p')
            ->orderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        if ($userId) {
            $qb->andWhere('p.author = :userId')
                ->setParameter('userId', $userId);
        } else {
            $qb->andWhere('p.parent IS NULL');
            if ($feedType === 'following' && $currentUser) {
                $qb->join('p.author', 'a')
                    ->join('a.followers', 'f')
                    ->andWhere('f = :currentUser')
                    ->setParameter('currentUser', $currentUser);
            }
        }

        return $qb->getQuery()->getResult();
    }
}
