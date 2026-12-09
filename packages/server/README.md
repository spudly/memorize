# @emindray/server

Thin Fly API for Emindray sync (#149, tranche T1), mirroring Eciperay's
server shape: Express, Supabase JWT validation, a `pg` pool, and Fly
`release_command` migrations. T1 is a skeleton — `GET /api/health` (public)
and `GET /api/me` (behind `requireAuth`) only; sync endpoints land in later
tranches.

## Required secrets (names only)

Set these as Fly secrets / local `.env` values (see `.env.example`); never
commit real values:

- `DATABASE_URL` — Postgres connection string for the Supabase project
  (`emindray`, East US / North Virginia).
- `SUPABASE_URL` — the Supabase project URL.
- `SUPABASE_SECRET_KEY` — the Supabase secret (service-role) key; server only.
- `SUPABASE_ANON_KEY` — the Supabase anon/publishable key (optional in T1).

## Migrations

Migrations live in `src/db/migrations/` and run through `src/db/migrate.ts`,
which records applied files in a `_migrations` table (Eciperay pattern).
Row level security is enabled on every table with **no policies**:
the server bypasses RLS and enforces authorization in server code, and the
Supabase auto REST API is deny-all for these tables.

Apply locally (against a database you intend to migrate):

```sh
npm run migrate --workspace=@emindray/server
```

## Deploy procedure

Deploys run from the GitHub Actions **Deploy** workflow
(`.github/workflows/fly-deploy.yml` — Actions tab → Deploy → Run
workflow), which runs `flyctl deploy --remote-only` at the repo root
with the repo's `FLY_API_TOKEN` secret; no local flyctl is needed.
The root `fly.toml` governs the deploy: its `[build]` section points
at `packages/server/Dockerfile`, which is written for a repo-root
build context. The `release_command` in `fly.toml` runs
`npm run migrate` before the new machines serve traffic, and the
health check polls `GET /api/health`. App secrets (`DATABASE_URL`,
`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_ANON_KEY`) are set
on the Fly app itself, from the Fly dashboard.

## Local development

```sh
cp packages/server/.env.example .env   # fill in values, never commit
npm run dev --workspace=@emindray/server
```
