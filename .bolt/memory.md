# Project memory

## Product intent & audience

- Web app with a subscription/premium model (free tier + paid premium)
- Users get premium access for 30 days upon admin-approved manual payment
- Includes admin dashboard for managing payments and settings
- Likely content/PDF-related product (free PDF limit setting exists)

## Brand personality & voice

- Not yet defined

## Visual design & UX direction

- Vite + React frontend
- Pricing page shows bank details for manual transfer, receipt upload, and payment reference entry
- Admin dashboard for reviewing/approving/rejecting submitted payments with receipt viewing
- Admin settings page for editing bank name, account number, account name, subscription price, and free PDF limit

## Decisions, constraints & rationale

- Framework: Vite + React
- Manual payments only — no Stripe integration; users do bank transfer and upload receipt
- Admin manually verifies each payment; approval grants 30 days premium access
- Stripe intentionally avoided for now (per user preference)

## Open questions & assumptions

- No `.bolt/prompt` instructions provided; assumptions inferred from interactions
- Unknown whether Stripe will be needed later
- Product domain and target audience still unspecified
- Unknown how premium features are gated or what happens when premium expires