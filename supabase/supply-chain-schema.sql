-- Nusantara Export Hub — Supply Chain Tracker
-- Apply once in Supabase SQL Editor. Uses existing producers, products, and buyer_rfqs.
create extension if not exists pgcrypto;

create table if not exists public.supply_chain_shipments (
  id uuid primary key default gen_random_uuid(),
  tracking_code text not null unique default ('NEH-' || upper(encode(gen_random_bytes(16), 'hex'))),
  rfq_id uuid references public.buyer_rfqs(id) on delete set null,
  producer_id uuid references public.producers(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  producer_name text,
  origin_regency_city text,
  destination_country text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit text not null default 'kg',
  batch_code text,
  current_stage text not null default 'sourcing'
    check (current_stage in ('sourcing','collection','processing','quality_check','warehouse','export_documents','customs','in_transit','arrived','delivered','exception')),
  shipment_status text not null default 'in_progress'
    check (shipment_status in ('in_progress','delayed','on_hold','completed')),
  estimated_departure date,
  estimated_arrival date,
  public_note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.supply_chain_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.supply_chain_shipments(id) on delete cascade,
  stage text not null
    check (stage in ('sourcing','collection','processing','quality_check','warehouse','export_documents','customs','in_transit','arrived','delivered','exception')),
  event_title text not null,
  event_description text,
  location_name text,
  occurred_at timestamptz not null default now(),
  is_public boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists supply_chain_shipments_created_idx
  on public.supply_chain_shipments(created_at desc);
create index if not exists supply_chain_shipments_rfq_idx
  on public.supply_chain_shipments(rfq_id);
create index if not exists supply_chain_shipments_tracking_idx
  on public.supply_chain_shipments(tracking_code);
create index if not exists supply_chain_events_shipment_time_idx
  on public.supply_chain_events(shipment_id, occurred_at asc);

alter table public.supply_chain_shipments enable row level security;
alter table public.supply_chain_events enable row level security;

-- The browser never reads these tables directly. Access is mediated by the
-- supply-chain-api Edge Function, which validates admin identity or a random
-- 128-bit public tracking code and returns only public event fields.
revoke all on table public.supply_chain_shipments from anon, authenticated;
revoke all on table public.supply_chain_events from anon, authenticated;
grant all on table public.supply_chain_shipments to service_role;
grant all on table public.supply_chain_events to service_role;

create or replace function public.supply_chain_apply_event_to_shipment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.supply_chain_shipments
     set current_stage = new.stage,
         shipment_status = case
           when new.stage = 'delivered' then 'completed'
           when new.stage = 'exception' then 'on_hold'
           else 'in_progress'
         end,
         updated_at = now()
   where id = new.shipment_id;
  return new;
end;
$$;

drop trigger if exists supply_chain_event_updates_shipment on public.supply_chain_events;
create trigger supply_chain_event_updates_shipment
after insert on public.supply_chain_events
for each row execute function public.supply_chain_apply_event_to_shipment();

revoke all on function public.supply_chain_apply_event_to_shipment() from public, anon, authenticated;
grant execute on function public.supply_chain_apply_event_to_shipment() to service_role;

comment on table public.supply_chain_shipments is
  'Private shipment master records for Nusantara Export Hub; public lookup only through random tracking code and supply-chain-api.';
comment on table public.supply_chain_events is
  'Shipment timeline events. Only is_public=true event fields are returned by public tracking endpoint.';
