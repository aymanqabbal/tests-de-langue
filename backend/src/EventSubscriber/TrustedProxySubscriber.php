<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Login throttling counts the attempts per client IP. Logins made through the
 * Next.js server all reach the API from its container: they would share one
 * counter, and a single person could lock everybody out.
 *
 * The Next.js server sends the browser's IP in X-Forwarded-For. Like nginx's
 * real_ip module, the request then takes that IP as its client IP, but only
 * when it comes from the frontend host (TRUSTED_PROXY_HOST). Anybody else
 * sending the header keeps their own IP, so a client can't choose the IP its
 * attempts are counted on.
 *
 * The host is given by name and resolved on each request, because the IP of
 * a container changes when it is recreated.
 */
final class TrustedProxySubscriber implements EventSubscriberInterface
{
    public function __construct(
        #[Autowire(env: 'TRUSTED_PROXY_HOST')]
        private readonly string $trustedHost,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        // Before the firewall (8), which throttles the logins
        return [KernelEvents::REQUEST => ['onKernelRequest', 64]];
    }

    public function onKernelRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();
        $forwardedFor = $request->headers->get('X-Forwarded-For');
        if (!$event->isMainRequest() || null === $forwardedFor || '' === $this->trustedHost) {
            return;
        }

        $trustedIps = gethostbynamel($this->trustedHost) ?: [];
        if (!\in_array($request->server->get('REMOTE_ADDR'), $trustedIps, true)) {
            return;
        }

        // The last address is the one the frontend added
        $addresses = explode(',', $forwardedFor);
        $clientIp = trim(end($addresses));
        if (false !== filter_var($clientIp, \FILTER_VALIDATE_IP)) {
            $request->server->set('REMOTE_ADDR', $clientIp);
        }
    }
}
