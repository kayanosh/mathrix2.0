-- Mastery quiz marks for the school (KS2) side.
--
-- OPTIONAL. Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again.
--
-- Without it everything still works: quizzes are marked on the server and
-- stars are saved. What it adds is a record of each quiz a signed-in pupil
-- finishes (the score, the level, pass or not), so a teacher's pupil report
-- can show quiz marks and not only which stars have been earned.
--
-- Who can read it
--   Row level security is ON with NO policies, like the homework tables: only
--   the site's own server routes reach it, and they check who is asking first.

create table if not exists public.ks2_quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  -- "Topic — skill", the same key the star is saved under.
  skill_key text not null,
  topic_name text not null,
  skill text not null,
  subject text,
  target text,
  tier text,
  score integer not null,
  total integer not null,
  passed boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ks2_quiz_results_user on public.ks2_quiz_results (user_id, created_at desc);

alter table public.ks2_quiz_results enable row level security;
