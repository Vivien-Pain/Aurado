<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\UserRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\UniqueConstraint(name: 'UNIQ_IDENTIFIER_EMAIL', fields: ['email'])]
#[ORM\UniqueConstraint(name: 'UNIQ_IDENTIFIER_USERNAME', fields: ['displayName'])]
#[UniqueEntity(fields: ['email'], message: 'Cet email est déjà utilisé.')]
#[UniqueEntity(fields: ['displayName'], message: 'Ce nom d\'utilisateur est déjà pris.')]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['post:read', 'user:read'])]
    private ?int $id = null;

    #[ORM\Column(length: 180)]
    #[Assert\NotBlank]
    #[Assert\Email(message: "L'email {{ value }} n'est pas un email valide.")]
    private ?string $email = null;

    #[ORM\Column(length: 180)]
    #[Assert\NotBlank]
    #[Groups(['post:read', 'user:read'])]
    private ?string $displayName = null;

    #[ORM\Column]
    private array $roles = [];

    #[ORM\Column]
    private ?string $password = null;

    #[ORM\Column(type: 'boolean')]
    private bool $isVerified = false;

    #[ORM\Column(type: 'boolean', options: ['default' => false])]
    private bool $isBanned = false;

    #[ORM\Column(type: 'boolean', options: ['default' => false])]
    #[Groups(['post:read', 'user:read'])]
    private bool $isReadOnly = false;

    #[ORM\Column(type: 'boolean', options: ['default' => false])]
    #[Groups(['post:read', 'user:read'])]
    private bool $followersOnlyReplies = false;

    #[ORM\Column(type: 'boolean', options: ['default' => false])]
    #[Groups(['post:read', 'user:read'])]
    private bool $isPrivate = false;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $bio = null;

    #[ORM\Column(length: 255, nullable: true)]
    #[Groups(['post:read', 'user:read'])]
    private ?string $avatar = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $banner = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $location = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $website = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $createdAt = null;

    #[ORM\ManyToMany(targetEntity: self::class, inversedBy: 'followers')]
    #[ORM\JoinTable(name: 'user_follows')]
    private Collection $following;

    #[ORM\ManyToMany(targetEntity: self::class, mappedBy: 'following')]
    private Collection $followers;

    #[ORM\ManyToMany(targetEntity: self::class, inversedBy: 'pendingFollowers')]
    #[ORM\JoinTable(name: 'user_pending_follows')]
    private Collection $pendingFollowing;

    #[ORM\ManyToMany(targetEntity: self::class, mappedBy: 'pendingFollowing')]
    private Collection $pendingFollowers;

    #[ORM\ManyToMany(targetEntity: self::class, inversedBy: 'blockedBy')]
    #[ORM\JoinTable(name: 'user_blocks')]
    private Collection $blockedUsers;

    #[ORM\ManyToMany(targetEntity: self::class, mappedBy: 'blockedUsers')]
    private Collection $blockedBy;

    #[ORM\OneToMany(targetEntity: Post::class, mappedBy: 'author', orphanRemoval: true)]
    private Collection $posts;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->following = new ArrayCollection();
        $this->followers = new ArrayCollection();
        $this->pendingFollowing = new ArrayCollection();
        $this->pendingFollowers = new ArrayCollection();
        $this->blockedUsers = new ArrayCollection();
        $this->blockedBy = new ArrayCollection();
        $this->posts = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getEmail(): ?string
    {
        return $this->email;
    }

    public function setEmail(string $email): static
    {
        $this->email = $email;
        return $this;
    }

    public function getDisplayName(): ?string
    {
        return $this->displayName;
    }

    public function setDisplayName(string $displayName): static
    {
        $this->displayName = $displayName;
        return $this;
    }

    public function getUserIdentifier(): string
    {
        return (string) $this->email;
    }

    public function getRoles(): array
    {
        $roles = $this->roles;
        $roles[] = 'ROLE_USER';
        return array_unique($roles);
    }

    public function setRoles(array $roles): static
    {
        $this->roles = $roles;
        return $this;
    }

    public function getPassword(): ?string
    {
        return $this->password;
    }

    public function setPassword(string $password): static
    {
        $this->password = $password;
        return $this;
    }

    public function eraseCredentials(): void
    {
    }

    public function isVerified(): bool
    {
        return $this->isVerified;
    }

    public function setIsVerified(bool $isVerified): static
    {
        $this->isVerified = $isVerified;
        return $this;
    }

    public function isBanned(): bool
    {
        return $this->isBanned;
    }

    public function setIsBanned(bool $isBanned): static
    {
        $this->isBanned = $isBanned;
        return $this;
    }

    public function isReadOnly(): bool
    {
        return $this->isReadOnly;
    }

    public function setIsReadOnly(bool $isReadOnly): static
    {
        $this->isReadOnly = $isReadOnly;
        return $this;
    }

    public function isFollowersOnlyReplies(): bool
    {
        return $this->followersOnlyReplies;
    }

    public function setFollowersOnlyReplies(bool $followersOnlyReplies): static
    {
        $this->followersOnlyReplies = $followersOnlyReplies;
        return $this;
    }

    public function isPrivate(): bool
    {
        return $this->isPrivate;
    }

    public function setIsPrivate(bool $isPrivate): static
    {
        $this->isPrivate = $isPrivate;
        return $this;
    }

    public function getBio(): ?string
    {
        return $this->bio;
    }

    public function setBio(?string $bio): static
    {
        $this->bio = $bio;
        return $this;
    }

    public function getAvatar(): ?string
    {
        return $this->avatar;
    }

    public function setAvatar(?string $avatar): static
    {
        $this->avatar = $avatar;
        return $this;
    }

    public function getBanner(): ?string
    {
        return $this->banner;
    }

    public function setBanner(?string $banner): static
    {
        $this->banner = $banner;
        return $this;
    }

    public function getLocation(): ?string
    {
        return $this->location;
    }

    public function setLocation(?string $location): static
    {
        $this->location = $location;
        return $this;
    }

    public function getWebsite(): ?string
    {
        return $this->website;
    }

    public function setWebsite(?string $website): static
    {
        $this->website = $website;
        return $this;
    }

    public function getCreatedAt(): ?\DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function setCreatedAt(\DateTimeImmutable $createdAt): static
    {
        $this->createdAt = $createdAt;
        return $this;
    }

    public function getFollowing(): Collection
    {
        return $this->following;
    }

    public function addFollowing(self $user): static
    {
        if (!$this->following->contains($user)) {
            $this->following->add($user);
        }
        return $this;
    }

    public function removeFollowing(self $user): static
    {
        $this->following->removeElement($user);
        return $this;
    }

    public function getFollowers(): Collection
    {
        return $this->followers;
    }

    public function getPendingFollowing(): Collection
    {
        return $this->pendingFollowing;
    }

    public function addPendingFollowing(self $user): static
    {
        if (!$this->pendingFollowing->contains($user)) {
            $this->pendingFollowing->add($user);
        }
        return $this;
    }

    public function removePendingFollowing(self $user): static
    {
        $this->pendingFollowing->removeElement($user);
        return $this;
    }

    public function getPendingFollowers(): Collection
    {
        return $this->pendingFollowers;
    }

    public function addPendingFollower(self $user): static
    {
        if (!$this->pendingFollowers->contains($user)) {
            $this->pendingFollowers->add($user);
            $user->addPendingFollowing($this);
        }
        return $this;
    }

    public function removePendingFollower(self $user): static
    {
        if ($this->pendingFollowers->removeElement($user)) {
            $user->removePendingFollowing($this);
        }
        return $this;
    }

    public function getBlockedUsers(): Collection
    {
        return $this->blockedUsers;
    }

    public function addBlockedUser(self $user): static
    {
        if (!$this->blockedUsers->contains($user)) {
            $this->blockedUsers->add($user);
        }
        return $this;
    }

    public function removeBlockedUser(self $user): static
    {
        $this->blockedUsers->removeElement($user);
        return $this;
    }

    public function getBlockedBy(): Collection
    {
        return $this->blockedBy;
    }

    public function getPosts(): Collection
    {
        return $this->posts;
    }

    public function addPost(Post $post): static
    {
        if (!$this->posts->contains($post)) {
            $this->posts->add($post);
            $post->setAuthor($this);
        }
        return $this;
    }

    public function removePost(Post $post): static
    {
        if ($this->posts->removeElement($post)) {
            if ($post->getAuthor() === $this) {
                $post->setAuthor(null);
            }
        }
        return $this;
    }
}
