<?php

declare(strict_types=1);

namespace App\Dto\Request;

use App\Enum\Language;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

/**
 * Query string of GET /api/sessions: pagination and filters. A filter is
 * either left out or given a value ("?language=" is refused).
 *
 * Properties rather than constructor arguments: the serializer can then skip
 * a value of the wrong type ("?page=abc") and report it as a violation.
 */
final class SessionListQuery
{
    public const int DEFAULT_LIMIT = 10;
    public const int MAX_LIMIT = 50;

    // The upper bound keeps the offset (page - 1) * limit a reasonable integer
    #[Assert\Range(min: 1, max: 100_000)]
    public int $page = 1;

    #[Assert\Range(min: 1, max: self::MAX_LIMIT)]
    public int $limit = self::DEFAULT_LIMIT;

    #[Assert\Choice(callback: [Language::class, 'values'])]
    public ?string $language = null;

    /** Sessions on this local date or after, "Y-m-d" */
    #[Assert\NotBlank(allowNull: true)]
    #[Assert\Date]
    public ?string $from = null;

    /** Sessions on this local date or before, "Y-m-d" */
    #[Assert\NotBlank(allowNull: true)]
    #[Assert\Date]
    public ?string $to = null;

    /** Only the sessions that still have a seat left */
    public bool $available = false;

    public function selectedLanguage(): ?Language
    {
        return null === $this->language ? null : Language::tryFrom($this->language);
    }

    public function offset(): int
    {
        return ($this->page - 1) * $this->limit;
    }

    #[Assert\Callback]
    public function validateDateRange(ExecutionContextInterface $context): void
    {
        // Dates in the "Y-m-d" format compare like strings
        if (null !== $this->from && null !== $this->to && $this->from > $this->to) {
            $context->buildViolation('The end date must be on or after the start date.')
                ->atPath('to')
                ->addViolation();
        }
    }
}
