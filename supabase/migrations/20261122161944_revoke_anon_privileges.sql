/*
# Revoke excess anon privileges

## Overview
Revokes all privileges from the `anon` role on all Swift Invoice tables.
This app requires authentication, so anon should have no direct table access.
RLS policies are already scoped to `authenticated` only, but this ensures
defense-in-depth by removing the grants entirely.

## Changes
- REVOKE all privileges from anon on: profiles, documents, customers, subscriptions, payment_requests, admin_settings
- Authenticated role retains its intended grants (already set in prior migrations).
*/

REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.documents FROM anon;
REVOKE ALL ON public.customers FROM anon;
REVOKE ALL ON public.subscriptions FROM anon;
REVOKE ALL ON public.payment_requests FROM anon;
REVOKE ALL ON public.admin_settings FROM anon;
