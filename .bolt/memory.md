# Project memory

## Product intent & audience

- Product name: ColeInvoice (formerly SwiftInvoice).
- Web app with a subscription/premium model (free tier + paid premium).
- Users get premium access for 30 days upon admin-approved manual payment.
- Includes admin dashboard for managing payments and settings.
- Invoice, receipt and estimate maker for independent businesses.

## Brand personality & voice

- Professional, clear, practical and trustworthy.
- Brand monogram: Ci inside a simple folded-page outline.
- Primary royal blue: #204ED8; deep navy: #10152D; soft canvas: #EEF1F6.
- Use the name ColeInvoice in customer-facing copy, app metadata, PDF watermarking and PWA labels.

## Visual design & UX direction

- Mobile-first, reference-led invoicing UI with rounded white cards and minimal shadows.
- Vite + React frontend; Tailwind CSS.
- Pricing page shows bank details for manual transfer, receipt upload, and payment reference entry.
- Admin dashboard for reviewing/approving/rejecting submitted payments with receipt viewing.
- Admin settings page for editing bank name, account number, account name, subscription price, and free PDF limit.

## Decisions, constraints & rationale

- Framework: Vite + React.
- Manual payments only — no Stripe integration; users do bank transfer and upload receipt.
- Admin manually verifies each payment; approval grants 30 days premium access.
- Stripe intentionally avoided for now.
- Keep the existing deployment URL until a new domain is selected and configured.
- Keep database table/column names and existing customer data unchanged during the visual rebrand.

## Open questions & assumptions

- Product domain and target audience still unspecified.
- Trademark and domain availability have not been legally or registrar-verified.
- Unknown whether Stripe will be needed later.
