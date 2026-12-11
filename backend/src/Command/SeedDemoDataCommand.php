<?php

declare(strict_types=1);

namespace App\Command;

use App\Document\Reservation;
use App\Document\TestSession;
use App\Document\User;
use App\Enum\Language;
use App\Model\SessionSchedule;
use App\Repository\TestSessionRepository;
use Doctrine\ODM\MongoDB\DocumentManager;
use Psr\Clock\ClockInterface;
use Random\Engine\Mt19937;
use Random\Randomizer;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

use function Symfony\Component\String\u;

/**
 * Demo data for a fresh install: an admin, a regular user, 38 other people,
 * 60 sessions in eight test centres (each in its own timezone) and their
 * reservations. Every booked seat is a real reservation document.
 *
 * The dates are relative to today, so the demo never goes stale. Everything
 * else comes from a random generator with a fixed seed: no Faker needed, and
 * every run makes the same choices.
 */
#[AsCommand(name: 'app:demo:seed', description: 'Fill an empty database with demo accounts, sessions and reservations')]
final class SeedDemoDataCommand
{
    public const string ADMIN_EMAIL = 'admin@example.com';
    public const string USER_EMAIL = 'user@example.com';

    public const int UPCOMING_SESSIONS = 56;
    public const int PAST_SESSIONS = 4;

    private const int RANDOM_SEED = 2026;

    /** Location, timezone and the languages tested there (mostly the first one) */
    private const array CENTRES = [
        ['London, Holborn Centre', 'Europe/London', [Language::English, Language::French, Language::Spanish]],
        ['Paris, Centre Opéra', 'Europe/Paris', [Language::French, Language::English, Language::German]],
        ['Berlin, Zentrum Mitte', 'Europe/Berlin', [Language::German, Language::English]],
        ['Madrid, Centro Retiro', 'Europe/Madrid', [Language::Spanish, Language::English, Language::Portuguese]],
        ['Rome, Centro Prati', 'Europe/Rome', [Language::Italian, Language::English]],
        ['Lisbon, Centro Baixa', 'Europe/Lisbon', [Language::Portuguese, Language::English, Language::Spanish]],
        ['Amsterdam, Centrum Zuid', 'Europe/Amsterdam', [Language::Dutch, Language::English, Language::German]],
        ['Dubai, Knowledge Park', 'Asia/Dubai', [Language::Arabic, Language::English, Language::French]],
    ];

    private const array TIMES = ['09:00', '10:30', '13:00', '14:30', '16:00'];

    /** Other people who booked seats. They can't sign in: nobody knows their password. */
    private const array CANDIDATES = [
        'Amira Haddad', 'Lucas Martin', 'Sofia Rossi', 'Jonas Becker', 'Inès Moreau', 'Mateo García', 'Emma de Vries',
        'Omar Benali', 'Chloé Dubois', 'Tiago Silva', 'Hannah Schmidt', 'Youssef El Amrani', 'Giulia Bianchi', 'Noah Jansen',
        'Léa Lefebvre', 'Karim Mansour', 'Anna Kowalska', 'Lukas Wagner', 'Marta Fernández', 'Ahmed Khalil', 'Clara Hoffmann',
        'Diego Torres', 'Fatima Idrissi', 'Pieter Visser', 'Elena Romano', 'Hugo Bernard', 'Laila Saleh', 'Rui Costa',
        'Julia Novak', 'Samir Toumi', 'Isabel Ortega', 'Thomas Müller', 'Nour Farah', 'Matteo Ricci', 'Sara Lindqvist',
        'Yasmine Bouzid', 'Daan Bakker', 'Camille Laurent',
    ];

    public function __construct(
        private readonly DocumentManager $documentManager,
        private readonly TestSessionRepository $sessions,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly ClockInterface $clock,
        #[Autowire(env: 'DEMO_ADMIN_PASSWORD')] private readonly string $adminPassword,
        #[Autowire(env: 'DEMO_USER_PASSWORD')] private readonly string $userPassword,
    ) {
    }

