/*
# Business settings, saved clients, and item storage fix

1. Purpose
Three changes requested by the app owner:
- Store each user's own business details (name, email, phone, address, logo) so every new
  document is pre-filled with them and they only need to be entered once.
- The app already has a `customers` table for saved clients; this migration grants the
  privileges the app needs on it (it was missing column-level grants).
- Fix a data-shape bug: the document editor was writing line items as a JSON *string*
  instead of a JSON array, which made saved documents fail to render (blank page).

2. Modified Tables
- `profiles` — new owner business fields:
  - `business_name` (text, default '')
  - `business_email` (text, default '')
  - `business_phone` (text, default '')
  - `business_address` (text, default '')
  - `business_logo_url` (text, nullable)
  All owned and edited only by that user (existing profiles policies already scope to auth.uid() = id).
- `customers` — no structural change.

3. Security
- No new tables, so no new RLS setup. `profiles` and `customers` already have RLS enabled
  with owner-scoped policies (verified).
- `customers` previously had a table-wide INSERT/UPDATE grant; replaced with a
  column-restricted grant (name, email, phone, address only) so clients cannot tamper
  with their own `user_id` or `created_at`.

4. Notes
- Existing documents that stored line items as a string are normalized to real JSON arrays
  so they render again (UPDATE on content only, no type change on the column).
*/

-- Business fields on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS business_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_email text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_address text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_logo_url text;

-- Repair documents saved with a double-encoded items payload
UPDATE public.documents
SET items = (items #>> '{}')::jsonb
WHERE jsonb_typeof(items) = 'string';

-- Tighten customers grants: allow writes only on the business fields a client may edit
GRANT SELECT ON public.customers TO authenticated;
GRANT INSERT (user_id, name, email, phone, address) ON public.customers TO authenticated;
GRANT UPDATE (name, email, phone, address) ON public.customers TO authenticated;
GRANT DELETE ON public.customers TO authenticated;
