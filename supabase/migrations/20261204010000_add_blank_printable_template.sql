-- ColeInvoice: allow the free Blank Invoice printable template.
-- Existing template IDs remain valid; no document data columns are added.

BEGIN;

ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS documents_template_valid;

ALTER TABLE public.documents
  ADD CONSTRAINT documents_template_valid
  CHECK (
    template_id IS NULL OR template_id IN (
      'classic',
      'blue',
      'green',
      'gold',
      'dark',
      'minimal',
      'prism',
      'corporate',
      'pink',
      'red',
      'black',
      'gold-white',
      'gold-black',
      'housing',
      'print-studio',
      'print-works',
      'print-business',
      'photoshoot',
      'blank'
    )
  ) NOT VALID;

NOTIFY pgrst, 'reload schema';

COMMIT;
