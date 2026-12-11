# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base image: Node.js 24 LTS
# ---------------------------------------------------------------------------
FROM node:24-alpine AS base

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false

# ---------------------------------------------------------------------------
# Dev image: the source code is bind-mounted, dependencies are installed on
# start into a volume, `next dev` serves the app with hot reload
# ---------------------------------------------------------------------------
FROM base AS dev

COPY --link --chmod=755 docker/dev-entrypoint.sh /usr/local/bin/dev-entrypoint

EXPOSE 3000

ENTRYPOINT ["dev-entrypoint"]
CMD ["npm", "run", "dev"]
