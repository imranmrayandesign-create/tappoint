-- BloomOS initial PostgreSQL schema
-- Target: Supabase PostgreSQL
-- Apply once to a new project using the Supabase SQL Editor or Supabase CLI.
-- All monetary values are stored as NUMERIC, never floating point.

begin;

create extension if not exists pgcrypto;

create type public.tenant_status as enum ('trial', 'active', 'suspended', 'cancelled');
create type public.member_role as enum ('owner', 'admin', 'manager', 'florist', 'courier', 'accountant');
create type public.member_status as enum ('invited', 'active', 'disabled');
create type public.order_status as enum ('new', 'confirmed', 'in_preparation', 'ready', 'out_for_delivery', 'completed', 'cancelled');
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'partially_refunded', 'refunded', 'failed');
create type public.order_source as enum ('storefront', 'nfc', 'qr', 'telegram', 'phone', 'instagram_manual', 'staff', 'other');
create type public.fulfillment_type as enum ('pickup', 'delivery');
create type public.inventory_movement_type as enum ('receipt', 'sale', 'waste', 'adjustment_in', 'adjustment_out', 'transfer_in', 'transfer_out', 'return');
create type public.nfc_tag_status as enum ('active', 'paused', 'retired');

-- User profile is linked to Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status public.tenant_status not null default 'trial',
  currency char(3) not null default 'UAH',
  timezone text not null default 'Europe/Kyiv',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'manager',
  status public.member_status not null default 'active',
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id),
  unique (id, tenant_id)
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  slug text not null,
  address text,
  phone text,
  timezone text not null default 'Europe/Kyiv',
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug),
  unique (id, tenant_id)
);

create table public.user_branch_access (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  member_id uuid not null,
  branch_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key (member_id, tenant_id) references public.tenant_members(id, tenant_id) on delete cascade,
  foreign key (branch_id, tenant_id) references public.branches(id, tenant_id) on delete cascade,
  unique (member_id, branch_id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  birthday date,
  notes text,
  marketing_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id)
);

create index customers_tenant_phone_idx on public.customers (tenant_id, phone);
create index customers_tenant_email_idx on public.customers (tenant_id, lower(email));

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  category_id uuid,
  name text not null,
  sku text,
  description text,
  price numeric(12,2) not null default 0 check (price >= 0),
  image_urls text[] not null default '{}',
  is_available boolean not null default true,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id),
  foreign key (category_id, tenant_id) references public.product_categories(id, tenant_id),
  unique (tenant_id, sku)
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  contact_name text,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id)
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  sku text,
  category text not null default 'flowers',
  unit text not null default 'piece',
  reorder_level numeric(12,3) not null default 0 check (reorder_level >= 0),
  default_unit_cost numeric(12,2) not null default 0 check (default_unit_cost >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, sku)
);