    public function __invoke(SymfonyStyle $io, #[Option(description: 'Delete every account, session and reservation first')] bool $force = false): int
    {
        if ($force) {
            foreach ([Reservation::class, TestSession::class, User::class] as $class) {
                $this->documentManager->getDocumentCollection($class)->deleteMany([]);
            }
            $this->documentManager->clear();
        } elseif (null !== $this->documentManager->getRepository(User::class)->findOneBy([])) {
            $io->note('The database already has accounts, nothing was added. Run the command with --force to start over.');

            return Command::SUCCESS;
        }

        $now = $this->clock->now();
        $random = new Randomizer(new Mt19937(self::RANDOM_SEED));

        [$admin, $adminPassword] = $this->createAccount('Demo Admin', self::ADMIN_EMAIL, $this->adminPassword, $now);
        $admin->promoteToAdmin($now);
        [$user, $userPassword] = $this->createAccount('Demo User', self::USER_EMAIL, $this->userPassword, $now);
        $candidates = $this->createCandidates($now);

        $reservations = 0;
        foreach ($this->plannedSessions($random, $now) as [$session, $booked, $bookedByUser]) {
            $people = $random->shuffleArray($candidates);
            if ($bookedByUser) {
                array_unshift($people, $user);
            }
            foreach (\array_slice($people, 0, $booked) as $person) {
                $this->documentManager->persist(new Reservation($person, $session, $this->bookingTime($random, $session, $now)));
                ++$reservations;
            }
        }

        $this->documentManager->flush();
        // The seat counts are never flushed with the sessions: fill them in from the reservations
        $this->sessions->recountReservedSeats();
        $this->documentManager->clear();

        $io->success(\sprintf(
            'Added 2 demo accounts, %d other candidates, %d sessions and %d reservations.',
            \count($candidates),
            self::UPCOMING_SESSIONS + self::PAST_SESSIONS,
            $reservations,
        ));
        $io->table(['Account', 'Email', 'Password'], [
            ['Admin', self::ADMIN_EMAIL, $adminPassword ?? 'the value of DEMO_ADMIN_PASSWORD'],
            ['User', self::USER_EMAIL, $userPassword ?? 'the value of DEMO_USER_PASSWORD'],
        ]);

        return Command::SUCCESS;
    }

    /**
     * @return array{User, string|null} the account, and its password when it was generated (to be shown once)
     */
    private function createAccount(string $name, string $email, string $password, \DateTimeImmutable $now): array
    {
        $generated = '' === $password ? rtrim(strtr(base64_encode(random_bytes(12)), '+/', '-_'), '=') : null;

        $account = new User($name, $email, $now);
        $account->setPassword($this->passwordHasher->hashPassword($account, $generated ?? $password), $now);
        $this->documentManager->persist($account);

        return [$account, $generated];
    }

    /**
     * @return list<User>
     */
    private function createCandidates(\DateTimeImmutable $now): array
    {
        $candidates = [];
        $hashedPassword = null;
        foreach (self::CANDIDATES as $name) {
            $candidate = new User($name, u($name)->ascii()->lower()->replace(' ', '.')->append('@example.com')->toString(), $now);
            // Hashed once: hashing is slow on purpose
            $hashedPassword ??= $this->passwordHasher->hashPassword($candidate, bin2hex(random_bytes(16)));
            $candidate->setPassword($hashedPassword, $now);
            $this->documentManager->persist($candidate);
            $candidates[] = $candidate;
        }

        return $candidates;
    }

    /**
     * Creates the sessions, each with the number of seats to book in it and
     * whether the demo user holds one of them.
     *
     * Upcoming sessions spread over the next three months: one in seven is
     * full, one in seven has a single seat left, one in seven is empty, the
     * others are partly booked. A few sessions are in the past, for the
     * admin's "past sessions" view.
     *
     * @return iterable<array{TestSession, int, bool}>
     */
    private function plannedSessions(Randomizer $random, \DateTimeImmutable $now): iterable
    {
        $createdAt = $now->modify('-1 month');
        $taken = [];

        for ($index = 0; $index < self::PAST_SESSIONS + self::UPCOMING_SESSIONS; ++$index) {
            [$location, $timezone, $languages] = self::CENTRES[$index % \count(self::CENTRES)];
            $language = $random->getInt(1, 10) <= 6 ? $languages[0] : $languages[$random->getInt(1, \count($languages) - 1)];

            $upcoming = $index - self::PAST_SESSIONS;
            $days = $upcoming < 0
                ? -$random->getInt(2, 21)
                : 1 + intdiv($upcoming * 89, self::UPCOMING_SESSIONS) + $random->getInt(0, 2);
            $day = $now->setTimezone(new \DateTimeZone($timezone))->modify(\sprintf('%+d days', $days));
            // Test centres are closed on Sundays
            if ('7' === $day->format('N')) {
                $day = $day->modify($upcoming < 0 ? '-1 day' : '+1 day');
            }

            // One session at a time in a centre
            $time = self::TIMES[$random->getInt(0, \count(self::TIMES) - 1)];
            while (isset($taken[$location.$day->format('Y-m-d').$time])) {
                $time = self::TIMES[(array_search($time, self::TIMES, true) + 1) % \count(self::TIMES)];
            }
            $taken[$location.$day->format('Y-m-d').$time] = true;

            if ($upcoming < 0) {
                $capacity = $random->getInt(6, 12);
                $booked = $random->getInt(2, $capacity);
            } elseif (3 === $upcoming % 7) {
                $capacity = [1, 6, 10, 15, 20][$random->getInt(0, 4)];
                $booked = $capacity;
            } elseif (5 === $upcoming % 7) {
                $capacity = [6, 8, 10, 12, 15][$random->getInt(0, 4)];
                $booked = $capacity - 1;
            } elseif (1 === $upcoming % 7) {
                $capacity = [8, 10, 12, 15, 20][$random->getInt(0, 4)];
                $booked = 0;
            } else {
                $capacity = [8, 10, 12, 15, 20][$random->getInt(0, 4)];
                $booked = $random->getInt(1, intdiv($capacity, 2));
            }

            // The demo user holds a seat in a full session and in two others, and has taken a test already
            $bookedByUser = \in_array($upcoming, [-2, 3, 9, 20], true);

            $session = new TestSession($language, SessionSchedule::at($day->format('Y-m-d'), $time, $timezone), $location, $capacity, $createdAt);
            $this->documentManager->persist($session);

            yield [$session, $booked, $bookedByUser];
        }
    }

    /**
     * A moment between the creation of the session and the earlier of its start and now.
     */
    private function bookingTime(Randomizer $random, TestSession $session, \DateTimeImmutable $now): \DateTimeImmutable
    {
        $from = $session->getCreatedAt();
        $until = min($now, $session->getStartsAt()->modify('-1 hour'));

        return $from->modify(\sprintf('+%d seconds', $random->getInt(0, max(0, $until->getTimestamp() - $from->getTimestamp()))));
    }
}
