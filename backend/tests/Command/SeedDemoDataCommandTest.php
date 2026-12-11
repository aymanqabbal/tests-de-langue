<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Command\SeedDemoDataCommand;
use App\Document\Reservation;
use App\Document\TestSession;
use App\Document\User;
use App\Repository\ReservationRepository;
use App\Repository\UserRepository;
use App\Tests\Support\DatabaseTrait;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class SeedDemoDataCommandTest extends KernelTestCase
{
    use DatabaseTrait;

    private CommandTester $command;

    protected function setUp(): void
    {
        $kernel = self::bootKernel();
        $this->resetDatabase();
        $this->command = new CommandTester((new Application($kernel))->find('app:demo:seed'));
    }

    public function testFillsAnEmptyDatabase(): void
    {
        $exitCode = $this->command->execute([]);

        self::assertSame(Command::SUCCESS, $exitCode);

        // No password configured in the test environment: they are generated and printed
        $admin = $this->user(SeedDemoDataCommand::ADMIN_EMAIL);
        self::assertTrue($admin->isAdmin());
        self::assertTrue($this->passwordShownFor($admin));
        $user = $this->user(SeedDemoDataCommand::USER_EMAIL);
        self::assertFalse($user->isAdmin());
        self::assertTrue($this->passwordShownFor($user));
        self::assertSame(40, $this->documentManager()->getDocumentCollection(User::class)->countDocuments());

        $sessions = $this->documentManager()->getRepository(TestSession::class)->findAll();
        $now = new \DateTimeImmutable();
        $past = array_filter($sessions, static fn (TestSession $session): bool => $session->hasStarted($now));
        $full = array_filter($sessions, static fn (TestSession $session): bool => $session->isFull() && !$session->hasStarted($now));
        $empty = array_filter($sessions, static fn (TestSession $session): bool => 0 === $session->getReservedCount());
        self::assertCount(SeedDemoDataCommand::UPCOMING_SESSIONS + SeedDemoDataCommand::PAST_SESSIONS, $sessions);
        self::assertCount(SeedDemoDataCommand::PAST_SESSIONS, $past);
        self::assertNotEmpty($full);
        self::assertNotEmpty($empty);
        self::assertCount(8, array_unique(array_map(static fn (TestSession $session): string => $session->getTimezone(), $sessions)));

        // The seat counts match the reservations
        $reservations = static::getContainer()->get(ReservationRepository::class);
        foreach ($sessions as $session) {
            self::assertCount($session->getReservedCount(), $reservations->findForSession($session));
        }
        self::assertNotEmpty($reservations->findForUser($user));
    }

    public function testLeavesExistingDataAloneWithoutForce(): void
    {
        $this->createUser('jane@example.com');

        $exitCode = $this->command->execute([]);

        self::assertSame(Command::SUCCESS, $exitCode);
        self::assertStringContainsString('nothing was added', $this->command->getDisplay());
        self::assertSame(0, $this->documentManager()->getDocumentCollection(TestSession::class)->countDocuments());

        $this->command->execute(['--force' => true]);

        self::assertNull(static::getContainer()->get(UserRepository::class)->findOneByEmail('jane@example.com'));
        self::assertSame(1, $this->documentManager()->getDocumentCollection(User::class)->countDocuments(['email' => SeedDemoDataCommand::ADMIN_EMAIL]));
        self::assertGreaterThan(0, $this->documentManager()->getDocumentCollection(Reservation::class)->countDocuments());
    }

    private function user(string $email): User
    {
        $user = static::getContainer()->get(UserRepository::class)->findOneByEmail($email);
        self::assertInstanceOf(User::class, $user);

        return $user;
    }

    private function passwordShownFor(User $user): bool
    {
        self::assertSame(1, preg_match('/'.preg_quote($user->getEmail(), '/').'\s+(\S+)/', $this->command->getDisplay(), $match));

        return static::getContainer()->get(UserPasswordHasherInterface::class)->isPasswordValid($user, $match[1]);
    }
}
