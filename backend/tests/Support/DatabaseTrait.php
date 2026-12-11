<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Document\TestSession;
use App\Document\User;
use App\Enum\Language;
use App\Model\SessionSchedule;
use Doctrine\ODM\MongoDB\DocumentManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Gives a test an empty database (with its indexes) and helpers to seed it.
 *
 * @mixin \Symfony\Bundle\FrameworkBundle\Test\KernelTestCase
 */
trait DatabaseTrait
{
    protected function resetDatabase(): void
    {
        $documentManager = $this->documentManager();
        $database = (string) $documentManager->getConfiguration()->getDefaultDB();

        // Safety net: never wipe a database that is not meant for tests
        if (!str_ends_with($database, '_test')) {
            throw new \LogicException(\sprintf('Refusing to reset the "%s" database: tests must use a "*_test" database.', $database));
        }

        $documentManager->getClient()->dropDatabase($database);
        $documentManager->getSchemaManager()->ensureIndexes();
        $documentManager->clear();
    }

    protected function documentManager(): DocumentManager
    {
        return static::getContainer()->get('doctrine_mongodb.odm.document_manager');
    }

    protected function createUser(
        string $email = 'jane@example.com',
        string $password = 'password123',
        string $name = 'Jane Doe',
        bool $admin = false,
    ): User {
        $now = new \DateTimeImmutable();
        $user = new User($name, $email, $now);
        $user->setPassword(static::getContainer()->get(UserPasswordHasherInterface::class)->hashPassword($user, $password), $now);
        if ($admin) {
            $user->promoteToAdmin($now);
        }

        $this->documentManager()->persist($user);
        $this->documentManager()->flush();

        return $user;
    }

    /**
     * A session at the given local date and time (Paris by default), with
     * $reserved seats already taken.
     */
    protected function createSession(
        string $date = '2027-01-15',
        string $time = '09:30',
        string $timezone = 'Europe/Paris',
        Language $language = Language::English,
        int $capacity = 10,
        int $reserved = 0,
        string $location = 'Paris — Centre Opéra',
    ): TestSession {
        $session = new TestSession($language, SessionSchedule::at($date, $time, $timezone), $location, $capacity, new \DateTimeImmutable());
        $this->documentManager()->persist($session);
        $this->documentManager()->flush();

        if ($reserved > 0) {
            // Like the real bookings: the counter only changes through atomic updates
            $this->documentManager()->createQueryBuilder(TestSession::class)
                ->updateOne()
                ->field('id')->equals($session->getId())
                ->field('reservedCount')->set($reserved)
                ->getQuery()
                ->execute();
            $this->documentManager()->refresh($session);
        }

        return $session;
    }
}
