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
