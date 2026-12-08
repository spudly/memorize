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

## Deploy procedure (not yet performed — T1 ships files only)

1. `fly apps create emindray` (one time).
2. `fly secrets set DATABASE_URL=… SUPABASE_URL=… SUPABASE_SECRET_KEY=…`
   from `packages/server/`.
3. `fly deploy` from `packages/server/` — the `release_command` in
   `fly.toml` runs `npm run migrate` before the new machines serve traffic,
   and the health check polls `GET /api/health`.

## Local development

```sh
cp packages/server/.env.example .env   # fill in values, never commit
npm run dev --workspace=@emindray/server
```
