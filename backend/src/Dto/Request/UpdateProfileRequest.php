<?php

declare(strict_types=1);

namespace App\Dto\Request;

use App\Document\User;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

/**
 * Body of PATCH /api/me: only the fields sent are changed, at least one is
 * required. Same rules as RegisterRequest, and anything else in the payload
 * ("roles", "password"...) is ignored.
 */
final class UpdateProfileRequest
{
    #[Assert\Sequentially([new Assert\NotBlank(allowNull: true), new Assert\Length(min: 2, max: 100)])]
    public readonly ?string $name;

    #[Assert\Sequentially([new Assert\NotBlank(allowNull: true), new Assert\Length(max: 180), new Assert\Email()])]
    public readonly ?string $email;

    public function __construct(?string $name = null, ?string $email = null)
    {
        $this->name = null === $name ? null : trim($name);
        $this->email = null === $email ? null : User::normalizeEmail($email);
    }

    #[Assert\Callback]
    public function validateNotEmpty(ExecutionContextInterface $context): void
    {
        if (null === $this->name && null === $this->email) {
            $context->buildViolation('Send at least one of the "name" and "email" fields.')->addViolation();
        }
    }
}
