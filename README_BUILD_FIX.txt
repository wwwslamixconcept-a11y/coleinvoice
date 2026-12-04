ColeInvoice Vercel TypeScript build fix

This patch fixes the TypeScript TS2532 error shown in the Vercel deployment screenshot:
src/pages/DocumentEditor.tsx - Object is possibly 'undefined'.

It replaces unsafe access to doc.type[0] with doc.type.charAt(0).
This preserves the same title capitalization but avoids indexing a string character
that TypeScript considers potentially undefined.

Apply:
1. Extract this ZIP into the ROOT of your existing ColeInvoice project.
2. Allow it to replace src/pages/DocumentEditor.tsx.
3. Commit and push to GitHub main.

This is a targeted build-error patch. It does not change the plain manual template's
layout or behaviour. If Vercel reports another error after this one is fixed, send
the new build log so the next issue can be corrected from the exact error.
