# Business Analytics update

Based on ColeInvoice_Preview_Image_Signature_Update.zip. No pricing changes.

## Deploy
1. Run only `supabase/migrations/20261212000000_business_analytics.sql` in the existing project's Supabase SQL Editor. This creates a read-only premium analytics RPC. It assumes the existing invoice payment ledger (`invoice_payments`), `documents.amount_paid`, and prior workspace migrations have already been installed, as required by the previous document editor. Do not rerun historical pricing migrations.
2. Upload the extracted full project to GitHub as usual. Vercel should deploy to Ready / Current.
3. Visit Overview → Business Analytics, or More → Business Analytics on mobile. Free/expired accounts should see an upgrade screen; active Monthly/Yearly accounts with a future expiry should see their own data. Admin accounts are not exempt.
4. Test with one paid and one free account, record a dated partial payment, then refresh analytics. Verify the result and currency filter. No live database or browser was available to validate this release.

## Reporting semantics
- Gross cash received from recorded invoice payments, using payment date and browser timezone. Weeks begin Monday. Standalone receipts are counted but excluded from revenue to avoid duplicate income. Legacy paid amounts without dated payment records are reported separately. No estimates, draft invoices or manual write-in forms contribute to revenue. Outstanding balance and invoice payment status are all-time; document counts reflect creation date and selected currency. Saved customer count is all-time and across currencies. No profit or bank balance calculation.
- Analytics RPC requires active monthly/yearly subscription and a future expiry, and explicitly scopes all data to auth.uid(). Existing access to user's own invoices is unchanged. The UI rechecks the endpoint on visibility and once a minute while visible.
- Analytics reads current records; deleted invoices/payments are not an immutable accounting ledger. Very large document histories may need server-side aggregation in a future version.

## Checks
18 analytics assertions, 13 existing calculation assertions, 54 TypeScript/TSX transpilation syntax checks. Full dependency-aware type checking, production build, SQL execution and browser testing not performed.
