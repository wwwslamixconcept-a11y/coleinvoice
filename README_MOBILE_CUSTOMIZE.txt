COLEINVOICE — MOBILE INVOICE CUSTOMIZATION WORKSPACE
=====================================================

This update adds a mobile-first Customize workspace based on the supplied
mobile reference image. Existing invoice template renderers are retained.
The old template gallery is no longer used by the document editor.

MOBILE WORKSPACE
----------------
- Full-screen Customize view opened from Templates at every viewport width.
- Large live A4 invoice preview.
- Swipeable Recommended / Simple / Classic / Professional / Creative /
  Luxury / Housing / Printing / Manual category row.
- Horizontal invoice-template carousel with selection and Pro indicators.
- Fixed bottom toolbar: Templates, Font Size, Options, Logo, Signature.
- No Color control. Template colors remain fixed by each template design.
- Save button uses the existing document save flow.

FUNCTIONAL CONTROLS
-------------------
- Font Size: Small, Standard and Large. The setting is saved with the invoice
  and applied to browser preview, PNG and PDF output.
- Options: show/hide document details, payment details, notes/terms, payment
  stamp and signature.
- Logo: upload, change or remove the existing business logo. It continues to
  use the saved Bill From profile behavior.
- Signature: upload, change or remove a signature image. Signature URL and
  display preference are stored in the invoice customization JSON.

DATABASE
--------
Apply this migration once in Supabase SQL Editor:

supabase/migrations/20261205010000_add_invoice_customization.sql

It adds the `customization` JSONB column to `public.documents`. No new package
or npm command is required from the user.

DEPLOY
------
1. Extract the ZIP into the root of the existing ColeInvoice project.
2. Allow the included source files to replace their matching project files.
3. If the customization migration already ran successfully, do not run it again.
4. Push the updated project to the GitHub branch connected to Vercel.

The existing template IDs and premium access rules are preserved, including the
standalone Blank Invoice, Corporate Write-In, Print Studio, Print Works,
Photoshoot and Plain Manual templates. Print reference image support, business
profile auto-fill and document save behavior are retained.
