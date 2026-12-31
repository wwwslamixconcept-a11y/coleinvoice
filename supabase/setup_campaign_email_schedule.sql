-- Run AFTER the growth migration and campaign-email Edge Function dry run.
-- Fill placeholders ONLY in Supabase SQL Editor. Never commit your secret.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
DO $setup$
declare
 project_url text := 'https://REPLACE_PROJECT_REF.supabase.co';
 webhook_secret text := 'REPLACE_WITH_NEW_64_CHARACTER_HEX_SECRET';
 existing_id uuid;
begin
 if project_url !~ '^https://[a-z0-9]+\.supabase\.co$' then raise exception 'Replace with your Supabase project URL';end if;
 if webhook_secret !~ '^[0-9a-f]{64}$' then raise exception 'Enter your generated campaign secret (64 lowercase hex characters)';end if;
 select id into existing_id from vault.secrets where name='coleinvoice_campaign_url';
 if existing_id is null then perform vault.create_secret(project_url,'coleinvoice_campaign_url');else perform vault.update_secret(existing_id,project_url);end if;
 select id into existing_id from vault.secrets where name='coleinvoice_campaign_webhook';
 if existing_id is null then perform vault.create_secret(webhook_secret,'coleinvoice_campaign_webhook');else perform vault.update_secret(existing_id,webhook_secret);end if;
end $setup$;
select cron.schedule('coleinvoice-email-campaigns','*/5 * * * *',$job$
 select net.http_post(
 url := (select decrypted_secret from vault.decrypted_secrets where name='coleinvoice_campaign_url')||'/functions/v1/campaign-email',
 headers := jsonb_build_object('Content-Type','application/json','x-campaign-secret',(select decrypted_secret from vault.decrypted_secrets where name='coleinvoice_campaign_webhook')),
 body := '{"mode":"run"}'::jsonb,
 timeout_milliseconds := 120000
 );
$job$);
commit;
-- Pause only this campaign worker: SELECT cron.unschedule('coleinvoice-email-campaigns');
