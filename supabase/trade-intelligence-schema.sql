-- Nusantara Export Hub: governed international trade-data warehouse
-- Apply manually in Supabase SQL Editor after reviewing the target project.
-- This migration creates structure only; it does not fetch or fabricate trade data.
begin;

create extension if not exists pgcrypto;

create table if not exists public.trade_data_sources (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  publisher text not null,
  source_name text not null,
  homepage_url text,
  documentation_url text,
  access_mode text not null check (access_mode in ('public_api','manual_download','licensed_api','official_file')),
  license_and_reuse_note text,
  refresh_frequency text,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trade_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.trade_data_sources(id),
  source_release text,
  dataset_name text not null,
  source_url text,
  source_retrieved_at timestamptz,
  imported_at timestamptz not null default now(),
  imported_by uuid references auth.users(id) on delete set null,
  period_start date,
  period_end date,
  frequency text not null default 'annual' check (frequency in ('annual','quarterly','monthly')),
  hs_revision text,
  source_currency char(3),
  file_sha256 char(64),
  status text not null default 'staged' check (status in ('staged','validated','accepted','rejected')),
  row_count integer not null default 0 check (row_count >= 0),
  accepted_count integer not null default 0 check (accepted_count >= 0),
  rejected_count integer not null default 0 check (rejected_count >= 0),
  validation_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (period_start is null or period_end is null or period_start <= period_end),
  check (accepted_count + rejected_count <= row_count)
);

create table if not exists public.trade_observations (
  id bigint generated always as identity primary key,
  batch_id uuid not null references public.trade_import_batches(id) on delete restrict,
  source_id uuid not null references public.trade_data_sources(id),
  reporter_code text not null,
  reporter_name text,
  partner_code text not null,
  partner_name text,
  period_year integer not null check (period_year between 1960 and 2100),
  period_month smallint check (period_month between 1 and 12),
  hs_code varchar(12) not null check (hs_code ~ '^[0-9]{2}([0-9]{2}){0,5}$'),
  hs_revision text not null,
  trade_flow text not null check (trade_flow in ('export','import','re_export','re_import')),
  trade_value_usd numeric(24,2) check (trade_value_usd is null or trade_value_usd >= 0),
  trade_value_original numeric(24,2) check (trade_value_original is null or trade_value_original >= 0),
  original_currency char(3),
  quantity numeric(24,6) check (quantity is null or quantity >= 0),
  quantity_unit text,
  netweight_kg numeric(24,6) check (netweight_kg is null or netweight_kg >= 0),
  is_aggregate boolean not null default false,
  source_record_key text,
  record_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (trade_value_usd is not null or trade_value_original is not null)
);

-- A batch cannot contain duplicate observations for the same reporter/partner/product/period/flow.
create unique index if not exists trade_observations_natural_key
on public.trade_observations (
  batch_id, reporter_code, partner_code, period_year,
  coalesce(period_month, 0), hs_code, hs_revision, trade_flow
);

create index if not exists trade_observations_market_lookup
on public.trade_observations (reporter_code, period_year, hs_code, trade_flow);

create index if not exists trade_observations_partner_lookup
on public.trade_observations (reporter_code, partner_code, period_year, hs_code);

create index if not exists trade_batches_source_status
on public.trade_import_batches (source_id, status, imported_at desc);

create table if not exists public.trade_data_quality_issues (
  id bigint generated always as identity primary key,
  batch_id uuid not null references public.trade_import_batches(id) on delete cascade,
  observation_id bigint references public.trade_observations(id) on delete cascade,
  severity text not null check (severity in ('info','warning','error','blocker')),
  issue_code text not null,
  issue_message text not null,
  field_name text,
  observed_value text,
  created_at timestamptz not null default now()
);

create index if not exists trade_quality_batch_severity
on public.trade_data_quality_issues (batch_id, severity, issue_code);

create table if not exists public.trade_data_audit_events (
  id bigint generated always as identity primary key,
  batch_id uuid references public.trade_import_batches(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  event_detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Deny browser roles by default. Trusted server-side jobs using service_role
-- can operate on these tables; never put the service_role key in client code.
alter table public.trade_data_sources enable row level security;
alter table public.trade_import_batches enable row level security;
alter table public.trade_observations enable row level security;
alter table public.trade_data_quality_issues enable row level security;
alter table public.trade_data_audit_events enable row level security;

revoke all on public.trade_data_sources, public.trade_import_batches,
  public.trade_observations, public.trade_data_quality_issues,
  public.trade_data_audit_events from anon, authenticated;

grant all on public.trade_data_sources, public.trade_import_batches,
  public.trade_observations, public.trade_data_quality_issues,
  public.trade_data_audit_events to service_role;

grant usage, select on all sequences in schema public to service_role;

comment on table public.trade_data_sources is
  'Registry of official or licensed trade-data publishers, access methods and reuse terms.';
comment on table public.trade_import_batches is
  'Immutable provenance envelope for each imported source file or API release.';
comment on table public.trade_observations is
  'Normalized trade observations. NULL means unavailable; it must never be silently converted to zero.';
comment on column public.trade_observations.is_aggregate is
  'True for World/All/Areas or other aggregate partner rows; exclude these when summing detailed partners.';
comment on table public.trade_data_quality_issues is
  'Row-level and batch-level validation findings; blocker/error findings prevent batch acceptance.';
comment on table public.trade_data_audit_events is
  'Append-only operational audit events for ingestion and validation workflows.';

commit;
