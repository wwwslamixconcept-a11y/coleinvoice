-- ColeInvoice Brand Services catalogue.
-- Each business can maintain a private, reusable list of its services.
-- Run once in Supabase SQL Editor before using the Brand Services feature.

BEGIN;

CREATE TABLE IF NOT EXISTS public.business_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT business_services_name_length_check
    CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  CONSTRAINT business_services_description_length_check
    CHECK (char_length(description) <= 1000)
);

CREATE INDEX IF NOT EXISTS business_services_user_id_idx
  ON public.business_services (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS business_services_user_name_unique
  ON public.business_services (user_id, lower(name));

ALTER TABLE public.business_services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS business_services_select_own ON public.business_services;
CREATE POLICY business_services_select_own
  ON public.business_services
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS business_services_insert_own ON public.business_services;
CREATE POLICY business_services_insert_own
  ON public.business_services
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS business_services_update_own ON public.business_services;
CREATE POLICY business_services_update_own
  ON public.business_services
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS business_services_delete_own ON public.business_services;
CREATE POLICY business_services_delete_own
  ON public.business_services
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.business_services TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
