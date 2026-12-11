<?php

declare(strict_types=1);

namespace App\Repository;

use App\Document\TestSession;
use App\Dto\Request\SessionListQuery;
use Doctrine\Bundle\MongoDBBundle\ManagerRegistry;
use Doctrine\Bundle\MongoDBBundle\Repository\ServiceDocumentRepository;
use Doctrine\ODM\MongoDB\Query\Builder;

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
        $total = $this->upcoming($query, $now)->count()->getQuery()->execute();

        /** @var list<TestSession> $sessions */
        $sessions = $this->upcoming($query, $now)
            // The id makes the order stable between sessions starting at the same time
            ->sort(['date' => 'asc', 'time' => 'asc', 'startsAt' => 'asc', 'id' => 'asc'])
            ->skip($query->offset())
            ->limit($query->limit)
            ->getQuery()
            ->toArray();

        return [array_values($sessions), (int) $total];
    }

    private function upcoming(SessionListQuery $query, \DateTimeImmutable $now): Builder
    {
        $builder = $this->createQueryBuilder()->field('startsAt')->gt($now);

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
        if ($query->available) {
            $builder->addAnd(['$expr' => ['$lt' => ['$reservedCount', '$capacity']]]);
        }

        return $builder;
    }
}
