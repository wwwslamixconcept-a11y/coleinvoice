COLEINVOICE — BLANK TEMPLATE VERCEL BUILD FIX
============================================

Fixes the TypeScript build error:
TS2741: Property 'blank' is missing in the InvoicePreviewBase layout registry.

The Blank Invoice already has its own dedicated renderer in:
src/components/InvoicePreview.tsx -> BlankInvoicePreview.

This patch updates only src/components/InvoicePreviewBase.tsx:
- Excludes the standalone 'blank' layout from the standard layout registry.
- Adds a safe guard in case the blank layout is passed to the standard renderer.
- Leaves the existing invoice layouts and BlankInvoicePreview routing unchanged.

INSTALL
-------
1. Extract this ZIP into the ROOT of your ColeInvoice repository.
2. Allow src/components/InvoicePreviewBase.tsx to be replaced.
3. Push the replacement file to GitHub main.
4. Vercel should redeploy automatically.

No SQL migration, package installation, or manual code editing is required.
