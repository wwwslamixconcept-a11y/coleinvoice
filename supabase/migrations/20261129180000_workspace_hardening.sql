-- Additive migration; review on staging before production.
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS template_id text NOT NULL DEFAULT 'classic', ADD COLUMN IF NOT EXISTS shipping numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS paid_stamp boolean NOT NULL DEFAULT true;
ALTER TABLE public.documents ADD CONSTRAINT documents_template_valid CHECK (template_id IN ('classic','blue','green','gold','dark','minimal')) NOT VALID;
ALTER TABLE public.documents ADD CONSTRAINT documents_adjustments_valid CHECK (shipping >= 0 AND shipping <= 1000000000000 AND discount_type IN ('percentage','fixed') AND discount_value >= 0 AND discount_value <= 1000000000000 AND (discount_type <> 'percentage' OR discount_value <= 100) AND tax_rate BETWEEN 0 AND 100) NOT VALID;
GRANT UPDATE (business_name,business_email,business_phone,business_address,business_logo_url) ON public.profiles TO authenticated;
REVOKE INSERT, UPDATE ON public.customers FROM authenticated;
GRANT INSERT (name,email,phone,address), UPDATE (name,email,phone,address) ON public.customers TO authenticated;
REVOKE INSERT ON public.payment_requests FROM authenticated;
GRANT INSERT (amount,payment_reference,receipt_url,status) ON public.payment_requests TO authenticated;
DROP POLICY IF EXISTS payments_insert_own ON public.payment_requests;
CREATE POLICY payments_insert_own ON public.payment_requests FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id AND status='pending' AND reviewed_at IS NULL AND reviewed_by IS NULL AND admin_note IS NULL AND amount>0 AND amount=(SELECT subscription_price FROM public.admin_settings WHERE id=1) AND length(trim(payment_reference))>0);
-- New signups are NEVER promoted to administrator automatically. Provision admin explicitly in trusted SQL.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.profiles(id,email,full_name,is_admin) VALUES(NEW.id,NEW.email,COALESCE(NEW.raw_user_meta_data->>'full_name',''),false) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.subscriptions(user_id,status) VALUES(NEW.id,'free') ON CONFLICT(user_id) DO NOTHING;
 RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC,anon,authenticated;
-- Keep existing profile and JWT admin assignments; both should be set explicitly by an operator.
CREATE OR REPLACE FUNCTION public.enforce_document_values() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE item jsonb;
BEGIN
 IF jsonb_typeof(NEW.items) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Items must be an array'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(NEW.items) LOOP
  IF jsonb_typeof(item->'quantity') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'unitPrice') IS DISTINCT FROM 'number' OR COALESCE(trim(item->>'description'),'')='' THEN RAISE EXCEPTION 'Invalid line item'; END IF;
  IF (item->>'quantity')::numeric <=0 OR (item->>'quantity')::numeric>1000000000 OR (item->>'unitPrice')::numeric<0 OR (item->>'unitPrice')::numeric>1000000000000 THEN RAISE EXCEPTION 'Invalid quantity or price'; END IF;
 END LOOP;
 IF NEW.due_date IS NOT NULL AND NEW.due_date<NEW.issue_date THEN RAISE EXCEPTION 'Invalid due date'; END IF;
 NEW.updated_at=now(); RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS document_values ON public.documents;
CREATE TRIGGER document_values BEFORE INSERT OR UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.enforce_document_values();
-- Do not delete or renumber existing documents on upgrade. Add uniqueness only if legacy rows allow it.
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.documents GROUP BY user_id,type,doc_number HAVING count(*)>1) THEN
  CREATE UNIQUE INDEX IF NOT EXISTS documents_owner_number_unique ON public.documents(user_id,type,doc_number);
 END IF;
END $$;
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

  SELECT * INTO v_request FROM public.payment_requests WHERE id = p_payment_id FOR UPDATE;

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
  SET status = 'active', activated_at = now(), expires_at = GREATEST(now(), COALESCE(subscriptions.expires_at, now())) + interval '30 days'
  RETURNING expires_at INTO v_expires_at;

  RETURN jsonb_build_object('success', true, 'expires_at', v_expires_at);
END;
$$;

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

  SELECT * INTO v_request FROM public.payment_requests WHERE id = p_payment_id FOR UPDATE;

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
  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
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
  v_needs_watermark := COALESCE(v_subscription.status, 'free') != 'active';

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
    'remaining', CASE WHEN v_allowed AND v_remaining >= 0 THEN v_remaining - 1 ELSE v_remaining END,
    'is_premium', COALESCE(v_subscription.status = 'active', false)
  );
END;
$$;
