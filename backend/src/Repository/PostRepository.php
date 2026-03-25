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

    public function findWithFilters(int $limit, int $offset, string $feedType, ?string $userId = null, ?User $currentUser = null): array
    {
        $qb = $this->createQueryBuilder('p')
            ->leftJoin('p.author', 'a')
            ->addSelect('a')
            ->andWhere('p.parent IS NULL')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        if ($userId) {
            $qb->andWhere('a.id = :userId')
                ->setParameter('userId', $userId)
                ->orderBy('p.isPinned', 'DESC')
                ->addOrderBy('p.createdAt', 'DESC');
        } else {
            $qb->orderBy('p.createdAt', 'DESC');

            if ($feedType === 'following' && $currentUser) {
                $followingIds = $currentUser->getFollowing()->map(fn($u) => $u->getId())->toArray();
                if (empty($followingIds)) {
                    return [];
                }
                $qb->andWhere('a.id IN (:followingIds)')
                    ->setParameter('followingIds', $followingIds);
            }
        }

        return $qb->getQuery()->getResult();
    }
}
