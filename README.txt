COLEINVOICE — MANUAL TEMPLATE BUILD FIX
Built from the latest source ZIP supplied in this conversation.

This ZIP contains complete replacement source files (not scripts):
- src/components/InvoicePreviewBase.tsx
- src/lib/image.ts
- src/lib/pdf.ts

Fixes:
1. InvoicePreviewBase excludes the actual `manual` layout from the standard
   layout registry because it is rendered by ManualBlankInvoicePreview.
2. InvoicePreviewBase returns early for the actual `manual` layout.
3. JPEG/image export dispatches the manual template using template ID `manual`.
4. PDF export dispatches the manual template using template ID `manual`.

The previous code checked for `blank` even though the current template catalogue
defines both its ID and layout as `manual`. This caused the four TypeScript
errors shown in the Vercel build log.

How to use:
1. Download and extract this ZIP.
2. In GitHub, upload/replace the three files at the exact paths shown under src/.
3. Commit the changes to the `main` branch.
4. Vercel will automatically build from GitHub.

No SQL. No terminal. No npm build command.
The ZIP's file contents and all four corrected references were checked.
A successful Vercel deployment can only be confirmed after GitHub receives
these files and Vercel runs its deployment.
