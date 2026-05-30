-- ============================================================================
-- OpsPilot AI — Database schema (PostgreSQL / Supabase)
-- ----------------------------------------------------------------------------
-- Run this in the Supabase SQL editor (or via `supabase db push`) BEFORE
-- policies.sql. It creates enums, tables, indexes, and updated_at triggers.
-- The app's TypeScript types in src/lib/types.ts mirror these shapes.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type customer_status as enum ('lead', 'active', 'inactive');
exception when duplicate_object then null; end $$;

do $$ begin
  create type service_type as enum
    ('painting','tree_care','landscaping','roofing','cleaning','general_contracting','other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type job_status as enum
    ('scheduled','in_progress','completed','cancelled','on_hold');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estimate_status as enum ('draft','sent','accepted','declined','expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type invoice_status as enum ('draft','sent','partial','paid','overdue','void');
exception when duplicate_object then null; end $$;

do $$ begin
  create type followup_type as enum
    ('estimate_reminder','review_request','re_engagement','check_in');
exception when duplicate_object then null; end $$;

do $$ begin
  create type followup_status as enum ('scheduled','sent','completed','dismissed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type followup_channel as enum ('email','sms');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- updated_at trigger helper
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ----------------------------------------------------------------------------
-- profiles (one row per auth user) + org settings
-- ----------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  business_name text not null default 'My Business',
  owner_name text not null default '',
  email text,
  phone text,
  primary_service service_type not null default 'other',
  default_tax_rate numeric(6,3) not null default 0,
  plan text not null default 'demo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create a profile when a new auth user signs up.
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, owner_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ----------------------------------------------------------------------------
-- crew_members
-- ----------------------------------------------------------------------------
create table if not exists crew_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'Crew',
  color text not null default '#6366f1',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- customers
-- ----------------------------------------------------------------------------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  company text,
  email text,
  phone text,
  address text,
  city text,
  state text,
  zip text,
  status customer_status not null default 'lead',
  tags text[] not null default '{}',
  source text,
  notes jsonb not null default '[]',
  attachments jsonb not null default '[]',
  last_contacted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- estimates
-- ----------------------------------------------------------------------------
create table if not exists estimates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  number text not null,
  customer_id uuid references customers(id) on delete set null,
  title text not null default '',
  service_type service_type not null default 'other',
  status estimate_status not null default 'draft',
  scope_of_work text not null default '',
  line_items jsonb not null default '[]',
  tax_rate numeric(6,3) not null default 0,
  notes text,
  valid_until timestamptz,
  sent_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- invoices
-- ----------------------------------------------------------------------------
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  number text not null,
  customer_id uuid references customers(id) on delete set null,
  estimate_id uuid references estimates(id) on delete set null,
  title text not null default '',
  status invoice_status not null default 'draft',
  line_items jsonb not null default '[]',
  tax_rate numeric(6,3) not null default 0,
  payments jsonb not null default '[]',
  issued_at timestamptz not null default now(),
  due_date timestamptz not null default (now() + interval '14 days'),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- jobs
-- ----------------------------------------------------------------------------
create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  title text not null,
  service_type service_type not null default 'other',
  status job_status not null default 'scheduled',
  start_at timestamptz not null,
  end_at timestamptz not null,
  crew_ids uuid[] not null default '{}',
  address text,
  value numeric(12,2) not null default 0,
  notes text,
  estimate_id uuid references estimates(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- projects (gallery) — supports public sharing via share_token
-- ----------------------------------------------------------------------------
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  title text not null,
  description text,
  service_type service_type not null default 'other',
  before_photos jsonb not null default '[]',
  after_photos jsonb not null default '[]',
  is_public boolean not null default false,
  share_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- follow_ups
-- ----------------------------------------------------------------------------
create table if not exists follow_ups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  type followup_type not null,
  status followup_status not null default 'scheduled',
  channel followup_channel not null default 'email',
  subject text not null,
  message text not null,
  due_date timestamptz not null default now(),
  related_id uuid,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- subscriptions (Stripe)
-- ----------------------------------------------------------------------------
create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  status text not null default 'inactive',
  plan text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_customers_owner on customers(owner_id);
create index if not exists idx_estimates_owner on estimates(owner_id);
create index if not exists idx_estimates_customer on estimates(customer_id);
create index if not exists idx_invoices_owner on invoices(owner_id);
create index if not exists idx_invoices_customer on invoices(customer_id);
create index if not exists idx_jobs_owner on jobs(owner_id);
create index if not exists idx_jobs_start on jobs(start_at);
create index if not exists idx_projects_owner on projects(owner_id);
create index if not exists idx_projects_share_token on projects(share_token);
create index if not exists idx_follow_ups_owner on follow_ups(owner_id);
create index if not exists idx_crew_owner on crew_members(owner_id);

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','customers','estimates','invoices','jobs','projects','follow_ups','subscriptions'
  ] loop
    execute format('drop trigger if exists trg_%1$s_updated on %1$s;', t);
    execute format(
      'create trigger trg_%1$s_updated before update on %1$s
       for each row execute function set_updated_at();', t);
  end loop;
end $$;
