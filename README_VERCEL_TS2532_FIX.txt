ColeInvoice — urgent Vercel TS2532 build fix

This ZIP replaces only:
  src/pages/DocumentEditor.tsx

It is based on the DocumentEditor.tsx from the ColeInvoice Brand Services Catalogue
patch and preserves the Brand Services integration already present in that file.

Fixes:
1. Line 63 amount field: safely defaults an optional document amount to zero before
   comparing it, avoiding TS2532 ("Object is possibly 'undefined'").
2. Document title: uses String.charAt(0) instead of indexing doc.type[0], avoiding
   the same optional-index TypeScript issue if strict indexed access is enabled.

Apply:
1. Extract this ZIP into the root of your existing ColeInvoice repository.
2. Allow it to replace src/pages/DocumentEditor.tsx.
3. Commit and push to GitHub main so Vercel rebuilds.

No SQL changes are required for this TypeScript fix.
