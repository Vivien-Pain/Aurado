<?php

declare(strict_types=1);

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

    public function findWithFilters(
        int $limit = 10,
        int $offset = 0,
        string $feedType = 'global',
        ?string $userId = null,
        ?User $currentUser = null,
        ?string $searchQuery = null,
        ?string $searchType = null,
        ?string $searchDate = null
    ): array {
        $qb = $this->createQueryBuilder('p')
            ->leftJoin('p.author', 'a')
            ->addSelect('a')
            ->where('p.parent IS NULL')
            ->andWhere('a.isBanned = false')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        if ($userId) {
            $qb->andWhere('a.id = :userId')
                ->setParameter('userId', $userId)
                ->orderBy('p.isPinned', 'DESC')
                ->addOrderBy('p.createdAt', 'DESC');
        } else {
            $qb->orderBy('p.createdAt', 'DESC');
        }

        if ($feedType === 'global' && !$userId) {
            if ($currentUser) {
                $qb->andWhere('a.isPrivate = false OR a = :currentUser OR :currentUser MEMBER OF a.followers')
                    ->setParameter('currentUser', $currentUser);
            } else {
                $qb->andWhere('a.isPrivate = false');
            }
        }

        if ($feedType === 'following' && $currentUser !== null) {
            $followingUsers = $currentUser->getFollowing();
            $followingIds = array_map(fn(User $u) => $u->getId(), $followingUsers->toArray());

            if (empty($followingIds)) {
                return [];
            }

            $qb->andWhere('a.id IN (:followingIds)')
                ->setParameter('followingIds', $followingIds);
        }

        if (!empty($searchQuery)) {
            $qb->andWhere('p.content LIKE :query OR a.displayName LIKE :query OR a.email LIKE :query')
                ->setParameter('query', '%' . $searchQuery . '%');
        }

        if ($searchType === 'media') {
            $qb->andWhere('p.mediaUrls IS NOT NULL AND p.mediaUrls != :emptyArray')
                ->setParameter('emptyArray', '[]');
        } elseif ($searchType === 'text') {
            $qb->andWhere('p.mediaUrls IS NULL OR p.mediaUrls = :emptyArray')
                ->setParameter('emptyArray', '[]');
        }

        if ($searchDate === 'today') {
            $qb->andWhere('p.createdAt >= :today')
                ->setParameter('today', new \DateTimeImmutable('today'));
        } elseif ($searchDate === 'week') {
            $qb->andWhere('p.createdAt >= :lastWeek')
                ->setParameter('lastWeek', new \DateTimeImmutable('-1 week'));
        }

        return $qb->getQuery()->getResult();
    }
}
