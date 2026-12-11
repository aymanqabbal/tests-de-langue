#!/bin/sh
set -e

# node_modules is a Docker volume (Linux binaries, kept off the host): install
# the dependencies on the first start, and again whenever package-lock.json has
# changed since the last install (git pull, dependency added...)
if ! cmp -s package-lock.json node_modules/.installed-package-lock.json; then
    npm ci --no-audit --no-fund
    cp package-lock.json node_modules/.installed-package-lock.json
    # Turbopack's dev cache can still point at files of the previous install
    rm -rf .next/dev
fi

exec "$@"