create table public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid not null,
  inventory_item_id uuid not null,
  supplier_id uuid,
  received_at timestamptz not null default now(),
  expires_at date,
  quantity_received numeric(12,3) not null check (quantity_received > 0),
  quantity_remaining numeric(12,3) not null check (quantity_remaining >= 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  notes text,
  created_at timestamptz not null default now(),
  foreign key (branch_id, tenant_id) references public.branches(id, tenant_id),
  foreign key (inventory_item_id, tenant_id) references public.inventory_items(id, tenant_id),
  foreign key (supplier_id, tenant_id) references public.suppliers(id, tenant_id),
  unique (id, tenant_id)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid not null,
  inventory_item_id uuid not null,
  batch_id uuid,
  movement_type public.inventory_movement_type not null,
  quantity_delta numeric(12,3) not null check (quantity_delta <> 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  reason text,
  reference_type text,
  reference_id uuid,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (branch_id, tenant_id) references public.branches(id, tenant_id),
  foreign key (inventory_item_id, tenant_id) references public.inventory_items(id, tenant_id),
  foreign key (batch_id, tenant_id) references public.inventory_batches(id, tenant_id)
);

create index inventory_movements_lookup_idx on public.inventory_movements (tenant_id, branch_id, inventory_item_id, created_at desc);

create table public.bouquet_recipes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  product_id uuid not null,
  name text not null,
  version integer not null default 1 check (version > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (product_id, tenant_id) references public.products(id, tenant_id),
  unique (id, tenant_id),
  unique (tenant_id, product_id, version)
);

create table public.recipe_components (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  recipe_id uuid not null,
  inventory_item_id uuid not null,
  quantity numeric(12,3) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  foreign key (recipe_id, tenant_id) references public.bouquet_recipes(id, tenant_id) on delete cascade,
  foreign key (inventory_item_id, tenant_id) references public.inventory_items(id, tenant_id),
  unique (recipe_id, inventory_item_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid not null,
  customer_id uuid,
  order_number bigint generated always as identity,
  source public.order_source not null default 'staff',
  status public.order_status not null default 'new',
  payment_status public.payment_status not null default 'unpaid',
  fulfillment_type public.fulfillment_type not null default 'pickup',
  delivery_address text,
  delivery_at timestamptz,
  recipient_name text,
  recipient_phone text,
  currency char(3) not null default 'UAH',
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  discount_total numeric(12,2) not null default 0 check (discount_total >= 0),
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  customer_note text,
  internal_note text,
  created_by uuid references auth.users(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (branch_id, tenant_id) references public.branches(id, tenant_id),
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id),
  unique (id, tenant_id)
);

create index orders_tenant_created_idx on public.orders (tenant_id, created_at desc);
create index orders_tenant_status_idx on public.orders (tenant_id, status, delivery_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  product_name_snapshot text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost_snapshot numeric(12,2) not null default 0 check (unit_cost_snapshot >= 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  customization jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (order_id, tenant_id) references public.orders(id, tenant_id) on delete cascade,
  foreign key (product_id, tenant_id) references public.products(id, tenant_id)
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_id uuid not null,
  old_status public.order_status,
  new_status public.order_status not null,
  comment text,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (order_id, tenant_id) references public.orders(id, tenant_id) on delete cascade
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_id uuid not null,
  provider text,
  provider_payment_id text,
  status public.payment_status not null default 'pending',
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'UAH',
  paid_at timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (order_id, tenant_id) references public.orders(id, tenant_id) on delete cascade
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid,
  category text not null,
  description text,
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'UAH',
  expense_date date not null default current_date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (branch_id, tenant_id) references public.branches(id, tenant_id)
);

create table public.nfc_tags (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid,
  public_code text not null unique default encode(gen_random_bytes(12), 'hex'),
  label text not null,
  tag_type text not null check (tag_type in ('store', 'gift', 'loyalty', 'review', 'custom')),
  destination_path text not null,
  status public.nfc_tag_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (branch_id, tenant_id) references public.branches(id, tenant_id),
  unique (id, tenant_id)
);

create table public.nfc_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  nfc_tag_id uuid not null,
  event_type text not null default 'scan',
  referrer text,
  user_agent text,
  ip_hash text,
  created_at timestamptz not null default now(),
  foreign key (nfc_tag_id, tenant_id) references public.nfc_tags(id, tenant_id)
);

create index nfc_events_tag_date_idx on public.nfc_events (tenant_id, nfc_tag_id, created_at desc);

create table public.storefront_settings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null unique references public.tenants(id) on delete cascade,
  public_slug text not null unique,
  is_published boolean not null default false,
  theme jsonb not null default '{"primary":"#52745D","background":"#FAF9F6"}',
  content jsonb not null default '{}',
  contact_data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  trigger_event text not null,
  conditions jsonb not null default '{}',
  actions jsonb not null default '[]',
  is_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  rule_id uuid,
  trigger_event text not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed', 'skipped')),
  input_payload jsonb not null default '{}',
  output_payload jsonb not null default '{}',
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (rule_id, tenant_id) references public.automation_rules(id, tenant_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Create a profile automatically for each Supabase Auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Safe onboarding RPC: creates a tenant, its owner membership, and the first branch.
create or replace function public.create_tenant(
  tenant_name text,
  tenant_slug text,
  first_branch_name text default 'Main branch'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $
declare
  new_tenant_id uuid;
  clean_slug text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if length(trim(coalesce(tenant_name, ''))) < 2 then
    raise exception 'Store name must contain at least 2 characters';
  end if;
  clean_slug := lower(trim(coalesce(tenant_slug, '')));
  if clean_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*
create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','tenants','tenant_members','branches','customers','product_categories',
    'products','suppliers','inventory_items','bouquet_recipes','orders','nfc_tags',
    'storefront_settings','automation_rules'
  ] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;
end $$;

-- RLS helper functions. SECURITY DEFINER avoids recursive tenant_members policies.
create or replace function public.is_tenant_member(target_tenant uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_members tm
    where tm.tenant_id = target_tenant
      and tm.user_id = auth.uid()
      and tm.status = 'active'
  );
$$;

create or replace function public.has_tenant_role(target_tenant uuid, allowed_roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_members tm
    where tm.tenant_id = target_tenant
      and tm.user_id = auth.uid()
      and tm.status = 'active'
      and tm.role = any(allowed_roles)
  );
$$;

alter table public.profiles enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;

create policy "profiles_select_self" on public.profiles
for select to authenticated using (id = auth.uid());
create policy "profiles_update_self" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "tenants_select_member" on public.tenants
for select to authenticated using (public.is_tenant_member(id));
create policy "tenants_update_admin" on public.tenants
for update to authenticated using (public.has_tenant_role(id, array['owner','admin']::public.member_role[]))
with check (public.has_tenant_role(id, array['owner','admin']::public.member_role[]));

create policy "tenant_members_select_self_or_admin" on public.tenant_members
for select to authenticated using (
  user_id = auth.uid()
  or public.has_tenant_role(tenant_id, array['owner','admin']::public.member_role[])
);
create policy "tenant_members_update_admin" on public.tenant_members
for update to authenticated using (public.has_tenant_role(tenant_id, array['owner','admin']::public.member_role[]))
with check (public.has_tenant_role(tenant_id, array['owner','admin']::public.member_role[]));

-- Tenant isolation and baseline role-based authorization.
-- Members can read their tenant data; writes are restricted by role.
do $$
declare t text;
begin
  foreach t in array array[
    'branches','user_branch_access','customers','product_categories','products',
    'suppliers','inventory_items','inventory_batches','inventory_movements',
    'bouquet_recipes','recipe_components','orders','order_items',
    'order_status_history','payments','expenses','nfc_tags','nfc_events',
    'storefront_settings','automation_rules','automation_runs','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_tenant_member(tenant_id))',
      t || '_tenant_select',
      t
    );
  end loop;

  -- General management tables: owner, admin and manager can write.
  foreach t in array array[
    'customers','product_categories','products','suppliers','inventory_items',
    'bouquet_recipes','recipe_components','nfc_tags','storefront_settings','automation_rules'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.has_tenant_role(tenant_id, array[''owner'',''admin'',''manager'']::public.member_role[])) with check (public.has_tenant_role(tenant_id, array[''owner'',''admin'',''manager'']::public.member_role[]))',
      t || '_manager_write',
      t
    );
  end loop;

  -- Branch administration is restricted to owners and admins.
  foreach t in array array['branches','user_branch_access'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.has_tenant_role(tenant_id, array[''owner'',''admin'']::public.member_role[])) with check (public.has_tenant_role(tenant_id, array[''owner'',''admin'']::public.member_role[]))',
      t || '_admin_write',
      t
    );
  end loop;

  -- Florists may process orders and record stock movements, but cannot rewrite history.
  foreach t in array array['orders','order_items','inventory_batches'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.has_tenant_role(tenant_id, array[''owner'',''admin'',''manager'',''florist'']::public.member_role[])) with check (public.has_tenant_role(tenant_id, array[''owner'',''admin'',''manager'',''florist'']::public.member_role[]))',
      t || '_operations_write',
      t
    );
  end loop;

  create policy "inventory_movements_insert_staff" on public.inventory_movements
    for insert to authenticated
    with check (public.has_tenant_role(tenant_id, array['owner','admin','manager','florist']::public.member_role[]));

  create policy "order_status_history_insert_staff" on public.order_status_history
    for insert to authenticated
    with check (public.has_tenant_role(tenant_id, array['owner','admin','manager','florist']::public.member_role[]));

  -- Finance data is available to accountants and management.
  foreach t in array array['payments','expenses'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.has_tenant_role(tenant_id, array[''owner'',''admin'',''manager'',''accountant'']::public.member_role[])) with check (public.has_tenant_role(tenant_id, array[''owner'',''admin'',''manager'',''accountant'']::public.member_role[]))',
      t || '_finance_write',
      t
    );
  end loop;
