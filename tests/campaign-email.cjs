const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),crypto=require('node:crypto')
const secret='a'.repeat(64), token='11111111-1111-1111-1111-111111111111',key=crypto.randomBytes(32)
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'mock',CAMPAIGN_WEBHOOK_SECRET:secret,RESEND_API_KEY:'mock',RESEND_FROM:'test@example.com',CAMPAIGN_RESEND_WEBHOOK_SECRET:'whsec_'+key.toString('base64')}
let handler,rows=[],patches=[],calls=[],requests=[]
const db={rpc:async(name,args)=>{
 calls.push({name,args})
 if(name==='claim_campaign_batch')return{data:rows}
 if(name==='campaign_recipient_address')return{data:args.p_user_id==='skip'?[]:[{email:'test@example.com',unsubscribe_token:token}]}
 return{data:null,error:null}
},from:()=>({update(p){patches.push(p);return{eq(){return this},then(resolve){resolve({error:null})}}}})}
const source=ts.transpileModule(fs.readFileSync('supabase/functions/campaign-email/index.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
vm.runInNewContext(source,{exports:{},require:()=>({createClient:()=>db}),Deno:{env:{get:k=>env[k]},serve:h=>handler=h},Request,Response,URL,TextEncoder,AbortSignal,atob,crypto:crypto.webcrypto,Date,Uint8Array,setTimeout:fn=>fn(),fetch:async(url,options)=>{
 const payload=JSON.parse(options.body);requests.push({payload,headers:options.headers})
 if(payload.subject==='limit')return new Response('{}',{status:429})
 if(payload.subject==='network')throw Error('offline')
 return new Response(JSON.stringify({id:'provider-id'}),{status:200})
}})
const request=(body,headers={},suffix='')=>handler(new Request('https://example.supabase.co/functions/v1/campaign-email'+suffix,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}))
;(async()=>{
 assert.equal((await request({mode:'run'})).status,401);assert.equal(calls.length,0)
 assert.equal((await request({mode:'dry_run'},{'x-campaign-secret':secret})).status,200);assert.equal(requests.length,0)
 rows=['good','skip','limit','network'].map(id=>({campaign_id:token,user_id:id,subject:id,message:'<script>bad</script>',image_url:null,attempts:1}))
 const result=await(await request({mode:'run'},{'x-campaign-secret':secret})).json()
 assert.equal(result.accepted,1);assert.equal(result.skipped,1);assert.equal(result.deferred,1);assert.equal(result.unknown,1)
 assert.equal(requests.length,3);assert.equal(patches.length,4)
 assert(requests[0].payload.html.includes('&lt;script&gt;'));assert(!requests[0].payload.html.includes('<script>'))
 assert.equal(requests[0].headers['Idempotency-Key'],'campaign/'+token+'/good')
 assert(requests[0].payload.headers['List-Unsubscribe'].includes('?unsubscribe='+token))
 assert(requests[0].payload.html.includes('/email-unsubscribe?token='+token))
 assert.deepEqual(patches.map(p=>p.status),['accepted','skipped','pending','unknown'])
 const before=calls.length
 const unsubscribe=await handler(new Request('https://example.supabase.co/functions/v1/campaign-email?unsubscribe='+token))
 assert.equal(unsubscribe.status,303);assert.equal(calls.length,before)
 assert.equal((await request({}, {}, '?unsubscribe='+token)).status,200)
 assert.equal(calls.at(-1).name,'unsubscribe_campaign_email')
 assert.equal((await request({type:'email.delivered'}, {}, '?webhook=resend')).status,401)
 const body=JSON.stringify({type:'email.delivered',data:{email_id:'provider-id'}}),stamp=Math.floor(Date.now()/1000),id='test-event'
 const signature='v1,'+crypto.createHmac('sha256',key).update(id+'.'+stamp+'.'+body).digest('base64')
 const webhook=await handler(new Request('https://example.supabase.co/functions/v1/campaign-email?webhook=resend',{method:'POST',body,headers:{'svix-id':id,'svix-timestamp':String(stamp),'svix-signature':signature}}))
 assert.equal(webhook.status,200);assert.equal(calls.at(-1).name,'apply_campaign_delivery_event');assert.equal(calls.at(-1).args.p_status,'delivered')
 console.log('24 mocked campaign worker assertions passed (no real emails sent)')
})().catch(e=>{console.error(e);process.exitCode=1})
