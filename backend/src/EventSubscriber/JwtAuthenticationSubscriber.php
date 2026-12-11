<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use App\Document\User;
use App\Dto\Response\UserResponse;
use App\Http\ProblemResponse;
use Lexik\Bundle\JWTAuthenticationBundle\Event\AuthenticationFailureEvent;
use Lexik\Bundle\JWTAuthenticationBundle\Event\AuthenticationSuccessEvent;
use Lexik\Bundle\JWTAuthenticationBundle\Events;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\TooManyLoginAttemptsAuthenticationException;

/**
 * Shapes the responses of the JWT authentication: the login payload, and
 * problem+json errors (instead of Lexik's default format) for every failure.
 */
final class JwtAuthenticationSubscriber implements EventSubscriberInterface
{
    public function __construct(
        #[Autowire('%env(int:JWT_TTL)%')]
        private readonly int $tokenTtl,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        return [
            Events::AUTHENTICATION_SUCCESS => 'onLoginSuccess',
            Events::AUTHENTICATION_FAILURE => 'onLoginFailure',
            Events::JWT_NOT_FOUND => 'onTokenNotFound',
            Events::JWT_INVALID => 'onTokenInvalid',
            Events::JWT_EXPIRED => 'onTokenExpired',
        ];
    }

    public function onLoginSuccess(AuthenticationSuccessEvent $event): void
    {
        $user = $event->getUser();
        if (!$user instanceof User) {
            return;
        }

        $event->setData([
            ...$event->getData(),
            'expiresIn' => $this->tokenTtl,
            'user' => UserResponse::fromUser($user),
        ]);
    }

    public function onLoginFailure(AuthenticationFailureEvent $event): void
    {
        $exception = $event->getException();
        if ($exception instanceof TooManyLoginAttemptsAuthenticationException) {
            $minutes = (int) ($exception->getMessageData()['%minutes%'] ?? 1);
            $event->setResponse(new ProblemResponse(
                Response::HTTP_TOO_MANY_REQUESTS,
                'too_many_attempts',
                \sprintf('Too many failed login attempts, please try again in %d minute(s).', $minutes),
                headers: ['Retry-After' => (string) ($minutes * 60)],
            ));

            return;
        }

        // Same answer for an unknown email and a wrong password
        $event->setResponse($this->unauthorized('invalid_credentials', 'Invalid email or password.'));
    }

    public function onTokenNotFound(AuthenticationFailureEvent $event): void
    {
        $event->setResponse($this->unauthorized('authentication_required', 'An access token is required to access this resource.'));
    }

    public function onTokenInvalid(AuthenticationFailureEvent $event): void
    {
        $event->setResponse($this->unauthorized('invalid_token', 'The access token is invalid.'));
    }

    public function onTokenExpired(AuthenticationFailureEvent $event): void
    {
        $event->setResponse($this->unauthorized('token_expired', 'The access token has expired, please log in again.'));
    }

    private function unauthorized(string $code, string $detail): ProblemResponse
    {
        return new ProblemResponse(Response::HTTP_UNAUTHORIZED, $code, $detail, headers: ['WWW-Authenticate' => 'Bearer']);
    }
}
