# ColeInvoice Premium Template Update

This update makes the template picker show the actual invoice compositions rendered by the editor, rather than a shared placeholder with different accent colours.

## Template collection

### Free
- Classic Blue — conventional two-column heading and a structured client/details row.
- Ocean — invoice title on the left, business identity on the right, with soft information panels.
- Modern Green — contained masthead, compact metadata, and a minimal item table.

### Pro
- Signature — editorial heading, accent rail, restrained gold detailing, and an authorization signature area.
- Prism — geometric colour-field masthead, white identity block, dark item table, and strong totals treatment.
- Midnight — dark executive masthead, contrasting information panels, dark table header, and signature close.
- Blueprint — fine grid background, reference-led heading, minimal table, and outlined totals.
- Corporate — logo-led masthead, full-width brand divider, structured client/details area, and authorization signature area.

The existing IDs `gold`, `dark`, and `minimal` remain in place so saved documents continue to resolve. `prism` and `corporate` are the only additional IDs.

## What changed

- The gallery now renders the real `InvoicePreview` component for every template, using illustrative sample invoice data that is never saved.
- Pro previews remain visible to free users; the PRO label and upgrade action identify locked designs without obscuring the design.
- The selected layout is rendered in the editor and PDF export.
- Signature and authorization details are included in the Signature, Midnight, and Corporate layouts in both the editor preview and PDF output.
- Existing monthly pricing and the separate ₦20,000 lifetime option are preserved.

## Existing Supabase project

The earlier workspace-hardening migration allowed the six original template IDs. Run the one-time migration below to permit `prism` and `corporate` as well:

`supabase/migrations/20261201000000_premium_template_layouts.sql`

Do not rerun the full database bootstrap for this template update.

## Validation

- Existing calculation tests: **8 assertions passed**.
- TypeScript/TSX syntax parse: **33 source files, no syntax diagnostics**.
- Full production build: **not verified**. Dependency installation timed out, and the local npm cache does not contain all locked packages. Run `npm ci` and `npm run build` in the project environment before deployment.
