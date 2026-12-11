<?php

declare(strict_types=1);

namespace App\Service;

use App\Document\TestSession;
use App\Dto\Request\AdminSessionListQuery;
use App\Dto\Request\SessionListQuery;
use App\Dto\Request\TestSessionInput;
use App\Exception\CapacityBelowReservationsException;
use App\Exception\SessionHasReservationsException;
use App\Exception\SessionNotFoundException;
use App\Exception\SessionStartedException;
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
     * @return array{list<TestSession>, int} the sessions of the page and the total number of matches
     */
    public function listForAdmin(AdminSessionListQuery $query): array
    {
        if (AdminSessionListQuery::PAST === $query->period) {
            return $this->sessions->findPastPage($query, $this->clock->now());
        }

        $upcoming = new SessionListQuery();
        $upcoming->page = $query->page;
        $upcoming->limit = $query->limit;
        $upcoming->language = $query->language;
        $upcoming->from = $query->from;
        $upcoming->to = $query->to;

        return $this->listUpcoming($upcoming);
    }

    /**
     * @throws SessionNotFoundException
     */
    public function get(string $id): TestSession
    {
        return $this->sessions->find($id) ?? throw new SessionNotFoundException();
    }

    public function create(TestSessionInput $input): TestSession
    {
        $session = new TestSession($input->selectedLanguage(), $input->schedule(), (string) $input->location, (int) $input->capacity, $this->clock->now());
        $this->sessions->save($session);

        return $session;
    }

    /**
     * @throws SessionNotFoundException
     * @throws SessionStartedException            a session that has started is history: it can't change
     * @throws CapacityBelowReservationsException
     */
    public function update(string $id, TestSessionInput $input): TestSession
    {
        $now = $this->clock->now();

        $updated = $this->sessions->updateUpcoming($id, $input->selectedLanguage(), $input->schedule(), (string) $input->location, (int) $input->capacity, $now);
        if (null !== $updated) {
            return $updated;
        }

        // Find out why the update was refused
        $session = $this->get($id);

        throw $session->hasStarted($now) ? new SessionStartedException() : new CapacityBelowReservationsException($session->getReservedCount());
    }

    /**
     * @throws SessionNotFoundException
     * @throws SessionHasReservationsException
     */
    public function delete(string $id): void
    {
        if (!$this->sessions->deleteUnbooked($id)) {
            // Not found, or booked
            $this->get($id);

            throw new SessionHasReservationsException();
        }
    }
}
