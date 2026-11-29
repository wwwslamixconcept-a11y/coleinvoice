/*
# Swift Invoice — Server Functions

## Overview
Creates SECURITY DEFINER functions for operations that must be server-enforced:
- Admin approve/reject payment requests (activates premium subscription)
- Admin manage subscriptions (activate/suspend/expire)
- Admin update settings
- PDF download tracking (increment counter, check limit, reset monthly)
- Check subscription status (for client UI)

## Functions Created

1. **approve_payment(p_payment_id)** — Admin only. Sets payment status to approved, activates 30-day premium subscription.
2. **reject_payment(p_payment_id, p_note)** — Admin only. Sets payment status to rejected with optional note.
3. **admin_set_subscription(p_user_id, p_status)** — Admin only. Manually set subscription status (active/suspended/expired/free).
4. **admin_update_settings(...)** — Admin only. Update subscription price, bank details, free PDF limit.
5. **record_pdf_download()** — Called by client after generating a PDF. Increments counter (with monthly reset). Returns whether watermark is required and whether download was allowed.
6. **get_subscription_status()** — Returns the calling user's current subscription status and expiry.

## Security

- All admin functions verify public.is_admin() before proceeding; non-admins get a 'Permission denied' error.
- Subscription activation is ONLY possible through approve_payment or admin_set_subscription — users cannot self-activate.
- PDF download counter is managed server-side; free users are limited to the configured monthly limit.
*/

-- ============================================================
-- FUNCTION: approve_payment
-- ============================================================
-- Admin approves a pending payment request.
-- Sets payment status to 'approved', activates 30-day premium subscription for the user.

