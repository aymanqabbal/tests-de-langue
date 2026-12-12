<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Exception\ApiException;
use App\Http\ProblemResponse;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Routing\Exception\ExceptionInterface as RoutingException;
use Symfony\Component\Validator\ConstraintViolationListInterface;
use Symfony\Component\Validator\Exception\ValidationFailedException;

/**
 * Turns every exception thrown while handling an API request into an
 * "application/problem+json" response, so clients always get the same shape.
 */
final class ApiExceptionSubscriber implements EventSubscriberInterface
{
    private const array CODES_BY_STATUS = [
        Response::HTTP_BAD_REQUEST => 'bad_request',
        Response::HTTP_UNAUTHORIZED => 'unauthorized',
        Response::HTTP_FORBIDDEN => 'access_denied',
        Response::HTTP_NOT_FOUND => 'not_found',
        Response::HTTP_METHOD_NOT_ALLOWED => 'method_not_allowed',
        Response::HTTP_CONFLICT => 'conflict',
        Response::HTTP_UNSUPPORTED_MEDIA_TYPE => 'unsupported_media_type',
        Response::HTTP_UNPROCESSABLE_ENTITY => 'validation_failed',
        Response::HTTP_TOO_MANY_REQUESTS => 'too_many_requests',
        Response::HTTP_SERVICE_UNAVAILABLE => 'service_unavailable',
    ];

    public function __construct(
        #[Autowire('%kernel.debug%')]
        private readonly bool $debug,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        // Lower priority than the security exception listener (1), which first
        // converts authentication/authorization exceptions into HTTP ones.
        // The error is still logged by the framework's ErrorListener (0).
        return [KernelEvents::EXCEPTION => ['onKernelException', -64]];
    }

    public function onKernelException(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }

        $event->setResponse($this->createResponse($event->getThrowable()));
    }

    private function createResponse(\Throwable $exception): ProblemResponse
    {
        if ($exception instanceof ApiException) {
            return new ProblemResponse($exception->getStatusCode(), $exception->getErrorCode(), $exception->getMessage());
        }

        // Thrown by #[MapRequestPayload] / #[MapQueryString] when the payload is invalid
        if ($exception instanceof HttpExceptionInterface && $exception->getPrevious() instanceof ValidationFailedException) {
            return new ProblemResponse(
                Response::HTTP_UNPROCESSABLE_ENTITY,
                'validation_failed',
                'The request contains invalid data.',
                ['violations' => $this->formatViolations($exception->getPrevious()->getViolations())],
            );
        }

        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();
            // The router's messages repeat the URL as the backend received it,
            // internal host name included: the client already knows its URL
            $plain = '' === $exception->getMessage() || $exception->getPrevious() instanceof RoutingException;

            return new ProblemResponse(
                $status,
                self::CODES_BY_STATUS[$status] ?? 'http_error',
                $plain ? (Response::$statusTexts[$status] ?? 'Error') : $exception->getMessage(),
                headers: $exception->getHeaders(),
            );
        }

        // Never leak internal details (driver errors, file paths...) outside of debug mode
        return new ProblemResponse(
            Response::HTTP_INTERNAL_SERVER_ERROR,
            'internal_error',
            $this->debug ? $exception->getMessage() : 'An unexpected error occurred.',
        );
    }

    /**
     * @return list<array{propertyPath: string, message: string, code?: string}>
     */
    private function formatViolations(ConstraintViolationListInterface $violations): array
    {
        $formatted = [];
        foreach ($violations as $violation) {
            $item = [
                'propertyPath' => $violation->getPropertyPath(),
                'message' => (string) $violation->getMessage(),
            ];
            // Lets clients tell violations apart without parsing the English messages
            if (null !== $violation->getCode()) {
                $item['code'] = $violation->getCode();
            }
            $formatted[] = $item;
        }

        return $formatted;
    }
}
