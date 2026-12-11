<?php

declare(strict_types=1);

namespace App\Dto\Response;

use App\Document\TestSession;

/**
 * Public representation of a test session. "date" and "time" are local to
 * the test centre ("timezone"), "startsAt" is the same moment in UTC.
 */
final readonly class TestSessionResponse
{
    public function __construct(
        public string $id,
        public string $language,
        public string $date,
        public string $time,
        public string $timezone,
        public string $startsAt,
        public string $location,
        public int $capacity,
        public int $seatsLeft,
        public bool $isFull,
        public bool $bookedByMe,
        public ?string $myReservationId,
    ) {
    }

    /**
     * @param string|null $myReservationId the current user's reservation for this session, if any
     */
    public static function fromSession(TestSession $session, ?string $myReservationId = null): self
    {
        return new self(
            (string) $session->getId(),
            $session->getLanguage()->value,
            $session->getDate(),
            $session->getTime(),
            $session->getTimezone(),
            $session->getStartsAt()->format(\DateTimeInterface::ATOM),
            $session->getLocation(),
            $session->getCapacity(),
            $session->getSeatsLeft(),
            $session->isFull(),
            null !== $myReservationId,
            $myReservationId,
        );
    }
}
