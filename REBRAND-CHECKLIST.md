# ColeInvoice platform rebrand checklist

This source archive changes the product identity in the codebase. It does not automatically rename projects or domains in external services.

## 1. GitHub

- Back up the current repository and pull the latest `main` branch.
- Replace the project files with this archive, keeping the existing `.git` directory and local environment files.
- Commit and push the rebrand.
- If you also want the repository renamed, open GitHub repository Settings → General → Repository name and rename it to `coleinvoice` (if available).
- After a repository rename, update the local remote URL in GitHub Desktop if it does not update automatically.

## 2. Vercel

- Open the existing ColeInvoice deployment project in Vercel.
- In Settings → General, change the project display name to `coleinvoice` if available.
- Do not assume the `coleinvoice.vercel.app` hostname is available. Check it in Vercel before switching.
- Keep the current `swiftinvoices.vercel.app` domain working until the new domain is assigned and tested.
- Add the new domain to the Vercel project, verify DNS, then test the production deployment before removing old aliases.

## 3. Supabase authentication

Only after the final production domain is selected:

- Add the new production origin to Authentication → URL Configuration → Redirect URLs.
- Update the Site URL to the new canonical domain.
- Keep the current domain in the allowlist during the transition so existing password-reset and email-confirmation links do not fail unexpectedly.

## 4. Bolt

- Rename the Bolt project display name to `ColeInvoice` if the project settings expose a rename option.
- Keep the existing database connection and project records unchanged.
- Do not create a replacement database just for the brand change.

## 5. PWA installation

- The web manifest, browser title, favicon, Apple touch icon and Android/PWA icons now use ColeInvoice / Ci.
- After deployment, open the site once while online so the updated manifest and service worker can install.
- Some devices retain the old installed app name/icon. If the icon does not refresh, remove the old home-screen app and install ColeInvoice again.

## 6. Domain and trademark checks

- Domain availability has not been confirmed. Check with a registrar before purchasing or switching domains.
- Search the Nigerian Industrial Property Office register and WIPO Global Brand Database for identical and confusingly similar marks in the relevant software/service classes before treating ColeInvoice as legally cleared.

## Important data note

No user, invoice, subscription, payment, table or column names are changed by this rebrand. The `admin_settings.account_name` value is the bank-account beneficiary name, not the product name; verify it against the actual bank account and do not automatically replace it with `ColeInvoice`.
