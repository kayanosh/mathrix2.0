-- A-level exams sat online (/a-level/exam/<topic>/online, /a-level/mock/.../online):
-- one row for each paper a student finishes, so their mock and exam results
-- follow them from device to device (app/api/alevel/exam-attempts/route.ts).
-- The answers themselves also go into the learning record, as practice.
--
-- Row level security is on with no policies: the site reads and writes it with
-- the service role, for the signed-in student only.
--
-- Run it once in the Supabase SQL editor. Safe to run more than once. Until
-- it is run, results are kept in the student's browser only.

create table if not exists public.alevel_exam_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- "topic" (an end-of-topic exam) or "mock"
  kind text not null check (kind in ('topic', 'mock')),
  -- The paper's own address, e.g. /a-level/exam/moments or /a-level/mock/aqa/1?v=2
  paper text not null check (char_length(paper) <= 120),
  title text not null check (char_length(title) <= 160),
  score smallint not null check (score >= 0),
  total smallint not null check (total > 0 and score <= total),
  grade text check (grade is null or char_length(grade) <= 3),
  minutes_used smallint check (minutes_used is null or minutes_used >= 0),
  -- Marks by topic: [{"topic": "moments", "score": 7, "total": 12}, ...]
  by_topic jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists alevel_exam_attempts_user_time on public.alevel_exam_attempts (user_id, created_at desc);

alter table public.alevel_exam_attempts enable row level security;

-- Check: should list the table.
select count(*) as attempts from public.alevel_exam_attempts;
