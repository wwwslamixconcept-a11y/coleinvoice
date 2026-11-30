# SwiftInvoice — reference-led redesign (development build)

React / TypeScript / Tailwind / Supabase. This is a modified copy of the supplied full SwiftInvoice archive, not the starter archive. It retains existing invoice, estimate, receipt, account, payment and administration routes.

## Local setup
1. Install Node 20+ and run `npm ci`.
2. Copy `.env.example` to `.env.local`, fill in the existing Supabase URL and public anon key. Never use the service-role key in a frontend environment variable.
3. Back up the database and test the ordered SQL migrations in a staging project. Existing deployments should apply only the new migration `20261129180000_workspace_hardening.sql` after checking migration history. New document fields require that migration before saving.
4. Configure the Supabase Auth redirect allowlist for `/update-password` on the intended local and production origins.
5. Run `npm test`, `npm run build`, and `npm run dev`.

For a new project, create the intended admin account, then have a trusted database operator explicitly set the corresponding `public.profiles.is_admin` and `auth.users.raw_app_meta_data.role` to admin for that verified account ID. Sign out and sign back in to refresh JWT. New signups are not automatically administrators. Do not allow the public to bootstrap privileged accounts.

Before accepting any customer payments, verify that configured bank details and pricing are correct (the source defaults include a placeholder account number). Use staging and test data first.

## Changes
- Mobile-first, card-based invoicing flow with focused editing dialogs, separate free preview, desktop live preview, contextual actions, and sticky save controls.
- Client CRUD screen and client picker, device contact import when the browser supports it, business details, line items, adjustments, currency, payment instructions, notes, payment state and paid-stamp preference.
- Six template color variants; selected template persists and supplies PDF accent. No claim of six distinct document layouts.
- Revised document view, export/share flow, duplicate and delete actions. File sharing uses browser support; fallback downloads the PDF. The email composer does not attach or send files automatically.
- Landing page, navigation, document listing and design token updates; removed several unsupported pricing claims.
- Recovery page, signup confirmation handling and a 404 route.
- Additive migration for document fields, amount validation, owner privileges, manual-payment policy, row locking for approvals and download accounting, and explicit admin provisioning. Not run against a database in this environment.

## Verification and outstanding work
- 30 TypeScript/TSX sources were parsed using the installed compiler; no syntax diagnostics. Eight calculation assertions passed. This is NOT equivalent to full type checking or a production build.
- `npm ci --offline` failed (uncached dependencies). Full browser rendering, responsive/accessibility testing, Supabase migrations, authentication and payment end-to-end workflows, PDF rendering and export, and security testing remain unverified.
- Existing admin dashboard and account/business settings are retained with global styling; not fully redesigned individually. No actual live deployment performed.
- Pending: signature drawing/upload and secure invoice attachments, partial payment ledger, email sending service and delivery tracking, public revocable invoice links, secure server-side PDF generation/entitlements, full PDF/preview pixel parity and long multi-page PDF stress tests, payment receipt URL lifecycle, broader financial/permission audit and policy tests. Client contact importing depends on platform browser permissions.
- No production-readiness claim. Do not deploy for real transactions until these items and staging checks are addressed.

## Progressive Web App installation
- Install app is available on the landing page and navigation. Supported Chromium browsers show the native installation dialog when eligible; other browsers receive device-specific instructions. The install control hides in standalone mode.
- The manifest uses the dashboard as its start URL; authentication and existing permissions still apply. No new database migration is required for the PWA addition.
- Deploy at the root of an HTTPS origin. For local verification run `npm run build` and `npm run preview`, then open the localhost URL. The service worker is disabled in Vite development mode.
- On Android and desktop Chrome/Edge check the installation dialog, app icon, launch and signed-in/signed-out routes. On iOS Safari use Share → Add to Home Screen. Verify the Vercel manifest and service worker endpoints serve their own files, not the SPA HTML.
- The service worker caches only a generic offline notice; it deliberately does not cache authentication, invoice data, or Supabase requests. Creating and viewing invoices requires internet access. No offline syncing is implemented.
- PWA manifest and icon files checked; device installation and complete production build require verification after dependency installation and deployment.
- Mocked service-worker tests passed for online navigation, offline fallback, and bypass of cross-origin API and POST requests. TypeScript syntax checks passed for 31 files, not a full type check. Dependency install still fails with ENOTCACHED in this environment.

## Approved Si brand identity

The approved page-and-Si logo is available in `public/brand/` as scalable SVG and transparent PNG assets. `BrandLogo` is the shared UI component. The PWA icon, maskable icon, Apple touch icon, favicon, offline notice and free-tier PDF footer use the same mark. Customer business logos and premium watermark removal are unchanged. Existing installed apps may need time to refresh their home-screen icon, or may need to be reinstalled. No database changes are needed for branding.

### Brand palette update
Primary royal blue: `#204ED8`; hover: `#193FB8`. Navy text remains `#10152D`. The logo, app icons, default Classic Blue invoice template and PWA theme use the updated primary. Existing installed app icons may refresh on the browser/OS schedule or require reinstalling. No database migration is needed for this change.
