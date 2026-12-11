<?php

declare(strict_types=1);

namespace App\Dto\Response;

use App\Document\Reservation;

/**
 * A reservation as an admin sees it: who holds the seat.
 */
final readonly class SessionReservationResponse
{
    /**
     * @param array{name: string, email: string} $user
     */
    public function __construct(
        public string $id,
        public string $reservedAt,
        public array $user,
    ) {
    }

    public static function fromReservation(Reservation $reservation): self
    {
        $user = $reservation->getUser();

        return new self(
            (string) $reservation->getId(),
            $reservation->getReservedAt()->format(\DateTimeInterface::ATOM),
            ['name' => $user->getName(), 'email' => $user->getEmail()],
        );
    }
}
