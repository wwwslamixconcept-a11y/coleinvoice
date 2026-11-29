/*
# Auto-assign admin to first user

## Overview
Modifies the handle_new_user trigger function so that the very first user to register
becomes the admin automatically. Subsequent users get the standard free plan.

## Changes
- Updates handle_new_user() to check if auth.users is empty before insert; if so, sets is_admin=true on the profile and adds role='admin' to the user's app_metadata.
- This ensures the project owner gets admin access on first signup without manual database intervention.

## Security
- Only the FIRST user ever gets auto-admin. All subsequent users are standard.
- The function is SECURITY DEFINER and only runs via the auth trigger.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_count integer;
  v_is_first boolean;
BEGIN
  -- Check if this is the first user
  SELECT count(*) INTO v_user_count FROM auth.users;
  v_is_first := v_user_count = 0;

  INSERT INTO public.profiles (id, email, full_name, is_admin)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    v_is_first
  )
  ON CONFLICT (id) DO UPDATE
  SET full_name = COALESCE(NEW.raw_user_meta_data ->> 'full_name', profiles.full_name),
      is_admin = CASE WHEN v_is_first THEN true ELSE profiles.is_admin END;

  INSERT INTO public.subscriptions (user_id, status)
  VALUES (NEW.id, 'free')
  ON CONFLICT (user_id) DO NOTHING;

  -- If first user, set admin role in app_metadata so is_admin() works
  IF v_is_first THEN
    UPDATE auth.users
    SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

-- Trigger already exists, no need to recreate
