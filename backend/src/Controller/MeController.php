<?php

declare(strict_types=1);

namespace App\Controller;

use App\Document\User;
use App\Dto\Request\UpdateProfileRequest;
use App\Dto\Response\UserResponse;
use App\Service\UserService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * The authenticated user's own account.
 */
#[AsController]
#[Route('/api/me', name: 'api_me_')]
final class MeController
{
    public function __construct(
        private readonly UserService $userService,
    ) {
    }

    #[Route('', name: 'show', methods: ['GET'])]
    public function show(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse(UserResponse::fromUser($user));
    }

    #[Route('', name: 'update', methods: ['PATCH'])]
    public function update(
        #[CurrentUser] User $user,
        #[MapRequestPayload(acceptFormat: 'json')] UpdateProfileRequest $request,
    ): JsonResponse {
        return new JsonResponse(UserResponse::fromUser($this->userService->updateProfile($user, $request)));
    }
}