CREATE OR REPLACE FUNCTION public.approve_payment(p_payment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request payment_requests%ROWTYPE;
  v_expires_at timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('error', 'Permission denied. Admin access required.');
  END IF;

  SELECT * INTO v_request FROM public.payment_requests WHERE id = p_payment_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Payment request not found.');
  END IF;

  IF v_request.status != 'pending' THEN
    RETURN jsonb_build_object('error', 'This payment request has already been reviewed.');
  END IF;

  v_expires_at := now() + interval '30 days';

  -- Update payment request
  UPDATE public.payment_requests
  SET status = 'approved', reviewed_at = now(), reviewed_by = auth.uid()
  WHERE id = p_payment_id;

  -- Activate subscription for 30 days
  INSERT INTO public.subscriptions (user_id, status, activated_at, expires_at)
  VALUES (v_request.user_id, 'active', now(), v_expires_at)
  ON CONFLICT (user_id) DO UPDATE
  SET status = 'active', activated_at = now(), expires_at = v_expires_at;

  RETURN jsonb_build_object('success', true, 'expires_at', v_expires_at);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_payment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_payment(uuid) TO authenticated;

-- ============================================================
-- FUNCTION: reject_payment
-- ============================================================
-- Admin rejects a pending payment request with an optional note.

CREATE OR REPLACE FUNCTION public.reject_payment(p_payment_id uuid, p_note text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request payment_requests%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('error', 'Permission denied. Admin access required.');
  END IF;

  SELECT * INTO v_request FROM public.payment_requests WHERE id = p_payment_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Payment request not found.');
  END IF;

  IF v_request.status != 'pending' THEN
    RETURN jsonb_build_object('error', 'This payment request has already been reviewed.');
  END IF;

  UPDATE public.payment_requests
  SET status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid(), admin_note = p_note
  WHERE id = p_payment_id;

  -- Set subscription to pending if it was pending
  UPDATE public.subscriptions
  SET status = 'free'
  WHERE user_id = v_request.user_id AND status = 'pending';

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reject_payment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_payment(uuid, text) TO authenticated;

-- ============================================================
-- FUNCTION: admin_set_subscription
-- ============================================================
-- Admin manually sets a user's subscription status.

CREATE OR REPLACE FUNCTION public.admin_set_subscription(p_user_id uuid, p_status text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expires_at timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('error', 'Permission denied. Admin access required.');
  END IF;

  IF p_status NOT IN ('free', 'active', 'suspended', 'expired') THEN
    RETURN jsonb_build_object('error', 'Invalid status. Use free, active, suspended, or expired.');
  END IF;

  v_expires_at := CASE
    WHEN p_status = 'active' THEN now() + interval '30 days'
    ELSE NULL
  END;

  INSERT INTO public.subscriptions (user_id, status, activated_at, expires_at)
  VALUES (p_user_id, p_status,
    CASE WHEN p_status = 'active' THEN now() ELSE NULL END,
    v_expires_at)
  ON CONFLICT (user_id) DO UPDATE
  SET status = p_status,
      activated_at = CASE WHEN p_status = 'active' THEN now() ELSE subscriptions.activated_at END,
      expires_at = v_expires_at;

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_subscription(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription(uuid, text) TO authenticated;

-- ============================================================
-- FUNCTION: admin_update_settings
-- ============================================================
-- Admin updates the singleton admin_settings row.

CREATE OR REPLACE FUNCTION public.admin_update_settings(
  p_subscription_price numeric,
  p_currency text,
  p_bank_name text,
  p_account_number text,
  p_account_name text,
  p_free_pdf_limit integer,
  p_website_url text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('error', 'Permission denied. Admin access required.');
  END IF;

  UPDATE public.admin_settings
  SET subscription_price = p_subscription_price,
      currency = p_currency,
      bank_name = p_bank_name,
      account_number = p_account_number,
      account_name = p_account_name,
      free_pdf_limit = p_free_pdf_limit,
      website_url = p_website_url,
      updated_at = now()
  WHERE id = 1;

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_update_settings(numeric, text, text, text, text, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_settings(numeric, text, text, text, text, integer, text) TO authenticated;

-- ============================================================
-- FUNCTION: record_pdf_download
-- ============================================================
-- Called by the client after generating/downloading a PDF.
-- Resets counter if a new month has started.
-- Increments the download counter for free users.
-- Returns whether the download is allowed and whether a watermark is needed.

CREATE OR REPLACE FUNCTION public.record_pdf_download()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile profiles%ROWTYPE;
  v_subscription subscriptions%ROWTYPE;
  v_settings admin_settings%ROWTYPE;
  v_current_month date;
  v_needs_watermark boolean;
  v_allowed boolean;
  v_remaining integer;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Profile not found.');
  END IF;

  SELECT * INTO v_subscription FROM public.subscriptions WHERE user_id = auth.uid();
  SELECT * INTO v_settings FROM public.admin_settings WHERE id = 1;

  -- Check if subscription has expired
  IF v_subscription.status = 'active' AND v_subscription.expires_at IS NOT NULL AND now() > v_subscription.expires_at THEN
    UPDATE public.subscriptions SET status = 'expired' WHERE user_id = auth.uid();
    v_subscription.status := 'expired';
  END IF;

  -- Determine if user is premium
  v_needs_watermark := v_subscription.status != 'active';

  -- Reset counter if we're in a new month
  v_current_month := date_trunc('month', CURRENT_DATE)::date;
  IF date_trunc('month', v_profile.last_reset_date)::date < v_current_month THEN
    UPDATE public.profiles
    SET pdf_downloads_this_month = 0, last_reset_date = CURRENT_DATE
    WHERE id = auth.uid();
    v_profile.pdf_downloads_this_month := 0;
  END IF;

  -- Check download limit for free users
  IF v_subscription.status = 'active' THEN
    v_allowed := true;
    v_remaining := -1; -- unlimited
  ELSE
    v_allowed := v_profile.pdf_downloads_this_month < v_settings.free_pdf_limit;
    v_remaining := GREATEST(v_settings.free_pdf_limit - v_profile.pdf_downloads_this_month, 0);
  END IF;

  -- Increment counter if allowed
  IF v_allowed THEN
    UPDATE public.profiles
    SET pdf_downloads_this_month = pdf_downloads_this_month + 1
    WHERE id = auth.uid();
  END IF;

  RETURN jsonb_build_object(
    'allowed', v_allowed,
    'needs_watermark', v_needs_watermark,
    'remaining', v_remaining,
    'is_premium', v_subscription.status = 'active'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_pdf_download() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_pdf_download() TO authenticated;

-- ============================================================
-- FUNCTION: get_subscription_status
-- ============================================================
-- Returns the calling user's subscription status and expiry.
-- Also checks and applies expiry if the subscription has lapsed.

CREATE OR REPLACE FUNCTION public.get_subscription_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
BEGIN
  SELECT * INTO v_subscription FROM public.subscriptions WHERE user_id = auth.uid();

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'free', 'expires_at', null, 'is_premium', false);
  END IF;

  -- Check expiry
  IF v_subscription.status = 'active' AND v_subscription.expires_at IS NOT NULL AND now() > v_subscription.expires_at THEN
    UPDATE public.subscriptions SET status = 'expired' WHERE user_id = auth.uid();
    v_subscription.status := 'expired';
  END IF;

  RETURN jsonb_build_object(
    'status', v_subscription.status,
    'expires_at', v_subscription.expires_at,
    'is_premium', v_subscription.status = 'active'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_subscription_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_subscription_status() TO authenticated;
