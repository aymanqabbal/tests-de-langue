<?php

declare(strict_types=1);

namespace App\Dto\Response;

use App\Document\User;

/**
 * Public representation of a user (never exposes the password hash).
 */
final readonly class UserResponse
{
    /**
     * @param list<string> $roles
     */
    public function __construct(
        public string $id,
        public string $name,
        public string $email,
        public array $roles,
        public string $createdAt,
    ) {
    }

    public static function fromUser(User $user): self
    {
        return new self(
            $user->getUserIdentifier(),
            $user->getName(),
            $user->getEmail(),
            $user->getRoles(),
            $user->getCreatedAt()->format(\DateTimeInterface::ATOM),
        );
    }
}
