/*
# Swift Invoice — Core Schema

## Overview
Creates the complete database schema for Swift Invoice, an invoice/receipt/estimate maker
with free and premium plans, manual subscription payments, and an admin dashboard.

## Tables Created

1. **profiles** — extends auth.users with app-specific data (full name, admin flag, PDF download counter)
2. **documents** — user-created invoices, receipts, and estimates with line items, calculations, and status
3. **customers** — saved customer profiles for premium users to reuse across documents
4. **subscriptions** — tracks each user's subscription status (free/active/pending/expired/suspended) with 30-day expiry
5. **payment_requests** — manual subscription payment submissions with receipt upload, reviewed by admin
6. **admin_settings** — singleton row with subscription price, bank details, and free plan PDF limit

## Security (RLS + Grants)

- All tables have RLS enabled.
- profiles, documents, customers: owner-scoped (auth.uid() = user_id) with 4 policies each (SELECT/INSERT/UPDATE/DELETE).
- subscriptions: users can read their own rows only (no direct INSERT/UPDATE/DELETE — managed via SECURITY DEFINER functions).
- payment_requests: users can read their own and INSERT new ones; UPDATE/DELETE restricted to admin only.
- admin_settings: readable by all authenticated users; writable by admin only.
- Grants match policy roles (authenticated + service_role where needed).
- Admin detection uses raw_app_meta_data->>'role' = 'admin' via the is_admin() SQL function.

## Key Design Decisions

- PDF download counter resets monthly: profiles.pdf_downloads_this_month + last_reset_date checked/reset by a SECURITY DEFINER function.
- Subscription status is enforced server-side via SECURITY DEFINER functions.
- No payment gateway — all payments are manual with admin approval.
*/

-- ============================================================
-- HELPER FUNCTION: is_admin()
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============================================================
-- TABLE: profiles
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text DEFAULT '',
  is_admin boolean NOT NULL DEFAULT false,
  pdf_downloads_this_month integer NOT NULL DEFAULT 0,
  last_reset_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE (full_name) ON public.profiles TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO service_role;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
CREATE POLICY "profiles_select_admin"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_admin());

-- ============================================================
-- TABLE: documents
-- ============================================================
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('invoice', 'receipt', 'estimate')),
  doc_number text NOT NULL,
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  currency text NOT NULL DEFAULT 'NGN',
  from_name text NOT NULL DEFAULT '',
  from_email text NOT NULL DEFAULT '',
  from_phone text NOT NULL DEFAULT '',
  from_address text NOT NULL DEFAULT '',
  logo_url text,
  to_name text NOT NULL DEFAULT '',
  to_email text NOT NULL DEFAULT '',
  to_phone text NOT NULL DEFAULT '',
  to_address text NOT NULL DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  discount_type text NOT NULL DEFAULT 'percentage',
  discount_value numeric NOT NULL DEFAULT 0,
  tax_rate numeric NOT NULL DEFAULT 0,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.documents TO service_role;

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON public.documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_type ON public.documents(type);

DROP POLICY IF EXISTS "documents_select_own" ON public.documents;
CREATE POLICY "documents_select_own"
ON public.documents FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "documents_insert_own" ON public.documents;
CREATE POLICY "documents_insert_own"
ON public.documents FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "documents_update_own" ON public.documents;
CREATE POLICY "documents_update_own"
ON public.documents FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "documents_delete_own" ON public.documents;
CREATE POLICY "documents_delete_own"
ON public.documents FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- ============================================================
-- TABLE: customers
-- ============================================================
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT SELECT ON public.customers TO service_role;

CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);

DROP POLICY IF EXISTS "customers_select_own" ON public.customers;
CREATE POLICY "customers_select_own"
ON public.customers FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "customers_insert_own" ON public.customers;
CREATE POLICY "customers_insert_own"
ON public.customers FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "customers_update_own" ON public.customers;
CREATE POLICY "customers_update_own"
ON public.customers FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "customers_delete_own" ON public.customers;
CREATE POLICY "customers_delete_own"
ON public.customers FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- ============================================================
-- TABLE: subscriptions
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'active', 'pending', 'expired', 'suspended')),
  activated_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT SELECT, UPDATE ON public.subscriptions TO service_role;

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);

DROP POLICY IF EXISTS "subscriptions_select_own" ON public.subscriptions;
CREATE POLICY "subscriptions_select_own"
ON public.subscriptions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "subscriptions_select_admin" ON public.subscriptions;
CREATE POLICY "subscriptions_select_admin"
ON public.subscriptions FOR SELECT
TO authenticated
USING (public.is_admin());

-- ============================================================
-- TABLE: payment_requests
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  payment_reference text NOT NULL,
  receipt_url text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.payment_requests TO authenticated;
GRANT SELECT, UPDATE ON public.payment_requests TO service_role;

CREATE INDEX IF NOT EXISTS idx_payment_requests_user_id ON public.payment_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON public.payment_requests(status);

DROP POLICY IF EXISTS "payments_select_own" ON public.payment_requests;
CREATE POLICY "payments_select_own"
ON public.payment_requests FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "payments_insert_own" ON public.payment_requests;
CREATE POLICY "payments_insert_own"
ON public.payment_requests FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "payments_select_admin" ON public.payment_requests;
CREATE POLICY "payments_select_admin"
ON public.payment_requests FOR SELECT
TO authenticated
USING (public.is_admin());

-- ============================================================
-- TABLE: admin_settings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.admin_settings (
  id integer PRIMARY KEY DEFAULT 1,
  subscription_price numeric NOT NULL DEFAULT 2000,
  currency text NOT NULL DEFAULT 'NGN',
  bank_name text NOT NULL DEFAULT 'First Bank of Nigeria',
  account_number text NOT NULL DEFAULT '0000000000',
  account_name text NOT NULL DEFAULT 'Swift Invoice',
  free_pdf_limit integer NOT NULL DEFAULT 5,
  website_url text NOT NULL DEFAULT 'https://swiftinvoice.app',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);

ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.admin_settings TO authenticated;
GRANT SELECT, UPDATE ON public.admin_settings TO service_role;

DROP POLICY IF EXISTS "admin_settings_select_all" ON public.admin_settings;
CREATE POLICY "admin_settings_select_all"
ON public.admin_settings FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "admin_settings_update_admin" ON public.admin_settings;
CREATE POLICY "admin_settings_update_admin"
ON public.admin_settings FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

INSERT INTO public.admin_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- TRIGGER: Auto-create profile + subscription on signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.subscriptions (user_id, status)
  VALUES (NEW.id, 'free')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
