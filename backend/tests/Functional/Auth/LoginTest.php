<?php

declare(strict_types=1);

namespace App\Tests\Functional\Auth;

use App\Tests\Support\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class LoginTest extends ApiTestCase
{
    public function testReturnsATokenAndTheUser(): void
    {
        $user = $this->createUser('jane@example.com', 'password123');

        $body = $this->requestJson('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'password123']);

        self::assertResponseIsSuccessful();
        self::assertIsString($body['token'] ?? null);
        self::assertSame(3600, $body['expiresIn']);
        self::assertSame($user->getId(), $body['user']['id']);
        self::assertSame('jane@example.com', $body['user']['email']);
    }

    public function testTheEmailIsCaseAndWhitespaceInsensitive(): void
    {
        $this->createUser('jane@example.com', 'password123');

        $this->requestJson('POST', '/api/auth/login', ['email' => '  JANE@Example.com ', 'password' => 'password123']);

        self::assertResponseIsSuccessful();
    }

    public function testTheTokenIdentifiesTheUserByIdNotByEmail(): void
    {
        $user = $this->createUser('jane@example.com', 'password123', admin: true);

        $body = $this->requestJson('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'password123']);

        $payload = json_decode(base64_decode(strtr(explode('.', $body['token'])[1], '-_', '+/')), true);
        self::assertSame($user->getId(), $payload['sub']);
        self::assertSame(['ROLE_ADMIN', 'ROLE_USER'], $payload['roles']);
        self::assertArrayNotHasKey('email', $payload);
        self::assertArrayHasKey('exp', $payload);
    }

    /**
     * @param array<string, string> $credentials
     */
    #[DataProvider('wrongCredentials')]
    public function testGivesTheSameAnswerForAnUnknownEmailAndAWrongPassword(array $credentials): void
    {
        $this->createUser('jane@example.com', 'password123');

        $this->requestJson('POST', '/api/auth/login', $credentials);

        self::assertProblem(401, 'invalid_credentials');
    }

    /**
     * @return iterable<string, array{array<string, string>}>
     */
    public static function wrongCredentials(): iterable
    {
        yield 'wrong password' => [['email' => 'jane@example.com', 'password' => 'wrong-password']];
        yield 'unknown email' => [['email' => 'nobody@example.com', 'password' => 'password123']];
    }

    /**
     * @param array<string, mixed> $credentials
     */
    #[DataProvider('malformedCredentials')]
    public function testRejectsMalformedCredentials(array $credentials): void
    {
        $this->createUser('jane@example.com', 'password123');

        $this->requestJson('POST', '/api/auth/login', $credentials);

        self::assertProblem(400, 'bad_request');
    }

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function malformedCredentials(): iterable
    {
        yield 'operator injection' => [['email' => ['$ne' => null], 'password' => 'password123']];
        yield 'missing password' => [['email' => 'jane@example.com']];
    }

    public function testRejectsANonJsonRequest(): void
    {
        $this->client->request('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'password123']);

        self::assertProblem(415, 'unsupported_media_type');
    }

    public function testThrottlesRepeatedFailedAttempts(): void
    {
        $this->createUser('jane@example.com', 'password123');

        for ($attempt = 1; $attempt <= 5; ++$attempt) {
            $this->requestJson('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'wrong-password']);
            self::assertProblem(401, 'invalid_credentials');
        }

        // Even the right password is refused until the window is over
        $this->requestJson('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'password123']);

        self::assertProblem(429, 'too_many_attempts');
        self::assertResponseHasHeader('Retry-After');
    }

    public function testThrottlesEachClientOfTheFrontendSeparately(): void
    {
        $this->createUser('jane@example.com', 'password123');

        // The test client connects from 127.0.0.1, the trusted frontend host here
        for ($attempt = 1; $attempt <= 5; ++$attempt) {
            $this->login('wrong-password', from: '127.0.0.1', forwardedFor: '203.0.113.7');
        }
        $this->login('password123', from: '127.0.0.1', forwardedFor: '203.0.113.7');
        self::assertProblem(429, 'too_many_attempts');

        $this->login('password123', from: '127.0.0.1', forwardedFor: '198.51.100.23');
        self::assertResponseIsSuccessful();
    }

    public function testIgnoresTheForwardedIpOfOtherClients(): void
    {
        $this->createUser('jane@example.com', 'password123');

        for ($attempt = 1; $attempt <= 5; ++$attempt) {
            $this->login('wrong-password', from: '192.0.2.50', forwardedFor: '203.0.113.'.$attempt);
            self::assertProblem(401, 'invalid_credentials');
        }

        $this->login('password123', from: '192.0.2.50', forwardedFor: '203.0.113.99');
        self::assertProblem(429, 'too_many_attempts');
    }

    private function login(string $password, string $from, string $forwardedFor): void
    {
        $this->client->request('POST', '/api/auth/login', server: [
            'CONTENT_TYPE' => 'application/json',
            'REMOTE_ADDR' => $from,
            'HTTP_X_FORWARDED_FOR' => $forwardedFor,
        ], content: json_encode(['email' => 'jane@example.com', 'password' => $password], \JSON_THROW_ON_ERROR));
    }
}
