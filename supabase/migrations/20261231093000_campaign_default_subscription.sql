-- ColeInvoice settings cleanup: default campaign subscription on.
-- Requires the previously deployed growth migration.
-- No email is sent by this migration. Previously stored false preferences,
-- including unsubscribe, bounce and complaint suppressions, remain false.
begin;

alter table public.campaign_email_preferences
  alter column subscribed set default true;

create or replace function public.new_campaign_email_preference()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  insert into public.campaign_email_preferences(user_id,subscribed)
    values(new.id,true) on conflict(user_id) do nothing;
  return new;
end $$;
revoke all on function public.new_campaign_email_preference() from public,anon,authenticated;

-- Preserve the existing preference record, regardless of its value.
insert into public.campaign_email_preferences(user_id,subscribed)
  select id,true from auth.users
  on conflict(user_id) do nothing;

-- Existing clients no longer have an account settings toggle.
-- Unsubscribe remains available only from the email's tokenized link or
-- provider's one-click unsubscribe; existing bounce/complaint handling remains.
revoke execute on function public.set_campaign_email_preference(boolean) from public,anon,authenticated;

commit;
