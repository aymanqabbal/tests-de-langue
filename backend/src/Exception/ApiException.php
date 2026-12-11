<?php

declare(strict_types=1);

namespace App\Exception;

/**
 * Base class for the business errors the API exposes to its clients.
 *
 * Each error has an HTTP status and a stable machine-readable code (e.g.
 * "email_already_used") that clients can rely on, while the message is a
 * human-readable explanation.
 */
abstract class ApiException extends \RuntimeException
{
    abstract public function getStatusCode(): int;

    abstract public function getErrorCode(): string;
}
