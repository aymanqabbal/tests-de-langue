<?php

declare(strict_types=1);

namespace App\Tests\Functional\Auth;

use App\Tests\Support\ApiTestCase;

final class LogoutTest extends ApiTestCase
{
    public function testRevokesTheToken(): void
    {
        $user = $this->createUser();
        $token = $this->tokenFor($user);

        $this->requestJson('POST', '/api/auth/logout', token: $token);
        self::assertResponseStatusCodeSame(204);

        $this->requestJson('GET', '/api/me', token: $token);
        self::assertProblem(401, 'invalid_token');
    }

    public function testOnlyRevokesTheTokenUsedToLogOut(): void
    {
        $user = $this->createUser();
        $otherDeviceToken = $this->tokenFor($user);

        $this->requestJson('POST', '/api/auth/logout', token: $this->tokenFor($user));

        $this->requestJson('GET', '/api/me', token: $otherDeviceToken);
        self::assertResponseIsSuccessful();
    }
}
