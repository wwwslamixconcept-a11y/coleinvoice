-- ColeInvoice: complete Supabase schema bootstrap
-- Run this entire file in Supabase Dashboard > SQL Editor on the project
-- whose URL starts with ywkh.
--
-- This is additive and safe to re-run:
--   * Creates the six application tables if missing.
--   * Adds current application columns if tables already exist.
--   * Does not drop tables or user data.
--   * Does not auto-promote the first registered user to administrator.
--   * Backfills profiles and free subscriptions for existing Auth users.
--   * Preserves the existing monthly Premium price if an admin_settings row exists.
--
-- Lifetime is a separate ₦20,000 one-time plan. Admin approval sets expires_at = NULL.

begin;

create extension if not exists pgcrypto;

-- Admin helper uses trusted app_metadata only. Never trust user-editable metadata.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Six application tables.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text default '',
  is_admin boolean not null default false,
  pdf_downloads_this_month integer not null default 0,
  last_reset_date date not null default current_date,
  business_name text not null default '',
  business_email text not null default '',
  business_phone text not null default '',
  business_address text not null default '',
  business_logo_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text,
  add column if not exists full_name text default '',
  add column if not exists is_admin boolean not null default false,
  add column if not exists pdf_downloads_this_month integer not null default 0,
  add column if not exists last_reset_date date not null default current_date,
  add column if not exists business_name text not null default '',
  add column if not exists business_email text not null default '',
  add column if not exists business_phone text not null default '',
  add column if not exists business_address text not null default '',
  add column if not exists business_logo_url text,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('invoice', 'receipt', 'estimate')),
  doc_number text not null,
  issue_date date not null default current_date,
  due_date date,
  currency text not null default 'NGN',
  from_name text not null default '',
  from_email text not null default '',
  from_phone text not null default '',
  from_address text not null default '',
  logo_url text,
  to_name text not null default '',
  to_email text not null default '',
  to_phone text not null default '',
  to_address text not null default '',
  items jsonb not null default '[]'::jsonb,
  discount_type text not null default 'percentage',
  discount_value numeric not null default 0,
  tax_rate numeric not null default 0,
  notes text not null default '',
  status text not null default 'draft',
  template_id text not null default 'classic',
  shipping numeric not null default 0,
  payment_method text not null default '',
  paid_stamp boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.documents
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists type text,
  add column if not exists doc_number text,
  add column if not exists issue_date date not null default current_date,
  add column if not exists due_date date,
  add column if not exists currency text not null default 'NGN',
  add column if not exists from_name text not null default '',
  add column if not exists from_email text not null default '',
  add column if not exists from_phone text not null default '',
  add column if not exists from_address text not null default '',
  add column if not exists logo_url text,
  add column if not exists to_name text not null default '',
  add column if not exists to_email text not null default '',
  add column if not exists to_phone text not null default '',
  add column if not exists to_address text not null default '',
  add column if not exists items jsonb not null default '[]'::jsonb,
  add column if not exists discount_type text not null default 'percentage',
  add column if not exists discount_value numeric not null default 0,
  add column if not exists tax_rate numeric not null default 0,
  add column if not exists notes text not null default '',
  add column if not exists status text not null default 'draft',
  add column if not exists template_id text not null default 'classic',
  add column if not exists shipping numeric not null default 0,
  add column if not exists payment_method text not null default '',
  add column if not exists paid_stamp boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  created_at timestamptz not null default now()
);

alter table public.customers
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists name text,
  add column if not exists email text not null default '',
  add column if not exists phone text not null default '',
  add column if not exists address text not null default '',
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'free' check (status in ('free', 'active', 'pending', 'expired', 'suspended')),
  plan_type text not null default 'monthly' check (plan_type in ('monthly', 'yearly', 'lifetime')),
  activated_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.subscriptions
  add column if not exists plan_type text not null default 'monthly',
  add column if not exists activated_at timestamptz,
  add column if not exists expires_at timestamptz,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric not null,
  plan_type text not null default 'monthly' check (plan_type in ('monthly', 'yearly', 'lifetime')),
  payment_reference text not null,
  receipt_url text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);

alter table public.payment_requests
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists amount numeric,
  add column if not exists plan_type text not null default 'monthly',
  add column if not exists payment_reference text,
  add column if not exists receipt_url text,
  add column if not exists status text not null default 'pending',
  add column if not exists admin_note text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id);

