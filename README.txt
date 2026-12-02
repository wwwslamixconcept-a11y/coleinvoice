COLEINVOICE — PAYMENT, STAMPS, SHARING & IPHONE INSTALL UPDATE

IMPORTANT ORDER
1. You already ran the Supabase payment migration, so DO NOT run it again for this frontend fix.
2. Extract this ZIP into the root of your existing ColeInvoice project (the folder containing package.json).
3. Allow the included files to merge and replace files with the same paths.
4. Run `npm test`.
5. Run `npm run build`.
6. If both pass, review the changes in GitHub Desktop, commit, and push to main.
7. Wait for Vercel to finish deploying.

FILES CHANGED IN THIS FIX
- src/pages/DocumentEditor.tsx
- src/pages/DocumentView.tsx

The existing stamp renderer and payment export code are included unchanged in this ZIP.

PAYMENT FLOW FIX (THIS UPDATE)
- The invoice editor now offers Draft, Unpaid, Partially Paid and Paid actions.
- Partially Paid saves the invoice if needed, opens Record Payment and lets the user enter the amount received.
- Paid saves the invoice if needed and opens Record Payment with the full remaining balance prefilled.
- Draft invoices are changed to Unpaid before the payment RPC is called, matching the SQL rule that rejects payments against Draft invoices.
- The invoice detail screen now offers Part payment and Pay full balance, including when the invoice is still Draft.
- After recording a payment, the existing SQL RPC updates amount_paid and status; the existing red rectangular and circular stamps render from that status in preview, PDF and PNG.

WHAT THIS UPDATE ADDS

INVOICE PAYMENTS
- Adds an amount-paid field and a private invoice payment ledger.
- Adds a Record Payment form with amount, date, method, reference and notes.
- Supports multiple payments against one invoice.
- Prevents a payment from exceeding the remaining balance.
- Automatically changes invoice status:
  - Draft: not yet issued.
  - Unpaid: issued, no payment recorded.
  - Partially Paid: some payment received, balance remains.
  - Paid: the full invoice total has been received.
- Shows payment history, amount paid and balance due.
- Prevents the client app from manually setting an invoice to Paid or Partially Paid.
- Existing invoices already marked Paid are migrated to a full paid balance. No fake transaction history is created for them.

AUTOMATIC RED STAMPS
- Partially Paid: distressed rectangular red stamp.
- Paid: distressed circular red stamp.
- Stamps update automatically when payments are recorded.
- Stamps appear in the invoice preview, PDF and PNG image.
- Invoice stamps are not manually toggled.

SHARE AND DOWNLOAD
- Share menu order: Share as Image first, then Share as PDF.
- Download menu order: Download as Image first, then Download as PDF.
- PNG image generation is built into the browser; no new npm package is required.
- Image exports do not consume the monthly PDF allowance.
- Free-plan images include a small ColeInvoice attribution; Premium images do not.
- PDF share and PDF download both count toward the existing monthly PDF allowance.
- When the free-plan PDF allowance is exhausted, PDF actions are greyed out. Image actions remain available.
- The server remains the final authority for the PDF limit.

IPHONE INSTALLATION
- The existing Install App button now opens a clearer iPhone guide.
- It walks users through Safari → Share → Add to Home Screen → Add.
- It also explains Save Image and Save to Files in the iPhone share sheet.

DOCUMENT LIST
- Adds Partially Paid to the document status filter, summary cards and status badges.

BUSINESS PROFILE AUTO-FILL
- The first saved invoice stores Bill From business name, email, phone, address and logo in the user profile.
- New invoices automatically load those saved details, so users do not have to enter them again.
- Editing Bill From on an invoice updates the saved business profile for future invoices.
- Uses the existing profiles table and permissions; no additional SQL migration is required for this feature.

DEPENDENCIES
- No new npm dependencies.
- No package.json or package-lock.json changes are required.
- No Resend changes.
- No environment-variable changes.

SQL NOTE
The payment migration has already been run successfully. This ZIP contains frontend changes only; do not rerun the SQL migration.

TESTING NOTE
The source files passed TypeScript syntax-transpilation checks and the calculation test suite passed in the preparation environment. A full Vite production build could not be run here because npm dependencies were not available offline. Run `npm run build` in your project before pushing.

The payment migration must already exist in Supabase before this frontend can record payments. You confirmed it ran successfully, so do not run it again.
