<?php

declare(strict_types=1);

namespace App\Dto\Request;

use App\Enum\Language;
use App\Model\SessionSchedule;
use App\Validator\ValidSessionSchedule;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/admin/sessions and PUT /api/admin/sessions/{id}: every
 * field is required.
 *
 * The schedule as a whole (a real moment, in the future) is only checked
 * once each field is valid on its own, hence the group sequence.
 */
#[Assert\GroupSequence(['TestSessionInput', 'Schedule'])]
#[ValidSessionSchedule(groups: ['Schedule'])]
final class TestSessionInput
{
    public const int MAX_CAPACITY = 500;

    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Choice(callback: [Language::class, 'values'])])]
    public ?string $language = null;

    /** Local date at the test centre, "Y-m-d" */
    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Date()])]
    public ?string $date = null;

    /** Local time at the test centre, "H:i" */
    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Time(withSeconds: false)])]
    public ?string $time = null;

    /** IANA timezone of the test centre, e.g. "Europe/Paris" */
    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Timezone()])]
    public ?string $timezone = null;

    #[Assert\Sequentially([new Assert\NotBlank(normalizer: 'trim'), new Assert\Length(max: 255, normalizer: 'trim')])]
    public ?string $location = null;

    #[Assert\Sequentially([new Assert\NotNull(), new Assert\Range(min: 1, max: self::MAX_CAPACITY)])]
    public ?int $capacity = null;

    /**
     * Only once the input is valid.
     */
    public function selectedLanguage(): Language
    {
        return Language::from((string) $this->language);
    }

    /**
     * Only once each field is valid.
     *
     * @throws \App\Exception\InvalidScheduleException for a time skipped by a daylight saving change
     */
    public function schedule(): SessionSchedule
    {
        return SessionSchedule::at((string) $this->date, (string) $this->time, (string) $this->timezone);
    }
}
