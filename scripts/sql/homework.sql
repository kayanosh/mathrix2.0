-- Homework and pupil logins for the school (KS2) side.
--
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: every statement checks before it creates.
--
-- What it adds
--   pupil_logins        a pupil's sign-in: class, display name, a hashed passcode
--   homework_questions  the questions (with answers) for a piece of homework
--   homework_attempts   every attempt a pupil hands in, answer by answer
--   assignments         a title, chosen skills and chosen pupils on what already exists
--
-- Who can read what
--   The three new tables have row level security ON and NO policies. Nothing
--   signed in as a pupil, or as anyone, can read or write them directly. The
--   site reaches them only from its own server routes, which check who is
--   asking first. This matters most for homework_questions: it holds the
--   answers. They used to be planned as a column on `assignments`, but pupils
--   in a class are allowed to read that table, so they would have been able
--   to read the answers too.

-- ── Pupils sign in with their class code and a passcode, not an email ────────
create table if not exists public.pupil_logins (
  pupil_id uuid primary key references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  -- What the pupil picks from the list when signing in: "Amara K".
  display_name text not null,
  -- scrypt, salted. The passcode itself is never stored.
  passcode_hash text not null,
  -- Five wrong passcodes lock the login for ten minutes.
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

alter table public.pupil_logins enable row level security;
create index if not exists idx_pupil_logins_class on public.pupil_logins (class_id);

-- ── Homework is a fixed set of questions ─────────────────────────────────────
alter table public.assignments add column if not exists title text;
-- The skills it covers, from the topic's list. Null means the whole topic.
alter table public.assignments add column if not exists skills text[];
-- The pupils it was set for. Null means the whole class.
alter table public.assignments add column if not exists pupil_ids uuid[];
-- 'questions' has a question set and is marked; 'topic' is the older kind,
-- which only points a pupil at a topic to practise.
alter table public.assignments add column if not exists kind text not null default 'topic';

create table if not exists public.homework_questions (
  assignment_id uuid primary key references public.assignments(id) on delete cascade,
  -- [{ id, question, answer, accept: [..], skill }]
  questions jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.homework_questions enable row level security;

-- ── Every attempt a pupil hands in ───────────────────────────────────────────
create table if not exists public.homework_attempts (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  pupil_id uuid not null references public.profiles(id) on delete cascade,
  attempt_no integer not null default 1,
  -- [{ id, response, correct, overridden }] in question order
  answers jsonb not null default '[]'::jsonb,
  score integer not null default 0,
  total integer not null default 0,
  submitted_at timestamptz not null default now(),
  unique (assignment_id, pupil_id, attempt_no)
);

alter table public.homework_attempts enable row level security;
create index if not exists idx_homework_attempts_assignment on public.homework_attempts (assignment_id);
create index if not exists idx_homework_attempts_pupil on public.homework_attempts (pupil_id);
