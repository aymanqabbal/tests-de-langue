# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base image: PHP 8.4 served by FrankenPHP (Caddy) + the extensions we need
# ---------------------------------------------------------------------------
FROM dunglas/frankenphp:1-php8.4 AS base

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends acl file git unzip \
    && rm -rf /var/lib/apt/lists/*

RUN set -eux; \
    install-php-extensions \
        @composer \
        apcu \
        intl \
        mongodb \
        opcache \
        zip

# https://getcomposer.org/doc/03-cli.md#composer-allow-superuser
ENV COMPOSER_ALLOW_SUPERUSER=1

# Plain HTTP inside the container, TLS is not this container's job
ENV SERVER_NAME=:80

COPY --link docker/php/conf.d/10-app.ini $PHP_INI_DIR/conf.d/
COPY --link --chmod=755 docker/docker-entrypoint.sh /usr/local/bin/docker-entrypoint

ENTRYPOINT ["docker-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]

# ---------------------------------------------------------------------------
# Dev image: the source code is bind-mounted, vendors are installed on start
# ---------------------------------------------------------------------------
FROM base AS dev

ENV APP_ENV=dev

RUN mv "$PHP_INI_DIR/php.ini-development" "$PHP_INI_DIR/php.ini"

# Code coverage for PHPUnit (`make coverage`)
RUN install-php-extensions pcov

# ---------------------------------------------------------------------------
# Production image: the code is copied in, without the dev dependencies, with
# an optimised autoloader and a warmed-up cache
# ---------------------------------------------------------------------------
FROM base AS prod

ENV APP_ENV=prod

RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY --link docker/php/conf.d/20-app.prod.ini $PHP_INI_DIR/conf.d/

# The dependencies first: this layer is only rebuilt when they change
COPY --link composer.* symfony.* ./
RUN set -eux; \
    composer install --no-cache --prefer-dist --no-dev --no-autoloader --no-scripts --no-progress

COPY --link . ./
RUN set -eux; \
    mkdir -p var/cache var/log; \
    composer dump-autoload --classmap-authoritative --no-dev; \
    composer dump-env prod; \
    composer run-script --no-dev post-install-cmd; \
    chmod +x bin/console
