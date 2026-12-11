<?php

declare(strict_types=1);

namespace App\Dto\Request;

use App\Document\User;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of POST /api/auth/register.
 *
 * Only these fields are read from the payload: anything else (e.g. "roles")
 * is ignored, so a client cannot grant itself privileges.
 */
final class RegisterRequest
{
    // Sequentially: report only the first failing rule of each field
    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Length(min: 2, max: 100)])]
    public readonly string $name;

    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Length(max: 180), new Assert\Email()])]
    public readonly string $email;

    #[Assert\Sequentially([new Assert\NotBlank(), new Assert\Length(min: 8, max: 4096)])]
    public readonly string $password;

    public function __construct(string $name = '', string $email = '', string $password = '')
    {
        $this->name = trim($name);
        $this->email = User::normalizeEmail($email);
        $this->password = $password;
    }
}
