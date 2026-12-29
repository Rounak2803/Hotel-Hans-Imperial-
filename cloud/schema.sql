-- HotelPro billing app storage schema
-- Run once in the Supabase SQL Editor.

create table if not exists public.backups (
  id text primary key default 'main',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.backups enable row level security;
