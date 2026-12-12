<?php

declare(strict_types=1);

namespace App\Repository;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Dto\Request\AdminSessionListQuery;
use App\Dto\Request\SessionListQuery;
use App\Enum\Language;
use App\Model\SessionSchedule;
use Doctrine\Bundle\MongoDBBundle\ManagerRegistry;
use Doctrine\Bundle\MongoDBBundle\Repository\ServiceDocumentRepository;
use Doctrine\ODM\MongoDB\Query\Builder;
use MongoDB\BSON\ObjectId;
use MongoDB\DeleteResult;
use MongoDB\Driver\Session;
use MongoDB\UpdateResult;

/**
 * @extends ServiceDocumentRepository<TestSession>
 */
class TestSessionRepository extends ServiceDocumentRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, TestSession::class);
    }

    /**
     * The sessions that haven't started yet and match the filters, for the
     * requested page, with the total number of matches.
     *
     * They are sorted on the date and time people read (local to each test
     * centre): 09:00 in Madrid comes before 10:00 in Dubai, even though
     * Dubai's session starts earlier in UTC.
     *
     * @return array{list<TestSession>, int}
     */
    public function findUpcomingPage(SessionListQuery $query, \DateTimeImmutable $now): array
    {
        $upcoming = function () use ($query, $now): Builder {
            $builder = $this->filtered($query)->field('startsAt')->gt($now);

            if ($query->available) {
                $builder->addAnd(['$expr' => ['$lt' => ['$reservedCount', '$capacity']]]);
            }

            return $builder;
        };

        return $this->page($upcoming, 'asc', $query->offset(), $query->limit);
    }

    /**
     * The sessions that have started and match the filters, latest first.
     *
     * @return array{list<TestSession>, int}
     */
    public function findPastPage(AdminSessionListQuery $query, \DateTimeImmutable $now): array
    {
        return $this->page(fn (): Builder => $this->filtered($query)->field('startsAt')->lte($now), 'desc', $query->offset(), $query->limit);
    }

    public function save(TestSession $session): void
    {
        $this->getDocumentManager()->persist($session);
        $this->getDocumentManager()->flush();
    }

    /**
     * Replaces the details of a session in one atomic update, unless it has
     * started or already has more reservations than the new capacity.
     *
     * Checking the reservations in the update itself, rather than reading
     * the session first, means a booking made at the same moment can't end up
     * beyond the new capacity.
     *
     * @return TestSession|null the updated session, or null when it doesn't exist, has started or has too many reservations
     */
    public function updateUpcoming(string $id, Language $language, SessionSchedule $schedule, string $location, int $capacity, \DateTimeImmutable $now): ?TestSession
    {
        /** @var TestSession|null */
        return $this->createQueryBuilder()
            ->findAndUpdate()
            ->returnNew()
            // A copy already loaded in this request gets the new values too
            ->refresh()
            ->field('id')->equals($id)
            ->field('startsAt')->gt($now)
            ->field('reservedCount')->lte($capacity)
            ->field('language')->set($language->value)
            ->field('date')->set($schedule->date)
            ->field('time')->set($schedule->time)
            ->field('timezone')->set($schedule->timezone)
            ->field('startsAt')->set($schedule->startsAt)
            ->field('location')->set(trim($location))
            ->field('capacity')->set($capacity)
            ->field('updatedAt')->set($now)
            ->getQuery()
            ->execute();
    }

    /**
     * Deletes a session in one atomic operation, only if nobody booked it.
     *
     * @return bool false when the session doesn't exist or has reservations
     */
    public function deleteUnbooked(string $id): bool
    {
        $result = $this->createQueryBuilder()
            ->remove()
            ->field('id')->equals($id)
            ->field('reservedCount')->equals(0)
            ->getQuery()
            ->execute();

        return $result instanceof DeleteResult && $result->getDeletedCount() > 0;
    }

    /**
     * Takes one seat within the transaction, if the session hasn't started
     * and still has one.
     *
     * The check and the increment are a single update: when several people go
     * for the last seat at once, only one of them gets it, the others find the
     * session full.
     *
     * The session loaded in memory keeps its old count: the transaction may
     * still be rolled back. Refresh it once the transaction is committed.
     *
     * @return bool false when the session doesn't exist, has started or is full
     */
    public function claimSeat(string $id, \DateTimeImmutable $now, Session $transaction): bool
    {
        $result = $this->createQueryBuilder()
            ->updateOne()
            ->field('id')->equals($id)
            ->field('startsAt')->gt($now)
            ->addAnd(['$expr' => ['$lt' => ['$reservedCount', '$capacity']]])
            ->field('reservedCount')->inc(1)
            ->getQuery(['session' => $transaction])
            ->execute();

        return $result instanceof UpdateResult && 1 === $result->getModifiedCount();
    }

    /**
     * Gives one seat back within the transaction. Like claimSeat(), it leaves
     * the session loaded in memory as it was.
     */
    public function releaseSeat(string $id, Session $transaction): void
    {
        $this->createQueryBuilder()
            ->updateOne()
            ->field('id')->equals($id)
            ->field('reservedCount')->gt(0)
            ->field('reservedCount')->inc(-1)
            ->getQuery(['session' => $transaction])
            ->execute();
    }

    /**
     * Sets the booked seat count of every session to its number of
     * reservations, and returns how many counts were wrong.
     *
     * The demo data uses it after writing its reservations directly. It also
     * repairs counts that went wrong before bookings and cancellations were
     * transactions, or after a manual change to the database. Run it while
     * the app is idle: a booking made at the same time may be counted wrong.
     */
    public function recountReservedSeats(): int
    {
        $documentManager = $this->getDocumentManager();

        $reserved = [];
        $groups = $documentManager->getDocumentCollection(Reservation::class)->aggregate([
            ['$group' => ['_id' => '$session_id', 'count' => ['$sum' => 1]]],
        ]);
        /** @var array{_id: ObjectId, count: int} $group */
        foreach ($groups as $group) {
            $reserved[(string) $group['_id']] = $group['count'];
        }

        $sessions = $documentManager->getDocumentCollection(TestSession::class);
        $fixed = 0;
        /** @var array{_id: ObjectId, reservedCount: int} $session */
        foreach ($sessions->find([], ['projection' => ['reservedCount' => 1]]) as $session) {
            $count = $reserved[(string) $session['_id']] ?? 0;
            if ($count !== $session['reservedCount']) {
                $sessions->updateOne(['_id' => $session['_id']], ['$set' => ['reservedCount' => $count]]);
                ++$fixed;
            }
        }

        return $fixed;
    }

    /**
     * A query for the sessions in the language and the date range asked for.
     */
    private function filtered(SessionListQuery|AdminSessionListQuery $query): Builder
    {
        $builder = $this->createQueryBuilder();

        if (null !== $language = $query->selectedLanguage()) {
            $builder->field('language')->equals($language->value);
        }
        // Local dates, so "from 15 January" means the 15th at the test centre, whatever its timezone
        if (null !== $query->from) {
            $builder->field('date')->gte($query->from);
        }
        if (null !== $query->to) {
            $builder->field('date')->lte($query->to);
        }

        return $builder;
    }

    /**
     * @param callable(): Builder $filter returns a new builder with the filter of the list
     * @param 'asc'|'desc'        $order
     *
     * @return array{list<TestSession>, int}
     */
    private function page(callable $filter, string $order, int $offset, int $limit): array
    {
        $total = $filter()->count()->getQuery()->execute();
        \assert(\is_int($total));

        /** @var array<TestSession> $sessions */
        $sessions = $filter()
            // The id makes the order stable between sessions starting at the same time
            ->sort(['date' => $order, 'time' => $order, 'startsAt' => $order, 'id' => $order])
            ->skip($offset)
            ->limit($limit)
            ->getQuery()
            ->toArray();

        return [array_values($sessions), $total];
    }
}
