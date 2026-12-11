<?php

declare(strict_types=1);

namespace App\Model;

use App\Exception\InvalidScheduleException;

/**
 * When a session takes place: its date and time as people at the test centre
 * read them, the centre's timezone, and the same moment in UTC.
 *
 * Sessions happen in several EMEA timezones, so the local values are what we
 * show, while the UTC instant is what we sort on and compare with "now".
 */
final readonly class SessionSchedule
{
    private function __construct(
        /** Local date, "Y-m-d" */
        public string $date,
        /** Local time, "H:i" */
        public string $time,
        /** IANA timezone of the test centre, e.g. "Europe/Paris" */
        public string $timezone,
        public \DateTimeImmutable $startsAt,
    ) {
    }

    /**
     * @throws InvalidScheduleException
     */
    public static function at(string $date, string $time, string $timezone): self
    {
        if (!\in_array($timezone, \DateTimeZone::listIdentifiers(), true)) {
            throw new InvalidScheduleException(\sprintf('"%s" is not a known timezone.', $timezone));
        }
        if (1 !== preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $date, $parts) || !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1])) {
            throw new InvalidScheduleException(\sprintf('"%s" is not a valid date (expected YYYY-MM-DD).', $date));
        }
        if (1 !== preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) {
            throw new InvalidScheduleException(\sprintf('"%s" is not a valid time (expected HH:MM).', $time));
        }

        $local = \DateTimeImmutable::createFromFormat('!Y-m-d H:i', $date.' '.$time, new \DateTimeZone($timezone));
        \assert($local instanceof \DateTimeImmutable);

        // PHP silently moves a time skipped by a daylight saving change
        // (02:30 on the last Sunday of March in Paris) to the next hour.
        // During the autumn change, a time that happens twice is read as
        // the second one (winter time).
        if ($local->format('Y-m-d H:i') !== $date.' '.$time) {
            throw new InvalidScheduleException(\sprintf('%s %s does not exist in %s (daylight saving time change).', $date, $time, $timezone));
        }

        return new self($date, $time, $timezone, $local->setTimezone(new \DateTimeZone('UTC')));
    }
}
