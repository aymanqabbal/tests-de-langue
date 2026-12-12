<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\ApiTestCase;

final class HealthTest extends ApiTestCase
{
    public function testReportsMongoDbAsReachable(): void
    {
        $body = $this->requestJson('GET', '/api/health');

        self::assertResponseIsSuccessful();
        self::assertSame(['status' => 'ok', 'mongo' => 'ok'], $body);
    }

    public function testUnknownRoutesReturnAProblem(): void
    {
        $body = $this->requestJson('GET', '/api/does-not-exist');

        self::assertProblem(404, 'not_found');
        self::assertSame('Not Found', $body['detail']);
    }

    public function testWrongMethodReturnsAProblemWithTheAllowedMethods(): void
    {
        $this->requestJson('DELETE', '/api/health');

        self::assertProblem(405, 'method_not_allowed');
        self::assertResponseHeaderSame('Allow', 'GET');
    }
}
