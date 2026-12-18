-- ============================================================================
-- blog_feedback_setup.sql — "Was this helpful?" votes on blog posts
--
-- Run ONCE in Supabase → SQL Editor → New query → paste all → Run.
-- Safe to re-run: every statement is idempotent.
--
-- Creates:
--   blog_feedback        one vote (+ optional comment) per visitor per post
--   blog_feedback_stats  per-post totals, to read in the Table Editor
--
-- Only the backend (service_role key) touches the table, through
-- POST /api/blogs/:slug/feedback. Row Level Security is on with no policies,
-- so the browser's anon key can't read or write it.
-- No personal data: device_key is the random per-browser id the site already
-- uses for Ask Noor (frontend lib/deviceId.js), never an IP, name or email.
-- ============================================================================


-- ── 1. blog_feedback ────────────────────────────────────────────────────────
create table if not exists public.blog_feedback (
  blog_id    uuid    not null references public.blogs (id) on delete cascade,
  device_key text    not null check (char_length(device_key) between 16 and 64),
  helpful    boolean not null,
  comment    text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A visitor has one vote per post; voting again changes it.
  primary key (blog_id, device_key)
);

alter table public.blog_feedback enable row level security;

create index if not exists blog_feedback_created_idx on public.blog_feedback (created_at desc);


-- ── 2. blog_feedback_stats ──────────────────────────────────────────────────
-- Supabase → Table Editor → blog_feedback_stats shows, per post: votes,
-- how many found it helpful, the percentage, and how many left a comment.
-- The comments themselves are in blog_feedback (filter comment is not null).
create or replace view public.blog_feedback_stats
with (security_invoker = true) as
select
  b.slug,
  b.title,
  count(f.blog_id)                                 as votes,
  count(*) filter (where f.helpful)                as helpful,
  count(*) filter (where not f.helpful)            as not_helpful,
  round(100.0 * count(*) filter (where f.helpful) / nullif(count(f.blog_id), 0)) as helpful_pct,
  count(*) filter (where f.comment is not null)    as comments,
  max(f.updated_at)                                as last_vote_at
from public.blogs b
left join public.blog_feedback f on f.blog_id = b.id
where b.is_published
group by b.id, b.slug, b.title
order by votes desc, b.created_at desc;

-- The view runs with the reader's rights (security_invoker), so like the
-- table it is readable only with the service_role key / in the dashboard.
revoke all on public.blog_feedback_stats from anon, authenticated;
