---
"@emindray/server": patch
---

Add the @emindray/server package (#149 tranche T1): an Express skeleton mirroring Eciperay's server shape — `GET /api/health`, Supabase JWT `requireAuth` middleware, a `pg` pool, env validation, the Fly/Docker deploy files, and the initial migration (`profiles`, `user_verses`, `user_settings`) with row level security enabled and no policies, so authorization is enforced in server code and the Supabase REST API stays deny-all.
