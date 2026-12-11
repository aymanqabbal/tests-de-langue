<?php

declare(strict_types=1);

namespace App\Document;

use App\Enum\Language;
use App\Model\SessionSchedule;
use App\Repository\TestSessionRepository;
use Doctrine\ODM\MongoDB\Mapping\Attribute as ODM;

/**
 * A language test session people can book a seat in.
 *
 * The schedule is stored twice on purpose: the local date and time (what the
 * test centre announces, what lists are sorted and filtered on) and the UTC
 * instant (to know whether a session has started).
 */
#[ODM\Document(collection: 'sessions', repositoryClass: TestSessionRepository::class)]
#[ODM\Index(keys: ['date' => 'asc', 'time' => 'asc', 'startsAt' => 'asc', 'id' => 'asc'])]
#[ODM\Index(keys: ['language' => 'asc', 'date' => 'asc', 'time' => 'asc'])]
class TestSession
{
    #[ODM\Id]
    private ?string $id = null;

    #[ODM\Field(type: 'string', enumType: Language::class)]
    private Language $language;

    /** Local date, "Y-m-d" */
    #[ODM\Field(type: 'string')]
    private string $date;

    /** Local time, "H:i" */
    #[ODM\Field(type: 'string')]
    private string $time;

    #[ODM\Field(type: 'string')]
    private string $timezone;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $startsAt;

    #[ODM\Field(type: 'string')]
    private string $location;

    #[ODM\Field(type: 'int')]
    private int $capacity;

    /**
     * Seats already booked. Only changed with atomic updates, never by
     * flushing this document, so that two bookings can't take the same seat.
     */
    #[ODM\Field(type: 'int')]
    private int $reservedCount = 0;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $createdAt;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $updatedAt;

    public function __construct(Language $language, SessionSchedule $schedule, string $location, int $capacity, \DateTimeImmutable $now)
    {
        $this->language = $language;
        $this->date = $schedule->date;
        $this->time = $schedule->time;
        $this->timezone = $schedule->timezone;
        $this->startsAt = $schedule->startsAt;
        $this->location = trim($location);
        $this->capacity = $capacity;
        $this->createdAt = $now;
        $this->updatedAt = $now;
    }

    public function getId(): ?string
    {
        return $this->id;
    }

    public function getLanguage(): Language
    {
        return $this->language;
    }

    public function getDate(): string
    {
        return $this->date;
    }

    public function getTime(): string
    {
        return $this->time;
    }

    public function getTimezone(): string
    {
        return $this->timezone;
    }

    public function getStartsAt(): \DateTimeImmutable
    {
        return $this->startsAt;
    }

    public function getLocation(): string
    {
        return $this->location;
    }

    public function getCapacity(): int
    {
        return $this->capacity;
    }

    public function getReservedCount(): int
    {
        return $this->reservedCount;
    }

    public function getSeatsLeft(): int
    {
        return max(0, $this->capacity - $this->reservedCount);
    }

    public function isFull(): bool
    {
        return 0 === $this->getSeatsLeft();
    }

    public function hasStarted(\DateTimeImmutable $now): bool
    {
        return $this->startsAt <= $now;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }
}
