<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Everything under /api/admin requires ROLE_ADMIN (see access_control in
 * security.yaml); the attribute below repeats it as a second safety net.
 */
#[AsController]
#[IsGranted('ROLE_ADMIN')]
#[Route('/api/admin', name: 'api_admin_')]
final class AdminController
{
    /**
     * Lets an admin client check its access.
     */
    #[Route('/ping', name: 'ping', methods: ['GET'])]
    public function ping(): JsonResponse
    {
        return new JsonResponse(['status' => 'ok']);
    }
}
