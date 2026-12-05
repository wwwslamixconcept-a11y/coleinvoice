ColeInvoice — Plain Manual template build fix

Root cause:
The template registry uses the ID/layout value "manual", but three code paths
still compare against "blank". InvoicePreviewBase also excludes "blank" from
the standard layout type, which does not exclude the actual "manual" layout.
That mismatch causes the exact TypeScript errors in the Vercel log.

Apply:
1. Extract this ZIP into the ColeInvoice project root (the folder containing src).
2. Run APPLY_FIX.bat.
3. Run `npm run build` locally.
4. If the build passes, commit/push to main and let Vercel redeploy.

No SQL is required. This changes TypeScript template routing only.

The script makes backups and stops if the expected source text is not present.
