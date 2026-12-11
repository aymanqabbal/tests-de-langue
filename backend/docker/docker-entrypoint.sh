#!/bin/sh
set -e

if [ "$1" = 'frankenphp' ] || [ "$1" = 'php' ] || [ "$1" = 'bin/console' ]; then
    # In dev the code is bind-mounted without vendors: install them on first start
    if [ -z "$(ls -A vendor/ 2>/dev/null)" ]; then
        composer install --prefer-dist --no-progress --no-interaction
    fi
fi

if [ "$1" = 'frankenphp' ]; then
    # Create / update the MongoDB indexes declared on the documents (unique email, ...)
    php bin/console doctrine:mongodb:schema:update --skip-search-indexes --no-interaction
fi

exec docker-php-entrypoint "$@"
