<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\Request\SessionListQuery;
use App\Dto\Response\PaginatedResponse;
use App\Dto\Response\Pagination;
use App\Dto\Response\TestSessionResponse;
use App\Service\TestSessionService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/api/sessions', name: 'api_sessions_')]
final class TestSessionController
{
    public function __construct(
        private readonly TestSessionService $sessionService,
    ) {
    }

    /**
     * Upcoming sessions, by local date and time: GET /api/sessions?page=2&limit=10&language=fr&from=2027-01-01&to=2027-01-31&available=1
     */
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)]
        SessionListQuery $query = new SessionListQuery(),
    ): JsonResponse {
        [$sessions, $total] = $this->sessionService->listUpcoming($query);

        return new JsonResponse(new PaginatedResponse(
            array_map(TestSessionResponse::fromSession(...), $sessions),
            new Pagination($query->page, $query->limit, $total),
        ));
    }

    // A malformed id can't match any session: 404 without querying MongoDB
    #[Route('/{id}', name: 'show', requirements: ['id' => '[0-9a-f]{24}'], methods: ['GET'])]
    public function show(string $id): JsonResponse
    {
        return new JsonResponse(TestSessionResponse::fromSession($this->sessionService->get($id)));
    }
}
