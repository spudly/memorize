# syntax=docker/dockerfile:1
# Multi-stage image for @emindray/server (build context: repo root).
# Mirrors Eciperay (#198): the build stage compiles @emindray/web and
# the runner ships its dist inside the server image, so the one Fly
# app serves the API and the web app at a single origin.

FROM node:26-bookworm-slim AS build
WORKDIR /app
ENV HUSKY=0

COPY package.json package-lock.json ./
COPY packages/types/package.json packages/types/
COPY packages/client/package.json packages/client/
COPY packages/web/package.json packages/web/
COPY packages/app/package.json packages/app/
COPY packages/server/package.json packages/server/

RUN npm ci --ignore-scripts --legacy-peer-deps \
  --workspace=@emindray/web \
  --workspace=@emindray/client \
  --workspace=@emindray/types \
  --include-workspace-root

COPY packages/types packages/types
COPY packages/client packages/client
COPY packages/web packages/web
COPY scripts scripts
COPY tsconfig.base.json tsconfig.json turbo.json ./

# Vite inlines VITE_* values at build time. VITE_USE_GOSPEL_PROXY
# defaults to 1 (matching packages/web/.env.production): production
# builds search through this server's same-origin gospel proxy.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_SERVER_URL
ARG VITE_USE_GOSPEL_PROXY=1
ENV VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
ENV VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
ENV VITE_SERVER_URL=${VITE_SERVER_URL}
ENV VITE_USE_GOSPEL_PROXY=${VITE_USE_GOSPEL_PROXY}

RUN npx turbo build --filter=@emindray/web

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HUSKY=0
ENV HOST=0.0.0.0

COPY package.json package-lock.json ./
COPY packages/types/package.json packages/types/
COPY packages/client/package.json packages/client/
COPY packages/web/package.json packages/web/
COPY packages/app/package.json packages/app/
COPY packages/server/package.json packages/server/

RUN npm ci --omit=dev --ignore-scripts --legacy-peer-deps --workspace=@emindray/server --include-workspace-root

COPY packages/server packages/server
COPY --from=build /app/packages/web/dist packages/web/dist

WORKDIR /app/packages/server
EXPOSE 8080
CMD ["npm", "run", "start"]
