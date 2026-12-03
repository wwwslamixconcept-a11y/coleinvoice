-- ColeInvoice: Admin-controlled availability for the ₦20,000 Lifetime plan.
-- Run once in Supabase Dashboard > SQL Editor.
-- Turning the plan off hides it from new customers and blocks new lifetime requests.
-- Existing Lifetime subscribers and already-submitted requests are not changed.

BEGIN;

ALTER TABLE public.admin_settings
  ADD COLUMN IF NOT EXISTS lifetime_plan_enabled boolean NOT NULL DEFAULT true;

ALTER TABLE public.admin_settings
  ALTER COLUMN lifetime_plan_enabled SET DEFAULT true;

UPDATE public.admin_settings
SET lifetime_plan_enabled = true
WHERE lifetime_plan_enabled IS NULL;

ALTER TABLE public.admin_settings
  ALTER COLUMN lifetime_plan_enabled SET NOT NULL;

INSERT INTO public.admin_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.admin_set_lifetime_plan_enabled(p_enabled boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_enabled boolean := COALESCE(p_enabled, true);
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('error', 'Permission denied. Admin access required.');
  END IF;

  UPDATE public.admin_settings
  SET lifetime_plan_enabled = v_enabled,
      updated_at = now()
  WHERE id = 1;

  IF NOT FOUND THEN
    INSERT INTO public.admin_settings (id, lifetime_plan_enabled)
    VALUES (1, v_enabled);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'lifetime_plan_enabled', v_enabled
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_lifetime_plan_enabled(boolean)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_lifetime_plan_enabled(boolean)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_lifetime_plan_availability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_enabled boolean;
BEGIN
  IF NEW.plan_type = 'lifetime' THEN
    SELECT lifetime_plan_enabled
    INTO v_enabled
    FROM public.admin_settings
    WHERE id = 1;

    IF COALESCE(v_enabled, true) = false THEN
      RAISE EXCEPTION 'The Lifetime plan is currently unavailable. Please choose Monthly Premium.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_lifetime_plan_availability
  ON public.payment_requests;

CREATE TRIGGER enforce_lifetime_plan_availability
  BEFORE INSERT ON public.payment_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_lifetime_plan_availability();

NOTIFY pgrst, 'reload schema';

COMMIT;
