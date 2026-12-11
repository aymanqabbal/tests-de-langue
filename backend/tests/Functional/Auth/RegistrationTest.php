<?php

declare(strict_types=1);

namespace App\Tests\Functional\Auth;

use App\Document\User;
use App\Tests\Support\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class RegistrationTest extends ApiTestCase
{
    public function testRegistersANewUser(): void
    {
        $body = $this->requestJson('POST', '/api/auth/register', [
            'name' => '  Jane Doe ',
            'email' => ' Jane.Doe@Example.COM ',
            'password' => 'password123',
        ]);

        self::assertResponseStatusCodeSame(201);
        self::assertIsArray($body);
        self::assertMatchesRegularExpression('/^[0-9a-f]{24}$/', $body['id']);
        self::assertSame('Jane Doe', $body['name']);
        self::assertSame('jane.doe@example.com', $body['email']);
        self::assertSame(['ROLE_USER'], $body['roles']);
        self::assertArrayNotHasKey('password', $body);

        $user = $this->documentManager()->getRepository(User::class)->find($body['id']);
        self::assertInstanceOf(User::class, $user);
        self::assertNotSame('password123', $user->getPassword(), 'The password must be stored hashed.');
    }

    public function testIgnoresRolesSentByTheClient(): void
    {
        $body = $this->requestJson('POST', '/api/auth/register', [
            'name' => 'Mallory',
            'email' => 'mallory@example.com',
            'password' => 'password123',
            'roles' => ['ROLE_ADMIN'],
        ]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame(['ROLE_USER'], $body['roles'] ?? null);
    }

    public function testRejectsAnEmailAlreadyUsedWhateverItsCase(): void
    {
        $this->createUser('jane@example.com');

        $this->requestJson('POST', '/api/auth/register', [
            'name' => 'Another Jane',
            'email' => 'JANE@example.com',
            'password' => 'password123',
        ]);

        self::assertProblem(409, 'email_already_used');
    }

    /**
     * @param array<string, mixed> $payload
     */
    #[DataProvider('invalidPayloads')]
    public function testRejectsInvalidData(array $payload, string $invalidField): void
    {
        $body = $this->requestJson('POST', '/api/auth/register', $payload);

        self::assertProblem(422, 'validation_failed');
        self::assertContains($invalidField, array_column($body['violations'] ?? [], 'propertyPath'));
    }

    /**
     * @return iterable<string, array{array<string, mixed>, string}>
     */
    public static function invalidPayloads(): iterable
    {
        $valid = ['name' => 'Jane Doe', 'email' => 'jane@example.com', 'password' => 'password123'];

        yield 'missing name' => [array_diff_key($valid, ['name' => true]), 'name'];
        yield 'blank name' => [['name' => '   '] + $valid, 'name'];
        yield 'name too short' => [['name' => 'J'] + $valid, 'name'];
        yield 'invalid email' => [['email' => 'not-an-email'] + $valid, 'email'];
        yield 'email too long' => [['email' => str_repeat('a', 175).'@example.com'] + $valid, 'email'];
        yield 'password too short' => [['password' => 'short'] + $valid, 'password'];
        yield 'password too long' => [['password' => str_repeat('a', 4097)] + $valid, 'password'];
        // A MongoDB operator instead of a string must never reach a query
        yield 'operator injection' => [['email' => ['$ne' => null]] + $valid, 'email'];
        yield 'wrong type' => [['name' => 42] + $valid, 'name'];
    }

    public function testAcceptsTheLongestAllowedPassword(): void
    {
        $this->requestJson('POST', '/api/auth/register', [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'password' => str_repeat('a', 4096),
        ]);

        self::assertResponseStatusCodeSame(201);
    }

    public function testRejectsMalformedJson(): void
    {
        $this->client->request('POST', '/api/auth/register', server: ['CONTENT_TYPE' => 'application/json'], content: '{"name":');

        self::assertProblem(400, 'bad_request');
    }

    public function testRejectsANonJsonPayload(): void
    {
        $this->client->request('POST', '/api/auth/register', ['name' => 'Jane Doe']);

        self::assertProblem(415, 'unsupported_media_type');
    }
}
