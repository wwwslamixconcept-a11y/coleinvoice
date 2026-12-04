COLEINVOICE — PRINT WORKS DARK BLUE UPDATE
===========================================

This is an additive visual update to the existing Print Works template.
The original Print Studio template is not changed or replaced.

WHAT CHANGED
------------
- Changed Print Works from bright cobalt/orange to a deep navy and steel-blue palette.
- Added an original large-format roll-to-roll printer vector overlay, guided by the
  machine reference photo supplied in the conversation.
- Kept the heading generic: INVOICE (with existing RECEIPT / ESTIMATE behavior).
- Updated the live preview, PNG image export, and PDF export to match.
- Kept the customer project mockup and existing document fields/calculations.

FILES
-----
Extract this ZIP into the ROOT of the existing ColeInvoice repository and allow
the listed files to replace existing files:

  src/components/PrintWorksInvoicePreview.tsx
  src/lib/templates.ts
  src/lib/image.ts
  src/lib/pdf.ts
  public/print-works-machine.svg

PUSH
----
Push the extracted files to the same GitHub branch that Vercel deploys from.
No SQL migration is required. No manual code editing is required.

IMPORTANT
---------
Do not delete or replace PrintStudioInvoicePreview.tsx. This update is only for
the separate Print Works template.