create table if not exists public.admin_settings (
  id integer primary key default 1,
  subscription_price numeric not null default 2000,
  currency text not null default 'NGN',
  bank_name text not null default 'First Bank of Nigeria',
  account_number text not null default '0000000000',
  account_name text not null default 'ColeInvoice',
  free_pdf_limit integer not null default 5,
  website_url text not null default 'https://coleinvoice.site',
  updated_at timestamptz not null default now(),
  constraint admin_settings_single_row check (id = 1)
);

-- Keep the existing price/payment details if the singleton row already exists.
insert into public.admin_settings (id) values (1)
on conflict (id) do nothing;

-- Add current constraints without failing if this script is re-run.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'subscriptions_plan_type_valid' and conrelid = 'public.subscriptions'::regclass) then
    alter table public.subscriptions add constraint subscriptions_plan_type_valid check (plan_type in ('monthly', 'yearly', 'lifetime')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'payment_requests_plan_type_valid' and conrelid = 'public.payment_requests'::regclass) then
    alter table public.payment_requests add constraint payment_requests_plan_type_valid check (plan_type in ('monthly', 'yearly', 'lifetime')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'documents_template_valid' and conrelid = 'public.documents'::regclass) then
    alter table public.documents add constraint documents_template_valid check (template_id in ('classic','blue','green','gold','dark','minimal','prism','corporate')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'documents_adjustments_valid' and conrelid = 'public.documents'::regclass) then
    alter table public.documents add constraint documents_adjustments_valid check (
      shipping >= 0 and shipping <= 1000000000000
      and discount_type in ('percentage','fixed')
      and discount_value >= 0 and discount_value <= 1000000000000
      and (discount_type <> 'percentage' or discount_value <= 100)
      and tax_rate between 0 and 100
    ) not valid;
  end if;
end $$;

-- Enable RLS on all six tables.
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.customers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_requests enable row level security;
alter table public.admin_settings enable row level security;

-- Profiles: users can read their own profile and update only non-privileged fields.
grant select on public.profiles to authenticated;
grant update (full_name, business_name, business_email, business_phone, business_address, business_logo_url) on public.profiles to authenticated;
grant select, update on public.profiles to service_role;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles for select to authenticated using (public.is_admin());

-- Documents: each user can manage only their own invoices, receipts and estimates.
grant select, insert, update, delete on public.documents to authenticated;
grant select, update, delete on public.documents to service_role;

drop policy if exists "documents_select_own" on public.documents;
create policy "documents_select_own" on public.documents for select to authenticated using (auth.uid() = user_id);
drop policy if exists "documents_insert_own" on public.documents;
create policy "documents_insert_own" on public.documents for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "documents_update_own" on public.documents;
create policy "documents_update_own" on public.documents for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "documents_delete_own" on public.documents;
create policy "documents_delete_own" on public.documents for delete to authenticated using (auth.uid() = user_id);

-- Customers: owner-scoped saved clients.
grant select on public.customers to authenticated;
grant insert (name, email, phone, address) on public.customers to authenticated;
grant update (name, email, phone, address) on public.customers to authenticated;
grant delete on public.customers to authenticated;
grant select on public.customers to service_role;

drop policy if exists "customers_select_own" on public.customers;
create policy "customers_select_own" on public.customers for select to authenticated using (auth.uid() = user_id);
drop policy if exists "customers_insert_own" on public.customers;
create policy "customers_insert_own" on public.customers for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "customers_update_own" on public.customers;
create policy "customers_update_own" on public.customers for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "customers_delete_own" on public.customers;
create policy "customers_delete_own" on public.customers for delete to authenticated using (auth.uid() = user_id);

-- Subscriptions: read own status; all changes happen through trusted RPC functions.
grant select on public.subscriptions to authenticated;
grant select, update on public.subscriptions to service_role;

drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "subscriptions_select_admin" on public.subscriptions;
create policy "subscriptions_select_admin" on public.subscriptions for select to authenticated using (public.is_admin());

-- Payment requests: authenticated users submit their own monthly/lifetime payment proof.
grant select on public.payment_requests to authenticated;
grant select, update on public.payment_requests to service_role;
revoke insert, update, delete on public.payment_requests from authenticated;
grant insert (amount, plan_type, payment_reference, receipt_url, status) on public.payment_requests to authenticated;

