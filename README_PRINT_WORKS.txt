COLEINVOICE — ADDITIVE PRINT WORKS TEMPLATE
=============================================

This ZIP adds a second, independent premium printing-business template named
"Print Works". It does not replace or alter the original navy Print Studio design.

DESIGN
------
- Bright cobalt-blue masthead with cyan, magenta, yellow and orange accents.
- Subtle large-format printing press line-art in the masthead.
- Warm, bright production-detail panels.
- Distinctive print-production breakdown table.
- Orange Balance Due panel.
- Optional project mockup displayed beside Balance Due.
- Round, Oval, Portrait and Landscape reference shapes.
- Generic document title: INVOICE / RECEIPT / ESTIMATE.
- No "PRINT INVOICE" heading.

FILES INCLUDED
--------------
- src/lib/templates.ts: adds the new premium Print Works entry.
- src/components/InvoicePreview.tsx: routes Print Works to its own preview.
- src/components/PrintWorksInvoicePreview.tsx: new independent preview.
- src/components/PhotoshootInvoicePreview.tsx: retains the previously requested Photoshoot design.
- src/pages/DocumentEditor.tsx: enables the existing print reference uploader
  only for Print Studio and Print Works.
- src/lib/pdf.ts: adds matching PDF header, mockup and totals styling.
- src/lib/image.ts: adds matching PNG header, mockup and totals styling.
- supabase/migrations/20261204000000_add_print_works_template.sql
- PRINT_WORKS_SQL.txt

WHAT IS PRESERVED
-----------------
The existing Print Studio component, its navy header, multicolour strip, spacing,
reference panel and PDF/PNG output are not redesigned by this update.
The previously requested Photoshoot template remains in the catalog. All other existing templates remain in the catalog.

INSTALLATION
------------
1. Back up your existing ColeInvoice project folder.
2. Extract this ZIP into the project root, preserving the src and supabase paths.
3. Allow the included files to merge/replace the matching files.
4. Open Supabase Dashboard > SQL Editor and run PRINT_WORKS_SQL.txt once.
5. Review the changed files in GitHub Desktop, commit and push.
6. Vercel can deploy the update through the existing GitHub integration.

No npm command or terminal command is required.

DATABASE
--------
The new template reuses print_reference_image_url and print_format.
No new database columns or storage bucket are required.
The SQL only updates the allowed template IDs.
