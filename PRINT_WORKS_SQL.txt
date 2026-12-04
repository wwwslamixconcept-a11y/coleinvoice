-- ColeInvoice: add the new premium Print Works template ID.
-- Reuses the existing print_reference_image_url and print_format fields.
-- Existing Print Studio and all previous template IDs remain valid.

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
      'photoshoot'
    )
  ) NOT VALID;

NOTIFY pgrst, 'reload schema';

COMMIT;
