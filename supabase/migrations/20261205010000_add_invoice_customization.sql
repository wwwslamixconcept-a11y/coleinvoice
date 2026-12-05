-- Persist per-invoice customization settings used by the mobile Customize workspace.
-- Existing documents receive safe defaults through the application resolver.
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS customization jsonb NOT NULL DEFAULT
  '{"fontSize":"normal","showDocumentDetails":true,"showPaymentMethod":true,"showNotes":true,"showPaidStamp":true,"showSignature":true,"signatureUrl":null}'::jsonb;

UPDATE public.documents
SET customization = '{"fontSize":"normal","showDocumentDetails":true,"showPaymentMethod":true,"showNotes":true,"showPaidStamp":true,"showSignature":true,"signatureUrl":null}'::jsonb
WHERE customization IS NULL;

COMMENT ON COLUMN public.documents.customization IS
  'Per-document invoice display options, font scale and optional signature image URL.';
