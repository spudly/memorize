---
"@emindray/app": patch
"@emindray/core": patch
"@emindray/web": patch
---

Add email/password authentication (#149 tranche T2): @emindray/core gains a Supabase client factory (injectable storage, PKCE on native) and a framework-agnostic auth store exposing session + isLoading, with unit tests against a fake client. Both apps wrap in an AuthProvider and gain sign-up, sign-in, sign-out, and password-reset screens built on the @spudly/ui auth pages (deep-link routed on native, path routed on web), plus an Account section in Settings — signed-out shows the sign-in entry points, signed-in shows the user's email and Sign out. With no Supabase env configured, the apps run permanently signed out and behave exactly as before. No schema changes; the sync engine (T3) and Drive removal (T4) remain.
