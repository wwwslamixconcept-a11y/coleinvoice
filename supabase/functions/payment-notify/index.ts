import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}})
Deno.serve(async req=>{
  if(req.method!=='POST')return reply({error:'Method not allowed'},405)
  const secret=Deno.env.get('PAYMENT_WEBHOOK_SECRET')
  if(!secret||req.headers.get('x-payment-webhook-secret')!==secret)return reply({error:'Unauthorized'},401)
  try{
    const event=await req.json()
    if(event.type!=='INSERT'||event.schema!=='public'||event.table!=='payment_requests'||!event.record?.id)return reply({ignored:true})
    const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
    const {data:p,error}=await db.from('payment_requests').select('id,user_id,amount,plan_type,status,created_at').eq('id',event.record.id).maybeSingle()
    if(error)throw error
    if(!p||p.status!=='pending'||!['monthly','yearly'].includes(p.plan_type))return reply({ignored:true})
    const {data:admins,error:adminError}=await db.from('profiles').select('id,email').eq('is_admin',true)
    if(adminError)throw adminError
    const {data:settings,error:settingsError}=await db.from('admin_payment_notification_settings').select('*')
    if(settingsError)throw settingsError
    const prefs=new Map((settings||[]).map(s=>[s.user_id,s]))
    const results:Record<string,unknown>[]=[]
    const resend=Deno.env.get('RESEND_API_KEY'),from=Deno.env.get('RESEND_FROM'),to=Deno.env.get('ADMIN_NOTIFICATION_EMAIL')
    const owner=admins?.find(a=>a.email?.toLowerCase()===to?.toLowerCase())
    // Only the configured operator address receives email; if it matches an admin, honor their preference.
    if(!owner||prefs.get(owner.id)?.email_enabled!==false){
      if(resend&&from&&to){
        const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${resend}`,'Content-Type':'application/json','Idempotency-Key':`coleinvoice-payment-${p.id}`},body:JSON.stringify({from,to:[to],subject:'ColeInvoice — new subscription payment',text:`New ${p.plan_type} subscription payment proof submitted. Amount: NGN ${Number(p.amount).toLocaleString('en-NG')}. Awaiting manual approval. Review securely: https://coleinvoice.site/admin`})})
        results.push({channel:'email',ok:response.ok,status:response.status})
      }else results.push({channel:'email',ok:false,error:'Email secrets missing'})
    }
    const publicKey=Deno.env.get('WEB_PUSH_PUBLIC_KEY'),privateKey=Deno.env.get('WEB_PUSH_PRIVATE_KEY'),subject=Deno.env.get('WEB_PUSH_SUBJECT')
    if(publicKey&&privateKey&&subject){
      webpush.setVapidDetails(subject,publicKey,privateKey)
      const ids=(admins||[]).filter(a=>prefs.get(a.id)?.push_enabled!==false).map(a=>a.id)
      if(ids.length){
        const {data:devices,error:deviceError}=await db.from('admin_push_devices').select('endpoint,subscription,user_id').in('user_id',ids)
        if(deviceError)throw deviceError
        await Promise.all((devices||[]).map(async d=>{
          try{
            const url=new URL(d.endpoint)
            if(url.protocol!=='https:'||url.port||url.username||url.password||!(/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|.*\.push\.apple\.com|web\.push\.apple\.com)$/.test(url.hostname)))throw new Error('Unsupported push provider')
            await webpush.sendNotification(d.subscription,JSON.stringify({id:p.id}),{TTL:3600,timeout:10000,urgency:'high'})
            results.push({channel:'push',ok:true})
          }catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await db.from('admin_push_devices').delete().eq('endpoint',d.endpoint);results.push({channel:'push',ok:false,status:status||0})}
        }))
      }
    }else results.push({channel:'push',ok:true,skipped:'Push not configured'})
    return reply({results},results.some(r=>r.ok===false)?502:200)
  }catch(e){console.error('Payment notification error',e);return reply({error:'Notification delivery failed'},500)}
})
