<?php

declare(strict_types=1);

namespace App\Controller;

use App\Document\User;
use App\Dto\Response\UserResponse;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * The authenticated user's own account.
 */
#[AsController]
#[Route('/api/me', name: 'api_me_')]
final class MeController
{
    #[Route('', name: 'show', methods: ['GET'])]
    public function show(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse(UserResponse::fromUser($user));
    }
}