drop policy if exists "payments_select_own" on public.payment_requests;
create policy "payments_select_own" on public.payment_requests for select to authenticated using (auth.uid() = user_id);
drop policy if exists "payments_select_admin" on public.payment_requests;
create policy "payments_select_admin" on public.payment_requests for select to authenticated using (public.is_admin());
drop policy if exists "payments_insert_own" on public.payment_requests;
create policy "payments_insert_own" on public.payment_requests for insert to authenticated
with check (
  auth.uid() = user_id
  and status = 'pending'
  and reviewed_at is null
  and reviewed_by is null
  and admin_note is null
  and length(trim(payment_reference)) > 0
  and (
    (plan_type = 'monthly' and amount = (select subscription_price from public.admin_settings where id = 1))
    or (plan_type in ('yearly', 'lifetime') and amount = 20000)
  )
);

-- Admin settings are readable by authenticated users; changes go through the admin RPC.
grant select on public.admin_settings to authenticated;
grant select, update on public.admin_settings to service_role;

drop policy if exists "admin_settings_select_all" on public.admin_settings;
create policy "admin_settings_select_all" on public.admin_settings for select to authenticated using (true);
drop policy if exists "admin_settings_update_admin" on public.admin_settings;
create policy "admin_settings_update_admin" on public.admin_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.profiles from anon;
revoke all on public.documents from anon;
revoke all on public.customers from anon;
revoke all on public.subscriptions from anon;
revoke all on public.payment_requests from anon;
revoke all on public.admin_settings from anon;

-- Backfill accounts that existed before these tables were installed.
insert into public.profiles (id, email, full_name, is_admin)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
from auth.users u
on conflict (id) do nothing;

insert into public.subscriptions (user_id, status, plan_type)
select u.id, 'free', 'monthly'
from auth.users u
on conflict (user_id) do nothing;

-- Secure signup trigger: new users are never auto-promoted to admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, is_admin)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin'
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, status, plan_type)
  values (new.id, 'free', 'monthly')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Validate invoice line items and date ranges server-side.
create or replace function public.enforce_document_values()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  item jsonb;
begin
  if jsonb_typeof(new.items) is distinct from 'array' then
    raise exception 'Items must be an array';
  end if;

  for item in select value from jsonb_array_elements(new.items) loop
    if jsonb_typeof(item->'quantity') is distinct from 'number'
      or jsonb_typeof(item->'unitPrice') is distinct from 'number'
      or coalesce(trim(item->>'description'), '') = '' then
      raise exception 'Invalid line item';
    end if;

    if (item->>'quantity')::numeric <= 0
      or (item->>'quantity')::numeric > 1000000000
      or (item->>'unitPrice')::numeric < 0
      or (item->>'unitPrice')::numeric > 1000000000000 then
      raise exception 'Invalid quantity or price';
    end if;
  end loop;

  if new.due_date is not null and new.due_date < new.issue_date then
    raise exception 'Due date cannot precede issue date';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists document_values on public.documents;
create trigger document_values
before insert or update on public.documents
for each row execute function public.enforce_document_values();

create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_documents_type on public.documents(type);
create index if not exists idx_customers_user_id on public.customers(user_id);
create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);
create index if not exists idx_payment_requests_user_id on public.payment_requests(user_id);
create index if not exists idx_payment_requests_status on public.payment_requests(status);

do $$
begin
  if not exists (
    select 1 from public.documents
    group by user_id, type, doc_number
    having count(*) > 1
  ) then
    create unique index if not exists documents_owner_number_unique
      on public.documents(user_id, type, doc_number);
  end if;
end $$;

