-- Sales Tracker CRM — initial schema
-- See docs/superpowers/specs/2026-07-19-sales-tracker-crm-design.md for rationale.

create extension if not exists "pgcrypto";

-- ── users ────────────────────────────────────────────────────────────
-- Mirrors auth.users (Supabase Auth). One row per team member.
create type user_role as enum ('admin', 'rep');
create type rep_type as enum ('setter', 'closer');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  role user_role not null default 'rep',
  rep_type rep_type, -- null when role = 'admin'
  created_at timestamptz not null default now()
);

-- ── settings (singleton) ────────────────────────────────────────────
create table public.settings (
  id boolean primary key default true constraint single_row check (id),
  revenue_goal_monthly numeric(12,2) not null default 0,
  default_commission_pct numeric(5,2) not null default 10,
  lead_sources text[] not null default array[
    'Referral', 'Paid Ads', 'Organic Social', 'Cold Outbound', 'Website', 'Other'
  ],
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (true);

-- ── leads ────────────────────────────────────────────────────────────
create type lead_status as enum (
  'new', 'proposal', 'deposit', 'follow_up_ongoing', 'meeting_follow_up', 'won', 'lost'
);
create type meeting_status as enum (
  'show', 'no_show', 'rescheduled_by_us', 'rescheduled_by_them', 'cancel', 'dq'
);
create type sale_type as enum ('one_call', 'follow_up');
create type loss_reason as enum (
  'price', 'timing', 'partner_spouse', 'competitor', 'ghosted', 'not_qualified'
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),

  -- Contact
  lead_name text not null,
  company text,
  email text,
  phone text,
  source text not null,
  setter_id uuid references public.users(id),
  closer_id uuid references public.users(id),

  -- Pipeline
  status lead_status not null default 'new',

  -- Dates
  date_created timestamptz not null default now(),
  first_contact_at timestamptz,
  date_meeting_booked timestamptz,
  date_of_meeting timestamptz,

  -- Meeting / call outcome
  meeting_status meeting_status,
  offer_made boolean,
  sale_type sale_type,
  loss_reason loss_reason,

  -- Money
  deposit_amount numeric(12,2),
  total_deal_value numeric(12,2),
  cash_collected numeric(12,2),
  date_paid_in_full timestamptz,
  refund_amount numeric(12,2) not null default 0,
  commission_pct numeric(5,2),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint loss_reason_required_when_lost
    check (status <> 'lost' or loss_reason is not null)
);

create index leads_status_idx on public.leads(status);
create index leads_setter_idx on public.leads(setter_id);
create index leads_closer_idx on public.leads(closer_id);
create index leads_date_created_idx on public.leads(date_created);

-- ── lead_activities (polymorphic timeline) ──────────────────────────
create type activity_type as enum ('call', 'message', 'meeting', 'note', 'system');

create table public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  type activity_type not null,
  body text,
  actor_id uuid references public.users(id),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index lead_activities_lead_idx on public.lead_activities(lead_id, occurred_at desc);

-- ── daily_activity (per-setter daily input) ─────────────────────────
create table public.daily_activity (
  id uuid primary key default gen_random_uuid(),
  setter_id uuid not null references public.users(id) on delete cascade,
  activity_date date not null,
  dials_dms_sent integer not null default 0,
  conversations integer not null default 0,
  created_at timestamptz not null default now(),
  unique (setter_id, activity_date)
);

-- ── derived view: last touch per lead ───────────────────────────────
-- Drives the Follow-Up aging flag without storing a redundant field.
create view public.lead_last_touch with (security_invoker = true) as
select lead_id, max(occurred_at) as last_touch_at
from public.lead_activities
where type in ('call', 'message', 'meeting')
group by lead_id;

-- ── updated_at trigger ───────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- ── Row Level Security ───────────────────────────────────────────────
alter table public.users enable row level security;
alter table public.settings enable row level security;
alter table public.leads enable row level security;
alter table public.lead_activities enable row level security;
alter table public.daily_activity enable row level security;

create or replace function public.current_role()
returns user_role language sql stable as $$
  select role from public.users where id = auth.uid();
$$;

-- Any authenticated team member can read all team data (small internal team,
-- everyone needs visibility for the shared board/dashboard).
create policy users_select_all on public.users for select using (auth.uid() is not null);
create policy leads_select_all on public.leads for select using (auth.uid() is not null);
create policy activities_select_all on public.lead_activities for select using (auth.uid() is not null);
create policy daily_activity_select_all on public.daily_activity for select using (auth.uid() is not null);
create policy settings_select_all on public.settings for select using (auth.uid() is not null);

-- Reps + admins can create/update leads and log activity.
create policy leads_write_authenticated on public.leads for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
create policy activities_write_authenticated on public.lead_activities for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- Setters can only write their own daily activity rows; admins can write any.
create policy daily_activity_write_own on public.daily_activity for all
  using (setter_id = auth.uid() or public.current_role() = 'admin')
  with check (setter_id = auth.uid() or public.current_role() = 'admin');

-- Only admins can change settings or the user roster.
create policy settings_write_admin on public.settings for update
  using (public.current_role() = 'admin');
create policy users_write_admin on public.users for update
  using (public.current_role() = 'admin');
create policy users_insert_admin on public.users for insert
  with check (public.current_role() = 'admin' or auth.uid() = id);

-- ── Base grants ──────────────────────────────────────────────────────
-- RLS policies only filter rows; Postgres still requires the underlying
-- table-level GRANT before the `authenticated` role can touch a table at
-- all. Tables created via raw SQL (as opposed to the Table Editor UI)
-- don't get this automatically, which is easy to miss.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.users, public.leads, public.lead_activities, public.daily_activity, public.settings
  to authenticated;
grant select on public.lead_last_touch to authenticated;
grant usage, select on all sequences in schema public to authenticated;
