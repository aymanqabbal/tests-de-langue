<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class EmailAlreadyUsedException extends ApiException
{
    public function __construct(?\Throwable $previous = null)
    {
        parent::__construct('This email address is already used by another account.', 0, $previous);
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_CONFLICT;
    }

    public function getErrorCode(): string
    {
        return 'email_already_used';
    }
}
