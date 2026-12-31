-- ColeInvoice Growth Features: additive, idempotent, no changes to invoices,
-- subscriptions, authentication roles, pricing or owner reminder jobs.
begin;

create table if not exists public.user_saved_signatures (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  image_data text not null check (length(image_data) <= 4000000 and image_data ~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$'),
  updated_at timestamptz not null default now()
);
alter table public.user_saved_signatures enable row level security;
revoke all on public.user_saved_signatures from public, anon, authenticated;
grant select,insert,update,delete on public.user_saved_signatures to authenticated;
drop policy if exists saved_signature_own on public.user_saved_signatures;
create policy saved_signature_own on public.user_saved_signatures for all to authenticated
using (user_id=auth.uid()) with check (user_id=auth.uid());

-- Aggregate daily activity only: no URLs, IPs, raw user agents or invoice contents.
create table if not exists public.platform_activity_day (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  device text not null check(device in ('ios','android','desktop','other')),
  last_seen timestamptz not null default now(),
  pdf_exports integer not null default 0 check(pdf_exports between 0 and 10000),
  primary key(user_id,day,device)
);
create index if not exists platform_activity_day_date_idx on public.platform_activity_day(day);
alter table public.platform_activity_day enable row level security;
revoke all on public.platform_activity_day from public,anon,authenticated;

create or replace function public.log_platform_activity(p_device text,p_event text default 'active')
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_device not in ('ios','android','desktop','other') or p_device is null or p_event not in ('active','pdf_export') or p_event is null then raise exception 'Unsupported activity';end if;
  insert into public.platform_activity_day(user_id,day,device,pdf_exports,last_seen)
  values(auth.uid(),(now() at time zone 'UTC')::date,p_device,case when p_event='pdf_export' then 1 else 0 end,now())
  on conflict(user_id,day,device) do update
  set last_seen=now(),pdf_exports=least(10000,platform_activity_day.pdf_exports+excluded.pdf_exports)
  where excluded.pdf_exports>0 or platform_activity_day.last_seen<now()-interval '4 minutes';
end $$;
revoke all on function public.log_platform_activity(text,text) from public,anon;
grant execute on function public.log_platform_activity(text,text) to authenticated;

create or replace function public.get_platform_activity(p_search text default '',p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare d date:=(now() at time zone 'UTC')::date; result jsonb;
begin
  if not public.is_admin() or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
  with last_seen as (select user_id,max(last_seen) last_active from public.platform_activity_day group by user_id),
  active as (select * from public.platform_activity_day where day>=d-29),
  members as (
    select u.id,u.email,coalesce(p.full_name,'') as full_name,u.created_at,l.last_active,
      exists(select 1 from public.subscriptions s where s.user_id=u.id and s.status='active' and s.plan_type in ('monthly','yearly') and (s.expires_at is null or s.expires_at>now())) premium
    from auth.users u left join public.profiles p on p.id=u.id left join last_seen l on l.user_id=u.id
  ),
  filtered as (
    select * from members where position(lower(left(coalesce(p_search,''),200)) in lower(coalesce(email,'')||' '||full_name))>0
  )
  select jsonb_build_object(
    'registered',(select count(*) from members),
    'new30',(select count(*) from members where created_at>=((d-29)::timestamp at time zone 'UTC')),
    'premium',(select count(*) from members where premium),
    'today',(select count(distinct user_id) from active where day=d),
    'week',(select count(distinct user_id) from active where day>=d-6),
    'month',(select count(distinct user_id) from active),
    'returning',(select count(*) from (select user_id from active group by user_id having count(distinct day)>1) r),
    'inactive',(select count(*) from members where created_at<((d-29)::timestamp at time zone 'UTC') and (last_active is null or last_active<((d-29)::timestamp at time zone 'UTC'))),
    'pdf30',(select coalesce(sum(pdf_exports),0) from active),
    'documents',(select coalesce(jsonb_object_agg(type,n),'{}'::jsonb) from (select type,count(*) n from public.documents group by type) a),
    'templates',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (select coalesce(template_id,'classic') template_id,count(*) n from public.documents where type='invoice' group by 1 order by 2 desc limit 10) t),
    'devices',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (select device,count(distinct user_id) n from active group by device order by n desc) t),
    'daily',(select jsonb_agg(jsonb_build_object('day',t.activity_date,'users',t.n) order by t.activity_date) from
      (select (d-g)::date as activity_date,(select count(distinct a.user_id) from active a where a.day=d-g) as n from generate_series(0,6) g) t),
    'total_matching',(select count(*) from filtered),
    'members',(select coalesce(jsonb_agg(to_jsonb(m) order by m.last_active desc nulls last,m.id),'[]'::jsonb) from
      (select * from filtered order by last_active desc nulls last,id limit 50 offset greatest(coalesce(p_offset,0),0)) m)
  ) into result;
  return result;
end $$;
revoke all on function public.get_platform_activity(text,integer) from public,anon;
grant execute on function public.get_platform_activity(text,integer) to authenticated;

