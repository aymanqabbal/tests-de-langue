<?php

declare(strict_types=1);

namespace App\Repository;

use App\Exception\TooBusyException;
use Doctrine\ODM\MongoDB\DocumentManager;
use MongoDB\Driver\Exception\RuntimeException;
use MongoDB\Driver\Exception\ServerException;
use MongoDB\Driver\Server;
use MongoDB\Driver\Session;

/**
 * Runs several writes as one MongoDB transaction: either all of them are
 * saved, or none is.
 *
 * When two transactions write the same document at once, MongoDB aborts one
 * of them, which is run again from the start after a short random pause. So
 * the work must write through the session it is given only, and be safe to
 * run again. MongoDB\with_transaction() does the same, but keeps retrying for
 * two minutes: a request gives up much sooner, with a "try again" error.
 *
 * Transactions need a replica set: docker-compose.yml runs MongoDB as one.
 */
final class MongoTransaction
{
    /** How long to keep retrying a transaction that conflicts with others */
    private const int TIME_LIMIT_MS = 5_000;
    private const float FIRST_PAUSE_MS = 5.0;
    private const float LONGEST_PAUSE_MS = 200.0;

    public function __construct(private readonly DocumentManager $documentManager)
    {
    }

    /**
     * False when MongoDB runs standalone, without a replica set.
     */
    public function areSupported(): bool
    {
        return Server::TYPE_STANDALONE !== $this->documentManager->getClient()->getManager()->selectServer()->getType();
    }

    /**
     * @template T
     *
     * @param callable(Session): T $work
     *
     * @return T what the work returned in the attempt that was committed
     *
     * @throws TooBusyException when other transactions kept conflicting with this one
     * @throws ServerException  when a write is refused, by a unique index for instance
     */
    public function run(callable $work): mixed
    {
        if (!$this->areSupported()) {
            throw new \LogicException('MongoDB runs standalone, but transactions need a replica set: start it as in docker-compose.yml.');
        }

        $session = $this->documentManager->getClient()->startSession();
        $giveUpAt = hrtime(true) + self::TIME_LIMIT_MS * 1_000_000;

        try {
            for ($attempt = 1;; ++$attempt) {
                $session->startTransaction();
                try {
                    $result = $work($session);
                    $this->commit($session, $giveUpAt);

                    return $result;
                } catch (\Throwable $exception) {
                    if ($session->isInTransaction()) {
                        $session->abortTransaction();
                    }
                    if (!$exception instanceof RuntimeException || !$exception->hasErrorLabel('TransientTransactionError')) {
                        throw $exception;
                    }

                    $this->pauseBeforeRetrying($attempt, $giveUpAt, $exception);
                }
            }
        } finally {
            $session->endSession();
        }
    }

    /**
     * A commit whose outcome is unknown (connection lost) is sent again,
     * until the time limit: the outcome stays unknown after that.
     */
    private function commit(Session $session, int|float $giveUpAt): void
    {
        for ($attempt = 1;; ++$attempt) {
            try {
                $session->commitTransaction();

                return;
            } catch (RuntimeException $exception) {
                // 50: the commit timed out on the server, sending it again won't help
                $unknown = 50 !== $exception->getCode() && $exception->hasErrorLabel('UnknownTransactionCommitResult');
                $pauseMs = $this->pauseMs($attempt);
                if (!$unknown || hrtime(true) + $pauseMs * 1_000_000 >= $giveUpAt) {
                    throw $exception;
                }

                usleep($pauseMs * 1_000);
            }
        }
    }

    /**
     * Waits before running the transaction again.
     *
     * @throws TooBusyException when the pause would go past the time limit
     */
    private function pauseBeforeRetrying(int $attempt, int|float $giveUpAt, RuntimeException $conflict): void
    {
        $pauseMs = $this->pauseMs($attempt);
        if (hrtime(true) + $pauseMs * 1_000_000 >= $giveUpAt) {
            throw new TooBusyException($conflict);
        }

        usleep($pauseMs * 1_000);
    }

    /**
     * A random pause, longer after each attempt, so that the requests that
     * conflicted don't all try again at the same moment.
     */
    private function pauseMs(int $attempt): int
    {
        return random_int(0, (int) min(self::FIRST_PAUSE_MS * 1.5 ** $attempt, self::LONGEST_PAUSE_MS));
    }
}
