-- The live lessons: one row for each YouTube stream shown on /live.
--
-- youtube_id is the Unlisted stream's video id. Anyone with it can watch, so
-- it must only reach the Unlimited plan: row level security is turned on with
-- no policies, so the public (anon) key and signed-in users cannot read this
-- table at all. The site reads and writes it with the service role, in
-- app/api/live/route.ts, which sends the id only to those who may watch.
--
-- Run it once in the Supabase SQL editor. Safe to run more than once.

create table if not exists public.live_streams (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  topic text not null check (char_length(topic) between 1 and 120),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists live_streams_starts_at on public.live_streams (starts_at desc);

alter table public.live_streams enable row level security;
revoke all on public.live_streams from anon, authenticated;

-- Check: should say true.
select relrowsecurity as locked from pg_class where oid = 'public.live_streams'::regclass;
