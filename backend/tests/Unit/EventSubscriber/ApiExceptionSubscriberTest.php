<?php

declare(strict_types=1);

namespace App\Tests\Unit\EventSubscriber;

use App\EventSubscriber\ApiExceptionSubscriber;
use App\Exception\EmailAlreadyUsedException;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\HttpKernelInterface;
use Symfony\Component\Routing\Exception\ResourceNotFoundException;
use Symfony\Component\Validator\ConstraintViolation;
use Symfony\Component\Validator\ConstraintViolationList;
use Symfony\Component\Validator\Exception\ValidationFailedException;

final class ApiExceptionSubscriberTest extends TestCase
{
    public function testLeavesNonApiRequestsAlone(): void
    {
        $event = $this->dispatch(new \RuntimeException('boom'), path: '/not-the-api');

        self::assertNull($event->getResponse());
    }

    public function testMapsApiExceptionsToTheirStatusAndCode(): void
    {
        $body = $this->problem($this->dispatch(new EmailAlreadyUsedException()), 409);

        self::assertSame('email_already_used', $body['code']);
        self::assertSame('This email address is already used by another account.', $body['detail']);
    }

    public function testKeepsTheStatusAndHeadersOfHttpExceptions(): void
    {
        $event = $this->dispatch(new MethodNotAllowedHttpException(['GET', 'POST']));

        $body = $this->problem($event, 405);
        self::assertSame('method_not_allowed', $body['code']);
        self::assertSame('GET, POST', $event->getResponse()?->headers->get('Allow'));
    }

    public function testDoesNotRepeatTheUrlTheRouterReceived(): void
    {
        $exception = new NotFoundHttpException(
            'No route found for "DELETE http://backend/api/reservations/abc"',
            new ResourceNotFoundException(),
        );

        $body = $this->problem($this->dispatch($exception), 404);

        self::assertSame('not_found', $body['code']);
        self::assertSame('Not Found', $body['detail']);
    }

    public function testListsTheValidationViolations(): void
    {
        $violations = new ConstraintViolationList([
            new ConstraintViolation('This value should not be blank.', null, [], null, 'name', ''),
        ]);
        $exception = new HttpException(422, 'Invalid payload', new ValidationFailedException(null, $violations));

        $body = $this->problem($this->dispatch($exception), 422);

        self::assertSame('validation_failed', $body['code']);
        self::assertSame([['propertyPath' => 'name', 'message' => 'This value should not be blank.']], $body['violations']);
    }

    public function testHidesInternalErrorDetailsOutsideOfDebugMode(): void
    {
        $body = $this->problem($this->dispatch(new \RuntimeException('SQL password is hunter2'), debug: false), 500);

        self::assertSame('internal_error', $body['code']);
        self::assertSame('An unexpected error occurred.', $body['detail']);
    }

    public function testShowsInternalErrorDetailsInDebugMode(): void
    {
        $body = $this->problem($this->dispatch(new \RuntimeException('Something broke'), debug: true), 500);

        self::assertSame('Something broke', $body['detail']);
    }

    private function dispatch(\Throwable $exception, string $path = '/api/anything', bool $debug = false): ExceptionEvent
    {
        $kernel = $this->createStub(HttpKernelInterface::class);
        $event = new ExceptionEvent($kernel, Request::create($path), HttpKernelInterface::MAIN_REQUEST, $exception);

        (new ApiExceptionSubscriber($debug))->onKernelException($event);

        return $event;
    }

    /**
     * @return array<string, mixed>
     */
    private function problem(ExceptionEvent $event, int $expectedStatus): array
    {
        $response = $event->getResponse();
        self::assertInstanceOf(Response::class, $response);
        self::assertSame($expectedStatus, $response->getStatusCode());
        self::assertSame('application/problem+json', $response->headers->get('Content-Type'));

        $body = json_decode((string) $response->getContent(), true);
        self::assertIsArray($body);
        self::assertSame($expectedStatus, $body['status']);

        return $body;
    }
}
