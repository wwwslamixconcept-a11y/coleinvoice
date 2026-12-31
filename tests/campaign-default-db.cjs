// Local fixture only. Run with PGLITE_MODULE pointing to an installed @electric-sql/pglite.
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite')
const assert=require('node:assert/strict'),fs=require('node:fs')
const users=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005']
;(async()=>{
 const db=new PGlite();await db.waitReady
 await db.exec(`
 create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;grant usage on schema auth to authenticated,anon,service_role;
 create table auth.users(id uuid primary key,email varchar,email_confirmed_at timestamptz,created_at timestamptz default now(),raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function public.is_admin() returns boolean language sql stable as $$select false$$;
 create table public.profiles(id uuid primary key references auth.users,full_name text,is_admin boolean default false);
 create table public.subscriptions(user_id uuid,status text,expires_at timestamptz,plan_type text default 'monthly');
 create table public.documents(id uuid primary key default gen_random_uuid(),user_id uuid,type text,template_id text);
 `)
 await db.exec(fs.readFileSync('supabase/migrations/20261231010000_growth_features.sql','utf8'))
 for(const [i,id] of users.slice(0,3).entries())await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[id,`user${i}@example.com`])
 await db.query('insert into public.campaign_email_preferences(user_id,subscribed) values($1,false),($2,true)',[users[0],users[1]])
 const sql=fs.readFileSync('supabase/migrations/20261231093000_campaign_default_subscription.sql','utf8')
 await db.exec(sql);await db.exec(sql)
 const pref=async id=>(await db.query('select subscribed from public.campaign_email_preferences where user_id=$1',[id])).rows[0]?.subscribed
 assert.equal(await pref(users[0]),false)
 assert.equal(await pref(users[1]),true)
 assert.equal(await pref(users[2]),true)
 for(const id of users.slice(3)) await db.query('insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,null,$3)',[id,id+'@example.com',JSON.stringify({campaign_email_opt_in:false})])
 assert.equal(await pref(users[3]),true)
 assert.equal(await pref(users[4]),true)
 const token=(await db.query('select unsubscribe_token from public.campaign_email_preferences where user_id=$1',[users[2]])).rows[0].unsubscribe_token
 await db.exec('set role anon')
 await db.query('select public.unsubscribe_campaign_email($1)',[token])
 await db.exec('reset role')
 assert.equal(await pref(users[2]),false)
 await db.exec('set role authenticated')
 await assert.rejects(db.query('select public.set_campaign_email_preference(true)'))
 await db.exec('reset role')
 await db.exec(sql)
 assert.equal(await pref(users[2]),false)
 console.log('8 default-subscription database assertions passed')
 await db.close()
})().catch(e=>{console.error(e);process.exit(1)})
