COLEINVOICE — BRAND SERVICES CATALOGUE
======================================

This is a cumulative source overlay for the latest ColeInvoice update.
It retains the previous JPEG + PDF export options, Bill To-based filenames,
editable amount fields, circular logo presentation, responsive template gallery,
and the existing Print Studio / Print Works designs.

NEW: BRAND SERVICES
-------------------
- Adds a Brand Services section to the invoice editor.
- Each signed-in business can create, edit and delete its own saved services.
- Each service stores a name and description (no fixed price is stored).
- Saved services are private to the signed-in user through Supabase Row Level Security.
- When adding an invoice line item, choose a saved service to fill the item name
  and description automatically. Quantity and price remain editable for each job.
- Services are reusable on future invoices, receipts and estimates.
- Existing invoices are not changed when a saved service is edited or deleted.

DATABASE SETUP — REQUIRED ONCE
------------------------------
1. Open Supabase Dashboard for the ColeInvoice project.
2. Open SQL Editor and create a new query.
3. Copy the contents of BUSINESS_SERVICES_SQL.txt (or the matching migration at
   supabase/migrations/20261204010000_add_business_services.sql).
4. Run the SQL once. It creates public.business_services, an index and owner-only
   SELECT / INSERT / UPDATE / DELETE policies.
5. Reload ColeInvoice after the SQL succeeds.

The app will continue to load invoices if the migration has not yet been run,
but the Brand Services manager will explain that the database setup is required.

FILES INCLUDED
--------------
REPLACE / MERGE:
- src/pages/DocumentEditor.tsx
- src/lib/image.ts
- src/pages/DocumentView.tsx
- src/components/TemplateGallery.tsx
- src/components/template-gallery-responsive.css
- src/components/InvoicePreview.tsx
- src/components/invoice-logo-round.css

NEW:
- src/lib/fileName.ts
- supabase/migrations/20261204010000_add_business_services.sql
- BUSINESS_SERVICES_SQL.txt

INSTALL
-------
1. Back up your current ColeInvoice project folder.
2. Run the database SQL described above in Supabase.
3. Extract this ZIP into the ROOT of the existing ColeInvoice repository.
4. Allow Windows to merge the src and supabase folders and replace matching files.
5. Open GitHub Desktop, review the changed files, commit and push to main.
6. Vercel can deploy from GitHub if automatic deployments are enabled.

No GitHub push or Vercel deployment is performed by this ZIP.
No full application files are removed. Existing templates and document data remain.
