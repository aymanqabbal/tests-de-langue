<?php

declare(strict_types=1);

namespace App\Controller;

use App\Document\Reservation;
use App\Document\User;
use App\Dto\Request\CreateReservationRequest;
use App\Dto\Response\ReservationResponse;
use App\Security\Voter\ReservationVoter;
use App\Service\ReservationService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Core\Authorization\AuthorizationCheckerInterface;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[AsController]
final class ReservationController
{
    public function __construct(
        private readonly ReservationService $reservationService,
        private readonly AuthorizationCheckerInterface $authorization,
    ) {
    }

    /**
     * The current user's reservations, past ones included, the earliest session first.
     */
    #[Route('/api/me/reservations', name: 'api_me_reservations', methods: ['GET'])]
    public function list(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse(['items' => array_map($this->present(...), $this->reservationService->listFor($user))]);
    }

    #[Route('/api/reservations', name: 'api_reservations_create', methods: ['POST'])]
    public function create(
        #[CurrentUser] User $user,
        #[MapRequestPayload(acceptFormat: 'json')] CreateReservationRequest $request,
    ): JsonResponse {
        $reservation = $this->reservationService->reserve($user, (string) $request->sessionId);

        return new JsonResponse($this->present($reservation), Response::HTTP_CREATED);
    }

    #[Route('/api/reservations/{id}', name: 'api_reservations_cancel', requirements: ['id' => '[0-9a-f]{24}'], methods: ['DELETE'])]
    public function cancel(string $id): Response
    {
        $reservation = $this->reservationService->get($id);
        if (!$this->authorization->isGranted(ReservationVoter::CANCEL, $reservation)) {
            throw new AccessDeniedException('This reservation belongs to someone else.');
        }

        $this->reservationService->cancel($reservation);

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    private function present(Reservation $reservation): ReservationResponse
    {
        return ReservationResponse::fromReservation($reservation, $this->reservationService->canCancel($reservation));
    }
}
