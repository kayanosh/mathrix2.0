-- Let the learning record (scripts/sql/learning-record.sql) take A-level
-- answers: topic keys alevel:<topic id> (lib/alevel/syllabus.ts), and the
-- sources alevel_practice (topic pages) and alevel_checkin (the "Where am I?"
-- check-in).
--
-- Run it once in the Supabase SQL editor, after learning-record.sql. Safe to
-- run more than once. Until it is run, A-level answers are quietly not kept.

alter table public.learning_events drop constraint if exists learning_events_topic_key_check;
alter table public.learning_events
  add constraint learning_events_topic_key_check check (topic_key ~ '^(gcse|ks2|alevel):[a-z0-9-]{1,80}$');

alter table public.learning_events drop constraint if exists learning_events_source_check;
alter table public.learning_events
  add constraint learning_events_source_check
  check (source in ('grades', 'grade_test', 'question_bank', 'ks2_guided', 'ks2_quiz', 'alevel_practice', 'alevel_checkin'));

-- Check: should list both constraints with alevel in them.
select conname, pg_get_constraintdef(oid) from pg_constraint
where conrelid = 'public.learning_events'::regclass and contype = 'c';
