COLEINVOICE — MANUAL TEMPLATE BUILD FIX

WHY THE BUILD FAILED
The template is registered with id/layout `manual`, but the application still
contains stale checks for `blank`. Also, the standard preview layout type
incorrectly includes `manual`, even though ManualBlankInvoicePreview is rendered
separately by InvoicePreview.tsx.

THIS PATCH FIXES ALL FOUR ERRORS IN THE LATEST VERCEL LOG:
1. InvoicePreviewBase.tsx: exclude `manual` from StandardTemplateLayout.
2. InvoicePreviewBase.tsx: use `manual` in the dedicated-renderer guard.
3. image.ts: route manual image export using id `manual`.
4. pdf.ts: route manual PDF export using id `manual`.

HOW TO APPLY (WINDOWS)
1. Extract this ZIP directly into the root of your ColeInvoice project folder.
   The folder you choose must contain the `src` folder.
2. Double-click APPLY_MANUAL_TEMPLATE_FIX.bat.
3. The script checks all four old lines before changing anything.
4. It creates .bak backups and updates only the three affected source files.
5. Review the changes, then commit and push to GitHub main.

IMPORTANT
- If the script says a line was not found, it makes no changes. Send that message
  instead of trying to force the patch.
- This patch does not modify SQL, database data, billing, or other templates.
- It does not push to GitHub for you.
- The next Vercel build is still required to verify the complete project compiles.
