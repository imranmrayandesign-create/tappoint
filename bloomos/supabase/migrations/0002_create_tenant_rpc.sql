-- BloomOS tenant onboarding RPC.
-- Apply after 0001_initial_schema.sql.
begin;

create or replace function public.create_tenant(
  tenant_name text,
  tenant_slug text,
  first_branch_name text default 'Основной филиал'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_tenant_id uuid;
  new_member_id uuid;
  new_branch_id uuid;
  clean_slug text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if length(trim(coalesce(tenant_name, ''))) < 2 then
    raise exception 'Store name must contain at least 2 characters';
  end if;

  clean_slug := lower(trim(coalesce(tenant_slug, '')));
  if clean_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(clean_slug) < 2 then
    raise exception 'Store URL must contain only latin letters, numbers and hyphens';
  end if;

  if exists (
    select 1 from public.tenant_members
    where user_id = auth.uid() and status = 'active'
  ) then
    raise exception 'You already belong to a store';
  end if;

  insert into public.tenants (name, slug)
  values (trim(tenant_name), clean_slug)
  returning id into new_tenant_id;

  insert into public.tenant_members (tenant_id, user_id, role, status)
  values (new_tenant_id, auth.uid(), 'owner', 'active')
  returning id into new_member_id;

  insert into public.branches (tenant_id, name, slug, is_default, is_active)
  values (
    new_tenant_id,
    coalesce(nullif(trim(first_branch_name), ''), 'Основной филиал'),
    'main',
    true,
    true
  )
  returning id into new_branch_id;

  insert into public.user_branch_access (tenant_id, member_id, branch_id)
  values (new_tenant_id, new_member_id, new_branch_id);

  return new_tenant_id;
exception
  when unique_violation then
    raise exception 'This store URL is already taken. Change the store name and try again.';
end;
$$;

revoke all on function public.create_tenant(text, text, text) from public;
grant execute on function public.create_tenant(text, text, text) to authenticated;

commit;
