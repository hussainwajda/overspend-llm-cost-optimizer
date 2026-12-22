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
