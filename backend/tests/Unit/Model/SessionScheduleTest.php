<?php

declare(strict_types=1);

namespace App\Tests\Unit\Model;

use App\Exception\InvalidScheduleException;
use App\Model\SessionSchedule;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class SessionScheduleTest extends TestCase
{
    #[DataProvider('localTimes')]
    public function testConvertsTheLocalTimeToUtc(string $date, string $time, string $timezone, string $utc): void
    {
        self::assertSame($utc, SessionSchedule::at($date, $time, $timezone)->startsAt->format(\DateTimeInterface::ATOM));
    }

    /**
     * @return iterable<string, array{string, string, string, string}>
     */
    public static function localTimes(): iterable
    {
        yield 'Paris in winter' => ['2027-01-15', '09:30', 'Europe/Paris', '2027-01-15T08:30:00+00:00'];
        yield 'Paris in summer' => ['2027-07-01', '09:30', 'Europe/Paris', '2027-07-01T07:30:00+00:00'];
        yield 'Dubai' => ['2027-01-15', '09:30', 'Asia/Dubai', '2027-01-15T05:30:00+00:00'];
    }

    public function testRejectsATimeSkippedByTheChangeToSummerTime(): void
    {
        $this->expectException(InvalidScheduleException::class);

        // Clocks go from 02:00 to 03:00 that night
        SessionSchedule::at('2027-03-28', '02:30', 'Europe/Paris');
    }

    #[DataProvider('invalidSchedules')]
    public function testRejectsInvalidValues(string $date, string $time, string $timezone): void
    {
        $this->expectException(InvalidScheduleException::class);

        SessionSchedule::at($date, $time, $timezone);
    }

    /**
     * @return iterable<string, array{string, string, string}>
     */
    public static function invalidSchedules(): iterable
    {
        yield 'unknown timezone' => ['2027-01-15', '09:30', 'Europe/Pariss'];
        yield 'day that does not exist' => ['2027-02-30', '09:30', 'Europe/Paris'];
        yield 'hour that does not exist' => ['2027-01-15', '24:00', 'Europe/Paris'];
    }
}
