COLEINVOICE — PAYMENT, STAMPS, SHARING & IPHONE INSTALL UPDATE

IMPORTANT ORDER
1. Open Supabase SQL Editor.
2. Run the separate file: ColeInvoice-Payment-Sharing-Migration.sql
3. Wait for the SQL Editor to report success.
4. Extract this ZIP into the root of your existing ColeInvoice project (the folder containing package.json).
5. Allow the included files to merge and replace files with the same paths.
6. Run `npm test`.
7. Run `npm run build`.
8. If both pass, review the changes in GitHub Desktop, commit, and push to main.
9. Wait for Vercel to finish deploying.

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

TESTING NOTE
The source files passed TypeScript syntax-transpilation checks and the calculation test suite passed in the preparation environment. A full Vite production build could not be run here because npm dependencies were not available offline. Run `npm run build` in your project before pushing.

Do not deploy the frontend before running the SQL migration. The payment ledger and PDF usage status RPC must exist first.
