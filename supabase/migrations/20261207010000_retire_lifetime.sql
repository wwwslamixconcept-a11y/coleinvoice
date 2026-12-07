-- ColeInvoice: Yearly Premium (NGN 20,000). Run before deploying frontend.
BEGIN;
-- Only replace the known plan-type allowlist constraints.
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_type_check, DROP CONSTRAINT IF EXISTS subscriptions_plan_type_valid;
ALTER TABLE public.payment_requests DROP CONSTRAINT IF EXISTS payment_requests_plan_type_check, DROP CONSTRAINT IF EXISTS payment_requests_plan_type_valid;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_plan_type_valid CHECK (plan_type IN ('monthly', 'yearly', 'lifetime')) NOT VALID;
ALTER TABLE public.payment_requests ADD CONSTRAINT payment_requests_plan_type_valid CHECK (plan_type IN ('monthly', 'yearly', 'lifetime')) NOT VALID;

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
    or (plan_type = 'yearly' and amount = 20000)
  )
);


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

CREATE OR REPLACE FUNCTION public.get_pdf_download_status()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_limit integer;
  v_used integer;
  v_premium boolean;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid();
  IF NOT FOUND THEN RETURN jsonb_build_object('allowed', false, 'used', 0, 'limit', 0, 'remaining', 0, 'is_premium', false); END IF;
  SELECT COALESCE(free_pdf_limit, 5) INTO v_limit FROM public.admin_settings WHERE id = 1;
  v_limit := COALESCE(v_limit, 5);
  v_used := CASE WHEN date_trunc('month', v_profile.last_reset_date) < date_trunc('month', current_date) THEN 0 ELSE COALESCE(v_profile.pdf_downloads_this_month, 0) END;
  v_premium := COALESCE((public.get_subscription_status()->>'is_premium')::boolean, false);
  RETURN jsonb_build_object('allowed', v_premium OR v_used < v_limit, 'used', v_used, 'limit', v_limit, 'remaining', CASE WHEN v_premium THEN -1 ELSE greatest(v_limit - v_used, 0) END, 'is_premium', v_premium);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_payment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_payment(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_subscription(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription(uuid,text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.record_pdf_download() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_pdf_download() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_subscription_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_subscription_status() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_pdf_download_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_pdf_download_status() TO authenticated;

-- Retire new lifetime purchases without modifying existing customer entitlements.
ALTER TABLE public.admin_settings ADD COLUMN IF NOT EXISTS lifetime_plan_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.admin_settings ALTER COLUMN lifetime_plan_enabled SET DEFAULT false;
UPDATE public.admin_settings SET lifetime_plan_enabled = false;
CREATE OR REPLACE FUNCTION public.enforce_lifetime_plan_availability()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.plan_type = 'lifetime' THEN
    RAISE EXCEPTION 'Lifetime purchases are no longer available. Choose Monthly or Yearly Premium.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS enforce_lifetime_plan_availability ON public.payment_requests;
CREATE TRIGGER enforce_lifetime_plan_availability BEFORE INSERT ON public.payment_requests
FOR EACH ROW EXECUTE FUNCTION public.enforce_lifetime_plan_availability();
DROP FUNCTION IF EXISTS public.admin_set_lifetime_plan_enabled(boolean);

NOTIFY pgrst, 'reload schema';
COMMIT;
