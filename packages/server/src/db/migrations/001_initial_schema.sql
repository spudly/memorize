-- 001_initial_schema.sql — Emindray sync backend, initial schema (#149 T1)
--
-- auth.users reference choice: eciperay's 001 mirrors Supabase auth.users in
-- its own `users` table (supabase_uid column) instead of FK-referencing the
-- auth schema, so its migrations stay runnable/reviewable on a plain local
-- Postgres where the Supabase-managed `auth` schema does not exist. This
-- migration follows the same precedent: `profiles.id` IS the Supabase auth
-- user id (validated from the JWT by the server), stored without a hard FK.
-- When the migration runs against a real Supabase database (where
-- auth.users exists), the DO block at the end adds the FK constraint, so
-- production gets the referential guarantee and local Postgres stays clean.
--
-- RLS (Stephen's settled decision, 2026-12-07): row level security is
-- ENABLED on every table in the same migration that creates it, with NO
-- policies attached. The Fly server connects with a privileged role and
-- bypasses RLS, enforcing authorization in server code (every query scoped
-- to the JWT's user id); with no policies, Supabase's auto REST API is
-- deny-all for these tables.

create extension if not exists "pgcrypto";

-- Profiles (mirrors Supabase auth.users; id = Supabase auth user id)
create table profiles (
  id           uuid primary key,
  email        text not null,
  display_name text,
  created_at   timestamptz not null default now()
);
alter table profiles enable row level security;

-- A user's verses with drill + review progress (plan §3.2).
-- deleted_at is the sync tombstone: rows are soft-deleted so a delete on one
-- device can propagate to the others in later tranches.
create table user_verses (
  user_id           uuid not null references profiles(id) on delete cascade,
  verse_id          text not null,
  reference         text not null,
  text              text not null,
  book              text,
  chapter           text,
  status            text not null default 'learning'
                      check (status in ('learning', 'memorized')),
  added_at          timestamptz not null default now(),
  memorized_at      timestamptz,
  drill_round       integer not null default 0,
  drill_peeks       integer not null default 0,
  reviews_completed integer not null default 0,
  last_reviewed_at  timestamptz,
  next_review_at    timestamptz,
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  primary key (user_id, verse_id)
);
alter table user_verses enable row level security;

create index user_verses_user_next_review_idx on user_verses(user_id, next_review_at);

-- Per-user settings (mirrors AppSettings in @emindray/types)
create table user_settings (
  user_id               uuid primary key references profiles(id) on delete cascade,
  gospel_engine_base_url text not null,
  updated_at            timestamptz not null default now()
);
alter table user_settings enable row level security;

-- On Supabase (auth schema present), tie profiles to auth.users; on plain
-- local Postgres this is a no-op (see header comment).
do $$
begin
  if exists (select 1 from pg_catalog.pg_namespace where nspname = 'auth')
     and exists (select 1 from pg_catalog.pg_tables where schemaname = 'auth' and tablename = 'users')
     and not exists (select 1 from pg_catalog.pg_constraint where conname = 'profiles_id_auth_users_fk') then
    alter table profiles
      add constraint profiles_id_auth_users_fk
      foreign key (id) references auth.users(id) on delete cascade;
  end if;
end;
$$;
