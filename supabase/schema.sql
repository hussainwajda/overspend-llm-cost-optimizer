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

-- Checks the hourly limit and the daily spend cap, then records the request,
-- in one step. The lock makes simultaneous calls take turns, so two requests
-- can never both read "still under the cap" and both go ahead.
-- Returns the new row id, -1 if this IP hit its hourly limit,
-- or -2 if this call could take today's spend (UTC day) past the cap.
create or replace function public.reserve_intake_request(
  p_ip_hash       text,
  p_cost_usd      numeric,
  p_hourly_limit  int,
  p_daily_cap_usd numeric
) returns bigint
language plpgsql
set search_path = public
as $$
declare
  new_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('intake_requests')); -- released when the call ends

  if (select count(*) from intake_requests
      where ip_hash = p_ip_hash and created_at >= now() - interval '1 hour') >= p_hourly_limit then
    return -1;
  end if;

  if (select coalesce(sum(cost_usd), 0) from intake_requests
      where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc')
     + p_cost_usd > p_daily_cap_usd then
    return -2;
  end if;

  insert into intake_requests (ip_hash, cost_usd) values (p_ip_hash, p_cost_usd)
  returning id into new_id;
  return new_id;
end;
$$;

-- Only our server may call it.
revoke execute on function public.reserve_intake_request(text, numeric, int, numeric) from public, anon, authenticated;
grant  execute on function public.reserve_intake_request(text, numeric, int, numeric) to service_role;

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
create index if not exists leads_email_time_idx on public.leads (email, created_at desc);
create index if not exists leads_report_idx  on public.leads (report_id);

alter table public.reports enable row level security;
alter table public.leads   enable row level security;

-- Who may touch the tables. Newer Supabase projects don't grant table
-- permissions automatically, so we grant exactly what the server needs, and
-- only to service_role (the key our server uses). anon and authenticated,
-- the keys a browser could hold, get nothing: no grants and no RLS policies.
grant select, insert, update on public.intake_requests, public.reports, public.leads to service_role;
revoke all on public.intake_requests, public.reports, public.leads from anon, authenticated;
