COLEINVOICE BRAND REFRESH — MANUAL GITHUB UPLOAD

This pack contains the new ColeInvoice brand assets and selected source replacements.
It does NOT contain SQL migrations. It does NOT change Supabase Auth settings.

1. Extract this ZIP.
2. In your GitHub repository wwwslamixconcept-a11y/coleinvoice, replace/add files using the exact paths preserved inside the extracted folder.
3. Do not upload the outer coleinvoice_brand_pack folder itself. Upload its contents into the repository root.

FILES TO REPLACE / ADD
- public/brand/logo.svg
- public/brand/mark.svg
- public/brand/logo-monochrome.svg
- public/brand/mark-monochrome.svg
- public/brand/logo.png
- public/brand/mark.png
- public/favicon.svg
- public/icons/icon.svg
- public/icons/icon-192.png
- public/icons/icon-512.png
- public/icons/maskable.svg
- public/icons/maskable-512.png
- public/icons/apple-touch-icon.png
- public/manifest.webmanifest
- public/offline.html
- public/sw.js
- src/components/BrandLogo.tsx
- tailwind.config.js
- index.html
- supabase/functions/send-signup-emails/index.ts

MANUAL SMALL PATCHES
- src/index.css.brand-patch.txt: apply the listed brand-only Find/Replace changes, then add the override snippet to the bottom of src/index.css.
- patches/AdminDashboard.patch.txt: apply the small admin header change; do not replace the entire file.
- patches/templates.patch.txt: change only the Classic Blue template's colour in src/lib/templates.ts.

IMPORTANT
- Keep src/lib/brand.ts exactly as it is. It contains the existing embedded PDF brand image and brandName exports.
- Navbar, Footer, Login, Register, Reset Password, Update Password, Install App and workspace headers already use the shared BrandLogo component. Replacing the shared logo assets updates those places without rewriting those screens.
- The email function keeps the existing Supabase auth verification, signup_email_notifications table, Resend API key, admin email secret and retry/status logic. It changes the email HTML presentation only and adds a ColeInvoice display name to RESEND_FROM if the secret contains only the sender email address.
- The welcome email logo uses https://coleinvoice.site/brand/logo.png?v=2. Upload public/brand/logo.png before deploying the Edge Function.
- No SQL is required for this branding update.

DEPLOY ORDER
1. Upload/replace the public and src files and commit to main.
2. Wait for Vercel to finish deploying the site. Check https://coleinvoice.site/brand/logo.png opens directly.
3. Then replace the Supabase Edge Function code at supabase/functions/send-signup-emails/index.ts and deploy the existing function named send-signup-emails.
4. Test with a new signup. Existing users will not automatically receive another welcome email.
