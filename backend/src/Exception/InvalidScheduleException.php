<?php

declare(strict_types=1);

namespace App\Exception;

/**
 * A date, time and timezone that don't describe a real moment.
 */
final class InvalidScheduleException extends \InvalidArgumentException
{
}
