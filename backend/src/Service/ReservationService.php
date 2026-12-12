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
use App\Exception\TooBusyException;
use App\Repository\MongoErrors;
use App\Repository\MongoTransaction;
use App\Repository\ReservationRepository;
use App\Repository\TestSessionRepository;
use MongoDB\Driver\Exception\ServerException;
use MongoDB\Driver\Session;
use Psr\Clock\ClockInterface;

final class ReservationService
{
    public function __construct(
        private readonly ReservationRepository $reservations,
        private readonly TestSessionRepository $sessions,
        private readonly MongoTransaction $transaction,
        private readonly ClockInterface $clock,
    ) {
    }

    /**
     * Books a seat. Taking the seat and writing the reservation are one
     * transaction: the seat count of a session always matches its
     * reservations, even when a request fails halfway.
     *
     * @throws SessionNotFoundException
     * @throws SessionStartedException
     * @throws SessionFullException
     * @throws AlreadyReservedException
     * @throws TooBusyException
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

        $reservation = new Reservation($user, $session, $now);
        try {
            $reservationId = $this->transaction->run(function (Session $transaction) use ($reservation, $sessionId, $now): string {
                // The seat last: every booking of this session updates its
                // document, so this transaction holds it as briefly as possible
                $id = $this->reservations->insert($reservation, $transaction);
                if (!$this->sessions->claimSeat($sessionId, $now, $transaction)) {
                    throw new SessionFullException();
                }

                return $id;
            });
        } catch (ServerException $exception) {
            // A duplicate means the same user booked this session twice at the
            // same moment: the transaction was rolled back, seat included
            throw MongoErrors::isDuplicateKey($exception) ? new AlreadyReservedException($exception) : $exception;
        }

        // With the seat count the transaction saved
        $this->sessions->getDocumentManager()->refresh($session);

        return $this->reservations->find($reservationId) ?? throw new \LogicException('The reservation just saved was not found.');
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
     * @throws TooBusyException
     */
    public function cancel(Reservation $reservation): void
    {
        if (!$this->canCancel($reservation)) {
            throw new SessionStartedException();
        }

        $sessionId = (string) $reservation->getSession()->getId();

        // One transaction, like the booking. Only the request that actually
        // deletes the reservation frees its seat.
        $this->transaction->run(function (Session $transaction) use ($reservation, $sessionId): void {
            if (!$this->reservations->delete($reservation, $transaction)) {
                throw new ReservationNotFoundException();
            }
            $this->sessions->releaseSeat($sessionId, $transaction);
        });
        $this->reservations->getDocumentManager()->detach($reservation);
    }
}
