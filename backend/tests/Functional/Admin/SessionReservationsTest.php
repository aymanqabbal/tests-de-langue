<?php

declare(strict_types=1);

namespace App\Tests\Functional\Admin;

use App\Tests\Support\ApiTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class SessionReservationsTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    protected function setUp(): void
    {
        parent::setUp();

        self::mockTime('2027-01-10 12:00:00 UTC');
    }

    public function testListsWhoBookedThisSessionInBookingOrder(): void
    {
        $session = $this->createSession();
        $john = $this->tokenFor($this->createUser('john@example.com', name: 'John Smith'));
        $jane = $this->tokenFor($this->createUser());
        $this->requestJson('POST', '/api/reservations', ['sessionId' => $session->getId()], $john);
        self::mockTime('2027-01-11 12:00:00 UTC');
        $this->requestJson('POST', '/api/reservations', ['sessionId' => $session->getId()], $jane);
        // A booking in another session stays out of the list
        $this->requestJson('POST', '/api/reservations', ['sessionId' => $this->createSession('2027-01-20')->getId()], $jane);

        $admin = $this->tokenFor($this->createUser('admin@example.com', admin: true));
        $items = $this->requestJson('GET', '/api/admin/sessions/'.$session->getId().'/reservations', token: $admin)['items'];

        self::assertResponseIsSuccessful();
        self::assertSame([
            ['name' => 'John Smith', 'email' => 'john@example.com'],
            ['name' => 'Jane Doe', 'email' => 'jane@example.com'],
        ], array_column($items, 'user'));
        self::assertSame('2027-01-10T12:00:00+00:00', $items[0]['reservedAt']);
    }

    public function testRegularUsersCannotSeeWhoBooked(): void
    {
        $session = $this->createSession();

        $this->requestJson('GET', '/api/admin/sessions/'.$session->getId().'/reservations', token: $this->tokenFor($this->createUser()));

        self::assertProblem(403, 'access_denied');
    }
}
