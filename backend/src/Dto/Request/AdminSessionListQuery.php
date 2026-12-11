<?php

declare(strict_types=1);

namespace App\Dto\Request;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Query string of GET /api/admin/sessions: the upcoming sessions (soonest
 * first) or the past ones (latest first), filtered by language and date.
 */
final class AdminSessionListQuery
{
    use LanguageAndDateFilters;

    public const string UPCOMING = 'upcoming';
    public const string PAST = 'past';

    #[Assert\Range(min: 1, max: 100_000)]
    public int $page = 1;

    #[Assert\Range(min: 1, max: SessionListQuery::MAX_LIMIT)]
    public int $limit = SessionListQuery::DEFAULT_LIMIT;

    #[Assert\Choice(choices: [self::UPCOMING, self::PAST])]
    public string $period = self::UPCOMING;

    public function offset(): int
    {
        return ($this->page - 1) * $this->limit;
    }
}
