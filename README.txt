COLEINVOICE — PREMIUM TEMPLATE EXPANSION

This is a coordinated source update for the existing ColeInvoice project.

NEW PREMIUM TEMPLATES
1. Pink
2. Red
3. Black
4. Pure Gold — White & Gold
5. Pure Gold — Black & Gold
6. Home & Property (general housing/property services)

WHAT CHANGES
- Adds all six premium options to the shared template registry.
- All six are marked premium, so the existing premium access checks lock them for free accounts and unlock them for active premium accounts.
- Adds Luxury and Housing categories to the template gallery.
- Adds six distinct invoice preview designs.
- Adds a large diagonal FREE or PAID stamp to the homepage showcase only.
- The stamp is not passed into the document editor preview or PDF generation.
- The homepage animation now rotates through the complete template registry and loops continuously.
- Updates the homepage copy to explain that customers can create professional invoices in minutes using ready-made templates.
- Adds the requested footer line: “A productive app made for all businesses by Slamix Cole.”

FILES INCLUDED
- src/lib/templates.ts
- src/components/InvoicePreview.tsx
- src/components/InvoicePreviewBase.tsx
- src/components/PremiumInvoicePreview.tsx
- src/components/TemplateGallery.tsx
- src/pages/Home.tsx
- src/components/Footer.tsx

INSTALLATION
1. Download and extract this ZIP into the root of your existing ColeInvoice project — the folder containing package.json.
2. Allow the files to merge into the existing src folders.
3. The existing InvoicePreview.tsx is replaced by a small dispatcher. Its previous implementation is preserved as InvoicePreviewBase.tsx.
4. Run: npm run build
5. If the build succeeds, open GitHub Desktop.
6. Review the changed files, commit, and push to main.
7. Wait for Vercel to deploy, then test the homepage and template gallery.

NO SQL / BACKEND CHANGES
- No SQL migration.
- No Supabase settings or Edge Function changes.
- No Resend changes.
- No new npm dependencies.

PDF NOTE
The new templates use the existing PDF layout families (Aurora, Prism, Midnight and Blueprint) with their own accent colours. The housing PDF keeps the clean Blueprint-style structure; the decorative house illustration is used in the on-screen invoice preview. The FREE/PAID showcase stamp is never added to customer documents or PDFs.
