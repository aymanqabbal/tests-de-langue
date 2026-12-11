<?php

declare(strict_types=1);

namespace App\Http;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * An error response following RFC 9457 (Problem Details for HTTP APIs),
 * extended with a stable "code" member that clients can switch on.
 */
final class ProblemResponse extends JsonResponse
{
    /**
     * @param array<string, mixed>                $extra   additional members (e.g. "violations")
     * @param array<string, string|list<string>> $headers
     */
    public function __construct(int $status, string $code, string $detail, array $extra = [], array $headers = [])
    {
        parent::__construct(
            [
                'type' => 'about:blank',
                'title' => Response::$statusTexts[$status] ?? 'Error',
                'status' => $status,
                'code' => $code,
                'detail' => $detail,
            ] + $extra,
            $status,
            ['Content-Type' => 'application/problem+json'] + $headers,
        );
    }
}
