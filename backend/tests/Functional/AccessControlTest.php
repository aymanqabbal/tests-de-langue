<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\ApiTestCase;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;

final class AccessControlTest extends ApiTestCase
{
    public function testReturnsTheAuthenticatedUser(): void
    {
        $user = $this->createUser('jane@example.com', name: 'Jane Doe');

        $body = $this->requestJson('GET', '/api/me', token: $this->tokenFor($user));

        self::assertResponseIsSuccessful();
        self::assertSame($user->getId(), $body['id']);
        self::assertSame('Jane Doe', $body['name']);
        self::assertSame('jane@example.com', $body['email']);
        self::assertSame(['ROLE_USER'], $body['roles']);
    }

    public function testRequiresAToken(): void
    {
        $this->requestJson('GET', '/api/me');

        self::assertProblem(401, 'authentication_required');
        self::assertResponseHeaderSame('WWW-Authenticate', 'Bearer');
    }

    public function testRejectsAMalformedToken(): void
    {
        $this->requestJson('GET', '/api/me', token: 'not.a.jwt');

        self::assertProblem(401, 'invalid_token');
    }

    public function testRejectsATamperedToken(): void
    {
        $user = $this->createUser();
        [$header, , $signature] = explode('.', $this->tokenFor($user));

        // Same signature, but the payload now claims the admin role
        $forgedPayload = rtrim(strtr(base64_encode((string) json_encode([
            'sub' => $user->getId(),
            'roles' => ['ROLE_ADMIN'],
            'exp' => time() + 3600,
        ])), '+/', '-_'), '=');

        $this->requestJson('GET', '/api/me', token: "$header.$forgedPayload.$signature");

        self::assertProblem(401, 'invalid_token');
    }

    public function testRejectsAnExpiredToken(): void
    {
        $user = $this->createUser();
        $token = static::getContainer()->get(JWTTokenManagerInterface::class)
            ->createFromPayload($user, ['exp' => time() - 60]);

        $this->requestJson('GET', '/api/me', token: $token);

        self::assertProblem(401, 'token_expired');
    }

    public function testRejectsTheTokenOfADeletedUser(): void
    {
        $user = $this->createUser();
        $token = $this->tokenFor($user);
        $this->documentManager()->remove($user);
        $this->documentManager()->flush();

        $this->requestJson('GET', '/api/me', token: $token);

        self::assertProblem(401, 'invalid_token');
    }

    public function testAdminRoutesAreForbiddenToRegularUsers(): void
    {
        $user = $this->createUser();

        $this->requestJson('GET', '/api/admin/sessions', token: $this->tokenFor($user));

        self::assertProblem(403, 'access_denied');
    }

    public function testAdminRoutesRequireAuthentication(): void
    {
        $this->requestJson('GET', '/api/admin/sessions');

        self::assertProblem(401, 'authentication_required');
    }

    public function testAdminRoutesAreOpenToAdmins(): void
    {
        $admin = $this->createUser(admin: true);

        $this->requestJson('GET', '/api/admin/sessions', token: $this->tokenFor($admin));

        self::assertResponseIsSuccessful();
    }

    public function testRolesAreReadFromTheDatabaseNotFromTheToken(): void
    {
        $user = $this->createUser();
        $tokenIssuedBeforePromotion = $this->tokenFor($user);

        $user->promoteToAdmin(new \DateTimeImmutable());
        $this->documentManager()->flush();

        $this->requestJson('GET', '/api/admin/sessions', token: $tokenIssuedBeforePromotion);

        self::assertResponseIsSuccessful();
    }
}
