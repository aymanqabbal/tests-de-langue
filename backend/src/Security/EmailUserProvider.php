<?php

declare(strict_types=1);

namespace App\Security;

use App\Document\User;
use App\Repository\UserRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\PasswordUpgraderInterface;

/**
 * Loads users by email, used by the login endpoint. The email is normalized
 * the same way as on registration, so "John@Example.com " can log in.
 */
final class EmailUserProvider extends AbstractUserProvider implements PasswordUpgraderInterface
{
    public function __construct(
        UserRepository $users,
        private readonly ClockInterface $clock,
    ) {
        parent::__construct($users);
    }

    public function loadUserByIdentifier(string $identifier): User
    {
        return $this->users->findOneByEmail($identifier) ?? throw $this->userNotFound($identifier);
    }

    /**
     * Re-hashes the password on login when the hashing algorithm or its cost changed.
     */
    public function upgradePassword(PasswordAuthenticatedUserInterface $user, string $newHashedPassword): void
    {
        if (!$user instanceof User) {
            throw new UnsupportedUserException(\sprintf('Instances of "%s" are not supported.', $user::class));
        }

        $user->setPassword($newHashedPassword, $this->clock->now());
        $this->users->save($user);
    }
}