-- Opt-in mailing list. Private unsubscribe tokens cannot be read from the browser.
create table if not exists public.campaign_email_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  subscribed boolean not null default false,
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
alter table public.campaign_email_preferences enable row level security;
revoke all on public.campaign_email_preferences from public,anon,authenticated;
grant select,update on public.campaign_email_preferences to service_role;

create or replace function public.new_campaign_email_preference()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if new.raw_user_meta_data->>'campaign_email_opt_in'='true' then
   insert into public.campaign_email_preferences(user_id,subscribed) values(new.id,true) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function public.new_campaign_email_preference() from public,anon,authenticated;
drop trigger if exists coleinvoice_campaign_email_optin on auth.users;
create trigger coleinvoice_campaign_email_optin after insert on auth.users for each row execute function public.new_campaign_email_preference();

create or replace function public.get_campaign_email_preference()
returns boolean language sql security definer stable set search_path=pg_catalog,public as $$
 select coalesce((select subscribed from public.campaign_email_preferences where user_id=auth.uid()),false)
$$;
revoke all on function public.get_campaign_email_preference() from public,anon;
grant execute on function public.get_campaign_email_preference() to authenticated;

create or replace function public.set_campaign_email_preference(p_enabled boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if auth.uid() is null or p_enabled is null then raise exception 'Authentication required' using errcode='42501';end if;
 insert into public.campaign_email_preferences(user_id,subscribed) values(auth.uid(),p_enabled)
 on conflict(user_id) do update set subscribed=excluded.subscribed,updated_at=now();
 return p_enabled;
end $$;
revoke all on function public.set_campaign_email_preference(boolean) from public,anon;
grant execute on function public.set_campaign_email_preference(boolean) to authenticated;

create or replace function public.unsubscribe_campaign_email(p_token uuid)
returns void language sql security definer set search_path=pg_catalog,public as $$
 update public.campaign_email_preferences set subscribed=false,updated_at=now() where unsubscribe_token=p_token
$$;
revoke all on function public.unsubscribe_campaign_email(uuid) from public;
grant execute on function public.unsubscribe_campaign_email(uuid) to anon,authenticated,service_role;

create table if not exists public.email_campaigns (
 id uuid primary key default gen_random_uuid(),
 created_by uuid references auth.users(id) on delete set null,
 subject text not null check(length(subject) between 1 and 150 and subject !~ '[\r\n]'),
 message text not null check(length(message) between 1 and 10000),
 image_url text check(image_url is null or (length(image_url)<=1500 and image_url ~ '^https://[^[:space:]]+$')),
 send_at timestamptz not null,
 created_at timestamptz not null default now(),
 cancelled_at timestamptz
);
create table if not exists public.email_campaign_recipients(
 campaign_id uuid not null references public.email_campaigns(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','sending','accepted','delivered','failed','bounced','complained','skipped','unknown')),
 attempts integer not null default 0,
 claimed_at timestamptz,
 retry_at timestamptz not null default now(),
 provider_id text unique,
 last_error text,
 updated_at timestamptz not null default now(),
 primary key(campaign_id,user_id)
);
create index if not exists email_campaign_queue_idx on public.email_campaign_recipients(status,retry_at);
alter table public.email_campaigns enable row level security;
alter table public.email_campaign_recipients enable row level security;
revoke all on public.email_campaigns,public.email_campaign_recipients from public,anon,authenticated;
grant select,update on public.email_campaign_recipients to service_role;
grant select on public.email_campaigns to service_role;

create or replace function public.admin_campaign_overview()
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare result jsonb;
begin
 if not public.is_admin() or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
 select jsonb_build_object(
 'eligible',(select count(*) from public.campaign_email_preferences p join auth.users u on u.id=p.user_id where p.subscribed and u.email is not null and u.email_confirmed_at is not null),
 'campaigns',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from (
 select c.id,c.subject,c.message,c.image_url,c.send_at,c.created_at,c.cancelled_at,
 count(r.user_id) total,
 count(*) filter(where r.status in ('pending','sending')) pending,
 count(*) filter(where r.status='accepted') accepted,
 count(*) filter(where r.status='delivered') delivered,
 count(*) filter(where r.status in ('failed','bounced','complained')) failed,
 count(*) filter(where r.status='skipped') skipped,
 count(*) filter(where r.status='unknown') unknown
 from public.email_campaigns c left join public.email_campaign_recipients r on r.campaign_id=c.id
 group by c.id order by c.created_at desc limit 100) x)
 ) into result;
 return result;
end $$;
revoke all on function public.admin_campaign_overview() from public,anon;
grant execute on function public.admin_campaign_overview() to authenticated;

create or replace function public.admin_queue_campaign(p_id uuid,p_subject text,p_message text,p_image_url text,p_send_at timestamptz)
returns integer language plpgsql security definer set search_path=pg_catalog,public as $$
declare n integer;
begin
 if not public.is_admin() or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
 if p_id is null or p_send_at is null or p_send_at>now()+interval '1 year' then raise exception 'Provide a valid campaign schedule';end if;
 if exists(select 1 from public.email_campaigns where id=p_id) then
   return (select count(*)::integer from public.email_campaign_recipients where campaign_id=p_id);
 end if;
 insert into public.email_campaigns(id,created_by,subject,message,image_url,send_at)
 values(p_id,auth.uid(),trim(p_subject),trim(p_message),nullif(trim(p_image_url),''),greatest(p_send_at,now()));
 insert into public.email_campaign_recipients(campaign_id,user_id)
 select p_id,p.user_id from public.campaign_email_preferences p join auth.users u on u.id=p.user_id
 where p.subscribed and u.email is not null and u.email_confirmed_at is not null;
 get diagnostics n=row_count;
 if n=0 then raise exception 'No opted-in registered recipients';end if;
 return n;
end $$;
revoke all on function public.admin_queue_campaign(uuid,text,text,text,timestamptz) from public,anon;
grant execute on function public.admin_queue_campaign(uuid,text,text,text,timestamptz) to authenticated;

create or replace function public.admin_cancel_campaign(p_id uuid)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if not public.is_admin() or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
 update public.email_campaigns set cancelled_at=coalesce(cancelled_at,now()) where id=p_id;
 update public.email_campaign_recipients set status='skipped',updated_at=now() where campaign_id=p_id and status='pending';
end $$;
revoke all on function public.admin_cancel_campaign(uuid) from public,anon;
grant execute on function public.admin_cancel_campaign(uuid) to authenticated;

-- Claim small batches, preventing concurrent workers from sending the same campaign twice.
-- Unknown outcomes are never automatically resent; explicit rate limits may be retried.
create or replace function public.claim_campaign_batch(p_limit integer default 10)
returns table(campaign_id uuid,user_id uuid,subject text,message text,image_url text,attempts integer)
language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.email_campaign_recipients r set status='unknown',last_error='Worker interrupted; review provider logs before resending',updated_at=now()
 where r.status='sending' and r.claimed_at<now()-interval '10 minutes';
 update public.email_campaign_recipients r set status='skipped',updated_at=now()
 where r.status='pending' and (exists(select 1 from public.email_campaigns c where c.id=r.campaign_id and c.cancelled_at is not null)
 or not exists(select 1 from public.campaign_email_preferences p join auth.users u on u.id=p.user_id where p.user_id=r.user_id and p.subscribed and u.email is not null and u.email_confirmed_at is not null));
 return query with picked as(
   select r.campaign_id,r.user_id from public.email_campaign_recipients r join public.email_campaigns c on c.id=r.campaign_id
   where r.status='pending' and r.retry_at<=now() and c.send_at<=now() and c.cancelled_at is null
   order by c.send_at,r.user_id limit least(10,greatest(1,coalesce(p_limit,10))) for update of r skip locked
 ), claimed as(
   update public.email_campaign_recipients r set status='sending',attempts=r.attempts+1,claimed_at=now(),updated_at=now()
   from picked p where r.campaign_id=p.campaign_id and r.user_id=p.user_id returning r.*
 )
 select r.campaign_id,r.user_id,c.subject,c.message,c.image_url,r.attempts from claimed r join public.email_campaigns c on c.id=r.campaign_id;
end $$;
revoke all on function public.claim_campaign_batch(integer) from public,anon,authenticated;
grant execute on function public.claim_campaign_batch(integer) to service_role;

-- Recheck consent immediately before every outgoing email.
create or replace function public.campaign_recipient_address(p_campaign_id uuid,p_user_id uuid)
returns table(email text,unsubscribe_token uuid)
language sql security definer stable set search_path=pg_catalog,public as $$
 select u.email::text,p.unsubscribe_token
 from auth.users u join public.campaign_email_preferences p on p.user_id=u.id
 join public.email_campaign_recipients r on r.user_id=u.id
 join public.email_campaigns c on c.id=r.campaign_id
 where r.campaign_id=p_campaign_id and r.user_id=p_user_id and r.status='sending'
 and p.subscribed and u.email is not null and u.email_confirmed_at is not null and c.cancelled_at is null
$$;
revoke all on function public.campaign_recipient_address(uuid,uuid) from public,anon,authenticated;
grant execute on function public.campaign_recipient_address(uuid,uuid) to service_role;

-- Authenticated provider events update campaign delivery status; bounce/complaint suppresses future campaigns.
create or replace function public.apply_campaign_delivery_event(p_provider_id text,p_status text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare uid uuid;
begin
 if p_status not in ('delivered','bounced','complained','failed') then return;end if;
 update public.email_campaign_recipients set status=p_status,updated_at=now()
 where provider_id=p_provider_id and status in ('accepted','delivered','failed','bounced','complained')
 and (status not in ('bounced','complained') or p_status='complained')
 and (status<>'delivered' or p_status in ('bounced','complained'))
 returning user_id into uid;
 if uid is not null and p_status in ('bounced','complained') then
  update public.campaign_email_preferences set subscribed=false,updated_at=now() where user_id=uid;
 end if;
end $$;
revoke all on function public.apply_campaign_delivery_event(text,text) from public,anon,authenticated;
grant execute on function public.apply_campaign_delivery_event(text,text) to service_role;
commit;
