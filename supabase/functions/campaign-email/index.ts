// Deploy with Verify JWT OFF: scheduled calls use a dedicated secret,
// provider webhooks use their signature, and one-click unsubscribe uses a UUID token.
// No public action can send a message without the dedicated worker secret.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const APP_URL='https://www.coleinvoice.site'
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))
const uuid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms))
type Recipient={campaign_id:string;user_id:string;subject:string;message:string;image_url:string|null;attempts:number}

function safeEqual(a:string,b:string){
 const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b)
 let different=x.length^y.length
 for(let i=0;i<Math.max(x.length,y.length);i++)different|=(x[i]||0)^(y[i]||0)
 return different===0
}
async function verifyWebhook(req:Request,body:string,secret:string){
 try{
  const id=req.headers.get('svix-id')||'',ts=req.headers.get('svix-timestamp')||'',signature=req.headers.get('svix-signature')||''
  if(!id||!/^\d+$/.test(ts)||Math.abs(Date.now()/1000-Number(ts))>300||!secret.startsWith('whsec_'))return false
  const bytes=Uint8Array.from(atob(secret.slice(6)),c=>c.charCodeAt(0))
  const key=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-256'},false,['verify'])
  const payload=new TextEncoder().encode(`${id}.${ts}.${body}`)
  for(const candidate of signature.split(' ')){
   if(!candidate.startsWith('v1,'))continue
   try{if(await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(candidate.slice(3)),c=>c.charCodeAt(0)),payload))return true}catch{/* invalid signature */}
  }
 }catch{/* invalid webhook */}
 return false
}
function campaignHtml(row:Recipient,unsubscribe:string){
 let image=''
 if(row.image_url){try{const url=new URL(row.image_url);if(url.protocol==='https:'&&!url.username&&!url.password)image=`<img src="${esc(url.href)}" width="540" alt="ColeInvoice announcement" style="display:block;width:100%;max-width:540px;height:auto;border-radius:12px;margin:18px 0">`}catch{/* omit invalid image */}}
 return `<!doctype html><html lang="en"><meta charset="utf-8"><body style="margin:0;background:#f3f6fc;color:#10152d;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="600" style="max-width:600px;width:100%;background:#fff;border-radius:16px"><tr><td style="padding:28px"><a href="${APP_URL}"><img src="${APP_URL}/brand/logo.png" alt="ColeInvoice" width="180" style="display:block;height:auto"></a><h1 style="font-size:26px;margin:26px 0 14px">${esc(row.subject)}</h1>${image}<div style="font-size:15px;line-height:1.7;white-space:pre-wrap">${esc(row.message)}</div><p style="margin:26px 0"><a href="${APP_URL}" style="background:#204ed8;color:white;padding:12px 20px;border-radius:8px;text-decoration:none">Open ColeInvoice</a></p><hr style="border:0;border-top:1px solid #e2e8f0"><p style="font-size:12px;color:#64748b">You're receiving this because you opted in to ColeInvoice updates and greetings. <a href="${esc(unsubscribe)}">Unsubscribe</a> at any time.</p></td></tr></table></td></tr></table></body></html>`
}

