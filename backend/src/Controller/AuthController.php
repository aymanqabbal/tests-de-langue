<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\Request\RegisterRequest;
use App\Dto\Response\UserResponse;
use App\Service\UserService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Exception\UnsupportedMediaTypeHttpException;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/api/auth', name: 'api_auth_')]
final class AuthController
{
    public function __construct(
        private readonly UserService $userService,
    ) {
    }

    #[Route('/register', name: 'register', methods: ['POST'])]
    public function register(#[MapRequestPayload(acceptFormat: 'json')] RegisterRequest $request): JsonResponse
    {
        $user = $this->userService->register($request);

        return new JsonResponse(UserResponse::fromUser($user), Response::HTTP_CREATED);
    }

    /**
     * Logging in is handled by the "json_login" authenticator of the "login"
     * firewall (see security.yaml), which answers with the JWT before this
     * action is reached. It only runs for non-JSON requests, which the
     * authenticator ignores.
     */
    #[Route('/login', name: 'login', methods: ['POST'])]
    public function login(): never
    {
        throw new UnsupportedMediaTypeHttpException('Send the credentials as JSON ("Content-Type: application/json").');
    }

    /**
     * Handled by the "logout" listener of the "api" firewall (see
     * security.yaml), which revokes the token and answers 204 No Content.
     */
    #[Route('/logout', name: 'logout', methods: ['POST'])]
    public function logout(): never
    {
        throw new \LogicException('This action is intercepted by the firewall logout listener.');
    }
}
