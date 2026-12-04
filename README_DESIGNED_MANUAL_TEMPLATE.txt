ColeInvoice — Designed Plain Manual Template Update

This replaces the previous overly blank manual layout with a designed, print-ready
manual invoice/receipt/estimate.

Behaviour:
- Bill From displays the document's editable sender fields:
  from_name, from_address, from_phone and from_email.
- The logo is shown as a circular logo where available.
- Bill From can be edited in the existing Bill From editor in ColeInvoice.
- Bill To / Received From remains blank for handwriting.
- Document number and dates remain blank for handwriting.
- Item/service rows, description, quantity, unit price and amount remain blank.
- Payment method, notes, summary values and signatures remain blank.
- The title follows the selected document type (Invoice, Receipt or Estimate).
- Existing manual template catalogue entry, Manual category and routing are retained.
- Existing DocumentEditor TypeScript safe-access fixes and Brand Services integration
  are retained from the previous manual template patch.

Apply:
1. Extract this ZIP into the root of your ColeInvoice repository.
2. Allow it to replace the matching files.
3. Commit and push to GitHub main.

No SQL migration is required.
