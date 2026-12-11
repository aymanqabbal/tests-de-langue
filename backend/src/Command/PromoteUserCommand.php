<?php

declare(strict_types=1);

namespace App\Command;

use App\Repository\UserRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Registration always creates regular users: this command is the only way to
 * grant the admin role.
 */
#[AsCommand(name: 'app:user:promote', description: 'Grant the admin role to an existing user')]
final class PromoteUserCommand
{
    public function __construct(
        private readonly UserRepository $users,
        private readonly ClockInterface $clock,
    ) {
    }

    public function __invoke(SymfonyStyle $io, #[Argument(description: 'Email of the user to promote')] string $email): int
    {
        $user = $this->users->findOneByEmail($email);
        if (null === $user) {
            $io->error(\sprintf('No user found with the email "%s".', $email));

            return Command::FAILURE;
        }

        if ($user->isAdmin()) {
            $io->note(\sprintf('%s is already an administrator.', $user->getEmail()));

            return Command::SUCCESS;
        }

        $user->promoteToAdmin($this->clock->now());
        $this->users->save($user);

        $io->success(\sprintf('%s is now an administrator.', $user->getEmail()));

        return Command::SUCCESS;
    }
}
