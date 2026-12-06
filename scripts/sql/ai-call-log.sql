-- One row per paid API call (OpenAI, Claude, Gemini, ElevenLabs), for the
-- admin dashboard at /admin/dashboard. Written by lib/ai-call-log.ts.
--
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists public.ai_call_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- openai | anthropic | google | elevenlabs
  provider text not null,
  model text not null,
  -- chat, tts, topic-sheets, paper-solutions, batch: topic exams …
  feature text not null default 'unattributed',
  user_id uuid references auth.users (id) on delete set null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cached_tokens integer not null default 0,
  -- For speech: the characters read aloud.
  characters integer not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  cost_known boolean not null default true
);

create index if not exists ai_call_log_created_at_idx on public.ai_call_log (created_at desc);
create index if not exists ai_call_log_user_idx on public.ai_call_log (user_id, created_at desc);

-- Only the server (service role) reads and writes it: no policies for
-- signed-in users, so the browser can never see anyone's usage.
alter table public.ai_call_log enable row level security;
