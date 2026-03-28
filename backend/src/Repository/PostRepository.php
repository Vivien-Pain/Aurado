<?php

namespace App\Repository;

use App\Entity\Post;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Doctrine\Common\Collections\Collection;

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
        ?object $currentUser = null,
        ?string $searchQuery = null,
        ?string $searchType = null,
        ?string $searchDate = null
    ): array {
        $qb = $this->createQueryBuilder('p')
            ->leftJoin('p.author', 'a')
            ->addSelect('a')
            ->where('p.parent IS NULL') // On ne récupère que les posts principaux
            ->orderBy('p.isPinned', 'DESC')
            ->addOrderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->setFirstResult($offset);

        // Filtre de Profil (Uniquement les posts d'un utilisateur donné)
        if ($userId) {
            $qb->andWhere('a.id = :userId')
                ->setParameter('userId', $userId);
        }

        // --- CORRECTION : Filtre d'Abonnement ---
        // Si feedType est 'following' et qu'on a un utilisateur connecté, on filtre par ses abonnements
        if ($feedType === 'following' && $currentUser !== null && method_exists($currentUser, 'getFollowing')) {
            /** @var Collection $followingUsers */
            $followingUsers = $currentUser->getFollowing();
            $followingIds = array_map(fn($u) => $u->getId(), $followingUsers->toArray());

            // Si l'utilisateur ne suit personne, on ne retourne rien pour ce feed.
            if (empty($followingIds)) {
                return [];
            }

            $qb->andWhere('a.id IN (:followingIds)')
                ->setParameter('followingIds', $followingIds);
        }

        // --- FILTRES DE RECHERCHE (US 4.3) ---

        // 1. Mots-clés, Hashtags, Mentions
        if (!empty($searchQuery)) {
            $qb->andWhere('p.content LIKE :query OR a.displayName LIKE :query OR a.email LIKE :query')
                ->setParameter('query', '%' . $searchQuery . '%');
        }

        // 2. Type de contenu (Texte ou Média)
        if ($searchType === 'media') {
            $qb->andWhere('p.mediaUrls IS NOT NULL AND p.mediaUrls != :emptyArray')
                ->setParameter('emptyArray', '[]');
        } elseif ($searchType === 'text') {
            $qb->andWhere('p.mediaUrls IS NULL OR p.mediaUrls = :emptyArray')
                ->setParameter('emptyArray', '[]');
        }

        // 3. Période (Date)
        if ($searchDate === 'today') {
            $today = new \DateTimeImmutable('today');
            $qb->andWhere('p.createdAt >= :today')
                ->setParameter('today', $today);
        } elseif ($searchDate === 'week') {
            $lastWeek = new \DateTimeImmutable('-1 week');
            $qb->andWhere('p.createdAt >= :lastWeek')
                ->setParameter('lastWeek', $lastWeek);
        }

        return $qb->getQuery()->getResult();
    }
}
