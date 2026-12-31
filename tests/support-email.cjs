const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const secret='a'.repeat(64)
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'mock',CAMPAIGN_WEBHOOK_SECRET:secret,RESEND_API_KEY:'mock',RESEND_FROM:'test@example.com',ADMIN_NOTIFICATION_EMAIL:'owner@example.com'}
let handler,rows=[],patches=[],calls=[],requests=[]
const db={rpc:async(name,args)=>{calls.push({name,args});return{data:rows}},from:()=>({update(p){patches.push(p);return{eq(){return this},then(resolve){resolve({error:null})}}}})}
const source=ts.transpileModule(fs.readFileSync('supabase/functions/support-email/index.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
vm.runInNewContext(source,{exports:{},require:()=>({createClient:()=>db}),Deno:{env:{get:k=>env[k]},serve:h=>handler=h},Request,Response,TextEncoder,AbortSignal,Date,Uint8Array,setTimeout:fn=>fn(),fetch:async(url,options)=>{
 const payload=JSON.parse(options.body);requests.push({payload,headers:options.headers})
 if(payload.to[0]==='limit@example.com')return new Response('{}',{status:429})
 if(payload.to[0]==='network@example.com')throw Error('offline')
 if(payload.to[0]==='fail@example.com')return new Response('{}',{status:400})
 return new Response(JSON.stringify({id:'provider-id'}),{status:200})
}})
const request=(body,headers={})=>handler(new Request('https://example.supabase.co/functions/v1/support-email',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}))
;(async()=>{
 assert.equal((await request({mode:'run'})).status,401);assert.equal(calls.length,0)
 assert.equal((await request({mode:'dry_run'},{'x-campaign-secret':secret})).status,200);assert.equal(requests.length,0);assert.equal(calls.length,0)
 assert.equal((await request({mode:'bad'},{'x-campaign-secret':secret})).status,400)
 const mk=(id,email,audience='user')=>({id,feedback_id:'feedback-1',audience,kind:audience==='owner'?'notice':'update',title:'Export issue',message:'<script>unsafe</script>',email,attempts:1})
 rows=[mk('a','user@example.com'),mk('b','spoof@example.com','owner'),mk('c',null),mk('d','limit@example.com'),mk('e','network@example.com'),mk('f','fail@example.com')]
 const result=await(await request({mode:'run',to:'attacker@example.com'},{'x-campaign-secret':secret})).json()
 assert.equal(result.accepted,2);assert.equal(result.skipped,1);assert.equal(result.deferred,1);assert.equal(result.unknown,1);assert.equal(result.failed,1)
 assert.equal(requests.length,5);assert.equal(patches.length,6)
 assert.equal(requests[0].payload.to[0],'user@example.com');assert.equal(requests[1].payload.to[0],'owner@example.com')
 assert.equal(requests[0].payload.html,undefined);assert(requests[0].payload.text.includes('Export issue'));assert(!requests[1].payload.text.includes('Export issue'))
 assert.equal(requests[0].headers['Idempotency-Key'],'coleinvoice-feedback/a')
 assert.deepEqual(patches.map(p=>p.status),['accepted','accepted','skipped','pending','unknown','failed'])
 console.log('19 mocked support email assertions passed (no real emails sent)')
})().catch(e=>{console.error(e);process.exitCode=1})
