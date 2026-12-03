COLEINVOICE — PRINT STUDIO PREMIUM TEMPLATE

WHAT THIS UPDATE ADDS
- A new premium template named Print Studio in the Printing category.
- A print-focused invoice layout and production desk visual style.
- A reference image upload control shown only when Print Studio is selected.
- Round, Oval, Portrait and Landscape reference formats.
- The selected reference image is shown in the live invoice preview, PDF export and PNG export.
- The existing invoice templates and their controls are unchanged.

FILES TO REPLACE
- src/lib/templates.ts
- src/lib/types.ts
- src/lib/storage.ts
- src/pages/DocumentEditor.tsx
- src/pages/DocumentView.tsx
- src/components/TemplateGallery.tsx
- src/components/InvoicePreview.tsx
- src/components/PrintStudioInvoicePreview.tsx (new file)
- src/lib/pdf.ts
- src/lib/image.ts

DATABASE SETUP
1. Open Supabase Dashboard > SQL Editor > New Query.
2. Paste and run the SQL in:
   supabase/migrations/20261203010000_add_print_studio_reference.sql
3. This creates the document fields and public print-references storage bucket with owner-only upload/update/delete policies.

GITHUB DESKTOP / VERCEL
1. Extract this ZIP into the existing ColeInvoice project folder, preserving the src and supabase folder structure.
2. Allow the files to replace the matching existing files.
3. Open GitHub Desktop, review the changed files, and commit/push when ready.
4. Vercel will build and deploy from GitHub if automatic deployments are enabled.

No npm commands or terminal steps are required from you.

PAID ACCESS
Print Studio is marked premium in the existing template catalog. The existing template gallery lock and document save premium check apply to it. The upload controls are displayed only for Print Studio and only to users whose subscription is active.

REFERENCE IMAGE
Supported types: PNG, JPEG/JPG and WebP. Maximum file size: 8 MB.
The image is stored in the public print-references bucket because it must remain visible on the customer-facing invoice and its exports. Upload, update and delete are restricted to the authenticated owner's storage folder.
