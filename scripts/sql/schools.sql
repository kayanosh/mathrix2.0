-- Schools: a school signs up, is approved, and its teachers and pupils get
-- full access while its licence lasts. Teachers are invited by email; pupils
-- join a class with its code. Homework set by a teacher reaches each pupil as
-- a notification (and an email where the pupil has one).
--
-- Run once in the Supabase SQL editor. It is safe to run again: every
-- statement checks before it creates.
--
-- Row level security is on with no policies: the browser can read none of
-- these tables. The site reaches them only from its own server routes, which
-- check who is asking (lib/schools.ts, app/api/school*, app/api/admin/schools).
--
-- Needs scripts/sql/homework.sql run first (classes, assignments).

-- ── Schools ────────────────────────────────────────────────────────────────
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- The school's URN on Get Information about Schools, if it gave one.
  urn text,
  postcode text,
  contact_name text,
  contact_role text,
  contact_email text,
  contact_phone text,
  pupil_estimate integer,
  -- pending: waiting for Mathrix to approve it
  -- trial:   approved, free until trial_ends_at
  -- active:  paid, until licence_ends_at (null: no end set)
  -- suspended / declined: no access
  status text not null default 'pending'
    check (status in ('pending', 'trial', 'active', 'suspended', 'declined')),
  trial_ends_at timestamptz,
  licence_ends_at timestamptz,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.schools enable row level security;

-- ── Who belongs to a school ────────────────────────────────────────────────
-- An account belongs to one school at most.
create table if not exists public.school_members (
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('admin', 'teacher', 'student')),
  created_at timestamptz not null default now(),
  primary key (school_id, user_id)
);

create unique index if not exists school_members_one_school on public.school_members (user_id);
create index if not exists school_members_school on public.school_members (school_id, role);

alter table public.school_members enable row level security;

-- ── Invitations for teachers ───────────────────────────────────────────────
-- Only a hash of the link's token is kept, so this table cannot be used to
-- accept an invitation.
create table if not exists public.school_invites (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  email text not null,
  role text not null default 'teacher' check (role in ('admin', 'teacher')),
  token_hash text not null unique,
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists school_invites_school on public.school_invites (school_id, created_at desc);

alter table public.school_invites enable row level security;

-- ── Classes belong to a school ─────────────────────────────────────────────
alter table public.classes add column if not exists school_id uuid references public.schools (id) on delete set null;
create index if not exists classes_school on public.classes (school_id);

-- ── The reminder sent on the day homework is due ───────────────────────────
alter table public.assignments add column if not exists reminded_at timestamptz;

-- ── Notifications ──────────────────────────────────────────────────────────
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;
