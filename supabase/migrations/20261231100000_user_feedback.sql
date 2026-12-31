-- Private feedback and transactional support-email outbox. No existing tables/policies changed.
begin;
create table if not exists public.user_feedback (
 id uuid primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('feature','error')),
 title text not null check(length(title) between 3 and 120 and title !~ '[\r\n]'),
 description text not null check(length(description) between 10 and 4000),
 affected_page text check(length(affected_page)<=120),
 screenshot text check(screenshot is null or (kind='error' and length(screenshot)<=1200000 and screenshot ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$')),
 status text not null default 'pending' check(status in ('pending','in_progress','completed','declined')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists user_feedback_user_time_idx on public.user_feedback(user_id,created_at desc);
create index if not exists user_feedback_time_idx on public.user_feedback(created_at desc,id);
create table if not exists public.feedback_email_outbox (
 id uuid primary key default gen_random_uuid(),
 feedback_id uuid not null references public.user_feedback(id) on delete cascade,
 action_id uuid not null,
 audience text not null check(audience in ('owner','user')),
 kind text not null check(kind in ('notice','confirmation','update')),
 message text not null check(length(message)<=6000),
 status text not null default 'pending' check(status in ('pending','sending','accepted','failed','unknown','skipped')),
 attempts integer not null default 0,
 retry_at timestamptz not null default now(),
 claimed_at timestamptz,
 created_at timestamptz not null default now(),
 provider_id text,
 last_error text,
 unique(feedback_id,action_id,audience)
);
create index if not exists feedback_outbox_queue_idx on public.feedback_email_outbox(status,retry_at);
alter table public.user_feedback enable row level security;
alter table public.feedback_email_outbox enable row level security;
revoke all on public.user_feedback,public.feedback_email_outbox from public,anon,authenticated;
grant select,update on public.feedback_email_outbox to service_role;

create or replace function public.submit_user_feedback(p_id uuid,p_kind text,p_title text,p_description text,p_page text,p_screenshot text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare uid uuid:=auth.uid(); clean_title text:=trim(p_title);
begin
 if uid is null then raise exception 'Please sign in' using errcode='42501';end if;
 if p_id is null then raise exception 'Invalid request reference';end if;
 perform pg_advisory_xact_lock(hashtextextended('coleinvoice-feedback:'||uid::text,0));
 if exists(select 1 from public.user_feedback where id=p_id and user_id=uid) then return p_id;end if;
 if (select count(*) from public.user_feedback where user_id=uid and created_at>now()-interval '1 hour')>=5
 or (select count(*) from public.user_feedback where user_id=uid and created_at>now()-interval '1 day')>=20 then
   raise exception 'Too many submissions. Please try again later.';
 end if;
 insert into public.user_feedback(id,user_id,kind,title,description,affected_page,screenshot)
 values(p_id,uid,p_kind,clean_title,trim(p_description),case when p_kind='error' then nullif(trim(p_page),'') end,p_screenshot);
 insert into public.feedback_email_outbox(feedback_id,action_id,audience,kind,message) values
 (p_id,p_id,'owner','notice','New '||case when p_kind='error' then 'error report' else 'feature request' end||' is ready for review. Sign in to the admin dashboard to see the details.'),
 (p_id,p_id,'user','confirmation','We received your '||case when p_kind='error' then 'error report' else 'feature request' end||'. Thank you for helping improve ColeInvoice. We will email you when there is an update.');
 return p_id;
end $$;
revoke all on function public.submit_user_feedback(uuid,text,text,text,text,text) from public,anon;
grant execute on function public.submit_user_feedback(uuid,text,text,text,text,text) to authenticated;

create or replace function public.admin_feedback_list(p_kind text default '',p_status text default '',p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare result jsonb;
begin
 if not coalesce(public.is_admin(),false) or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
 select jsonb_build_object('total',(select count(*) from public.user_feedback f where (p_kind='' or f.kind=p_kind) and (p_status='' or f.status=p_status)),
 'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id) from (
 select f.id,f.kind,f.title,f.status,f.created_at,f.updated_at,u.email::text as email,p.full_name
 from public.user_feedback f join auth.users u on u.id=f.user_id left join public.profiles p on p.id=f.user_id
 where (p_kind='' or f.kind=p_kind) and (p_status='' or f.status=p_status)
 order by f.created_at desc,f.id limit 25 offset greatest(0,coalesce(p_offset,0))
 ) x),'[]'::jsonb)) into result;
 return result;
end $$;
revoke all on function public.admin_feedback_list(text,text,integer) from public,anon;
grant execute on function public.admin_feedback_list(text,text,integer) to authenticated;

create or replace function public.admin_feedback_detail(p_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare result jsonb;
begin
 if not coalesce(public.is_admin(),false) or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
 select (to_jsonb(f)-'user_id')||jsonb_build_object('email',u.email,'full_name',p.full_name,'emails',coalesce((
 select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
 select audience,kind,message,status,created_at,last_error from public.feedback_email_outbox where feedback_id=f.id order by created_at desc limit 100) x),'[]'::jsonb))
 into result from public.user_feedback f join auth.users u on u.id=f.user_id left join public.profiles p on p.id=f.user_id where f.id=p_id;
 return result;
end $$;
revoke all on function public.admin_feedback_detail(uuid) from public,anon;
grant execute on function public.admin_feedback_detail(uuid) to authenticated;

create or replace function public.admin_update_feedback(p_id uuid,p_action_id uuid,p_status text,p_reply text default '')
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare previous text; clean_reply text:=trim(coalesce(p_reply,'')); label text;
begin
 if not coalesce(public.is_admin(),false) or not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator only' using errcode='42501';end if;
 if p_status is null or p_status not in ('pending','in_progress','completed','declined') or length(clean_reply)>4000 or p_action_id is null then raise exception 'Invalid update';end if;
 select status into previous from public.user_feedback where id=p_id for update;
 if not found then raise exception 'Feedback not found';end if;
 if exists(select 1 from public.feedback_email_outbox where feedback_id=p_id and action_id=p_action_id and audience='user') then return;end if;
 if previous=p_status and clean_reply='' then return;end if;
 label:=case p_status when 'pending' then 'Pending' when 'in_progress' then 'In Progress' when 'completed' then 'Completed' else 'Declined' end;
 update public.user_feedback set status=p_status,updated_at=now() where id=p_id;
 insert into public.feedback_email_outbox(feedback_id,action_id,audience,kind,message)
 values(p_id,p_action_id,'user','update','Status: '||label||case when clean_reply<>'' then E'\n\n'||clean_reply else '' end);
end $$;
revoke all on function public.admin_update_feedback(uuid,uuid,text,text) from public,anon;
grant execute on function public.admin_update_feedback(uuid,uuid,text,text) to authenticated;

-- Only the server worker can claim delivery jobs. No marketing preference is changed.
create or replace function public.claim_feedback_emails(p_limit integer default 10)
returns table(id uuid,feedback_id uuid,audience text,kind text,title text,message text,email text,attempts integer)
language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.feedback_email_outbox q set status='unknown',last_error='Worker interrupted; check Resend logs' where q.status='sending' and q.claimed_at<now()-interval '10 minutes';
 return query with picked as(
 select q.id from public.feedback_email_outbox q where q.status='pending' and q.retry_at<=now()
 order by q.created_at,q.id limit least(10,greatest(1,coalesce(p_limit,10))) for update skip locked
 ), claimed as(
 update public.feedback_email_outbox q set status='sending',attempts=q.attempts+1,claimed_at=now()
 from picked p where q.id=p.id returning q.*
 )
 select q.id,q.feedback_id,q.audience,q.kind,f.title,q.message,
 case when q.audience='user' and u.email_confirmed_at is not null and not exists(
 select 1 from public.email_campaign_recipients r where r.user_id=u.id and r.status in ('bounced','complained')
 ) then u.email::text else null end,q.attempts
 from claimed q join public.user_feedback f on f.id=q.feedback_id join auth.users u on u.id=f.user_id;
end $$;
revoke all on function public.claim_feedback_emails(integer) from public,anon,authenticated;
grant execute on function public.claim_feedback_emails(integer) to service_role;
commit;
