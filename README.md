# ColeInvoice — branded PWA edition

ColeInvoice is the rebranded version of the existing invoice, receipt and estimate maker. It retains the current React, TypeScript, Tailwind, Vite and Supabase architecture. The brand uses the Ci page monogram, royal blue `#204ED8` and deep navy `#10152D`.

## Local setup
1. Install Node 20+ and run `npm ci`.
2. Copy `.env.example` to `.env.local` and enter the existing Supabase project URL and public anon/publishable key. Never put the service-role key in a frontend environment variable.
3. Keep the existing database and data. This rebrand does not rename database tables, columns, users, invoices or subscriptions.
4. Run `npm test`, `npm run build`, and `npm run dev`.

## Branding changes
- Customer-facing name, page titles, install instructions, PWA manifest and offline screen now say ColeInvoice.
- Logo and monogram assets are replaced with the Ci folded-page mark in royal blue and navy.
- Browser favicon, Android/PWA icons, maskable icon, Apple touch icon and PDF watermark artwork use the new mark.
- PDF watermark links use the current website origin rather than the retired SwiftInvoice domain.
- The service worker cache namespace is now `coleinvoice-offline-v1`; activation also removes old SwiftInvoice caches.
- Customer business logos and premium watermark removal are unchanged.

## Before pushing to GitHub / deploying
1. Back up the repository and pull the latest changes before replacing files.
2. Keep `.git`, `.env`, `.env.local`, and all secret values out of the ZIP upload and Git history.
3. Update the GitHub repository name to `coleinvoice` if desired. GitHub repository renaming is a separate account-level action; update local remotes afterward if you rename it.
4. Update the Vercel project display name separately. The existing `swiftinvoices.vercel.app` deployment URL is deliberately not changed by this source rebrand. Choose and verify a new domain before changing Vercel domains or Supabase Auth redirect URLs.
5. Update Supabase Auth Site URL and redirect allowlist only after the final production domain is selected.
6. Existing installed PWAs may continue showing the old name/icon until the browser refreshes the manifest or the app is removed and reinstalled.

## Database notes
- No database migration is required for the brand name, logo, favicon or PWA icon changes.
- The `admin_settings.account_name` field is the bank-account beneficiary name, not the product name; it has intentionally not been renamed.
- Existing SQL migration filenames and historical comments are retained to avoid rewriting migration history.

## Verification and limitations
- Run `npm test` and `npm run build` before deployment.
- Verify login, signup, password recovery, invoice creation, PDF export, manual payment submission and admin approval against the existing database.
- Domain and trademark availability have not been confirmed. Search the relevant trademark registry and a domain registrar before making a permanent public commitment.
- No live GitHub repository, Vercel project, Bolt project, domain or database was changed by preparing this source archive.
ColeInvoice deployment test.
Cole

