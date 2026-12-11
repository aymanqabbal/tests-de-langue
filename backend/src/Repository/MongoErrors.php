<?php

declare(strict_types=1);

namespace App\Repository;

use MongoDB\Driver\Exception\ServerException;

final class MongoErrors
{
    private const int DUPLICATE_KEY = 11000;

    /**
     * True when a write was rejected by a unique index. Unique indexes are the
     * last line of defense against races that application checks cannot see.
     */
    public static function isDuplicateKey(\Throwable $exception): bool
    {
        return $exception instanceof ServerException && self::DUPLICATE_KEY === $exception->getCode();
    }
}
