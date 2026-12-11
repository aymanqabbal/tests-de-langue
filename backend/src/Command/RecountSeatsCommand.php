<?php

declare(strict_types=1);

namespace App\Command;

use App\Repository\TestSessionRepository;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Repairs the booked seat counts from the reservations (see
 * TestSessionRepository::recountReservedSeats()).
 */
#[AsCommand(name: 'app:sessions:recount', description: 'Rebuild the booked seat count of every session from its reservations')]
final class RecountSeatsCommand
{
    public function __construct(private readonly TestSessionRepository $sessions)
    {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $fixed = $this->sessions->recountReservedSeats();

        if (0 === $fixed) {
            $io->success('Every seat count was already right.');
        } else {
            $io->success(\sprintf('%d seat count(s) corrected.', $fixed));
        }

        return Command::SUCCESS;
    }
}
