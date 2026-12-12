<?php

declare(strict_types=1);

namespace App\Controller;

use App\Repository\MongoTransaction;
use Doctrine\ODM\MongoDB\DocumentManager;
use MongoDB\Driver\Exception\Exception as MongoDriverException;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Health probe used by Docker and monitoring: the API is only considered
 * healthy when MongoDB answers a ping and runs as a replica set (bookings
 * use transactions).
 */
#[AsController]
final class HealthController
{
    public function __construct(
        private readonly DocumentManager $documentManager,
        private readonly MongoTransaction $transaction,
        private readonly LoggerInterface $logger,
    ) {
    }

    #[Route('/api/health', name: 'api_health', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        try {
            $this->documentManager->getClient()->selectDatabase('admin')->command(['ping' => 1]);
            if ($this->transaction->areSupported()) {
                $response = new JsonResponse(['status' => 'ok', 'mongo' => 'ok']);
            } else {
                $this->logger->error('Health check failed: MongoDB runs standalone, but bookings need a replica set.');
                $response = new JsonResponse(['status' => 'error', 'mongo' => 'not_a_replica_set'], Response::HTTP_SERVICE_UNAVAILABLE);
            }
        } catch (MongoDriverException $exception) {
            $this->logger->error('Health check failed: MongoDB is unreachable.', ['exception' => $exception]);
            $response = new JsonResponse(['status' => 'error', 'mongo' => 'unreachable'], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }
}
