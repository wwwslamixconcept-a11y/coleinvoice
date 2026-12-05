COLEINVOICE — CORPORATE WRITE-IN TEMPLATE
========================================

A new separate PREMIUM template inspired by the supplied navy-and-gold company
invoice reference. Existing templates are retained; this does not overwrite
Plain Manual, Print Studio, Print Works, Photoshoot, or other designs.

TEMPLATE BEHAVIOUR
------------------
- New paid template: Corporate Write-In.
- Bill From is populated from the account's existing saved Business Profile.
- Existing Bill From editor and optional logo upload are retained.
- Bill To is not required and its editor is hidden for this template.
- The printed Bill To, Address, Number and Date fields are empty write-in lines.
- Invoice number is also a blank write-in line on the printed page.
- The S/N, Description, Qty, Unit Price and Amount table is blank.
- Subtotal, VAT (if applicable) and Total are blank.
- Terms and authorised-signatory area are included.
- Save is allowed without a Bill To record, item rows, prices, or manually entered
  invoice number/date. Bill From business name remains required.
- The saved document uses the existing database columns and business-profile flow.
- Preview, PNG export and A4 PDF export each have a dedicated write-in layout.
- Template is marked premium and uses the existing premium access checks.

INSTALL
-------
1. Extract this ZIP and open the coleinvoice-main folder.
2. Upload/push the complete contents of that folder to the existing GitHub
   repository's main branch, preserving the existing project structure.
3. In Supabase SQL Editor, run the included migration once:
   supabase/migrations/20261204020000_add_corporate_write_in_template.sql
4. Allow Vercel to deploy the updated main branch.

No new npm package is required. No manual source editing is required.
