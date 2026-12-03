-- ColeInvoice Print Studio template: persistent reference artwork and shape format.
-- Run once in Supabase SQL Editor before deploying the matching frontend files.

BEGIN;

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS print_reference_image_url text,
  ADD COLUMN IF NOT EXISTS print_format text NOT NULL DEFAULT 'portrait';

UPDATE public.documents
SET print_format = 'portrait'
WHERE print_format IS NULL OR print_format NOT IN ('round', 'oval', 'portrait', 'landscape');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'documents_print_format_check'
      AND conrelid = 'public.documents'::regclass
  ) THEN
    ALTER TABLE public.documents
      ADD CONSTRAINT documents_print_format_check
      CHECK (print_format IN ('round', 'oval', 'portrait', 'landscape'));
  END IF;
END;
$$;

ALTER TABLE public.documents
  ALTER COLUMN print_format SET DEFAULT 'portrait',
  ALTER COLUMN print_format SET NOT NULL;

INSERT INTO storage.buckets (id, name, public)
VALUES ('print-references', 'print-references', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "print_references_public_read" ON storage.objects;
CREATE POLICY "print_references_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'print-references');

DROP POLICY IF EXISTS "print_references_insert_own" ON storage.objects;
CREATE POLICY "print_references_insert_own"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'print-references'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "print_references_update_own" ON storage.objects;
CREATE POLICY "print_references_update_own"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'print-references'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'print-references'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "print_references_delete_own" ON storage.objects;
CREATE POLICY "print_references_delete_own"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'print-references'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
