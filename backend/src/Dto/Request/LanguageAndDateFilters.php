<?php

declare(strict_types=1);

namespace App\Dto\Request;

use App\Enum\Language;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

/**
 * Filters shared by the session lists (users and admins). A filter is either
 * left out or given a value ("?language=" is refused).
 */
trait LanguageAndDateFilters
{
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

    public function selectedLanguage(): ?Language
    {
        return null === $this->language ? null : Language::tryFrom($this->language);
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
