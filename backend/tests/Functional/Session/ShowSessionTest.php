<?php

declare(strict_types=1);

namespace App\Tests\Functional\Session;

use App\Tests\Support\ApiTestCase;

final class ShowSessionTest extends ApiTestCase
{
    public function testReturnsTheSession(): void
    {
        $session = $this->createSession(capacity: 20, reserved: 20);

        $body = $this->requestJson('GET', '/api/sessions/'.$session->getId(), token: $this->tokenFor($this->createUser()));

        self::assertResponseIsSuccessful();
        self::assertSame($session->getId(), $body['id']);
        self::assertSame(0, $body['seatsLeft']);
        self::assertTrue($body['isFull']);
    }

    public function testAnUnknownOrMalformedIdIsNotFound(): void
    {
        $token = $this->tokenFor($this->createUser());

        $this->requestJson('GET', '/api/sessions/000000000000000000000000', token: $token);
        self::assertProblem(404, 'session_not_found');

        $this->requestJson('GET', '/api/sessions/not-an-id', token: $token);
        self::assertProblem(404, 'not_found');
    }
}
