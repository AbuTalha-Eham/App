-- ============================================================================
-- OpsPilot AI — Row Level Security policies
-- ----------------------------------------------------------------------------
-- Run AFTER schema.sql. Every table is owner-scoped: a user can only read and
-- write rows where owner_id = auth.uid(). Projects additionally allow public,
-- read-only access to rows flagged is_public = true (for the customer portal).
-- ============================================================================

-- Enable RLS on all tables.
alter table profiles       enable row level security;
alter table crew_members   enable row level security;
alter table customers      enable row level security;
alter table estimates      enable row level security;
alter table invoices       enable row level security;
alter table jobs           enable row level security;
alter table projects       enable row level security;
alter table follow_ups     enable row level security;
alter table subscriptions  enable row level security;

-- ---- profiles --------------------------------------------------------------
drop policy if exists "profiles_select_own" on profiles;
create policy "profiles_select_own" on profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on profiles;
create policy "profiles_insert_own" on profiles
  for insert with check (auth.uid() = id);

-- ---- generic owner-scoped tables ------------------------------------------
-- A helper to apply the standard 4 policies to a table keyed by owner_id.
do $$
declare t text;
begin
  foreach t in array array[
    'crew_members','customers','estimates','invoices','jobs','follow_ups'
  ] loop
    execute format('drop policy if exists "%1$s_select" on %1$s;', t);
    execute format(
      'create policy "%1$s_select" on %1$s for select using (auth.uid() = owner_id);', t);

    execute format('drop policy if exists "%1$s_insert" on %1$s;', t);
    execute format(
      'create policy "%1$s_insert" on %1$s for insert with check (auth.uid() = owner_id);', t);

    execute format('drop policy if exists "%1$s_update" on %1$s;', t);
    execute format(
      'create policy "%1$s_update" on %1$s for update using (auth.uid() = owner_id)
       with check (auth.uid() = owner_id);', t);

    execute format('drop policy if exists "%1$s_delete" on %1$s;', t);
    execute format(
      'create policy "%1$s_delete" on %1$s for delete using (auth.uid() = owner_id);', t);
  end loop;
end $$;

-- ---- projects (owner-scoped writes + public read for portal) --------------
drop policy if exists "projects_select_own" on projects;
create policy "projects_select_own" on projects
  for select using (auth.uid() = owner_id);

drop policy if exists "projects_select_public" on projects;
create policy "projects_select_public" on projects
  for select using (is_public = true);

drop policy if exists "projects_insert" on projects;
create policy "projects_insert" on projects
  for insert with check (auth.uid() = owner_id);

drop policy if exists "projects_update" on projects;
create policy "projects_update" on projects
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "projects_delete" on projects;
create policy "projects_delete" on projects
  for delete using (auth.uid() = owner_id);

-- ---- subscriptions ---------------------------------------------------------
-- Users may read their own subscription. Writes are performed only by the
-- Stripe webhook using the service-role key, which bypasses RLS.
drop policy if exists "subscriptions_select_own" on subscriptions;
create policy "subscriptions_select_own" on subscriptions
  for select using (auth.uid() = owner_id);
