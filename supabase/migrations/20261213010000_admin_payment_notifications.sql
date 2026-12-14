BEGIN;
CREATE TABLE IF NOT EXISTS public.admin_payment_notification_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_seen_at timestamptz NOT NULL DEFAULT '1970-01-01',
  email_enabled boolean NOT NULL DEFAULT true,
  push_enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS public.admin_push_devices (
  endpoint text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(endpoint) <= 4096 AND subscription->>'endpoint' = endpoint)
);
ALTER TABLE public.admin_payment_notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_push_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_payment_notification_settings, public.admin_push_devices FROM public, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.admin_payment_notification_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_push_devices TO authenticated;
GRANT ALL ON public.admin_payment_notification_settings, public.admin_push_devices TO service_role;
DROP POLICY IF EXISTS admin_own_notification_settings ON public.admin_payment_notification_settings;
CREATE POLICY admin_own_notification_settings ON public.admin_payment_notification_settings FOR ALL TO authenticated USING (public.is_admin() AND user_id=auth.uid()) WITH CHECK (public.is_admin() AND user_id=auth.uid());
DROP POLICY IF EXISTS admin_own_push_devices ON public.admin_push_devices;
CREATE POLICY admin_own_push_devices ON public.admin_push_devices FOR ALL TO authenticated USING (public.is_admin() AND user_id=auth.uid()) WITH CHECK (public.is_admin() AND user_id=auth.uid());
COMMIT;
