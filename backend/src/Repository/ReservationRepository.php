<?php

declare(strict_types=1);

namespace App\Repository;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Document\User;
use Doctrine\Bundle\MongoDBBundle\ManagerRegistry;
use Doctrine\Bundle\MongoDBBundle\Repository\ServiceDocumentRepository;
use MongoDB\BSON\ObjectId;
use MongoDB\DeleteResult;
use MongoDB\Driver\Session;

/**
 * @extends ServiceDocumentRepository<Reservation>
 */
class ReservationRepository extends ServiceDocumentRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Reservation::class);
    }

    public function isBooked(User $user, TestSession $session): bool
    {
        return [] !== $this->idsBySession($user, [$session]);
    }

    /**
     * The user's reservations among the given sessions, in a single query.
     *
     * @param list<TestSession> $sessions
     *
     * @return array<string, string> reservation ids, indexed by session id
     */
    public function idsBySession(User $user, array $sessions): array
    {
        if ([] === $sessions) {
            return [];
        }

        /** @var iterable<Reservation> $reservations */
        $reservations = $this->createQueryBuilder()
            ->field('user')->equals($user->getId())
            ->field('session')->in(array_map(static fn (TestSession $session): ?string => $session->getId(), $sessions))
            ->getQuery()
            ->execute();

        $ids = [];
        foreach ($reservations as $reservation) {
            $ids[(string) $reservation->getSession()->getId()] = (string) $reservation->getId();
        }

        return $ids;
    }

    /**
     * All the user's reservations, the earliest session first. The sessions
     * are loaded together, not one query per reservation.
     *
     * @return list<Reservation>
     */
    public function findForUser(User $user): array
    {
        /** @var list<Reservation> $reservations */
        $reservations = array_values($this->createQueryBuilder()
            ->field('user')->equals($user->getId())
            ->field('session')->prime(true)
            ->getQuery()
            ->toArray());

        usort($reservations, static fn (Reservation $a, Reservation $b): int => $a->getSession()->getStartsAt() <=> $b->getSession()->getStartsAt());

        return $reservations;
    }

    /**
     * All the reservations of a session, in booking order. The users are
     * loaded together, not one query per reservation.
     *
     * @return list<Reservation>
     */
    public function findForSession(TestSession $session): array
    {
        /** @var list<Reservation> $reservations */
        $reservations = array_values($this->createQueryBuilder()
            ->field('session')->equals($session->getId())
            ->field('user')->prime(true)
            ->sort(['reservedAt' => 'asc', 'id' => 'asc'])
            ->getQuery()
            ->toArray());

        return $reservations;
    }

    /**
     * Writes the reservation within the transaction and returns the id it got.
     *
     * An insert query rather than persist() and flush(): the document manager
     * can't write within a transaction it didn't start. The fields come from
     * the mapping, so the document is the one flush() would write.
     */
    public function insert(Reservation $reservation, Session $transaction): string
    {
        $metadata = $this->getClassMetadata();
        if ([] !== $metadata->lifecycleCallbacks) {
            throw new \LogicException('Reservation has lifecycle callbacks, which only flush() runs: insert() would skip them.');
        }

        $id = new ObjectId();
        $insert = $this->createQueryBuilder()->insert();
        foreach ($metadata->getFieldNames() as $field) {
            $value = $metadata->isIdentifier($field) ? $id : $metadata->getFieldValue($reservation, $field);
            if (null !== $value || $metadata->isNullable($field)) {
                $insert->field($field)->set($value);
            }
        }
        $insert->getQuery(['session' => $transaction])->execute();

        return (string) $id;
    }

    /**
     * Deletes the reservation within the transaction.
     *
     * @return bool false when it was already deleted, by a request made at the same moment for instance
     */
    public function delete(Reservation $reservation, Session $transaction): bool
    {
        $result = $this->createQueryBuilder()
            ->remove()
            ->field('id')->equals($reservation->getId())
            ->getQuery(['session' => $transaction])
            ->execute();

        return $result instanceof DeleteResult && $result->getDeletedCount() > 0;
    }
}
