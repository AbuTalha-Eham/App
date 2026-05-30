-- ============================================================================
-- OpsPilot AI — Optional seed data for Supabase
-- ----------------------------------------------------------------------------
-- Run AFTER schema.sql + policies.sql. This seeds a few rows for an existing
-- auth user. Replace the owner UUID below with a real user id from
-- auth.users (Supabase Dashboard → Authentication → Users), or sign up first
-- and the most recent user will be used automatically.
-- ============================================================================

do $$
declare
  uid uuid;
  cust1 uuid;
  cust2 uuid;
begin
  -- Use the most recently created auth user as the owner.
  select id into uid from auth.users order by created_at desc limit 1;
  if uid is null then
    raise notice 'No auth users found — sign up first, then re-run seed.sql.';
    return;
  end if;

  update profiles
     set business_name = 'Summit Pro Services',
         owner_name = 'Jordan Blake',
         primary_service = 'painting',
         default_tax_rate = 8.25,
         plan = 'pro'
   where id = uid;

  insert into crew_members (owner_id, name, role, color) values
    (uid, 'Marcus Reed', 'Lead Tech', '#6366f1'),
    (uid, 'Diego Alvarez', 'Crew', '#10b981'),
    (uid, 'Priya Sharma', 'Crew', '#f59e0b');

  insert into customers (owner_id, name, company, email, phone, city, state, status, tags, source)
  values
    (uid, 'Eleanor Whitfield', 'Whitfield Estate', 'eleanor@example.com', '(555) 201-3380',
     'Asheville', 'NC', 'active', array['repeat','premium'], 'referral')
  returning id into cust1;

  insert into customers (owner_id, name, email, phone, city, state, status, tags, source)
  values
    (uid, 'Marisol Ferreira', 'marisol@example.com', '(555) 663-7741',
     'Hendersonville', 'NC', 'lead', array['property-manager'], 'website')
  returning id into cust2;

  insert into estimates
    (owner_id, number, customer_id, title, service_type, status, scope_of_work, line_items, tax_rate, valid_until, sent_at)
  values
    (uid, 'EST-1042', cust2, 'Exterior repaint — 6 unit complex', 'painting', 'sent',
     'Pressure wash, prep, prime, and apply two coats of premium exterior acrylic.',
     '[{"id":"li1","description":"Surface prep","quantity":6,"unitPrice":280},
       {"id":"li2","description":"Premium exterior paint","quantity":6,"unitPrice":1850}]'::jsonb,
     8.25, now() + interval '18 days', now() - interval '5 days');

  insert into invoices
    (owner_id, number, customer_id, title, status, line_items, tax_rate, payments, issued_at, due_date)
  values
    (uid, 'INV-2087', cust1, 'Interior repaint — main floor', 'paid',
     '[{"id":"il1","description":"Interior painting","quantity":1,"unitPrice":4200}]'::jsonb,
     8.25,
     '[{"id":"p1","amount":4546.50,"method":"card","date":"2024-01-15T00:00:00Z","reference":"Stripe"}]'::jsonb,
     now() - interval '14 days', now());

  insert into jobs (owner_id, customer_id, title, service_type, status, start_at, end_at, value)
  values
    (uid, cust1, 'Deck staining + power wash', 'painting', 'scheduled',
     now() + interval '1 day' + time '08:00', now() + interval '1 day' + time '14:00', 1420);

  raise notice 'Seed complete for owner %', uid;
end $$;
