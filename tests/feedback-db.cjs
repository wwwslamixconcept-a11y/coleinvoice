// Local PostgreSQL fixture. PGLITE_MODULE points to an installed @electric-sql/pglite.
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite')
const assert=require('node:assert/strict'),fs=require('node:fs')
const uuid=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0')
const [admin,a,b,c]=[1,2,3,4].map(uuid)
;(async()=>{
 const db=new PGlite();await db.waitReady
 await db.exec(`
 create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;grant usage on schema auth to authenticated,anon,service_role;
 create table auth.users(id uuid primary key,email varchar,email_confirmed_at timestamptz,created_at timestamptz default now(),raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function public.is_admin() returns boolean language sql stable as $$select current_setting('request.jwt.claim.role',true)='admin'$$;
 create table public.profiles(id uuid primary key references auth.users on delete cascade,full_name text,is_admin boolean default false);
 create table public.subscriptions(user_id uuid,status text,expires_at timestamptz,plan_type text default 'monthly');
 create table public.documents(id uuid primary key default gen_random_uuid(),user_id uuid,type text,template_id text);
 insert into auth.users(id,email,email_confirmed_at) values('${admin}','admin@example.com',now()),('${a}','a@example.com',now()),('${b}','b@example.com',now()),('${c}','c@example.com',null);
 insert into public.profiles values('${admin}','Admin',true),('${a}','Alice',false),('${b}','Bob',false),('${c}','C',false);
 `)
 await db.exec(fs.readFileSync('supabase/migrations/20261231010000_growth_features.sql','utf8'))
 const sql=fs.readFileSync('supabase/migrations/20261231100000_user_feedback.sql','utf8')
 await db.exec(sql);await db.exec(sql)
 let checks=0
 const eq=(a,b)=>{assert.deepEqual(a,b);checks++}
 const deny=async promise=>{await assert.rejects(promise);checks++}
 const rows=async(s,p=[]) => (await db.query(s,p)).rows
 const val=async(s,p=[])=>Object.values((await rows(s,p))[0])[0]
 async function role(id,admin=false,role='authenticated'){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[id||'',admin?'admin':'']);await db.exec('set role '+role)}
 const submit=(id,kind='feature',shot=null)=>val('select public.submit_user_feedback($1,$2,$3,$4,$5,$6)',[id,kind,'Test feedback','A sufficiently long description.','Invoice editor',shot])
 const list=(kind='',status='')=>val('select public.admin_feedback_list($1,$2,0)',[kind,status])
 const detail=id=>val('select public.admin_feedback_detail($1)',[id])
 const update=(id,action,status,reply)=>val('select public.admin_update_feedback($1,$2,$3,$4)',[id,action,status,reply])
 await role('',false,'anon');await deny(submit(uuid(11)))
 await role(a);eq(await submit(uuid(11)),uuid(11));eq(await submit(uuid(11)),uuid(11))
 await deny(list());await deny(detail(uuid(11)));await deny(update(uuid(11),uuid(31),'completed','Fake reply'))
 await deny(rows('select * from public.user_feedback'));await deny(rows('select * from public.feedback_email_outbox'));await deny(rows('select * from public.claim_feedback_emails(10)'))
 await deny(submit(uuid(12),'feature','data:image/jpeg;base64,/9j/AAAA'))
 await deny(submit(uuid(12),'error','data:image/svg+xml;base64,AAAA'))
 eq(await submit(uuid(12),'error','data:image/jpeg;base64,/9j/AAAA'),uuid(12))
 await role(b);await deny(detail(uuid(12)));await deny(submit(uuid(11)))
 eq(await submit(uuid(13),'error'),uuid(13))
 await role(c);eq(await submit(uuid(14)),uuid(14))
 await role(a,true);await deny(list())
 await role(admin,false);await deny(list())
 await role(admin,true);eq((await list()).total,4);eq((await list('error')).total,2);eq((await list()).items.some(i=>'screenshot' in i),false)
 eq((await detail(uuid(12))).screenshot,'data:image/jpeg;base64,/9j/AAAA')
 eq((await detail(uuid(11))).emails.length,2);eq((await detail(uuid(11))).email,'a@example.com')
 await update(uuid(11),uuid(31),'in_progress','Working on your request.')
 await update(uuid(11),uuid(31),'in_progress','Working on your request.')
 eq((await detail(uuid(11))).emails.length,3)
 await update(uuid(11),uuid(32),'in_progress','')
 eq((await detail(uuid(11))).emails.length,3)
 eq((await list('','in_progress')).total,1)
 await role('',false,'service_role')
 const jobs=await rows('select * from public.claim_feedback_emails(10)')
 eq(jobs.length,9);eq(jobs.filter(j=>j.audience==='owner').length,4)
 eq(jobs.filter(j=>j.feedback_id===uuid(11)&&j.audience==='user').every(j=>j.email==='a@example.com'),true)
 eq(jobs.find(j=>j.feedback_id===uuid(14)&&j.audience==='user').email,null)
 eq((await rows('select * from public.claim_feedback_emails(10)')).length,0)
 // A previous bounce must block support email; an ordinary unsubscribe does not.
 await db.exec('reset role')
 await db.query("insert into public.email_campaigns(id,subject,message,send_at) values($1,'Test','Test',now())",[uuid(90)])
 await db.query("insert into public.email_campaign_recipients(campaign_id,user_id,status) values($1,$2,'bounced')",[uuid(90),b])
 await db.query("insert into public.campaign_email_preferences(user_id,subscribed) values($1,false) on conflict(user_id) do update set subscribed=false",[a])
 await role(admin,true);await update(uuid(11),uuid(33),'completed','Done');await update(uuid(13),uuid(34),'declined','Not reproducible')
 await role('',false,'service_role')
 const next=await rows('select * from public.claim_feedback_emails(10)')
 eq(next.find(j=>j.feedback_id===uuid(11)).email,'a@example.com');eq(next.find(j=>j.feedback_id===uuid(13)).email,null)
 await role(a)
 for(let i=20;i<23;i++)await submit(uuid(i))
 await deny(submit(uuid(23)))
 await db.exec('reset role')
 await db.query('delete from auth.users where id=$1',[b])
 eq(await val('select count(*)::int from public.user_feedback where user_id=$1',[b]),0)
 console.log(`${checks} local PostgreSQL feedback assertions passed`)
 await db.close()
})().catch(e=>{console.error(e.message,e.detail||'',e.where||'');process.exitCode=1})
