<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class SessionHasReservationsException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This session has reservations: it cannot be deleted.');
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_CONFLICT;
    }

    public function getErrorCode(): string
    {
        return 'session_has_reservations';
    }
}
