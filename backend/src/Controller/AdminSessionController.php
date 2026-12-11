<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\Request\AdminSessionListQuery;
use App\Dto\Request\TestSessionInput;
use App\Dto\Response\PaginatedResponse;
use App\Dto\Response\Pagination;
use App\Dto\Response\SessionReservationResponse;
use App\Dto\Response\TestSessionResponse;
use App\Service\ReservationService;
use App\Service\TestSessionService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Session management. Everything under /api/admin requires ROLE_ADMIN (see
 * access_control in security.yaml); the attribute repeats it as a safety net.
 */
#[AsController]
#[IsGranted('ROLE_ADMIN')]
#[Route('/api/admin/sessions', name: 'api_admin_sessions_')]
final class AdminSessionController
{
    private const string ID = '[0-9a-f]{24}';

    public function __construct(
        private readonly TestSessionService $sessionService,
        private readonly ReservationService $reservationService,
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {
    }

    /**
     * Upcoming or past sessions, for the admin pages.
     *
     * GET /api/admin/sessions?period=upcoming|past&page=1&limit=10&language=&from=&to=
     */
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)]
        AdminSessionListQuery $query = new AdminSessionListQuery(),
    ): JsonResponse {
        [$sessions, $total] = $this->sessionService->listForAdmin($query);

        return new JsonResponse(new PaginatedResponse(
            array_map(TestSessionResponse::fromSession(...), $sessions),
            new Pagination($query->page, $query->limit, $total),
        ));
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(#[MapRequestPayload(acceptFormat: 'json')] TestSessionInput $input): JsonResponse
    {
        $session = $this->sessionService->create($input);

        return new JsonResponse(TestSessionResponse::fromSession($session), Response::HTTP_CREATED, [
            'Location' => $this->urlGenerator->generate('api_sessions_show', ['id' => $session->getId()]),
        ]);
    }

    #[Route('/{id}', name: 'update', requirements: ['id' => self::ID], methods: ['PUT'])]
    public function update(string $id, #[MapRequestPayload(acceptFormat: 'json')] TestSessionInput $input): JsonResponse
    {
        return new JsonResponse(TestSessionResponse::fromSession($this->sessionService->update($id, $input)));
    }

    /**
     * Who booked the session, in booking order.
     */
    #[Route('/{id}/reservations', name: 'reservations', requirements: ['id' => self::ID], methods: ['GET'])]
    public function reservations(string $id): JsonResponse
    {
        $reservations = $this->reservationService->listForSession($this->sessionService->get($id));

        return new JsonResponse(['items' => array_map(SessionReservationResponse::fromReservation(...), $reservations)]);
    }

    #[Route('/{id}', name: 'delete', requirements: ['id' => self::ID], methods: ['DELETE'])]
    public function delete(string $id): Response
    {
        $this->sessionService->delete($id);

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
