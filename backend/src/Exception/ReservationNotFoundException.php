<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class ReservationNotFoundException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This reservation does not exist.');
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_NOT_FOUND;
    }

    public function getErrorCode(): string
    {
        return 'reservation_not_found';
    }
}