end $$;

-- Restrict function execution to authenticated users; service_role bypasses RLS for trusted server workflows.
revoke all on function public.is_tenant_member(uuid) from public;
revoke all on function public.has_tenant_role(uuid, public.member_role[]) from public;
grant execute on function public.is_tenant_member(uuid) to authenticated;
grant execute on function public.has_tenant_role(uuid, public.member_role[]) to authenticated;

commit;
 then
    raise exception 'Invalid tenant slug';
  end if;

  insert into public.tenants (name, slug)
  values (trim(tenant_name), clean_slug)
  returning id into new_tenant_id;

  insert into public.tenant_members (tenant_id, user_id, role, status)
  values (new_tenant_id, auth.uid(), 'owner', 'active');

  insert into public.branches (tenant_id, name, slug, is_default)
  values (new_tenant_id, coalesce(nullif(trim(first_branch_name), ''), 'Main branch'), 'main', true);

  return new_tenant_id;
end;
$;

revoke all on function public.create_tenant(text, text, text) from public;
grant execute on function public.create_tenant(text, text, text) to authenticated;

-- Updated-at trigger.
create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','tenants','tenant_members','branches','customers','product_categories',
    'products','suppliers','inventory_items','bouquet_recipes','orders','nfc_tags',
    'storefront_settings','automation_rules'
  ] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;
