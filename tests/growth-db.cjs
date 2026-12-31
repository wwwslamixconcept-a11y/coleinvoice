// Optional local integration tests: run with PGLITE_MODULE pointing to @electric-sql/pglite,
// or install it in a temporary directory outside this app. No live Supabase/data are accessed.
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite')
const assert=require('node:assert/strict'),fs=require('node:fs')
const id={admin:'00000000-0000-4000-8000-000000000001',a:'00000000-0000-4000-8000-000000000002',b:'00000000-0000-4000-8000-000000000003',c:'00000000-0000-4000-8000-000000000004',d:'00000000-0000-4000-8000-000000000005'}
const camp='00000000-0000-4000-8000-000000000011',future='00000000-0000-4000-8000-000000000012'
;(async()=>{
 const db=new PGlite();await db.waitReady
 await db.exec(`
 create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth; grant usage on schema auth to authenticated,anon,service_role;
 create table auth.users(id uuid primary key,email varchar,email_confirmed_at timestamptz,created_at timestamptz default now(),raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function public.is_admin() returns boolean language sql stable as $$select current_setting('request.jwt.claim.role',true)='admin'$$;
 create table public.profiles(id uuid primary key references auth.users,full_name text,is_admin boolean default false);
 create table public.subscriptions(user_id uuid,status text,expires_at timestamptz,plan_type text default 'monthly');
 create table public.documents(id uuid primary key default gen_random_uuid(),user_id uuid,type text,template_id text);
 insert into auth.users(id,email,email_confirmed_at) values('${id.admin}','admin@example.com',now()),('${id.a}','a@example.com',now()),('${id.b}','b@example.com',now());
 insert into public.profiles values('${id.admin}','Admin',true),('${id.a}','Alice',false),('${id.b}','Bob',false);
 insert into public.documents(user_id,type,template_id) values('${id.a}','invoice','classic'),('${id.b}','receipt','classic');
 insert into public.subscriptions(user_id,status,expires_at) values('${id.a}','active',now()+interval '3 days');
 `)
 const sql=fs.readFileSync('supabase/migrations/20261231010000_growth_features.sql','utf8')
 await db.exec(sql);await db.exec(sql) // idempotent migration
 let checks=0
 const check=(x,y)=>{assert.deepEqual(x,y);checks++}
 const denied=async(p)=>{await assert.rejects(p);checks++}
 const rows=async(sql,params=[]) => (await db.query(sql,params)).rows
 const value=async(sql,params=[])=>Object.values((await rows(sql,params))[0])[0]
 async function role(who,admin=false){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[who||'',admin?'admin':'']); await db.exec('set role authenticated')}
 async function service(){await db.exec('reset role; set role service_role')}
 await role(id.a)
 check(await value('select public.get_campaign_email_preference()'),false)
 await db.query('select public.set_campaign_email_preference(true)')
 check(await value('select public.get_campaign_email_preference()'),true)
 await denied(rows('select public.admin_campaign_overview()'))
 await denied(rows("select public.get_platform_activity('',0)"))
 await denied(rows('select * from public.claim_campaign_batch(10)'))
 await denied(rows('select * from public.campaign_email_preferences'))
 await db.query("insert into public.user_saved_signatures(user_id,image_data) values($1,'data:image/png;base64,AAAA')",[id.a])
 check(await value('select count(*)::int from public.user_saved_signatures'),1)
 await db.query("select public.log_platform_activity('ios','active')")
 await db.query("select public.log_platform_activity('ios','pdf_export')")
 await denied(rows("select public.log_platform_activity('invalid','active')"))
 await role(id.b)
 check(await value('select count(*)::int from public.user_saved_signatures'),0)
 await denied(rows("insert into public.user_saved_signatures(user_id,image_data) values($1,'data:image/png;base64,AAAA')",[id.admin]))
 await db.query("select public.log_platform_activity('android','active')")
 await db.exec('reset role')
 await db.query("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,'c@example.com',now(),'{\"campaign_email_opt_in\":true}'),($2,'d@example.com',null,'{\"campaign_email_opt_in\":true}')",[id.c,id.d])
 await role(id.admin,true)
 check(await value('select count(*)::int from public.user_saved_signatures'),0)
 const activity=await value("select public.get_platform_activity('',0)")
 check(activity.registered,5);check(activity.today,2);check(activity.pdf30,1);check(activity.documents.invoice,1);check(activity.documents.receipt,1);check(activity.premium,1);check(activity.members.length,5);check(activity.daily.length,7)
 const overview=await value('select public.admin_campaign_overview()')
 check(overview.eligible,2)
 check(await value("select public.admin_queue_campaign($1,'Hello','Test message',null,now())",[camp]),2)
 check(await value("select public.admin_queue_campaign($1,'Hello','Test message',null,now())",[camp]),2)
 check(await value("select public.admin_queue_campaign($1,'Later','Test message',null,now()+interval '1 day')",[future]),2)
 await service()
 const claimed=await rows('select * from public.claim_campaign_batch(10)')
 check(claimed.length,2);check(claimed.every(r=>r.campaign_id===camp),true)
 check((await rows('select * from public.claim_campaign_batch(10)')).length,0)
 const contact=(await rows('select * from public.campaign_recipient_address($1,$2)',[camp,id.a]))[0]
 check(contact.email,'a@example.com')
 await db.exec('reset role;set role anon')
 await db.query('select public.unsubscribe_campaign_email($1)',[contact.unsubscribe_token])
 await service()
 check((await rows('select * from public.campaign_recipient_address($1,$2)',[camp,id.a])).length,0)
 await db.query("update public.email_campaign_recipients set status='accepted',provider_id='provider-c' where campaign_id=$1 and user_id=$2",[camp,id.c])
 await db.query("select public.apply_campaign_delivery_event('provider-c','delivered')")
 check(await value("select status from public.email_campaign_recipients where provider_id='provider-c'"),'delivered')
 await db.query("select public.apply_campaign_delivery_event('provider-c','bounced')")
 check(await value("select status from public.email_campaign_recipients where provider_id='provider-c'"),'bounced')
 await role(id.c)
 check(await value('select public.get_campaign_email_preference()'),false)
 await role(id.admin,true)
 await db.query('select public.admin_cancel_campaign($1)',[future])
 const final=await value('select public.admin_campaign_overview()')
 check(final.eligible,0)
 check(final.campaigns.find(c=>c.id===future).skipped,2)
 await service()
 check((await rows('select * from public.claim_campaign_batch(10)')).length,0)
 console.log(`${checks} local PostgreSQL growth-feature assertions passed (migration executed twice)`)
 await db.close()
})().catch(e=>{console.error(e.message,e.detail||'',e.where||'');process.exit(1)})
