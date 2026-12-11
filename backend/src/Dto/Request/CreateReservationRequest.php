<?php

declare(strict_types=1);

namespace App\Dto\Request;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/reservations. Who books is read from the token, never
 * from the body.
 */
final class CreateReservationRequest
{
    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Regex('/^[0-9a-f]{24}$/')])]
    public ?string $sessionId = null;
}
