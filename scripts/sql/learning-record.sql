-- The learning record: one row for each answer a student gives, wherever on
-- Mathrix they give it, so their progress follows them from device to device
-- and can be summed up topic by topic (lib/learning-record.ts).
--
-- topic_key names a topic the same way everywhere:
--   gcse:<grade topic id>   e.g. gcse:simultaneous-equations (lib/grade-topics.ts)
--   ks2:<KS2 topic id>      e.g. ks2:y5m-fractions (lib/ks2.ts)
--
-- Row level security is on with no policies: the anon key and signed-in users
-- cannot read or write this table directly. The site reads and writes it with
-- the service role, in app/api/learning-record/route.ts, for the signed-in
-- student only.
--
-- Run it once in the Supabase SQL editor. Safe to run more than once.

create table if not exists public.learning_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_key text not null check (topic_key ~ '^(gcse|ks2):[a-z0-9-]{1,80}$'),
  source text not null check (source in ('grades', 'grade_test', 'question_bank', 'ks2_guided', 'ks2_quiz')),
  correct boolean not null,
  -- Which question, where the page has an id for it (e.g. "practice:7"), so a
  -- topic page can show which questions were done on another device.
  question_ref text check (question_ref is null or char_length(question_ref) <= 60),
  -- The grade of the question (1 to 9), for GCSE.
  grade smallint check (grade is null or grade between 1 and 9),
  created_at timestamptz not null default now()
);

create index if not exists learning_events_user_time on public.learning_events (user_id, created_at desc);
create index if not exists learning_events_user_topic on public.learning_events (user_id, topic_key);

alter table public.learning_events enable row level security;
revoke all on public.learning_events from anon, authenticated;

-- Check: should say true.
select relrowsecurity as locked from pg_class where oid = 'public.learning_events'::regclass;
