-- The three plans: let profiles.subscription_status hold "unlimited".
--
--   Free       £0       2 questions a day       subscription_status = 'free'
--   Plus       £19.99   10 questions a day      subscription_status = 'pro'
--   Unlimited  £29.99   no limit + live lesson  subscription_status = 'unlimited'
--
-- 'pro' is kept for Plus so the people already on the old £9.99 Pro plan are
-- on Plus without anything being changed for them (lib/plans.ts).
--
-- Until this has been run, the Stripe webhook cannot save an Unlimited
-- subscription: it answers Stripe with an error, and Stripe sends the event
-- again for up to three days, so nothing is lost if this is run late.
--
-- Run it once in the Supabase SQL editor. Safe to run more than once.

do $$
declare
  c record;
begin
  -- Whatever the old check is called, drop it.
  for c in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'profiles'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%subscription_status%'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.profiles
  add constraint profiles_subscription_status_check
  check (subscription_status in ('free', 'pro', 'unlimited', 'cancelled'));

-- Check: should list the four values.
select pg_get_constraintdef(oid) as allowed
from pg_constraint
where conname = 'profiles_subscription_status_check';
