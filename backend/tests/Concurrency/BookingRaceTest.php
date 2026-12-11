<?php

declare(strict_types=1);

namespace App\Tests\Concurrency;

use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpClient\HttpClient;
use Symfony\Contracts\HttpClient\HttpClientInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

/**
 * Many requests at the same moment against a running stack (`make concurrency`):
 * no seat is sold twice, and every seat count matches the reservations stored.
 * The users and sessions are created through the API, so run it on a throwaway
 * database.
 */
#[Group('concurrency')]
final class BookingRaceTest extends TestCase
{
    /** The administrator the demo data creates */
    private const string ADMIN_EMAIL = 'admin@example.com';
    private const int USERS = 50;

    private static HttpClientInterface $api;
    private static string $adminToken;
    /** @var array<string> */
    private static array $userTokens;

    public static function setUpBeforeClass(): void
    {
        // One connection per user, so that their requests really leave together
        self::$api = HttpClient::create(['base_uri' => self::env('API_URL')], maxHostConnections: self::USERS);
        self::$adminToken = self::logIn(self::ADMIN_EMAIL, self::env('ADMIN_PASSWORD'));

        $run = bin2hex(random_bytes(4));
        $password = bin2hex(random_bytes(12));
        $emails = array_map(static fn (int $n): string => "race-{$run}-{$n}@example.com", range(1, self::USERS));

        $registrations = self::sendTogether(array_map(
            static fn (string $email): array => ['POST', '/api/auth/register', ['json' => ['name' => 'Race user', 'email' => $email, 'password' => $password]]],
            $emails,
        ));
        self::assertSame([201 => self::USERS], self::outcomes($registrations));

        // On a fresh stack, successful logins don't count towards the login throttling
        $logins = self::sendTogether(array_map(
            static fn (string $email): array => ['POST', '/api/auth/login', ['json' => ['email' => $email, 'password' => $password]]],
            $emails,
        ));
        self::assertSame([200 => self::USERS], self::outcomes($logins));
        self::$userTokens = array_map(self::token(...), $logins);
    }

    public function testFiftyUsersRaceForFiveSeats(): void
    {
        $sessionId = self::createSession(capacity: 5);

        $responses = self::sendTogether(array_map(
            static fn (string $token): array => ['POST', '/api/reservations', ['auth_bearer' => $token, 'json' => ['sessionId' => $sessionId]]],
            self::$userTokens,
        ));

        self::assertSame([201 => 5, '409 session_full' => 45], self::outcomes($responses));
        self::assertSeatsTaken(5, $sessionId);
    }

    public function testOneUserBookingTenTimesAtOnceGetsOneSeat(): void
    {
        $sessionId = self::createSession(capacity: 10);
        $book = ['POST', '/api/reservations', ['auth_bearer' => self::$userTokens[0], 'json' => ['sessionId' => $sessionId]]];

        $responses = self::sendTogether(array_fill(0, 10, $book));

        self::assertSame([201 => 1, '409 already_reserved' => 9], self::outcomes($responses));
        self::assertSeatsTaken(1, $sessionId);
    }

    public function testCancellingTenTimesAtOnceFreesTheSeatOnce(): void
    {
        $sessionId = self::createSession(capacity: 10);
        $reservation = self::$api->request('POST', '/api/reservations', [
            'auth_bearer' => self::$userTokens[0],
            'json' => ['sessionId' => $sessionId],
        ])->toArray();
        self::assertIsString($reservation['id']);
        $cancel = ['DELETE', "/api/reservations/{$reservation['id']}", ['auth_bearer' => self::$userTokens[0]]];

        $responses = self::sendTogether(array_fill(0, 10, $cancel));

        self::assertSame([204 => 1, '404 reservation_not_found' => 9], self::outcomes($responses));
        self::assertSeatsTaken(0, $sessionId);
    }

    /**
     * Sends the requests at the same moment and waits for all the answers.
     *
     * @param array<array{string, string, array<string, mixed>}> $requests method, path and options of each
     *
     * @return array<ResponseInterface>
     */
    private static function sendTogether(array $requests): array
    {
        // The client sends a request as soon as it is created, and waiting for
        // one answer moves all the transfers forward: they run side by side
        $responses = array_map(static fn (array $request): ResponseInterface => self::$api->request(...$request), $requests);
        foreach ($responses as $response) {
            $response->getStatusCode();
        }

        return $responses;
    }

    /**
     * How many requests got each answer: the status code, and the error code if any.
     *
     * @param array<ResponseInterface> $responses
     *
     * @return array<int|string, int> e.g. [201 => 1, '409 already_reserved' => 9]
     */
    private static function outcomes(array $responses): array
    {
        $outcomes = [];
        foreach ($responses as $response) {
            $status = $response->getStatusCode();
            $outcome = $status >= 400 ? "{$status} ".($response->toArray(false)['code'] ?? '?') : $status;
            $outcomes[$outcome] = ($outcomes[$outcome] ?? 0) + 1;
        }
        ksort($outcomes);

        return $outcomes;
    }

    /** The seats the session counts as taken match the reservations stored for it */
    private static function assertSeatsTaken(int $expected, string $sessionId): void
    {
        $session = self::get("/api/sessions/{$sessionId}");
        $reservations = self::get("/api/admin/sessions/{$sessionId}/reservations");

        self::assertIsInt($session['capacity']);
        self::assertIsInt($session['seatsLeft']);
        self::assertSame($expected, $session['capacity'] - $session['seatsLeft'], 'Seats the session counts as taken');
        self::assertIsArray($reservations['items']);
        self::assertCount($expected, $reservations['items'], 'Reservations stored');
    }

    /** @return string the id of the new session, a month from now */
    private static function createSession(int $capacity): string
    {
        $response = self::$api->request('POST', '/api/admin/sessions', [
            'auth_bearer' => self::$adminToken,
            'json' => [
                'language' => 'en',
                'date' => (new \DateTimeImmutable('+1 month'))->format('Y-m-d'),
                'time' => '10:00',
                'timezone' => 'Europe/Paris',
                'location' => 'Concurrency test centre',
                'capacity' => $capacity,
            ],
        ]);
        self::assertSame(201, $response->getStatusCode());
        $id = $response->toArray()['id'];
        self::assertIsString($id);

        return $id;
    }

    private static function logIn(string $email, string $password): string
    {
        $response = self::$api->request('POST', '/api/auth/login', ['json' => ['email' => $email, 'password' => $password]]);
        self::assertSame(200, $response->getStatusCode(), "Login as {$email}");

        return self::token($response);
    }

    private static function token(ResponseInterface $login): string
    {
        $token = $login->toArray()['token'];
        self::assertIsString($token);

        return $token;
    }

    /** @return array<mixed> */
    private static function get(string $path): array
    {
        return self::$api->request('GET', $path, ['auth_bearer' => self::$adminToken])->toArray();
    }

    private static function env(string $name): string
    {
        $value = getenv($name);
        if (false === $value || '' === $value) {
            self::fail("{$name} is not set: run these tests with `make concurrency`.");
        }

        return $value;
    }
}
