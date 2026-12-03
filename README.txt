COLEINVOICE — PRINT STUDIO CLASSIC + PHOTOSHOOT PREMIUM TEMPLATES
==================================================================

WHAT THIS UPDATE ADDS
---------------------
1. Print Studio is redesigned as a classic print-house invoice.
   - Defined charcoal masthead.
   - Subtle printing-machine line-art behind the black header.
   - Restrained warm brass detailing.
   - Production-focused table and information hierarchy.
   - Optional uploaded mockup displayed to the LEFT of the Balance Due panel.
   - Round, Oval, Portrait and Landscape mockup shapes remain supported.
   - The mockup is included in preview, PNG and PDF exports.

2. New premium template named "Photoshoot".
   - Dedicated photography-studio invoice design.
   - Camera line-art watermark in the dark masthead.
   - Warm bronze / champagne accents.
   - Photography service and deliverables table.
   - Session-focused client and booking information.
   - Uses existing invoice data and payment stamps.

IMPORTANT SCOPE
---------------
- The mockup upload remains exclusive to Print Studio.
- Photoshoot does not get a reference-image upload field.
- Both templates are marked Premium.
- Existing templates are not redesigned.
- No database columns are added by this update.
- No SQL migration is required. The Print Studio reference-image fields were added by the earlier migration.

INSTALLATION — NO NPM OR TERMINAL
---------------------------------
1. Make a backup copy of your ColeInvoice project folder.
2. Extract this ZIP into the ROOT of your ColeInvoice project, keeping the src folder structure.
3. Allow Windows to merge the src folders and replace the included source files.
4. Double-click APPLY_PRINT_PHOTOSHOOT_FIX.bat.
   This patches the existing PDF and PNG export functions and updates the Print Studio editor labels.
5. Open GitHub Desktop, review the changed files, commit and push them.
6. Vercel will deploy from GitHub if automatic deployment is enabled.

The patch script creates backups of pdf.ts, image.ts and DocumentEditor.tsx in:
_print_photoshoot_backup

If the patch script reports that it could not find an expected code block, stop and do not push. That means the current repository has changed from the source version this update was prepared against.

This package does not push to GitHub and does not deploy anything.
