<?php

declare(strict_types=1);

namespace App\Tests\Functional\Session;

use App\Enum\Language;
use App\Tests\Support\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class ListSessionsTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    private string $token;

    protected function setUp(): void
    {
        parent::setUp();

        // 13:00 in Paris
        self::mockTime('2027-01-10 12:00:00 UTC');
        $this->token = $this->tokenFor($this->createUser());
    }

    public function testReturnsTheSessionsWithTheirLocalScheduleAndSeats(): void
    {
        $session = $this->createSession('2027-01-15', '09:30', 'Europe/Paris', Language::French, capacity: 12, reserved: 5, location: 'Paris — Centre Opéra');

        $body = $this->list();

        self::assertSame([[
            'id' => $session->getId(),
            'language' => 'fr',
            'date' => '2027-01-15',
            'time' => '09:30',
            'timezone' => 'Europe/Paris',
            'startsAt' => '2027-01-15T08:30:00+00:00',
            'location' => 'Paris — Centre Opéra',
            'capacity' => 12,
            'seatsLeft' => 7,
            'isFull' => false,
            'bookedByMe' => false,
            'myReservationId' => null,
        ]], $body['items']);
        self::assertSame(['page' => 1, 'limit' => 10, 'totalItems' => 1, 'totalPages' => 1], $body['pagination']);
    }

    public function testListsTheUpcomingSessionsInLocalTimeOrder(): void
    {
        $this->createSession('2027-01-10', '12:30', 'Europe/Paris'); // started 30 minutes ago
        $dubai = $this->createSession('2027-01-12', '10:00', 'Asia/Dubai');     // 06:00 UTC
        $london = $this->createSession('2027-01-12', '09:00', 'Europe/London'); // 09:00 UTC
        $laterToday = $this->createSession('2027-01-10', '13:30', 'Europe/Paris');

        // The order people read on the list, not the UTC one
        self::assertSame([$laterToday->getId(), $london->getId(), $dubai->getId()], $this->listedIds());
    }

    public function testPaginates(): void
    {
        $ids = [];
        for ($day = 11; $day <= 22; ++$day) {
            $ids[] = $this->createSession(\sprintf('2027-01-%02d', $day))->getId();
        }

        $body = $this->list('page=3&limit=5');
        self::assertSame(\array_slice($ids, 10), array_column($body['items'], 'id'));
        self::assertSame(['page' => 3, 'limit' => 5, 'totalItems' => 12, 'totalPages' => 3], $body['pagination']);

        // Past the last page: nothing, but not an error
        $body = $this->list('page=4&limit=5');
        self::assertSame([], $body['items']);
        self::assertSame(3, $body['pagination']['totalPages']);
    }

    public function testFiltersOnTheLocalDateOfTheTestCentre(): void
    {
        $earlyInParis = $this->createSession('2027-01-15', '00:30', 'Europe/Paris'); // still the 14th in UTC
        $this->createSession('2027-01-14', '23:30', 'Europe/Paris');
        $this->createSession('2027-01-17', '09:30', 'Europe/Paris');

        self::assertSame([$earlyInParis->getId()], $this->listedIds('from=2027-01-15&to=2027-01-16'));
    }

    public function testFiltersByLanguageAndFreeSeats(): void
    {
        $lastSeat = $this->createSession(language: Language::German, capacity: 10, reserved: 9);
        $this->createSession(language: Language::German, capacity: 10, reserved: 10);
        $this->createSession(language: Language::Spanish);

        self::assertSame([$lastSeat->getId()], $this->listedIds('language=de&available=1'));
    }

    #[DataProvider('invalidQueries')]
    public function testRejectsInvalidQueries(string $query, string $invalidField): void
    {
        $body = $this->list($query);

        self::assertProblem(422, 'validation_failed');
        self::assertSame([$invalidField], array_column($body['violations'], 'propertyPath'));
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function invalidQueries(): iterable
    {
        yield 'page 0' => ['page=0', 'page'];
        yield 'page not a number' => ['page=abc', 'page'];
        yield 'limit too big' => ['limit=51', 'limit'];
        yield 'unknown language' => ['language=xx', 'language'];
        yield 'invalid date' => ['from=2027-02-30', 'from'];
        yield 'end before start' => ['from=2027-02-01&to=2027-01-31', 'to'];
    }

    public function testRequiresAuthentication(): void
    {
        $this->client->request('GET', '/api/sessions');

        self::assertProblem(401, 'authentication_required');
    }

    /**
     * @return array<string, mixed>
     */
    private function list(string $query = ''): array
    {
        $body = $this->requestJson('GET', '/api/sessions?'.$query, token: $this->token);
        self::assertIsArray($body);

        return $body;
    }

    /**
     * @return list<string>
     */
    private function listedIds(string $query = ''): array
    {
        $body = $this->list($query);
        self::assertResponseIsSuccessful();

        return array_column($body['items'], 'id');
    }
}
