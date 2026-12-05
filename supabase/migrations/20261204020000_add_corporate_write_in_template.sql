-- ColeInvoice: add the paid Corporate Write-In invoice template.
-- Bill From continues to use the existing saved business profile.
-- Bill To and line-item values remain blank in the rendered print template.
-- No document columns or business-profile logic are changed.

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
      'manual',
      'blank',
      'corporate-write-in'
    )
  ) NOT VALID;

NOTIFY pgrst, 'reload schema';

COMMIT;