-- Admin approval activates monthly Premium for 30 days or Lifetime indefinitely.
create or replace function public.approve_payment(p_payment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.payment_requests%rowtype;
  v_expires_at timestamptz;
begin
  if not public.is_admin() then
    return jsonb_build_object('error', 'Permission denied. Admin access required.');
  end if;

  select * into v_request
  from public.payment_requests
  where id = p_payment_id
  for update;

  if not found then
    return jsonb_build_object('error', 'Payment request not found.');
  end if;

  if v_request.status <> 'pending' then
    return jsonb_build_object('error', 'This payment request has already been reviewed.');
  end if;

  -- Serialize approvals for the same account, including different payment requests.
  perform 1 from public.profiles where id = v_request.user_id for update;

  if v_request.plan_type = 'lifetime' then
    update public.payment_requests
      set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid()
      where id = p_payment_id;

    insert into public.subscriptions (user_id, status, plan_type, activated_at, expires_at)
    values (v_request.user_id, 'active', 'lifetime', now(), null)
    on conflict (user_id) do update
      set status = 'active',
          plan_type = 'lifetime',
          activated_at = now(),
          expires_at = null;

    return jsonb_build_object('success', true, 'plan_type', 'lifetime', 'expires_at', null);
  end if;

  -- Never downgrade an existing lifetime or unexpired yearly subscription.
  if exists (
    select 1 from public.subscriptions
    where user_id = v_request.user_id and status = 'active' and plan_type = 'lifetime'
  ) then
    return jsonb_build_object('error', 'This user already has lifetime access.');
  end if;

  if v_request.plan_type = 'monthly' and exists (
    select 1 from public.subscriptions where user_id = v_request.user_id
    and status = 'active' and plan_type = 'yearly' and expires_at > now()
  ) then
    return jsonb_build_object('error', 'This user already has active yearly access.');
  end if;

  update public.payment_requests
    set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid()
    where id = p_payment_id;

  insert into public.subscriptions as current_subscription (user_id, status, plan_type, activated_at, expires_at)
  values (v_request.user_id, 'active', v_request.plan_type, now(), now() + case when v_request.plan_type = 'yearly' then interval '1 year' else interval '30 days' end)
  on conflict (user_id) do update
    set status = 'active',
        plan_type = v_request.plan_type,
        activated_at = now(),
        expires_at = greatest(now(), coalesce(current_subscription.expires_at, now())) + case when v_request.plan_type = 'yearly' then interval '1 year' else interval '30 days' end
  returning expires_at into v_expires_at;

  return jsonb_build_object('success', true, 'plan_type', v_request.plan_type, 'expires_at', v_expires_at);
end;
$$;

create or replace function public.reject_payment(p_payment_id uuid, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.payment_requests%rowtype;
begin
  if not public.is_admin() then
    return jsonb_build_object('error', 'Permission denied. Admin access required.');
  end if;

  select * into v_request from public.payment_requests where id = p_payment_id for update;
  if not found then
    return jsonb_build_object('error', 'Payment request not found.');
  end if;
  if v_request.status <> 'pending' then
    return jsonb_build_object('error', 'This payment request has already been reviewed.');
  end if;

  update public.payment_requests
    set status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid(), admin_note = p_note
    where id = p_payment_id;

  update public.subscriptions
    set status = 'free', plan_type = 'monthly', expires_at = null
    where user_id = v_request.user_id and status = 'pending';

  return jsonb_build_object('success', true);
end;
$$;

create or replace function public.admin_set_subscription(p_user_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expires_at timestamptz;
  v_plan_type text := 'monthly';
begin
  if not public.is_admin() then
    return jsonb_build_object('error', 'Permission denied. Admin access required.');
  end if;

  if p_status not in ('free', 'active', 'suspended', 'expired') then
    return jsonb_build_object('error', 'Invalid status. Use free, active, suspended, or expired.');
  end if;

  select plan_type into v_plan_type
  from public.subscriptions
  where user_id = p_user_id;

  v_plan_type := coalesce(v_plan_type, 'monthly');
  if p_status = 'active' then
    if v_plan_type = 'lifetime' then
      v_expires_at := null;
    elsif v_plan_type = 'yearly' then
      v_expires_at := now() + interval '1 year';
    else
      v_plan_type := 'monthly';
      v_expires_at := now() + interval '30 days';
    end if;
  else
    v_expires_at := null;
  end if;

  insert into public.subscriptions as existing_subscription (user_id, status, plan_type, activated_at, expires_at)
  values (p_user_id, p_status, v_plan_type, case when p_status = 'active' then now() else null end, v_expires_at)
  on conflict (user_id) do update
    set status = p_status,
        plan_type = v_plan_type,
        activated_at = case when p_status = 'active' then now() else existing_subscription.activated_at end,
        expires_at = v_expires_at;

  return jsonb_build_object('success', true);
end;
$$;

create or replace function public.admin_update_settings(
  p_subscription_price numeric,
  p_currency text,
  p_bank_name text,
  p_account_number text,
  p_account_name text,
  p_free_pdf_limit integer,
  p_website_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    return jsonb_build_object('error', 'Permission denied. Admin access required.');
  end if;

  update public.admin_settings
  set subscription_price = p_subscription_price,
      currency = p_currency,
      bank_name = p_bank_name,
      account_number = p_account_number,
      account_name = p_account_name,
      free_pdf_limit = p_free_pdf_limit,
      website_url = p_website_url,
      updated_at = now()
  where id = 1;

  return jsonb_build_object('success', true);
end;
$$;

create or replace function public.record_pdf_download()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_subscription public.subscriptions%rowtype;
  v_settings public.admin_settings%rowtype;
  v_current_month date;
  v_is_premium boolean;
  v_allowed boolean;
  v_remaining integer;
begin
  select * into v_profile from public.profiles where id = auth.uid() for update;
  if not found then
    return jsonb_build_object('error', 'Profile not found.');
  end if;

  select * into v_subscription from public.subscriptions where user_id = auth.uid();
  select * into v_settings from public.admin_settings where id = 1;

  if v_subscription.status = 'active'
    and v_subscription.plan_type in ('monthly', 'yearly')
    and v_subscription.expires_at is not null
    and now() > v_subscription.expires_at then
    update public.subscriptions set status = 'expired' where user_id = auth.uid();
    v_subscription.status := 'expired';
  end if;

  v_is_premium := coalesce(v_subscription.status = 'active', false);

  v_current_month := date_trunc('month', current_date)::date;
  if date_trunc('month', v_profile.last_reset_date)::date < v_current_month then
    update public.profiles
      set pdf_downloads_this_month = 0, last_reset_date = current_date
      where id = auth.uid();
    v_profile.pdf_downloads_this_month := 0;
  end if;

  if v_is_premium then
    v_allowed := true;
    v_remaining := -1;
  else
    v_allowed := v_profile.pdf_downloads_this_month < v_settings.free_pdf_limit;
    v_remaining := greatest(v_settings.free_pdf_limit - v_profile.pdf_downloads_this_month, 0);
  end if;

  if v_allowed then
    update public.profiles
      set pdf_downloads_this_month = pdf_downloads_this_month + 1
      where id = auth.uid();
    if v_remaining >= 0 then
      v_remaining := greatest(v_remaining - 1, 0);
    end if;
  end if;

  return jsonb_build_object(
    'allowed', v_allowed,
    'needs_watermark', not v_is_premium,
    'remaining', v_remaining,
    'is_premium', v_is_premium
  );
end;
$$;

create or replace function public.get_subscription_status()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subscription public.subscriptions%rowtype;
begin
  select * into v_subscription
  from public.subscriptions
  where user_id = auth.uid();

  if not found then
    return jsonb_build_object('status', 'free', 'plan_type', null, 'expires_at', null, 'is_premium', false);
  end if;

  if v_subscription.status = 'active'
    and v_subscription.plan_type in ('monthly', 'yearly')
    and v_subscription.expires_at is not null
    and now() > v_subscription.expires_at then
    update public.subscriptions set status = 'expired' where user_id = auth.uid();
    v_subscription.status := 'expired';
  end if;

  return jsonb_build_object(
    'status', v_subscription.status,
    'plan_type', v_subscription.plan_type,
    'expires_at', v_subscription.expires_at,
    'is_premium', v_subscription.status = 'active'
  );
end;
$$;

revoke execute on function public.approve_payment(uuid) from public, anon;
revoke execute on function public.reject_payment(uuid, text) from public, anon;
revoke execute on function public.admin_set_subscription(uuid, text) from public, anon;
revoke execute on function public.admin_update_settings(numeric, text, text, text, text, integer, text) from public, anon;
revoke execute on function public.record_pdf_download() from public, anon;
revoke execute on function public.get_subscription_status() from public, anon;

grant execute on function public.approve_payment(uuid) to authenticated;
grant execute on function public.reject_payment(uuid, text) to authenticated;
grant execute on function public.admin_set_subscription(uuid, text) to authenticated;
grant execute on function public.admin_update_settings(numeric, text, text, text, text, integer, text) to authenticated;
grant execute on function public.record_pdf_download() to authenticated;
grant execute on function public.get_subscription_status() to authenticated;

-- Supabase Storage buckets and scoped policies.
insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

drop policy if exists "logos_read_public" on storage.objects;
create policy "logos_read_public" on storage.objects for select to anon, authenticated using (bucket_id = 'logos');
drop policy if exists "logos_insert_own" on storage.objects;
create policy "logos_insert_own" on storage.objects for insert to authenticated with check (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "logos_update_own" on storage.objects;
create policy "logos_update_own" on storage.objects for update to authenticated using (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "logos_delete_own" on storage.objects;
create policy "logos_delete_own" on storage.objects for delete to authenticated using (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "receipts_select_own" on storage.objects;
create policy "receipts_select_own" on storage.objects for select to authenticated using (bucket_id = 'receipts' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "receipts_insert_own" on storage.objects;
create policy "receipts_insert_own" on storage.objects for insert to authenticated with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "receipts_delete_own" on storage.objects;
create policy "receipts_delete_own" on storage.objects for delete to authenticated using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

commit;

-- Ask PostgREST to refresh its schema cache after the new tables/functions are committed.
notify pgrst, 'reload schema';

-- Final verification: this should return all six application tables.
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('profiles','documents','customers','subscriptions','payment_requests','admin_settings')
order by table_name;
