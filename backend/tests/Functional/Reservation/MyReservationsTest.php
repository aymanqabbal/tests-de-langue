<?php

declare(strict_types=1);

namespace App\Tests\Functional\Reservation;

use App\Document\TestSession;
use App\Tests\Support\ApiTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class MyReservationsTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    private string $token;

    protected function setUp(): void
    {
        parent::setUp();

        self::mockTime('2027-01-10 12:00:00 UTC');
        $this->token = $this->tokenFor($this->createUser());
    }

    public function testListsOnlyMyReservationsEarliestSessionFirst(): void
    {
        $later = $this->createSession('2027-01-20');
        $sooner = $this->createSession('2027-01-12');
        $this->book($later, $this->token);
        $this->book($sooner, $this->token);
        $this->book($sooner, $this->tokenFor($this->createUser('john@example.com')));

        $items = $this->requestJson('GET', '/api/me/reservations', token: $this->token)['items'];

        self::assertResponseIsSuccessful();
        self::assertSame([$sooner->getId(), $later->getId()], array_column(array_column($items, 'session'), 'id'));
    }

    public function testCancellingFreesTheSeat(): void
    {
        $session = $this->createSession(capacity: 1);
        $id = $this->book($session, $this->token);

        $this->requestJson('DELETE', '/api/reservations/'.$id, token: $this->token);
        self::assertResponseStatusCodeSame(204);

        // Already cancelled: the seat is not freed a second time
        $this->requestJson('DELETE', '/api/reservations/'.$id, token: $this->token);
        self::assertProblem(404, 'reservation_not_found');

        // The only seat can be booked again
        $this->book($session, $this->token);
        self::assertResponseStatusCodeSame(201);
    }

    public function testOnlyTheOwnerOrAnAdminCanCancel(): void
    {
        $id = $this->book($this->createSession(), $this->token);

        $this->requestJson('DELETE', '/api/reservations/'.$id, token: $this->tokenFor($this->createUser('john@example.com')));
        self::assertProblem(403, 'access_denied');

        $this->requestJson('DELETE', '/api/reservations/'.$id, token: $this->tokenFor($this->createUser('admin@example.com', admin: true)));
        self::assertResponseStatusCodeSame(204);
    }

    public function testCannotCancelOnceTheSessionHasStarted(): void
    {
        $id = $this->book($this->createSession('2027-01-12'), $this->token);

        self::mockTime('2027-01-13 12:00:00 UTC');
        // Tokens are short-lived: this one is issued at the new date
        $token = $this->tokenFor($this->createUser('admin@example.com', admin: true));
        $this->requestJson('DELETE', '/api/reservations/'.$id, token: $token);

        self::assertProblem(409, 'session_started');
    }

    /**
     * @return string the reservation id
     */
    private function book(TestSession $session, string $token): string
    {
        $body = $this->requestJson('POST', '/api/reservations', ['sessionId' => $session->getId()], $token);

        return (string) ($body['id'] ?? '');
    }
}
