COLEINVOICE — BLANK PRINTABLE INVOICE TEMPLATE
==============================================

This ZIP adds a separate, free Blank Invoice template.

BLANK INVOICE BEHAVIOUR
-----------------------
- Plain white A4 layout with black/grey rules.
- BILL FROM and BILL TO have empty writing lines.
- Invoice number, date and due date are blank.
- Item/description, quantity, unit price and amount rows are blank.
- Subtotal, discount, tax, shipping and total spaces are blank.
- Payment details, notes, date and signature spaces are blank.
- No business profile, saved customer, logo, item, price, currency value or zero
  is printed into the form.
- Selecting this template clears the profile/customer details in the draft.
- Saving it does not write blank values back to the user's business profile.
- Dedicated high-resolution PNG and A4 PDF exports are included.

PRINT WORKS UPDATE
------------------
This ZIP also carries forward the previous Print Works update so it is not
overwritten by older files from the current GitHub main branch:
- Deep navy / steel-blue styling.
- Large-format roll-to-roll printer overlay based on the supplied reference.
- The original Print Studio template remains separate and unchanged.

INSTALL
-------
1. Extract this ZIP into the ROOT of the existing ColeInvoice repository.
2. Allow the included files to replace the matching source files.
3. Apply the included Supabase migration:
   supabase/migrations/20261204010000_add_blank_printable_template.sql
4. Push the extracted files to the GitHub branch used by Vercel.

No manual source-code editing and no new npm package are required.
The included migration only adds the new template ID to the existing constraint.
