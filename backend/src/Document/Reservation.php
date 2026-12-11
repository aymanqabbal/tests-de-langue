<?php

declare(strict_types=1);

namespace App\Document;

use App\Repository\ReservationRepository;
use Doctrine\ODM\MongoDB\Mapping\Attribute as ODM;

/**
 * A seat a user booked in a test session. Cancelling deletes it.
 *
 * The unique index is what guarantees nobody holds two seats in the same
 * session, even when two requests arrive at the same moment.
 */
#[ODM\Document(collection: 'reservations', repositoryClass: ReservationRepository::class)]
#[ODM\UniqueIndex(keys: ['user' => 'asc', 'session' => 'asc'])]
#[ODM\Index(keys: ['session' => 'asc', 'reservedAt' => 'asc'])]
class Reservation
{
    #[ODM\Id]
    private ?string $id = null;

    #[ODM\ReferenceOne(name: 'user_id', targetDocument: User::class, storeAs: 'id')]
    private User $user;

    #[ODM\ReferenceOne(name: 'session_id', targetDocument: TestSession::class, storeAs: 'id')]
    private TestSession $session;

    #[ODM\Field(type: 'date_immutable')]
    private \DateTimeImmutable $reservedAt;

    public function __construct(User $user, TestSession $session, \DateTimeImmutable $now)
    {
        $this->user = $user;
        $this->session = $session;
        $this->reservedAt = $now;
    }

    public function getId(): ?string
    {
        return $this->id;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function getSession(): TestSession
    {
        return $this->session;
    }

    public function getReservedAt(): \DateTimeImmutable
    {
        return $this->reservedAt;
    }
}
