<?php

declare(strict_types=1);

namespace App\Dto\Request;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Query string of GET /api/sessions: pagination and filters. A filter is
 * either left out or given a value ("?language=" is refused).
 *
 * Properties rather than constructor arguments: the serializer can then skip
 * a value of the wrong type ("?page=abc") and report it as a violation.
 */
final class SessionListQuery
{
    use LanguageAndDateFilters;

    public const int DEFAULT_LIMIT = 10;
    public const int MAX_LIMIT = 50;

    // The upper bound keeps the offset (page - 1) * limit a reasonable integer
    #[Assert\Range(min: 1, max: 100_000)]
    public int $page = 1;

    #[Assert\Range(min: 1, max: self::MAX_LIMIT)]
    public int $limit = self::DEFAULT_LIMIT;

    /** Only the sessions that still have a seat left */
    public bool $available = false;

    public function offset(): int
    {
        return ($this->page - 1) * $this->limit;
    }
}
