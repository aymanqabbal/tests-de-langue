<?php

declare(strict_types=1);

namespace App\Tests\Functional\Reservation;

use App\Document\TestSession;
use App\Document\User;
use App\Exception\AlreadyReservedException;
use App\Repository\MongoTransaction;
use App\Repository\ReservationRepository;
use App\Repository\TestSessionRepository;
use App\Service\ReservationService;
use App\Tests\Support\ApiTestCase;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class BookSessionTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    private const string NOW = '2027-01-10 12:00:00 UTC';

    private User $user;
    private string $token;

    protected function setUp(): void
    {
        parent::setUp();

        self::mockTime(self::NOW);
        $this->user = $this->createUser();
        $this->token = $this->tokenFor($this->user);
    }

    public function testBooksASeat(): void
    {
        $session = $this->createSession(capacity: 10);

        $reservation = $this->book((string) $session->getId());

        self::assertResponseStatusCodeSame(201);
        self::assertSame($session->getId(), $reservation['session']['id']);
        self::assertSame(9, $reservation['session']['seatsLeft']);
        self::assertTrue($reservation['canCancel']);

        $listed = $this->requestJson('GET', '/api/sessions', token: $this->token)['items'][0];
        self::assertTrue($listed['bookedByMe']);
        self::assertSame($reservation['id'], $listed['myReservationId']);
    }

    public function testCannotBookTheSameSessionTwice(): void
    {
        $session = $this->createSession();
        $this->book((string) $session->getId());

        $this->book((string) $session->getId());

        self::assertProblem(409, 'already_reserved');
        self::assertSame(1, $this->reservedCount($session));
    }

    public function testCannotBookAFullSession(): void
    {
        $session = $this->createSession(capacity: 2, reserved: 2);

        $this->book((string) $session->getId());

        self::assertProblem(409, 'session_full');
        self::assertSame(2, $this->reservedCount($session));
    }

    public function testCannotBookASessionThatHasStarted(): void
    {
        $session = $this->createSession('2027-01-09');

        $this->book((string) $session->getId());

        self::assertProblem(409, 'session_started');
    }

    public function testRejectsAnUnknownOrMalformedSessionId(): void
    {
        $this->book('000000000000000000000000');
        self::assertProblem(404, 'session_not_found');

        $this->book('not-an-id');
        self::assertProblem(422, 'validation_failed');
    }

    /**
     * Two requests of the same user can both pass the "already booked?" check:
     * the unique index stops the second one, and its transaction gives the
     * seat it took back.
     */
    public function testRollsTheSeatBackWhenTheUniqueIndexRefusesADuplicate(): void
    {
        $session = $this->createSession();
        $this->book((string) $session->getId());

        // As if this request had checked before the first one was saved
        $reservations = $this->getMockBuilder(ReservationRepository::class)
            ->setConstructorArgs([static::getContainer()->get('doctrine_mongodb')])
            ->onlyMethods(['isBooked'])
            ->getMock();
        $reservations->expects(self::once())->method('isBooked')->willReturn(false);
        $service = new ReservationService(
            $reservations,
            static::getContainer()->get(TestSessionRepository::class),
            static::getContainer()->get(MongoTransaction::class),
            new MockClock(self::NOW),
        );
        $user = $this->documentManager()->find(User::class, $this->user->getId());
        self::assertNotNull($user);

        try {
            $service->reserve($user, (string) $session->getId());
            self::fail('The duplicate reservation was accepted.');
        } catch (AlreadyReservedException) {
        }

        $loaded = $this->documentManager()->find(TestSession::class, $session->getId());
        self::assertSame(1, $loaded?->getReservedCount(), 'The session in memory keeps the saved count');
        self::assertSame(1, $this->reservedCount($session));
    }

    /**
     * @return array<string, mixed>
     */
    private function book(string $sessionId): array
    {
        return $this->requestJson('POST', '/api/reservations', ['sessionId' => $sessionId], $this->token);
    }

    private function reservedCount(TestSession $session): int
    {
        $this->documentManager()->clear();

        $session = $this->documentManager()->find(TestSession::class, $session->getId());
        self::assertNotNull($session);

        return $session->getReservedCount();
    }
}
