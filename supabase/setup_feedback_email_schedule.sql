-- Run only AFTER deploying support-email and its successful dry run.
-- Reuses the already configured campaign worker URL/secret in Vault.
-- Does not alter the existing reminders or campaign jobs.
begin;
do $$
begin
 if not exists(select 1 from vault.secrets where name='coleinvoice_campaign_url') or not exists(select 1 from vault.secrets where name='coleinvoice_campaign_webhook') then
   raise exception 'Existing campaign Vault configuration is missing. Set it up first.';
 end if;
end $$;
select cron.schedule('coleinvoice-feedback-emails','*/5 * * * *',$job$
 select net.http_post(
 url := (select decrypted_secret from vault.decrypted_secrets where name='coleinvoice_campaign_url')||'/functions/v1/support-email',
 headers := jsonb_build_object('Content-Type','application/json','x-campaign-secret',(select decrypted_secret from vault.decrypted_secrets where name='coleinvoice_campaign_webhook')),
 body := '{"mode":"run"}'::jsonb,
 timeout_milliseconds := 120000
 );
$job$);
commit;
