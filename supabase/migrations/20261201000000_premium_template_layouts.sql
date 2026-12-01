-- ColeInvoice: allow the new premium invoice layout IDs.
-- Run once on the existing Supabase project after the new frontend is deployed.

BEGIN;

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS documents_template_valid;

ALTER TABLE public.documents
  ADD CONSTRAINT documents_template_valid
  CHECK (
    template_id IN (
      'classic',
      'blue',
      'green',
      'gold',
      'dark',
      'minimal',
      'prism',
      'corporate'
    )
  ) NOT VALID;

NOTIFY pgrst, 'reload schema';

COMMIT;
