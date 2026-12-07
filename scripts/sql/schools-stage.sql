-- Schools choose KS2 or GCSE, and teachers invite their pupils by email.
--
-- Run once in the Supabase SQL editor, after scripts/sql/schools.sql. It is
-- safe to run again.

-- A school is a KS2 school or a GCSE school. Its teachers and pupils see
-- that stage's pages, and homework is set on that stage's topics.
alter table public.schools add column if not exists stage text not null default 'gcse';
alter table public.schools drop constraint if exists schools_stage_check;
alter table public.schools add constraint schools_stage_check check (stage in ('ks2', 'gcse'));

-- Invitations now also go to pupils, from their teacher, for one class.
alter table public.school_invites drop constraint if exists school_invites_role_check;
alter table public.school_invites add constraint school_invites_role_check check (role in ('admin', 'teacher', 'student'));
alter table public.school_invites add column if not exists class_id uuid references public.classes (id) on delete cascade;
-- The pupil's name as the teacher typed it.
alter table public.school_invites add column if not exists name text;
-- A pupil who used to sign in with a passcode: accepting the invitation
-- gives that same account an email and password, so their work is kept.
alter table public.school_invites add column if not exists pupil_id uuid references auth.users (id) on delete cascade;

create index if not exists school_invites_class on public.school_invites (class_id) where class_id is not null;
