-- ============================================================================
-- ask_feedback_setup.sql — thumbs up / down under Ask Noor answers
--
-- Run ONCE in Supabase → SQL Editor → New query → paste all → Run.
-- Safe to re-run: every statement is idempotent.
--
-- Creates:
--   ask_feedback          one vote per visitor per answer, with the question
--                         and answer it was about
--   ask_feedback_stats    totals per day, to read in the Table Editor
--
-- Only the backend (service_role key) touches the table, through
-- POST /api/ask/feedback. Row Level Security is on with no policies, so the
-- browser's anon key can't read or write it.
-- No personal data: device_key is the random per-browser id Ask Noor already
-- uses for the daily allowance (frontend lib/deviceId.js), never an IP, name
-- or email. Only answers someone chose to rate are stored.
--
-- To find weak answers: Table Editor → ask_feedback → filter helpful = false.
-- ============================================================================


-- ── 1. ask_feedback ─────────────────────────────────────────────────────────
create table if not exists public.ask_feedback (
  device_key  text    not null check (char_length(device_key) between 16 and 64),
  answer_hash text    not null check (char_length(answer_hash) = 64),
  question    text    not null check (char_length(question) <= 300),
  answer      text    not null check (char_length(answer) <= 6000),
  helpful     boolean not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- A visitor has one vote per answer; voting again changes it.
  primary key (device_key, answer_hash)
);

alter table public.ask_feedback enable row level security;

create index if not exists ask_feedback_created_idx on public.ask_feedback (created_at desc);
create index if not exists ask_feedback_unhelpful_idx on public.ask_feedback (created_at desc) where not helpful;


-- ── 2. ask_feedback_stats ───────────────────────────────────────────────────
-- Supabase → Table Editor → ask_feedback_stats: votes per day (Pakistan time),
-- how many were helpful, and the percentage.
create or replace view public.ask_feedback_stats
with (security_invoker = true) as
select
  (created_at at time zone 'Asia/Karachi')::date        as day,
  count(*)                                              as votes,
  count(*) filter (where helpful)                       as helpful,
  count(*) filter (where not helpful)                   as not_helpful,
  round(100.0 * count(*) filter (where helpful) / nullif(count(*), 0)) as helpful_pct
from public.ask_feedback
group by 1
order by 1 desc;

-- Like the table, readable only with the service_role key / in the dashboard.
revoke all on public.ask_feedback_stats from anon, authenticated;
