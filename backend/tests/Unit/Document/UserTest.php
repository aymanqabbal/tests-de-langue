<?php

declare(strict_types=1);

namespace App\Tests\Unit\Document;

use App\Document\User;
use PHPUnit\Framework\TestCase;

final class UserTest extends TestCase
{
    public function testNormalizesItsNameAndEmail(): void
    {
        $user = new User('  Jane Doe ', '  Jane.Doe@EXAMPLE.com ', new \DateTimeImmutable());

        self::assertSame('Jane Doe', $user->getName());
        self::assertSame('jane.doe@example.com', $user->getEmail());
    }

    public function testEveryUserHasTheUserRole(): void
    {
        $user = new User('Jane Doe', 'jane@example.com', new \DateTimeImmutable());

        self::assertSame(['ROLE_USER'], $user->getRoles());
        self::assertFalse($user->isAdmin());
    }

    public function testCanBePromotedToAdminOnlyOnce(): void
    {
        $createdAt = new \DateTimeImmutable('2026-01-01');
        $promotedAt = new \DateTimeImmutable('2026-02-01');
        $user = new User('Jane Doe', 'jane@example.com', $createdAt);

        $user->promoteToAdmin($promotedAt);
        $user->promoteToAdmin(new \DateTimeImmutable('2026-03-01'));

        self::assertTrue($user->isAdmin());
        self::assertSame(['ROLE_ADMIN', 'ROLE_USER'], $user->getRoles());
        self::assertSame($promotedAt, $user->getUpdatedAt());
    }

    public function testCanBeRenamed(): void
    {
        $user = new User('Jane Doe', 'jane@example.com', new \DateTimeImmutable('2026-01-01'));
        $renamedAt = new \DateTimeImmutable('2026-02-01');

        $user->rename('  Jane Smith ', $renamedAt);

        self::assertSame('Jane Smith', $user->getName());
        self::assertSame($renamedAt, $user->getUpdatedAt());
    }

    public function testCanChangeItsEmail(): void
    {
        $user = new User('Jane Doe', 'jane@example.com', new \DateTimeImmutable('2026-01-01'));
        $changedAt = new \DateTimeImmutable('2026-02-01');

        $user->changeEmail(' Jane.Smith@EXAMPLE.com ', $changedAt);

        self::assertSame('jane.smith@example.com', $user->getEmail());
        self::assertSame($changedAt, $user->getUpdatedAt());
    }

    public function testUnchangedValuesKeepTheUpdateDate(): void
    {
        $createdAt = new \DateTimeImmutable('2026-01-01');
        $user = new User('Jane Doe', 'jane@example.com', $createdAt);

        $user->rename('Jane Doe ', new \DateTimeImmutable('2026-02-01'));
        $user->changeEmail('JANE@example.com', new \DateTimeImmutable('2026-02-01'));

        self::assertSame($createdAt, $user->getUpdatedAt());
    }

    public function testCannotBeAuthenticatedBeforeBeingPersisted(): void
    {
        $user = new User('Jane Doe', 'jane@example.com', new \DateTimeImmutable());

        $this->expectException(\LogicException::class);
        $user->getUserIdentifier();
    }
}
