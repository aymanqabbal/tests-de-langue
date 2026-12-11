<?php

declare(strict_types=1);

namespace App\Dto\Response;

use App\Document\Reservation;

final readonly class ReservationResponse
{
    public function __construct(
        public string $id,
        public string $reservedAt,
        public bool $canCancel,
        public TestSessionResponse $session,
    ) {
    }

    public static function fromReservation(Reservation $reservation, bool $canCancel): self
    {
        return new self(
            (string) $reservation->getId(),
            $reservation->getReservedAt()->format(\DateTimeInterface::ATOM),
            $canCancel,
            TestSessionResponse::fromSession($reservation->getSession(), $reservation->getId()),
        );
    }
}
