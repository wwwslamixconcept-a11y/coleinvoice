// Scheduled support mail only. Deploy with Verify JWT OFF; every request must pass the existing worker secret.
// No clients can supply email destinations or arbitrary sends.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
const APP='https://www.coleinvoice.site'
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})
function safeEqual(a:string,b:string){
 const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b)
 let diff=x.length^y.length
 for(let i=0;i<Math.max(x.length,y.length);i++)diff|=(x[i]||0)^(y[i]||0)
 return diff===0
}
type Job={id:string;feedback_id:string;audience:'owner'|'user';kind:'notice'|'confirmation'|'update';title:string;message:string;email:string|null;attempts:number}
Deno.serve(async(req)=>{
 if(req.method!=='POST')return json({error:'Method not allowed'},405)
 const secret=Deno.env.get('CAMPAIGN_WEBHOOK_SECRET')||''
 if(!/^[0-9a-f]{64}$/.test(secret)||!safeEqual(req.headers.get('x-campaign-secret')||'',secret))return json({error:'Unauthorized'},401)
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),resend=Deno.env.get('RESEND_API_KEY'),sender=Deno.env.get('RESEND_FROM'),owner=Deno.env.get('ADMIN_NOTIFICATION_EMAIL')
 if(!url||!key||!resend||!sender||!owner)return json({error:'Missing email configuration'},503)
 let mode:string
 try{mode=(await req.json()).mode}catch{return json({error:'Invalid request'},400)}
 if(mode==='dry_run')return json({ok:true,mode:'dry_run',message:'Authorized; no email sent.'})
 if(mode!=='run')return json({error:'Invalid mode'},400)
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
 const batch=await db.rpc('claim_feedback_emails',{p_limit:10})
 if(batch.error)return json({error:'Could not claim support queue'},503)
 let accepted=0,failed=0,skipped=0,unknown=0,deferred=0,writeErrors=0
 for(const job of (batch.data||[]) as Job[]){
  let patch:Record<string,unknown>
  const to=job.audience==='owner'?owner:job.email
  if(!to){patch={status:'skipped',last_error:'No verified email or prior bounce/complaint'};skipped++}
  else try{
   const ref=job.feedback_id
   const subject=job.audience==='owner'?'ColeInvoice — new user feedback':job.kind==='confirmation'?'ColeInvoice — feedback received':'ColeInvoice — update on your feedback'
   const text=job.audience==='owner'
     ? `${job.message}\n\nReference: ${ref}\nReview privately: ${APP}/admin`
     : `Hello,\n\n${job.message}\n\nRequest: ${job.title}\nReference: ${ref}\n\nColeInvoice Support\n${APP}`
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{
    Authorization:`Bearer ${resend}`,'Content-Type':'application/json','Idempotency-Key':`coleinvoice-feedback/${job.id}`
   },signal:AbortSignal.timeout(8000),body:JSON.stringify({from:sender.includes('<')?sender:`ColeInvoice <${sender}>`,to:[to],subject,text})})
   if(response.ok){
    const sent=await response.json()
    if(typeof sent.id!=='string')throw new Error('Unverified provider response')
    patch={status:'accepted',provider_id:sent.id,last_error:null};accepted++
   }else if(response.status===429&&job.attempts<8){
    patch={status:'pending',retry_at:new Date(Date.now()+15*60*1000).toISOString(),last_error:'Provider limit; retry later'};deferred++
   }else if(response.status>=500){patch={status:'unknown',last_error:'Provider outcome uncertain; check Resend logs'};unknown++}
   else{patch={status:'failed',last_error:`Provider rejected request (HTTP ${response.status})`};failed++}
  }catch{patch={status:'unknown',last_error:'Delivery outcome uncertain; check Resend logs'};unknown++}
  const {error}=await db.from('feedback_email_outbox').update(patch).eq('id',job.id).eq('status','sending')
  if(error)writeErrors++
  await new Promise(resolve=>setTimeout(resolve,700))
 }
 return json({ok:true,claimed:batch.data?.length||0,accepted,failed,skipped,unknown,deferred,writeErrors})
})
