<?php

declare(strict_types=1);

namespace App\Exception;

use Symfony\Component\HttpFoundation\Response;

final class CapacityBelowReservationsException extends ApiException
{
    public function __construct(int $reservedCount)
    {
        parent::__construct(\sprintf('The session already has %d reservations: its capacity cannot be lower.', $reservedCount));
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_CONFLICT;
    }

    public function getErrorCode(): string
    {
        return 'capacity_below_reserved';
    }
}
