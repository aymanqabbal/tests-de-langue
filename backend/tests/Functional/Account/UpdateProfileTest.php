<?php

declare(strict_types=1);

namespace App\Tests\Functional\Account;

use App\Document\User;
use App\Tests\Support\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class UpdateProfileTest extends ApiTestCase
{
    public function testUpdatesTheNameAndEmail(): void
    {
        $user = $this->createUser('jane@example.com', name: 'Jane Doe');

        $body = $this->requestJson('PATCH', '/api/me', [
            'name' => '  Jane Smith ',
            'email' => ' Jane.Smith@Example.COM ',
        ], $this->tokenFor($user));

        self::assertResponseIsSuccessful();
        self::assertSame($user->getId(), $body['id']);
        self::assertSame('Jane Smith', $body['name']);
        self::assertSame('jane.smith@example.com', $body['email']);

        $saved = $this->reload($user);
        self::assertSame('Jane Smith', $saved->getName());
        self::assertSame('jane.smith@example.com', $saved->getEmail());
    }

    public function testOnlyChangesTheFieldsSent(): void
    {
        $user = $this->createUser('jane@example.com', name: 'Jane Doe');

        $body = $this->requestJson('PATCH', '/api/me', ['name' => 'Jane Smith'], $this->tokenFor($user));

        self::assertResponseIsSuccessful();
        self::assertSame('Jane Smith', $body['name']);
        self::assertSame('jane@example.com', $body['email']);
    }

    public function testTheTokenStaysValidAfterAnEmailChange(): void
    {
        $user = $this->createUser('jane@example.com', 'password123');
        $token = $this->tokenFor($user);

        $this->requestJson('PATCH', '/api/me', ['email' => 'jane.smith@example.com'], $token);
        $body = $this->requestJson('GET', '/api/me', token: $token);

        self::assertResponseIsSuccessful();
        self::assertSame('jane.smith@example.com', $body['email']);
    }

    public function testTheNewEmailIsUsedToLogIn(): void
    {
        $user = $this->createUser('jane@example.com', 'password123');
        $this->requestJson('PATCH', '/api/me', ['email' => 'jane.smith@example.com'], $this->tokenFor($user));

        $this->requestJson('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'password123']);
        self::assertResponseStatusCodeSame(401);

        $this->requestJson('POST', '/api/auth/login', ['email' => 'jane.smith@example.com', 'password' => 'password123']);
        self::assertResponseIsSuccessful();
    }

    public function testRefusesAnEmailUsedByAnotherAccountWhateverItsCase(): void
    {
        $this->createUser('bob@example.com');
        $user = $this->createUser('jane@example.com', name: 'Jane Doe');

        $this->requestJson('PATCH', '/api/me', ['name' => 'Jane Smith', 'email' => 'BOB@example.com'], $this->tokenFor($user));

        self::assertProblem(409, 'email_already_used');
        // Nothing is saved when the request is refused
        $saved = $this->reload($user);
        self::assertSame('jane@example.com', $saved->getEmail());
        self::assertSame('Jane Doe', $saved->getName());
    }

    public function testAcceptsTheUsersOwnEmailInAnotherCase(): void
    {
        $user = $this->createUser('jane@example.com');

        $body = $this->requestJson('PATCH', '/api/me', ['email' => 'JANE@example.com'], $this->tokenFor($user));

        self::assertResponseIsSuccessful();
        self::assertSame('jane@example.com', $body['email']);
    }

    public function testDoesNotTouchTheAccountWhenNothingChanges(): void
    {
        $user = $this->createUser('jane@example.com', name: 'Jane Doe');
        // As stored (MongoDB keeps milliseconds only)
        $updatedAt = $this->reload($user)->getUpdatedAt();

        $this->requestJson('PATCH', '/api/me', ['name' => 'Jane Doe', 'email' => 'jane@example.com'], $this->tokenFor($user));

        self::assertResponseIsSuccessful();
        self::assertEquals($updatedAt, $this->reload($user)->getUpdatedAt());
    }

    public function testIgnoresTheOtherFields(): void
    {
        $user = $this->createUser('jane@example.com', 'password123');

        $body = $this->requestJson('PATCH', '/api/me', [
            'name' => 'Jane Smith',
            'roles' => ['ROLE_ADMIN'],
            'password' => 'hijacked-password',
        ], $this->tokenFor($user));

        self::assertResponseIsSuccessful();
        self::assertSame(['ROLE_USER'], $body['roles']);
        self::assertFalse($this->reload($user)->isAdmin());

        $this->requestJson('POST', '/api/auth/login', ['email' => 'jane@example.com', 'password' => 'password123']);
        self::assertResponseIsSuccessful();
    }

    /**
     * @param array<string, mixed> $payload
     */
    #[DataProvider('invalidPayloads')]
    public function testRejectsInvalidData(array $payload, string $invalidField): void
    {
        $user = $this->createUser('jane@example.com');

        $body = $this->requestJson('PATCH', '/api/me', $payload, $this->tokenFor($user));

        self::assertProblem(422, 'validation_failed');
        self::assertContains($invalidField, array_column($body['violations'] ?? [], 'propertyPath'));
    }

    /**
     * @return iterable<string, array{array<string, mixed>, string}>
     */
    public static function invalidPayloads(): iterable
    {
        // An empty violation path means the whole payload
        yield 'no field' => [[], ''];
        yield 'null fields' => [['name' => null, 'email' => null], ''];
        yield 'blank name' => [['name' => '   '], 'name'];
        yield 'name too short' => [['name' => 'J'], 'name'];
        yield 'name too long' => [['name' => str_repeat('a', 101)], 'name'];
        yield 'blank email' => [['email' => ''], 'email'];
        yield 'invalid email' => [['email' => 'not-an-email'], 'email'];
        yield 'operator injection' => [['email' => ['$ne' => null]], 'email'];
    }

    public function testRequiresAuthentication(): void
    {
        $this->requestJson('PATCH', '/api/me', ['name' => 'Jane Smith']);

        self::assertProblem(401, 'authentication_required');
    }

    public function testRejectsANonJsonPayload(): void
    {
        $user = $this->createUser();

        $this->client->request('PATCH', '/api/me', ['name' => 'Jane Smith'], server: [
            'HTTP_AUTHORIZATION' => 'Bearer '.$this->tokenFor($user),
        ]);

        self::assertProblem(415, 'unsupported_media_type');
    }

    private function reload(User $user): User
    {
        $this->documentManager()->clear();
        $reloaded = $this->documentManager()->getRepository(User::class)->find($user->getId());
        self::assertInstanceOf(User::class, $reloaded);

        return $reloaded;
    }
}
