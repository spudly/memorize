# Staging pool — signed-in preview screenshots (issue #197)

## Why a pool

Signed-in Emindray surfaces (session, review, settings, verses) need
reliable unattended Before/After screenshot evidence in the PR loop.
Per-PR Fly review apps (`pr-<number>-emindray`, from
`.github/workflows/fly-review-apps.yml`) have ephemeral hostnames, so
a browser's signed-in state never carries between captures. Since
#198 the web app is served by the Fly server at one origin, so the
fix is a small pool of **persistent Fly staging apps with stable
hostnames**: the browser signs in once per hostname and stays signed
in across PRs and captures.

## Inventory

[`docs/staging-pool.json`](./staging-pool.json) is the only source of
slots. No staging app may be created or used unless it is listed
there.

| Slot        | Fly app             | Stable hostname                       |
| ----------- | ------------------- | ------------------------------------- |
| `staging-1` | `emindray-staging-1` | `https://emindray-staging-1.fly.dev` |
| `staging-2` | `emindray-staging-2` | `https://emindray-staging-2.fly.dev` |
| `staging-3` | `emindray-staging-3` | `https://emindray-staging-3.fly.dev` |

Each slot serves web + server from the repo-root `fly.toml` /
`packages/server/Dockerfile`, exactly like production (`emindray`)
and the review apps — one origin, health endpoint `/api/health`.
Production (`emindray`) is never a slot; the tooling rejects an
inventory that names it.

**Status (tranche 1):** the inventory and tooling are in place; the
three Fly apps have **not been created yet**. Creating them is the
scripted `create` step below — it needs `flyctl` authenticated with
the repo's Fly token (`FLY_API_TOKEN`), which the repo managers do
not hold locally (the Fly workflows hold it as a GitHub secret). Run
`create` once per slot from an environment that has it, before the
first capture.

## Claim discipline (mirrors the worktree pool)

Claims live in a runtime ledger, never in the repo: by default
`.staging-pool-state.json` at the repo root (gitignored); the repo
managers set `EMINDRAY_STAGING_POOL_STATE` to one shared ledger path
so every pool worktree on the machine claims against the same state.

1. **Claim** — `npx tsx scripts/stagingPool.ts claim --by <owner> --branch <branch> [--pr <number>] [--slot <id>]`
   takes the first free slot (or the named one) and records owner,
   branch, and PR. If no slot is free, the claim fails — wait for a
   release; never create an app outside the inventory.
2. **Create (one-time per slot)** — `npx tsx scripts/stagingPool.ts create --slot <id>`
   runs `flyctl apps create <app>` and sets the slot's runtime
   secrets (see Data rules). `--dry-run` prints the (redacted)
   commands without executing them.
3. **Deploy** — `npx tsx scripts/stagingPool.ts deploy --slot <id> --by <owner>`
   requires the caller's claim, then runs the review-app-shaped
   deploy: `flyctl deploy --remote-only --config fly.toml --app <app>`
   with `VITE_SERVER_URL` set to the slot's own stable hostname and
   `NODE_AUTH_TOKEN` passed as a BuildKit secret (required in the
   environment, for the `@spudly/ui` install). QA build values come
   from `STAGING_VITE_SUPABASE_URL` / `STAGING_VITE_SUPABASE_ANON_KEY`
   when set.
4. **Health check** — `npx tsx scripts/stagingPool.ts health --slot <id>`
   polls `https://<app>.fly.dev/api/health` until it answers 200
   (30 attempts, 10s apart). Captures never start before this passes.
5. **Capture** — see the capture flow below.
6. **Release** — `npx tsx scripts/stagingPool.ts release --slot <id> --by <owner>`
   frees the slot. Only the recorded claimant may release it. Release
   in the same PR loop that claimed, even when a capture fails.

## Data rules

- Staging runs on **preview/QA data only — never production
  credentials or production data**.
- Runtime secrets are set on a slot **only** from `STAGING_`-prefixed
  environment variables, mapped by the tooling to the server's own
  names (`STAGING_DATABASE_URL` → `DATABASE_URL`, likewise
  `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_ANON_KEY`,
  `GOSPEL_ENGINE_API_KEY`). Unset or empty variables are skipped,
  never written empty. Unprefixed (production-shaped) variables are
  never read by the tooling, so a production credential cannot be
  copied onto a staging app by accident.

## Capture flow (for the PR loop)

1. Claim a slot for the PR's branch (above).
2. Deploy the branch to the slot; wait for the health check.
3. In the browser, open the slot's stable hostname. Because the
   hostname never changes, the browser profile that signed in on an
   earlier capture is still signed in; sign in with the QA account
   only if the session has expired.
4. Capture the **Before** shot (slot still on the base build, or a
   second slot holding the base branch) and the **After** shot (slot
   on the PR branch) for each surface the PR changes.
5. Attach the Before/After pair to the PR (`gh pr edit --attach` or
   the PR-raising equivalent), naming the slot and head SHA in the
   PR's Screenshots section.
6. Release the slot.

## Remaining scope (tranche 2, not this PR)

- Create the three Fly apps (scripted `create` step above; blocked
  on an environment holding `flyctl` + the Fly token).
- The end-to-end proof on a real PR: claim → deploy → signed-in
  capture → attach → release, recorded on that PR. Issue #197 stays
  open until that proof lands.
