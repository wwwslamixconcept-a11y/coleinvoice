COLEINVOICE — JPEG + PDF EXPORT AND RECIPIENT-NAME FIX
======================================================

This is a source overlay patch for the existing ColeInvoice repository.
It is not a standalone application. Extract it into the ROOT of the current
ColeInvoice project and allow the listed files to replace/merge.

WHAT THIS UPDATE DOES
--------------------
1. Keeps BOTH customer-facing export formats:
   - JPEG (.jpg), replacing the old PNG image option.
   - PDF (.pdf), restored and retained as before.
   - JPEG export is 95% quality and remains unlimited.
   - PDF export keeps the existing monthly PDF allowance and Premium rules.
   - Sharing also offers both JPEG and PDF.

2. Names exported files after the Bill To recipient:
   - If Bill To is "John Smith", the files are:
       John Smith.jpg
       John Smith.pdf
   - Invalid filename characters are safely removed.
   - If the recipient name is blank, the document number is used as a fallback.
   - Both formats use the same filename rule.

3. Fixes the amount input's permanent zero:
   - Unit price, discount, tax and shipping fields use editable text drafts.
   - The input no longer forces a numeric zero into the field.
   - The visible zero placeholder has been removed.
   - Decimal typing and clearing the entire field are supported.
   - Saved values remain numeric.

4. Retains the previous interface fixes:
   - Responsive template gallery constrained to the viewport.
   - Category tabs scroll inside the gallery.
   - Mobile gallery uses two columns and one column on very narrow screens.
   - Uploaded business logos are circular and use contain sizing.
   - Existing template designs, including Print Studio and Print Works, are retained.

FILES INCLUDED
--------------
REPLACE:
- src/lib/image.ts
- src/pages/DocumentView.tsx
- src/pages/DocumentEditor.tsx
- src/components/TemplateGallery.tsx
- src/components/template-gallery-responsive.css
- src/components/InvoicePreview.tsx
- src/components/invoice-logo-round.css

NEW:
- src/lib/fileName.ts

EXISTING FILES USED (NOT REPLACED):
- src/lib/pdf.ts
- src/lib/subscription.ts

The existing PDF generator and subscription/quota functions are reused.
No SQL migration is required.

INSTALL
-------
1. Back up your current ColeInvoice project folder.
2. Extract this ZIP into the ROOT of your existing ColeInvoice repository.
3. Allow Windows to merge the src folders and replace matching files.
4. Open GitHub Desktop.
5. Review the changed files, then commit and push to main as usual.
6. Vercel can deploy from GitHub if automatic deployments are enabled.

No GitHub push or Vercel deployment is performed by this ZIP.

IMPORTANT
---------
This ZIP is an overlay patch, not the complete app. It is based on the
ColeInvoice Print Studio / Print Works source update and the previously
prepared JPEG, amount-input, circular-logo and responsive-gallery patch.
Keep the rest of your existing project unchanged.
