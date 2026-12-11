<?php

declare(strict_types=1);

namespace App\Security\Voter;

use App\Document\Reservation;
use App\Document\User;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\AccessDecisionManagerInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * A reservation can be cancelled by the person who made it, or by an admin.
 *
 * @extends Voter<string, Reservation>
 */
final class ReservationVoter extends Voter
{
    public const string CANCEL = 'RESERVATION_CANCEL';

    public function __construct(
        private readonly AccessDecisionManagerInterface $accessDecisionManager,
    ) {
    }

    protected function supports(string $attribute, mixed $subject): bool
    {
        return self::CANCEL === $attribute && $subject instanceof Reservation;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $user = $token->getUser();
        if (!$user instanceof User) {
            return false;
        }

        return $subject->getUser()->getId() === $user->getId()
            || $this->accessDecisionManager->decide($token, [User::ROLE_ADMIN]);
    }
}
