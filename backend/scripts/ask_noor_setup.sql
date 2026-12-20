-- ============================================================================
-- ask_noor_setup.sql — Ask Noor (/ask): daily question limit + answer cache
--
-- Run ONCE in Supabase → SQL Editor → New query → paste all → Run.
-- Safe to re-run: every statement is idempotent.
--
-- Creates:
--   ai_usage            questions asked per visitor per day (Pakistan date)
--   ai_answer_cache     answers to first questions, reused for the same question
--   ai_usage_reserve()  atomically takes one question from today's allowance
--   ai_usage_refund()   gives it back when no answer could be produced
--   ai_cache_hit()      counts how often a cached answer was reused
--   ai_status           "every AI model is rate limited until ..." (high demand note)
--
-- Only the backend (service_role key) touches these tables. Row Level Security
-- is on with no policies, so the browser's anon key can't read or write them.
-- No personal data: user_key is a random per-browser id (or "user:<uuid>"),
-- never an IP address, name or email.
-- ============================================================================


-- ── 1. ai_usage ─────────────────────────────────────────────────────────────
create table if not exists public.ai_usage (
  user_key   text    not null check (char_length(user_key) <= 80),
  day        date    not null,
  count      integer not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_key, day)
);

alter table public.ai_usage enable row level security;

-- Old rows are useless after their day; keep a week for the usage numbers.
create index if not exists ai_usage_day_idx on public.ai_usage (day);


-- ── 2. ai_answer_cache ──────────────────────────────────────────────────────
create table if not exists public.ai_answer_cache (
  question_key text primary key check (char_length(question_key) <= 600),
  question     text not null check (char_length(question) <= 600),
  reply        text not null check (char_length(reply) <= 6000),
  sources      jsonb not null default '[]'::jsonb,
  hits         integer not null default 0,
  created_at   timestamptz not null default now()
);

alter table public.ai_answer_cache enable row level security;

-- The backend deletes answers older than 30 days (lib/askCache.js).
create index if not exists ai_answer_cache_created_idx on public.ai_answer_cache (created_at);


-- ── 3. ai_usage_reserve(key, day, limit) ────────────────────────────────────
-- Takes one question from today's allowance in a single statement, so two
-- requests arriving together can't both slip past the limit.
-- Returns the new count (1..limit), or -1 when the limit is already reached.
create or replace function public.ai_usage_reserve(p_key text, p_day date, p_limit integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  insert into public.ai_usage as u (user_key, day, count)
  values (p_key, p_day, 1)
  on conflict (user_key, day) do update
    set count = u.count + 1, updated_at = now()
    where u.count < p_limit
  returning u.count into new_count;

  return coalesce(new_count, -1);
end;
$$;


-- ── 4. ai_usage_refund(key, day) ────────────────────────────────────────────
-- Gives a reserved question back (the AI was busy / failed), so a visitor is
-- only ever charged for answers they actually received.
create or replace function public.ai_usage_refund(p_key text, p_day date)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ai_usage
     set count = greatest(count - 1, 0), updated_at = now()
   where user_key = p_key and day = p_day;
$$;


-- ── 5. ai_cache_hit(key) ────────────────────────────────────────────────────
create or replace function public.ai_cache_hit(p_key text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ai_answer_cache set hits = hits + 1 where question_key = p_key;
$$;


-- ── 6. ai_status ────────────────────────────────────────────────────────────
-- One row ('ai'): until when every AI model is at its rate limit, so the Ask
-- page can show a "high demand" note before anyone types a question.
create table if not exists public.ai_status (
  id         text primary key check (char_length(id) <= 40),
  busy_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.ai_status enable row level security;


-- Only the backend calls these.
revoke all on function public.ai_usage_reserve(text, date, integer) from public, anon, authenticated;
revoke all on function public.ai_usage_refund(text, date)            from public, anon, authenticated;
revoke all on function public.ai_cache_hit(text)                     from public, anon, authenticated;
grant execute on function public.ai_usage_reserve(text, date, integer) to service_role;
grant execute on function public.ai_usage_refund(text, date)            to service_role;
grant execute on function public.ai_cache_hit(text)                     to service_role;


-- ── Useful queries (not run automatically) ──────────────────────────────────
-- Questions asked per day:
--   select day, sum(count) as questions, count(*) as visitors
--     from ai_usage group by day order by day desc limit 14;
-- Most reused cached answers (good candidates to review by hand):
--   select question, hits from ai_answer_cache order by hits desc limit 50;
-- Clean up usage rows older than a week:
--   delete from ai_usage where day < current_date - 7;
