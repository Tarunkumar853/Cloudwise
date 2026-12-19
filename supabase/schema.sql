-- CloudWise demo schema. Run this in the Supabase SQL Editor before using the form.
create table if not exists public.workloads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  application_type text not null check (application_type in ('web', 'mobile', 'api', 'data')),
  description text not null default '',
  monthly_budget numeric not null check (monthly_budget >= 0),
  average_requests_per_hour integer not null check (average_requests_per_hour >= 0),
  peak_requests_per_hour integer not null check (peak_requests_per_hour >= 0),
  monthly_active_users integer not null check (monthly_active_users >= 0),
  storage_gb numeric not null default 0 check (storage_gb >= 0),
  data_transfer_out_gb numeric not null default 0 check (data_transfer_out_gb >= 0),
  needs_auto_scaling text not null check (needs_auto_scaling in ('yes', 'no')),
  needs_high_availability text not null check (needs_high_availability in ('yes', 'no')),
  needs_managed_services text not null check (needs_managed_services in ('yes', 'no')),
  traffic_template text not null check (traffic_template in ('steady', 'business', 'evening', 'custom')),
  traffic_profile jsonb not null,
  created_at timestamptz not null default now()
);

-- These two statements also update a workloads table created with an earlier
-- CloudWise schema before storage and data-transfer inputs were introduced.
alter table public.workloads add column if not exists storage_gb numeric not null default 0 check (storage_gb >= 0);
alter table public.workloads add column if not exists data_transfer_out_gb numeric not null default 0 check (data_transfer_out_gb >= 0);

alter table public.workloads enable row level security;

grant select, insert on table public.workloads to anon;

-- This is appropriate only for a classroom demo without sign-in. Replace it with
-- per-user policies after adding Supabase Auth in a production deployment.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'workloads' and policyname = 'Demo users can save workloads'
  ) then
    create policy "Demo users can save workloads"
      on public.workloads for insert to anon with check (true);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'workloads' and policyname = 'Demo users can read workloads'
  ) then
    create policy "Demo users can read workloads"
      on public.workloads for select to anon using (true);
  end if;
end $$;
