<?php

declare(strict_types=1);

namespace App\Tests\Functional\Admin;

use App\Document\TestSession;
use App\Enum\Language;
use App\Tests\Support\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class SessionManagementTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    private const array VALID_INPUT = [
        'language' => 'fr',
        'date' => '2027-02-15',
        'time' => '09:30',
        'timezone' => 'Europe/Paris',
        'location' => 'Paris — Centre Opéra',
        'capacity' => 12,
    ];

    private string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();

        // 13:00 in Paris
        self::mockTime('2027-01-10 12:00:00 UTC');
        $this->adminToken = $this->tokenFor($this->createUser('admin@example.com', admin: true));
    }

    public function testCreatesASession(): void
    {
        $body = $this->requestJson('POST', '/api/admin/sessions', ['location' => '  Paris — Centre Opéra '] + self::VALID_INPUT, $this->adminToken);

        self::assertResponseStatusCodeSame(201);
        self::assertResponseHeaderSame('Location', '/api/sessions/'.$body['id']);
        self::assertSame([
            'language' => 'fr',
            'date' => '2027-02-15',
            'time' => '09:30',
            'timezone' => 'Europe/Paris',
            'startsAt' => '2027-02-15T08:30:00+00:00',
            'location' => 'Paris — Centre Opéra',
            'capacity' => 12,
            'seatsLeft' => 12,
            'isFull' => false,
            'bookedByMe' => false,
            'myReservationId' => null,
        ], array_diff_key($body, ['id' => true]));
        self::assertNotNull($this->documentManager()->find(TestSession::class, $body['id']));
    }

    /**
     * @param array<string, mixed> $input
     * @param list<string>         $invalidFields
     */
    #[DataProvider('invalidInputs')]
    public function testRejectsInvalidInput(array $input, array $invalidFields): void
    {
        $body = $this->requestJson('POST', '/api/admin/sessions', $input, $this->adminToken);

        self::assertProblem(422, 'validation_failed');
        self::assertSame($invalidFields, array_column($body['violations'], 'propertyPath'));
        self::assertSame(0, $this->countSessions());
    }

    /**
     * @return iterable<string, array{array<string, mixed>, list<string>}>
     */
    public static function invalidInputs(): iterable
    {
        yield 'nothing' => [[], ['language', 'date', 'time', 'timezone', 'location', 'capacity']];
        yield 'day that does not exist' => [['date' => '2027-02-30'] + self::VALID_INPUT, ['date']];
        yield 'unknown timezone' => [['timezone' => 'Europe/Atlantis'] + self::VALID_INPUT, ['timezone']];
        yield 'too many seats' => [['capacity' => 501] + self::VALID_INPUT, ['capacity']];
    }

    public function testRejectsATimeSkippedByADaylightSavingChange(): void
    {
        $body = $this->requestJson('POST', '/api/admin/sessions', ['date' => '2027-03-28', 'time' => '02:30'] + self::VALID_INPUT, $this->adminToken);

        self::assertProblem(422, 'validation_failed');
        self::assertSame([['propertyPath' => 'time', 'code' => 'nonexistent_local_time']], $this->violationCodes($body));
    }

    public function testRejectsASessionInThePast(): void
    {
        // 12:30 in Paris was an hour and a half ago
        $body = $this->requestJson('POST', '/api/admin/sessions', ['date' => '2027-01-10', 'time' => '12:30'] + self::VALID_INPUT, $this->adminToken);

        self::assertProblem(422, 'validation_failed');
        self::assertSame([['propertyPath' => 'date', 'code' => 'session_in_the_past']], $this->violationCodes($body));
    }

    public function testUpdatesASession(): void
    {
        $session = $this->createSession('2027-01-20', '09:00', 'Europe/Paris', capacity: 10, reserved: 4);

        $body = $this->requestJson('PUT', '/api/admin/sessions/'.$session->getId(), [
            'language' => 'ar',
            'date' => '2027-01-21',
            'time' => '14:00',
            'timezone' => 'Asia/Dubai',
            'location' => 'Dubaï — Knowledge Park',
            'capacity' => 20,
        ], $this->adminToken);

        self::assertResponseIsSuccessful();
        self::assertSame($session->getId(), $body['id']);
        self::assertSame('ar', $body['language']);
        self::assertSame('2027-01-21T10:00:00+00:00', $body['startsAt']);
        self::assertSame('Dubaï — Knowledge Park', $body['location']);
        // The reservations are kept
        self::assertSame(16, $body['seatsLeft']);
    }

    public function testCannotLowerTheCapacityBelowTheReservations(): void
    {
        $session = $this->createSession(capacity: 10, reserved: 5);

        $this->requestJson('PUT', '/api/admin/sessions/'.$session->getId(), ['capacity' => 4] + self::VALID_INPUT, $this->adminToken);
        self::assertProblem(409, 'capacity_below_reserved');

        $body = $this->requestJson('PUT', '/api/admin/sessions/'.$session->getId(), ['capacity' => 5] + self::VALID_INPUT, $this->adminToken);
        self::assertResponseIsSuccessful();
        self::assertTrue($body['isFull']);
    }

    public function testCannotUpdateASessionThatHasStarted(): void
    {
        $session = $this->createSession('2027-01-10', '12:30');

        $this->requestJson('PUT', '/api/admin/sessions/'.$session->getId(), self::VALID_INPUT, $this->adminToken);

        self::assertProblem(409, 'session_started');
    }

    public function testCannotUpdateAnUnknownSession(): void
    {
        $this->requestJson('PUT', '/api/admin/sessions/000000000000000000000000', self::VALID_INPUT, $this->adminToken);

        self::assertProblem(404, 'session_not_found');
    }

    public function testDeletesASessionNobodyBooked(): void
    {
        $session = $this->createSession();

        $this->requestJson('DELETE', '/api/admin/sessions/'.$session->getId(), token: $this->adminToken);

        self::assertResponseStatusCodeSame(204);
        $this->documentManager()->clear();
        self::assertNull($this->documentManager()->find(TestSession::class, $session->getId()));
    }

    public function testCannotDeleteABookedSession(): void
    {
        $session = $this->createSession(reserved: 1);

        $this->requestJson('DELETE', '/api/admin/sessions/'.$session->getId(), token: $this->adminToken);

        self::assertProblem(409, 'session_has_reservations');
        $this->documentManager()->clear();
        self::assertNotNull($this->documentManager()->find(TestSession::class, $session->getId()));
    }

    public function testListsTheUpcomingOrThePastSessions(): void
    {
        $lastWeek = $this->createSession('2027-01-03');
        $yesterday = $this->createSession('2027-01-09');
        $tomorrow = $this->createSession('2027-01-11');
        $nextWeek = $this->createSession('2027-01-17');

        $upcoming = $this->requestJson('GET', '/api/admin/sessions', token: $this->adminToken);
        $past = $this->requestJson('GET', '/api/admin/sessions?period=past', token: $this->adminToken);

        self::assertSame([$tomorrow->getId(), $nextWeek->getId()], array_column($upcoming['items'], 'id'));
        // Latest first
        self::assertSame([$yesterday->getId(), $lastWeek->getId()], array_column($past['items'], 'id'));
        self::assertSame(2, $past['pagination']['totalItems']);
    }

    public function testFiltersBothPeriodsByLanguageAndDate(): void
    {
        $pastGerman = $this->createSession('2027-01-05', language: Language::German);
        $this->createSession('2027-01-04', language: Language::German);
        $this->createSession('2027-01-05', language: Language::Spanish);
        $upcomingGerman = $this->createSession('2027-01-12', language: Language::German);
        $this->createSession('2027-01-20', language: Language::German);

        $filters = 'language=de&from=2027-01-05&to=2027-01-15';
        $upcoming = $this->requestJson('GET', '/api/admin/sessions?'.$filters, token: $this->adminToken);
        $past = $this->requestJson('GET', '/api/admin/sessions?period=past&'.$filters, token: $this->adminToken);

        self::assertSame([$upcomingGerman->getId()], array_column($upcoming['items'], 'id'));
        self::assertSame([$pastGerman->getId()], array_column($past['items'], 'id'));

        $this->requestJson('GET', '/api/admin/sessions?from=2027-01-15&to=2027-01-05', token: $this->adminToken);
        self::assertProblem(422, 'validation_failed');
    }

    /**
     * @param array<string, mixed>|null $payload
     */
    #[DataProvider('adminRequests')]
    public function testIsForAdminsOnly(string $method, string $uri, ?array $payload): void
    {
        $session = $this->createSession();
        $userToken = $this->tokenFor($this->createUser());

        $this->requestJson($method, str_replace('{id}', (string) $session->getId(), $uri), $payload, $userToken);

        self::assertProblem(403, 'access_denied');
        self::assertSame(1, $this->countSessions());
    }

    /**
     * @return iterable<string, array{string, string, array<string, mixed>|null}>
     */
    public static function adminRequests(): iterable
    {
        yield 'create' => ['POST', '/api/admin/sessions', self::VALID_INPUT];
        yield 'update' => ['PUT', '/api/admin/sessions/{id}', self::VALID_INPUT];
        yield 'delete' => ['DELETE', '/api/admin/sessions/{id}', null];
    }

    private function countSessions(): int
    {
        return $this->documentManager()->getDocumentCollection(TestSession::class)->countDocuments();
    }

    /**
     * @param array<string, mixed> $body
     *
     * @return list<array{propertyPath: string, code: string|null}>
     */
    private function violationCodes(array $body): array
    {
        return array_values(array_map(
            static fn (array $violation): array => ['propertyPath' => $violation['propertyPath'], 'code' => $violation['code'] ?? null],
            $body['violations'] ?? [],
        ));
    }
}
