<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class AlreadyReservedException extends ApiException
{
    public function __construct(?\Throwable $previous = null)
    {
        parent::__construct('You have already booked this session.', previous: $previous);
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_CONFLICT;
    }

    public function getErrorCode(): string
    {
        return 'already_reserved';
    }
}