end $$;

-- RLS helper functions. SECURITY DEFINER avoids recursive tenant_members policies.
create or replace function public.is_tenant_member(target_tenant uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_members tm
    where tm.tenant_id = target_tenant
      and tm.user_id = auth.uid()
      and tm.status = 'active'
  );
$$;

create or replace function public.has_tenant_role(target_tenant uuid, allowed_roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_members tm
    where tm.tenant_id = target_tenant
      and tm.user_id = auth.uid()
      and tm.status = 'active'
      and tm.role = any(allowed_roles)
  );
$$;

alter table public.profiles enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;

create policy "profiles_select_self" on public.profiles
for select to authenticated using (id = auth.uid());
create policy "profiles_update_self" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "tenants_select_member" on public.tenants
for select to authenticated using (public.is_tenant_member(id));
create policy "tenants_update_admin" on public.tenants
for update to authenticated using (public.has_tenant_role(id, array['owner','admin']::public.member_role[]))
with check (public.has_tenant_role(id, array['owner','admin']::public.member_role[]));

create policy "tenant_members_select_self_or_admin" on public.tenant_members
for select to authenticated using (
  user_id = auth.uid()
  or public.has_tenant_role(tenant_id, array['owner','admin']::public.member_role[])
);
create policy "tenant_members_update_admin" on public.tenant_members
for update to authenticated using (public.has_tenant_role(tenant_id, array['owner','admin']::public.member_role[]))
with check (public.has_tenant_role(tenant_id, array['owner','admin']::public.member_role[]));

-- All tenant-scoped tables receive a baseline tenant-isolation policy.
-- Fine-grained role policies will be added as individual modules are implemented.
do $$
declare t text;
begin
  foreach t in array array[
    'branches','user_branch_access','customers','product_categories','products',
    'suppliers','inventory_items','inventory_batches','inventory_movements',
    'bouquet_recipes','recipe_components','orders','order_items',
    'order_status_history','payments','expenses','nfc_tags','nfc_events',
    'storefront_settings','automation_rules','automation_runs','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id))',
      t || '_tenant_isolation',
      t
    );
  end loop;
end $$;

-- Restrict function execution to authenticated users; service_role bypasses RLS for trusted server workflows.
revoke all on function public.is_tenant_member(uuid) from public;
revoke all on function public.has_tenant_role(uuid, public.member_role[]) from public;
grant execute on function public.is_tenant_member(uuid) to authenticated;
grant execute on function public.has_tenant_role(uuid, public.member_role[]) to authenticated;

commit;
