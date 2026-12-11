# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base image: Node.js 24 LTS
# ---------------------------------------------------------------------------
FROM node:24-alpine AS base

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false

# Next.js would keep an X-Forwarded-For header sent by the client: this sets
# it to the client's real address, the connection's or the one a reverse
# proxy added (see the file)
COPY --link docker/real-client-ip.mjs /usr/local/lib/real-client-ip.mjs
ENV NODE_OPTIONS=--import=/usr/local/lib/real-client-ip.mjs

# ---------------------------------------------------------------------------
# Dev image: the source code is bind-mounted, dependencies are installed on
# start into a volume, `next dev` serves the app with hot reload
# ---------------------------------------------------------------------------
FROM base AS dev

COPY --link --chmod=755 docker/dev-entrypoint.sh /usr/local/bin/dev-entrypoint

EXPOSE 3000

ENTRYPOINT ["dev-entrypoint"]
CMD ["npm", "run", "dev"]

# ---------------------------------------------------------------------------
# Production build
# ---------------------------------------------------------------------------
FROM base AS build

COPY --link package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY --link . ./
RUN npm run build

# ---------------------------------------------------------------------------
# Production image: only the standalone server Next.js builds (no source
# code, no dev dependencies), run by an unprivileged user
# ---------------------------------------------------------------------------
FROM base AS prod

ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

CMD ["node", "server.js"]
