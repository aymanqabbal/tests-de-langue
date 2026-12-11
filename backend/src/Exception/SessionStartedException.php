<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class SessionStartedException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This session has already started.');
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_CONFLICT;
    }

    public function getErrorCode(): string
    {
        return 'session_started';
    }
}
