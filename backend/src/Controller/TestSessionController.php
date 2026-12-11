<?php

declare(strict_types=1);

namespace App\Controller;

use App\Document\TestSession;
use App\Document\User;
use App\Dto\Request\SessionListQuery;
use App\Dto\Response\PaginatedResponse;
use App\Dto\Response\Pagination;
use App\Dto\Response\TestSessionResponse;
use App\Service\ReservationService;
use App\Service\TestSessionService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[AsController]
#[Route('/api/sessions', name: 'api_sessions_')]
final class TestSessionController
{
    public function __construct(
        private readonly TestSessionService $sessionService,
        private readonly ReservationService $reservationService,
    ) {
    }

    /**
     * Upcoming sessions, by local date and time.
     *
     * GET /api/sessions?page=2&limit=10&language=fr&from=2027-01-01&to=2027-01-31&available=1
     */
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(
        #[CurrentUser] User $user,
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)]
        SessionListQuery $query = new SessionListQuery(),
    ): JsonResponse {
        [$sessions, $total] = $this->sessionService->listUpcoming($query);

        return new JsonResponse(new PaginatedResponse(
            $this->present($user, $sessions),
            new Pagination($query->page, $query->limit, $total),
        ));
    }

    // A malformed id can't match any session: 404 without querying MongoDB
    #[Route('/{id}', name: 'show', requirements: ['id' => '[0-9a-f]{24}'], methods: ['GET'])]
    public function show(#[CurrentUser] User $user, string $id): JsonResponse
    {
        return new JsonResponse($this->present($user, [$this->sessionService->get($id)])[0]);
    }

    /**
     * Adds to each session the user's own reservation, if they booked it.
     *
     * @param list<TestSession> $sessions
     *
     * @return list<TestSessionResponse>
     */
    private function present(User $user, array $sessions): array
    {
        $mine = $this->reservationService->idsBySession($user, $sessions);

        return array_map(
            static fn (TestSession $session): TestSessionResponse => TestSessionResponse::fromSession($session, $mine[(string) $session->getId()] ?? null),
            $sessions,
        );
    }
}