Deno.serve(async(req)=>{
 const url=new URL(req.url)
 const dbUrl=Deno.env.get('SUPABASE_URL'),dbKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
 if(!dbUrl||!dbKey)return json({error:'Database not configured'},503)
 const db=createClient(dbUrl,dbKey,{auth:{persistSession:false,autoRefreshToken:false}})
 const token=url.searchParams.get('unsubscribe')
 if(token!==null){
  if(!uuid(token))return json({error:'Invalid unsubscribe link'},400)
  if(req.method==='GET')return new Response(null,{status:303,headers:{Location:`${APP_URL}/email-unsubscribe?token=${encodeURIComponent(token)}`,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
  if(req.method!=='POST')return json({error:'Method not allowed'},405)
  const {error}=await db.rpc('unsubscribe_campaign_email',{p_token:token})
  if(error)return json({error:'Could not unsubscribe. Try again later.'},503)
  return json({ok:true,message:'Unsubscribed'})
 }
 if(req.method!=='POST')return json({error:'Method not allowed'},405)
 // Optional Resend webhook for confirmed delivery, bounce and complaint statistics.
 if(url.searchParams.get('webhook')==='resend'){
  const secret=Deno.env.get('CAMPAIGN_RESEND_WEBHOOK_SECRET')
  if(!secret)return json({error:'Webhook not configured'},503)
  const body=await req.text()
  if(body.length>500000||!await verifyWebhook(req,body,secret))return json({error:'Invalid webhook signature'},401)
  let event:{type?:string;data?:{email_id?:string}}
  try{event=JSON.parse(body)}catch{return json({error:'Invalid event'},400)}
  const statuses:Record<string,string>={'email.delivered':'delivered','email.bounced':'bounced','email.complained':'complained','email.failed':'failed','email.suppressed':'failed'}
  const status=statuses[event.type||'']
  if(status&&typeof event.data?.email_id==='string'){
   const {error}=await db.rpc('apply_campaign_delivery_event',{p_provider_id:event.data.email_id,p_status:status})
   if(error)return json({error:'Unable to store delivery event'},503)
  }
  return json({ok:true})
 }
 // Only the dedicated random cron secret can invoke the send worker.
 const workerSecret=Deno.env.get('CAMPAIGN_WEBHOOK_SECRET')||''
 if(!/^[a-f0-9]{64}$/.test(workerSecret)||!safeEqual(req.headers.get('x-campaign-secret')||'',workerSecret))return json({error:'Unauthorized'},401)
 const apiKey=Deno.env.get('RESEND_API_KEY'),configuredFrom=Deno.env.get('RESEND_FROM')
 if(!apiKey||!configuredFrom)return json({error:'Resend not configured'},503)
 let requestBody:{mode?:string}
 try{requestBody=await req.json()}catch{return json({error:'Invalid request'},400)}
 if(requestBody.mode==='dry_run')return json({ok:true,mode:'dry_run',message:'Worker authorized; no email sent.'})
 if(requestBody.mode!=='run')return json({error:'Invalid mode'},400)
 const from=configuredFrom.includes('<')?configuredFrom:`ColeInvoice <${configuredFrom}>`
 const batch=await db.rpc('claim_campaign_batch',{p_limit:10})
 if(batch.error)return json({error:'Unable to claim campaign queue'},503)
 const results={accepted:0,failed:0,skipped:0,unknown:0,deferred:0,writeErrors:0}
 for(const row of (batch.data||[]) as Recipient[]){
  let patch:Record<string,unknown>
  try{
   const {data,error}=await db.rpc('campaign_recipient_address',{p_campaign_id:row.campaign_id,p_user_id:row.user_id})
   if(error)throw new Error('Consent check failed')
   const contact=data?.[0]
   if(!contact){patch={status:'skipped'};results.skipped++}
   else{
    const unsubscribe=`${APP_URL}/email-unsubscribe?token=${encodeURIComponent(contact.unsubscribe_token)}`
    const oneClick=`${dbUrl}/functions/v1/campaign-email?unsubscribe=${contact.unsubscribe_token}`
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json','Idempotency-Key':`campaign/${row.campaign_id}/${row.user_id}`},signal:AbortSignal.timeout(8000),body:JSON.stringify({from,to:[contact.email],subject:row.subject,html:campaignHtml(row,unsubscribe),text:`${row.subject}\n\n${row.message}\n\nOpen ColeInvoice: ${APP_URL}\nUnsubscribe: ${unsubscribe}`,headers:{'List-Unsubscribe':`<${oneClick}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}})})
    if(response.ok){const sent=await response.json();if(typeof sent.id!=='string')throw new Error('Provider acceptance could not be verified');patch={status:'accepted',provider_id:sent.id,last_error:null};results.accepted++}
    else if(response.status===429&&row.attempts<8){patch={status:'pending',retry_at:new Date(Date.now()+15*60*1000).toISOString(),last_error:'Provider limit; retry later'};results.deferred++}
    else if(response.status>=500){patch={status:'unknown',last_error:`Provider HTTP ${response.status}; outcome uncertain`};results.unknown++}
    else{patch={status:'failed',last_error:`Provider rejected request (HTTP ${response.status})`};results.failed++}
   }
  }catch{patch={status:'unknown',last_error:'Worker could not verify the outcome; review provider logs'};results.unknown++}
  const {error}=await db.from('email_campaign_recipients').update({...patch,updated_at:new Date().toISOString()}).eq('campaign_id',row.campaign_id).eq('user_id',row.user_id).eq('status','sending')
  if(error)results.writeErrors++
  // Conservative pacing; one recipient per request (no exposed recipient list).
  await pause(700)
 }
 return json({ok:true,claimed:batch.data?.length||0,...results})
})
