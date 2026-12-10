# syntax=docker/dockerfile:1
# Server-only image for @emindray/server (build context: repo root).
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

WORKDIR /app/packages/server
EXPOSE 8080
CMD ["npm", "run", "start"]
