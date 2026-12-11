<?php

declare(strict_types=1);

namespace App\Service;

use App\Document\TestSession;
use App\Dto\Request\SessionListQuery;
use App\Exception\SessionNotFoundException;
use App\Repository\TestSessionRepository;
use Psr\Clock\ClockInterface;

final class TestSessionService
{
    public function __construct(
        private readonly TestSessionRepository $sessions,
        private readonly ClockInterface $clock,
    ) {
    }

    /**
     * @return array{list<TestSession>, int} the sessions of the page and the total number of matches
     */
    public function listUpcoming(SessionListQuery $query): array
    {
        return $this->sessions->findUpcomingPage($query, $this->clock->now());
    }

    /**
     * @throws SessionNotFoundException
     */
    public function get(string $id): TestSession
    {
        return $this->sessions->find($id) ?? throw new SessionNotFoundException();
    }
}
