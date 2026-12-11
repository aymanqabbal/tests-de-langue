<?php

declare(strict_types=1);

namespace App\Controller;

use Doctrine\ODM\MongoDB\DocumentManager;
use MongoDB\Driver\Exception\Exception as MongoDriverException;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Health probe used by Docker and monitoring: the API is only considered
 * healthy when MongoDB answers a ping.
 */
#[AsController]
final class HealthController
{
    public function __construct(
        private readonly DocumentManager $documentManager,
        private readonly LoggerInterface $logger,
    ) {
    }

    #[Route('/api/health', name: 'api_health', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        try {
            $this->documentManager->getClient()->selectDatabase('admin')->command(['ping' => 1]);
            $response = new JsonResponse(['status' => 'ok', 'mongo' => 'ok']);
        } catch (MongoDriverException $exception) {
            $this->logger->error('Health check failed: MongoDB is unreachable.', ['exception' => $exception]);
            $response = new JsonResponse(['status' => 'error', 'mongo' => 'unreachable'], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }
}
