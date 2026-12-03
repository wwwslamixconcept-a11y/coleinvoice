COLEINVOICE — ADDITIVE PRINTING BUSINESS TEMPLATE
==================================================

IMPORTANT: This is a NEW template. It does not replace Print Studio, Photoshoot,
or any existing invoice template.

NEW TEMPLATE
------------
Display name: Printing Business
Template ID: print-business
Category: Printing
Access: Premium only
Document heading: INVOICE / RECEIPT / ESTIMATE (never "PRINT INVOICE")

DESIGN
------
- Classic charcoal and warm brass invoice styling.
- A large-format roll-to-roll printer illustration behind the dark header.
- The machine watermark is intentionally subtle and low contrast.
- Customer mockup panel appears to the left of Balance Due when an image is uploaded.
- Supports Round, Oval, Portrait and Landscape reference shapes.
- Existing Print Studio remains unchanged.

FILES INCLUDED
--------------
1. src/lib/templates.ts
   Complete template registry with one additive entry: print-business.
   All prior template entries are preserved.

2. src/components/InvoicePreview.tsx
   Complete preview router. Existing Print Studio and Photoshoot routes are preserved.
   Adds only a new route for print-business.

3. src/components/PrintingBusinessInvoicePreview.tsx
   New independent invoice preview component.

4. supabase/migrations/20261203030000_add_print_business_template.sql
   Adds print-business to the allowed template IDs. It does not change invoice data.

INTEGRATION
-----------
A. Replace src/lib/templates.ts with the included file.
B. Replace src/components/InvoicePreview.tsx with the included file.
C. Add src/components/PrintingBusinessInvoicePreview.tsx.
D. Apply the two exact additive line replacements in DOCUMENT_EDITOR_ADDITION.txt.
   Do not replace the whole DocumentEditor.tsx.
E. Run the SQL migration in Supabase SQL Editor.

REFERENCE IMAGE
---------------
The new template reuses the existing print_reference_image_url and print_format
fields and existing print-references storage bucket. It does not need new columns
or a new storage bucket.

PDF / PNG
---------
Separate additive exporter instructions are included:
- PDF_EXPORT_ADDITION.txt
- PNG_EXPORT_ADDITION.txt

Apply these as additive branches. Do not modify the existing Print Studio branches.
The live preview component is included as a complete source file.

GITHUB
------
No changes have been pushed to GitHub. Review and upload the files yourself.
No npm command or terminal is required for the source-file replacement.
