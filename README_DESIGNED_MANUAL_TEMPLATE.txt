ColeInvoice — Designed Manual Template (Syntax-Corrected)

This ZIP replaces the six source files from the previous Designed Manual Template ZIP.
The TypeScript syntax error in src/lib/templates.ts line 168 has been corrected:
'Printing | 'Manual'  ->  'Printing' | 'Manual'

The designed manual template behaviour remains:
- Bill From displays saved sender details and can be edited in the existing Bill From editor.
- Bill To / Received From, document number, dates, line items, prices, totals,
  payment details and signatures remain blank for handwriting.
- Logo is displayed circularly when available.
- Invoice, Receipt and Estimate headings follow the document type.

Apply:
1. Extract this ZIP into the root of your existing ColeInvoice repository.
2. Allow the files to replace the matching files.
3. Commit and push to GitHub main.

No SQL migration is required.

Verification:
- ZIP integrity checked.
- Corrected TemplateCategory declaration checked.
- This patch corrects the syntax error reported in the supplied Vercel log.
- A full Vercel build still needs to run against your complete repository after push.
