<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

/**
 * Too many requests changed the same data at once, for longer than a request
 * should wait (see MongoTransaction). Trying again a moment later works.
 */
final class TooBusyException extends ApiException
{
    public function __construct(?\Throwable $previous = null)
    {
        parent::__construct('Too many requests are changing the same data at once. Try again in a moment.', previous: $previous);
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_SERVICE_UNAVAILABLE;
    }

    public function getErrorCode(): string
    {
        return 'too_busy';
    }
}
