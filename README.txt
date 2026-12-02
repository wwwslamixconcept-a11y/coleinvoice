# ColeInvoice Template Showcase — replacement package

## What this update does
- Replaces the existing homepage at `src/pages/Home.tsx`.
- Uses the existing `TEMPLATES` array from `src/lib/templates.ts`.
- Uses the existing `InvoicePreview` component and all eight real invoice layouts.
- Shows the actual `premium` property from each template:
  - `FREE` when `premium: false`
  - `PAID · PREMIUM` when `premium: true`
- Automatically advances every 3.8 seconds and loops back to the first template.
- Pauses while hovered or keyboard-focused.
- Includes previous/next controls and clickable indicators.
- Includes responsive styling directly in the Home component; no separate CSS import or dependency is required.
- Preserves the existing homepage hero, signup/pricing links, install prompt, feature section, and final CTA.

## Installation
1. Extract this ZIP into the root of your existing ColeInvoice project (the folder containing `package.json`).
2. Allow it to replace `src/pages/Home.tsx`.
3. Do not replace any other existing files.
4. Open a terminal in the project root and run:
   `npm run build`
5. If the build succeeds, open GitHub Desktop.
6. Confirm `src/pages/Home.tsx` appears under Changes as **Modified**.
7. Commit and push to `main`; Vercel should deploy the update.

## Important
- No SQL changes.
- No Supabase changes.
- No Resend changes.
- No new npm packages.
- Existing template definitions and premium classifications are not modified.
