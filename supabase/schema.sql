-- Overspend database schema.
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again: every statement checks whether the object already exists.

-- One row per call to the AI intake helper.
-- Used for the per-IP hourly rate limit and the daily LLM spend cap.
create table if not exists public.intake_requests (
  id         bigint generated always as identity primary key,
  ip_hash    text          not null,          -- salted SHA-256 of the visitor's IP, never the raw IP
  cost_usd   numeric(10,6) not null default 0, -- worst-case estimate first, then the real cost
  created_at timestamptz   not null default now()
);

create index if not exists intake_requests_ip_time_idx on public.intake_requests (ip_hash, created_at desc);
create index if not exists intake_requests_time_idx    on public.intake_requests (created_at desc);

-- Row level security on, with no policies: the public (anon) key can't read or
-- write this table at all. Only our server, using the service-role key, can.
alter table public.intake_requests enable row level security;

-- ---------------------------------------------------------------------------
-- Day 4: saved reports and leads
-- ---------------------------------------------------------------------------

-- One row per saved report. This is everything the public share page shows:
-- the workload lines (models, volumes, task types). No email, no company name.
create table if not exists public.reports (
  id         bigint generated always as identity primary key,
  slug       text        not null unique,  -- random, unguessable id used in the share URL
  lines      jsonb       not null,         -- the validated workload lines
  ip_hash    text        not null,         -- for rate limiting report creation
  created_at timestamptz not null default now()
);

create index if not exists reports_ip_time_idx on public.reports (ip_hash, created_at desc);

-- One row per email signup. Kept in a separate table from reports, so the
-- public share page never reads anything personal.
create table if not exists public.leads (
  id            bigint generated always as identity primary key,
  report_id     bigint      not null references public.reports (id) on delete cascade,
  kind          text        not null check (kind in ('report', 'price_alert')),
  email         text        not null,
  company       text,
  role          text,
  spend_band    text,
  wants_call    boolean     not null default false, -- asked for a call with Meterline
  ip_hash       text        not null,
  email_sent_at timestamptz,                        -- set once Resend accepts the email
  created_at    timestamptz not null default now()
);

create index if not exists leads_ip_time_idx on public.leads (ip_hash, created_at desc);
create index if not exists leads_report_idx  on public.leads (report_id);

alter table public.reports enable row level security;
alter table public.leads   enable row level security;
