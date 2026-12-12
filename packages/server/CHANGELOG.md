# @emindray/server

## 0.1.3

### Patch Changes

- f4338d3: Serve the web app from the Fly server (#198, mirroring Eciperay): in production the server now serves the built @emindray/web dist with an SPA fallback mounted after the /api routes (API paths never fall through to the SPA), the server Dockerfile builds @emindray/web and ships its dist in the image, and the server answers the web app's same-origin /api scripture-search proxy endpoints (search/get/list/related/citations) itself, injecting the GOSPEL_ENGINE_API_KEY secret server-side. PR previews deploy as Fly review apps (pr-<number>-emindray.fly.dev) instead of Vercel. Vercel retirement follows once Fly serving is verified in production and previews.

## 0.1.2

### Patch Changes

- 7aca9bd: Fix the server Docker build failing with "Missing: tailwindcss@4.3.5 from lock file": the repo resolves peers the legacy way via .npmrc (legacy-peer-deps=true), which the Docker build context does not include, so pass --legacy-peer-deps to the Dockerfile's npm ci to match the repo's install mode.

## 0.1.1

### Patch Changes

- 5ccec0d: Add the @emindray/server package (#149 tranche T1): an Express skeleton mirroring Eciperay's server shape — `GET /api/health`, Supabase JWT `requireAuth` middleware, a `pg` pool, env validation, the Fly/Docker deploy files, and the initial migration (`profiles`, `user_verses`, `user_settings`) with row level security enabled and no policies, so authorization is enforced in server code and the Supabase REST API stays deny-all.
- 219d243: Add the sync engine (#149 tranche T3): MemorizedVerse gains a per-verse `updatedAt` (stamped by the store on every mutation; legacy verses default it from the blob `updatedAt` on load — AppData stays version 1) and AppData gains deletion tombstones. @emindray/core gains `sync.ts`: the §3.5 merge rules (per-record last-write-wins plus monotonic guards — reviewsCompleted max, status never regresses, memorizedAt earliest, lastReviewedAt latest, nextReviewAt recomputed, drill state from the later side; tombstone vs. newer-review resurrection; settings last-write-wins), a sync pass against an injectable client, an HTTP client for the Fly API server, and a controller wiring sign-in / debounced-mutation / foreground / manual triggers with the cursor persisted device-locally. The server gains `GET /api/sync/pull` and `POST /api/sync/push` behind requireAuth (user id from the verified JWT only), applying the same merge rules server-side over the T1 schema. Both apps' Settings Account sections gain a sync block (last synced + Sync now) when a server URL is configured. The first sync for an account runs the adoption merge over local on-device data only. Drive code is untouched by this tranche — its removal is completed by T4 in this same release.
