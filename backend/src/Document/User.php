<?php

declare(strict_types=1);

namespace App\Document;

use App\Repository\UserRepository;
use Doctrine\ODM\MongoDB\Mapping\Attribute as ODM;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;

#[ODM\Document(collection: 'users', repositoryClass: UserRepository::class)]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    public const string ROLE_USER = 'ROLE_USER';
    public const string ROLE_ADMIN = 'ROLE_ADMIN';

    #[ODM\Id]
    private ?string $id = null;

    #[ODM\Field(type: 'string')]
    private string $name;

    /** Always stored normalized (trimmed + lowercase), see normalizeEmail(). */
    #[ODM\Field(type: 'string')]
    #[ODM\UniqueIndex]
    private string $email;

    /** The hashed password, never the plain one. */
    #[ODM\Field(type: 'string')]
    private string $password = '';

    /** @var list<string> */
    #[ODM\Field(type: 'collection')]
    private array $roles = [];

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $createdAt;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $updatedAt;

    public function __construct(string $name, string $email, \DateTimeImmutable $now)
    {
        $this->name = trim($name);
        $this->email = self::normalizeEmail($email);
        $this->createdAt = $now;
        $this->updatedAt = $now;
    }

    /**
     * Emails are compared case-insensitively everywhere (registration, login,
     * profile update), so they are normalized once, the same way, here.
     */
    public static function normalizeEmail(string $email): string
    {
        return mb_strtolower(trim($email));
    }

    public function getId(): ?string
    {
        return $this->id;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function getEmail(): string
    {
        return $this->email;
    }

    public function rename(string $name, \DateTimeImmutable $now): void
    {
        $name = trim($name);
        if ($name === $this->name) {
            return;
        }

        $this->name = $name;
        $this->updatedAt = $now;
    }

    /**
     * The caller checks that no other account uses this email (the unique
     * index is the last line of defence).
     */
    public function changeEmail(string $email, \DateTimeImmutable $now): void
    {
        $email = self::normalizeEmail($email);
        if ($email === $this->email) {
            return;
        }

        $this->email = $email;
        $this->updatedAt = $now;
    }

    public function getPassword(): string
    {
        return $this->password;
    }

    public function setPassword(string $hashedPassword, \DateTimeImmutable $now): void
    {
        $this->password = $hashedPassword;
        $this->updatedAt = $now;
    }

    /**
     * The identifier used by the security layer (and written in the JWT) is
     * the immutable document id, not the email: changing one's email must not
     * invalidate the tokens already issued.
     */
    public function getUserIdentifier(): string
    {
        if (null === $this->id || '' === $this->id) {
            throw new \LogicException('A user must be persisted before it can be authenticated.');
        }

        return $this->id;
    }

    /**
     * @return list<string>
     */
    public function getRoles(): array
    {
        return array_values(array_unique([...$this->roles, self::ROLE_USER]));
    }

    public function isAdmin(): bool
    {
        return \in_array(self::ROLE_ADMIN, $this->roles, true);
    }

    public function promoteToAdmin(\DateTimeImmutable $now): void
    {
        if ($this->isAdmin()) {
            return;
        }

        $this->roles[] = self::ROLE_ADMIN;
        $this->updatedAt = $now;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    #[\Deprecated]
    public function eraseCredentials(): void
    {
        // Nothing to erase: the plain password is never stored on the user.
    }
}
