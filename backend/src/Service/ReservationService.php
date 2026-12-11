<?php

declare(strict_types=1);

namespace App\Service;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Document\User;
use App\Exception\AlreadyReservedException;
use App\Exception\ReservationNotFoundException;
use App\Exception\SessionFullException;
use App\Exception\SessionNotFoundException;
use App\Exception\SessionStartedException;
use App\Repository\MongoErrors;
use App\Repository\ReservationRepository;
use App\Repository\TestSessionRepository;
use Psr\Clock\ClockInterface;

final class ReservationService
{
    public function __construct(
        private readonly ReservationRepository $reservations,
        private readonly TestSessionRepository $sessions,
        private readonly ClockInterface $clock,
    ) {
    }

    /**
     * Books a seat. The seat is taken before the reservation is written: if
     * the process died in between, a seat would be lost, but a session could
     * never end up with more reservations than seats.
     *
     * @throws SessionNotFoundException
     * @throws SessionStartedException
     * @throws SessionFullException
     * @throws AlreadyReservedException
     */
    public function reserve(User $user, string $sessionId): Reservation
    {
        $now = $this->clock->now();
        $session = $this->sessions->find($sessionId) ?? throw new SessionNotFoundException();

        if ($session->hasStarted($now)) {
            throw new SessionStartedException();
        }
        // Checked first, so that someone who holds a seat in a full session is told so
        if ($this->reservations->isBooked($user, $session)) {
            throw new AlreadyReservedException();
        }
        if (!$this->sessions->claimSeat($sessionId, $now)) {
            throw new SessionFullException();
        }

        $reservation = new Reservation($user, $session, $now);
        try {
            $this->reservations->save($reservation);
        } catch (\Throwable $exception) {
            $this->reservations->getDocumentManager()->detach($reservation);
            $this->sessions->releaseSeat($sessionId);

            // A duplicate means the same user booked this session twice at the same moment
            throw MongoErrors::isDuplicateKey($exception) ? new AlreadyReservedException($exception) : $exception;
        }

        return $reservation;
    }

    /**
     * @return list<Reservation>
     */
    public function listFor(User $user): array
    {
        return $this->reservations->findForUser($user);
    }

    /**
     * @return list<Reservation>
     */
    public function listForSession(TestSession $session): array
    {
        return $this->reservations->findForSession($session);
    }

    /**
     * @param list<TestSession> $sessions
     *
     * @return array<string, string> the user's reservation ids, indexed by session id
     */
    public function idsBySession(User $user, array $sessions): array
    {
        return $this->reservations->idsBySession($user, $sessions);
    }

    /**
     * @throws ReservationNotFoundException
     */
    public function get(string $id): Reservation
    {
        return $this->reservations->find($id) ?? throw new ReservationNotFoundException();
    }

    public function canCancel(Reservation $reservation): bool
    {
        return !$reservation->getSession()->hasStarted($this->clock->now());
    }

    /**
     * @throws SessionStartedException
     * @throws ReservationNotFoundException
     */
    public function cancel(Reservation $reservation): void
    {
        if (!$this->canCancel($reservation)) {
            throw new SessionStartedException();
        }

        $sessionId = (string) $reservation->getSession()->getId();

        // Only the request that actually deletes the reservation frees its seat
        if (!$this->reservations->delete($reservation)) {
            throw new ReservationNotFoundException();
        }
        $this->sessions->releaseSeat($sessionId);
    }
}
