COLEINVOICE — STAMP POSITION + LIFETIME PLAN TOGGLE

WHAT THIS UPDATE CHANGES

1. Paid stamp
   - The circular red PAID stamp now sits below the invoice totals.
   - It no longer floats over the customer details, item table, or payment summary.
   - The stamp includes the red seal treatment from the supplied reference.

2. Part payment stamp
   - The red PART PAYMENT stamp is rectangular and appears below the invoice totals.

3. Exports
   - The invoice preview, downloaded PNG, and downloaded PDF all place the stamp after the balance-due panel.
   - The stamp has reserved space before notes/signature content.

4. Lifetime plan switch
   - Admin Dashboard > Settings now has an ON/OFF control for Lifetime availability.
   - ON shows the ₦20,000 one-time Lifetime option on the Pricing page.
   - OFF hides it and blocks new Lifetime payment requests.
   - Existing Lifetime subscribers keep their access. Previously submitted payment requests are not deleted.

INSTALLATION — NO NPM / NO TERMINAL COMMANDS

1. Extract this ZIP directly into the root of your existing ColeInvoice project folder, allowing the src and supabase folders to merge with the existing folders.
2. Double-click APPLY_FIX.bat once. It updates the two existing admin/pricing page files and creates backups automatically.
3. In Supabase Dashboard > SQL Editor, paste and run the contents of:
   supabase/migrations/20261203000000_lifetime_plan_toggle.sql
4. Open GitHub Desktop. Review the changed files and commit/push them yourself.
5. Vercel deploys from GitHub as usual when automatic deployments are enabled.

No files are pushed to GitHub by this ZIP. No npm command is required.
