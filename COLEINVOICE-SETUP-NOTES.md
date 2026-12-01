# ColeInvoice database and pricing update

## 1. Repair the missing Supabase schema

Use the Supabase project currently connected to the live website (the project URL beginning `ywkh`).

1. Open **SQL Editor**.
2. Click **New query**.
3. Open `supabase/setup_coleinvoice.sql` from this project.
4. Copy the entire SQL file into the SQL Editor and click **Run**.
5. Confirm the final query returns all six tables: `profiles`, `documents`, `customers`, `subscriptions`, `payment_requests`, and `admin_settings`.

The script is additive and safe to re-run: it creates missing tables and adds current columns, policies, triggers, functions, and storage buckets. It does not drop application tables or user records. It backfills profile and free-subscription rows for existing Auth users. It deliberately excludes the old first-user-becomes-admin migration.

If SQL Editor reports an error, stop and share the exact error before retrying.

## 2. Pricing

- Existing Free plan is unchanged.
- Existing monthly Premium price continues to come from `admin_settings.subscription_price`.
- A separate Lifetime option is added at **₦20,000 one-time**.
- Lifetime payment requests use the existing manual payment and admin-review process. On approval, `expires_at` is set to `NULL`, so lifetime access does not expire.
- Monthly payment approval remains a 30-day subscription.

## 3. Deploy

Commit the updated project to the connected GitHub `main` branch and let Vercel deploy it. Keep existing Vercel environment variables unchanged.

## Admin access note

The bootstrap preserves administrator status only when the account already has the trusted `app_metadata.role = 'admin'` value. It does not automatically promote the first signup. If the owner account is redirected away from `/admin` after setup, stop and confirm the exact owner email before making an explicit admin assignment.


## Premium invoice layout update

The template picker now contains eight distinct templates. The three free layouts remain available, while the five Pro layouts use different page compositions, header systems, metadata placement, table treatments and totals panels. The on-screen preview and generated PDF use the same selected layout.

For an existing Supabase project that already ran the previous setup SQL, run `supabase/migrations/20261201000000_premium_template_layouts.sql` once. It updates the allowed `documents.template_id` values to include `prism` and `corporate`. Do not rerun the full schema bootstrap for this template-only update.

## Owner administrator: slamixconcept@gmail.com

1. In Supabase Dashboard, open **Authentication → Users** (or register through the ColeInvoice signup page) and create the account `slamixconcept@gmail.com`.
2. In Supabase **Authentication → Settings → User Signups**, turn **Confirm email** OFF. This allows a new user to sign in immediately after signup.
3. In Supabase **SQL Editor**, run the complete contents of `supabase/promote_coleinvoice_owner.sql`. It promotes only `slamixconcept@gmail.com`; it does not grant admin to other users.
4. Sign out of ColeInvoice and sign back in. Then open `/admin`.

Do not put a Supabase service-role key in Vercel's `VITE_` environment variables or in frontend code.
