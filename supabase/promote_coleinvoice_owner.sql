-- ColeInvoice owner administrator setup
-- Run this ONLY after slamixconcept@gmail.com has registered in Supabase Auth.
-- This promotes only the exact owner email; it does not promote the first user.
-- After running successfully, sign out of ColeInvoice and sign back in so the JWT refreshes.

begin;

do $$
declare
  owner_id uuid;
begin
  select id into owner_id
  from auth.users
  where lower(email) = lower('slamixconcept@gmail.com')
  limit 1;

  if owner_id is null then
    raise exception 'No Supabase Auth user found for slamixconcept@gmail.com. Create the owner account first, then run this script again.';
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('role', 'admin')
  where id = owner_id;

  insert into public.profiles (id, email, full_name, is_admin)
  select id, coalesce(email, ''), coalesce(raw_user_meta_data ->> 'full_name', ''), true
  from auth.users
  where id = owner_id
  on conflict (id) do update set is_admin = true;
end;
$$;

commit;
