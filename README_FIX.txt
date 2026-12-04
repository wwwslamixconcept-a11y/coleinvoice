COLEINVOICE — PRINT WORKS VERCEL BUILD FIX
==========================================

This is a focused source patch for the TypeScript build error shown in Vercel.

REPLACE
-------
Extract this ZIP into the ROOT of the existing ColeInvoice repository.
Allow the included file to replace:

  src/lib/image.ts

The ZIP contains the complete corrected file, not a code fragment.

FIXES
-----
- Declares the missing printWorks template flag.
- Loads the optional project reference image for both Print Studio and Print Works.
- Keeps the original Print Studio image export and paid/part-payment stamps intact.
- Keeps the Print Works mockup beside Balance Due in the PNG export.
- Does not change database schema, so no SQL migration is required for this build fix.

PUSH
----
After extracting, upload the changed src/lib/image.ts file to the existing GitHub
repository on the same branch Vercel deploys from (main).

No manual code editing and no npm command are required.
