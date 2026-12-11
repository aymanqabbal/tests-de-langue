<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Document\User;
use App\Tests\Support\DatabaseTrait;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;

final class PromoteUserCommandTest extends KernelTestCase
{
    use DatabaseTrait;

    private CommandTester $command;

    protected function setUp(): void
    {
        $kernel = self::bootKernel();
        $this->resetDatabase();
        $this->command = new CommandTester((new Application($kernel))->find('app:user:promote'));
    }

    public function testGrantsTheAdminRole(): void
    {
        $user = $this->createUser('jane@example.com');

        $exitCode = $this->command->execute(['email' => ' JANE@example.com ']);

        self::assertSame(Command::SUCCESS, $exitCode);
        self::assertStringContainsString('jane@example.com is now an administrator', $this->command->getDisplay());
        self::assertTrue($this->reload($user)->isAdmin());
    }

    public function testDoesNothingForAnExistingAdmin(): void
    {
        $this->createUser('jane@example.com', admin: true);

        $exitCode = $this->command->execute(['email' => 'jane@example.com']);

        self::assertSame(Command::SUCCESS, $exitCode);
        self::assertStringContainsString('already an administrator', $this->command->getDisplay());
    }

    public function testFailsForAnUnknownEmail(): void
    {
        $exitCode = $this->command->execute(['email' => 'nobody@example.com']);

        self::assertSame(Command::FAILURE, $exitCode);
        self::assertStringContainsString('No user found', $this->command->getDisplay());
    }

    private function reload(User $user): User
    {
        $this->documentManager()->clear();
        $reloaded = $this->documentManager()->getRepository(User::class)->find($user->getId());
        self::assertInstanceOf(User::class, $reloaded);

        return $reloaded;
    }
}
