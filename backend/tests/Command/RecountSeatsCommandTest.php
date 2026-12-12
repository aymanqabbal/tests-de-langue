<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Tests\Support\DatabaseTrait;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;

final class RecountSeatsCommandTest extends KernelTestCase
{
    use DatabaseTrait;

    public function testRebuildsTheSeatCountsFromTheReservations(): void
    {
        $kernel = self::bootKernel();
        $this->resetDatabase();
        // A seat taken for nobody, as a booking interrupted before bookings were transactions left it
        $drifted = $this->createSession(reserved: 2);
        $this->documentManager()->persist(new Reservation($this->createUser(), $drifted, new \DateTimeImmutable()));
        $empty = $this->createSession(time: '14:00', reserved: 1);
        $right = $this->createSession(time: '16:00');
        $this->documentManager()->flush();

        $command = new CommandTester((new Application($kernel))->find('app:sessions:recount'));
        $exitCode = $command->execute([]);

        self::assertSame(Command::SUCCESS, $exitCode);
        self::assertStringContainsString('2 seat count(s) corrected', $command->getDisplay());
        self::assertSame(1, $this->reservedCount($drifted));
        self::assertSame(0, $this->reservedCount($empty));
        self::assertSame(0, $this->reservedCount($right));
    }

    private function reservedCount(TestSession $session): int
    {
        $this->documentManager()->refresh($session);

        return $session->getReservedCount();
    }
}
