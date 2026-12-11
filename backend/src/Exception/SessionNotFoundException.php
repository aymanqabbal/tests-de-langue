<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class SessionNotFoundException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This session does not exist.');
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_NOT_FOUND;
    }

    public function getErrorCode(): string
    {
        return 'session_not_found';
    }
}
