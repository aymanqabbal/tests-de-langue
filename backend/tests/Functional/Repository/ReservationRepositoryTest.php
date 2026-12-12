<?php

declare(strict_types=1);

namespace App\Tests\Functional\Repository;

use App\Document\Reservation;
use App\Repository\MongoTransaction;
use App\Repository\ReservationRepository;
use App\Tests\Support\DatabaseTrait;
use MongoDB\BSON\ObjectId;
use MongoDB\Driver\Session;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

final class ReservationRepositoryTest extends KernelTestCase
{
    use DatabaseTrait;

    /**
     * Bookings are inserted within a transaction, outside the document
     * manager: the document must still be the one flush() writes.
     */
    public function testInsertWritesTheSameDocumentAsFlush(): void
    {
        self::bootKernel();
        $this->resetDatabase();
        $session = $this->createSession();
        $now = new \DateTimeImmutable('2027-01-10 12:00:00.123 UTC');
        $flushed = new Reservation($this->createUser(), $session, $now);
        $this->documentManager()->persist($flushed);
        $this->documentManager()->flush();

        $repository = static::getContainer()->get(ReservationRepository::class);
        $inserted = new Reservation($this->createUser('john@example.com'), $session, $now);
        $insertedId = static::getContainer()->get(MongoTransaction::class)->run(
            static fn (Session $transaction): string => $repository->insert($inserted, $transaction),
        );

        $flushedDocument = $this->stored((string) $flushed->getId());
        $insertedDocument = $this->stored($insertedId);
        self::assertSame(array_map(get_debug_type(...), $flushedDocument), array_map(get_debug_type(...), $insertedDocument));
        self::assertEquals($flushedDocument['session_id'], $insertedDocument['session_id']);
        self::assertEquals($flushedDocument['reservedAt'], $insertedDocument['reservedAt']);
    }

    /**
     * @return array<string, mixed>
     */
    private function stored(string $id): array
    {
        $collection = $this->documentManager()->getDocumentCollection(Reservation::class);
        $document = $collection->findOne(['_id' => new ObjectId($id)], ['typeMap' => ['root' => 'array']]);
        self::assertIsArray($document);

        return $document;
    }
}
