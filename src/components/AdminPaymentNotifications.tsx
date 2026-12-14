import { useCallback, useEffect, useState } from 'react'
import { Bell, BellRing } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import type { PaymentRequest } from '../lib/types'

type Settings = {last_seen_at: string; email_enabled: boolean; push_enabled: boolean}
const defaults: Settings = {last_seen_at:'1970-01-01T00:00:00Z',email_enabled:true,push_enabled:true}
function decodeKey(s:string): ArrayBuffer {
  const bytes=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0)); return bytes.buffer as ArrayBuffer
}
export default function AdminPaymentNotifications({onReview}:{onReview:()=>void}) {
  const {user}=useAuth(); const uid=user?.id
  const [settings,setSettings]=useState<Settings>(defaults),[requests,setRequests]=useState<PaymentRequest[]>([]),[open,setOpen]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[ready,setReady]=useState(false)
  const load=useCallback(async()=>{
    if(!uid)return
    const [p,s]=await Promise.all([supabase.from('payment_requests').select('*').eq('status','pending').in('plan_type',['monthly','yearly']).order('created_at',{ascending:false}),supabase.from('admin_payment_notification_settings').select('last_seen_at,email_enabled,push_enabled').eq('user_id',uid).maybeSingle()])
    if(p.error||s.error){setMessage('Notification setup or refresh failed. Check the SQL migration.');return}
    setRequests((p.data||[]) as PaymentRequest[]);setSettings(s.data||defaults);setReady(true)
  },[uid])
  useEffect(()=>{void load();const timer=window.setInterval(()=>void load(),15000);const focus=()=>void load();window.addEventListener('focus',focus);return()=>{window.clearInterval(timer);window.removeEventListener('focus',focus)}},[load])
  const unread=requests.filter(p=>Date.parse(p.created_at)>Date.parse(settings.last_seen_at)).length
  async function update(patch:Partial<Settings>){if(!uid)return false;const {error}=await supabase.from('admin_payment_notification_settings').upsert({user_id:uid,...patch},{onConflict:'user_id'});if(error){setMessage(error.message);return false}setSettings(s=>({...s,...patch}));return true}
  async function markRead(){const newest=requests[0]?.created_at;if(newest&&Date.parse(newest)>Date.parse(settings.last_seen_at))await update({last_seen_at:newest})}
  async function enableDevice(){
    if(!uid||busy)return;setBusy(true);setMessage('')
    try{
      const key=import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY
      if(!key)throw new Error('Push is not configured yet.')
      if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw new Error('Push is unavailable here. On iPhone, install ColeInvoice on your Home Screen first.')
      if(await Notification.requestPermission()!=='granted')throw new Error('Notification permission was not granted.')
      const reg=await navigator.serviceWorker.getRegistration();if(!reg?.active)throw new Error('Reload the installed app and try again.')
      const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(key)})
      const {error}=await supabase.from('admin_push_devices').upsert({endpoint:sub.endpoint,user_id:uid,subscription:sub.toJSON()},{onConflict:'endpoint'});if(error)throw error
      if(await update({push_enabled:true}))setMessage('Phone notifications enabled on this device.')
    }catch(e){setMessage((e as Error).message||'Unable to enable notifications.')}finally{setBusy(false)}
  }
  async function disableDevice(){setBusy(true);try{const reg=await navigator.serviceWorker?.getRegistration();const sub=await reg?.pushManager.getSubscription();if(sub){const {error}=await supabase.from('admin_push_devices').delete().eq('endpoint',sub.endpoint);if(error)throw error;await sub.unsubscribe()}setMessage('Phone notifications disabled on this device.')}catch(e){setMessage((e as Error).message||'Unable to disable notifications.')}finally{setBusy(false)}}
  return <div className="relative ml-auto"><button type="button" className="relative rounded-xl border border-slate-200 bg-white p-3" aria-label={`Payment notifications, ${unread} unread`} aria-expanded={open} onClick={()=>{setOpen(v=>!v);void load()}}><Bell className="h-5 w-5 text-brand-600"/>{unread>0&&<span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{unread}</span>}</button>{open&&<div className="absolute right-0 top-14 z-40 w-[min(320px,85vw)] rounded-xl border border-slate-200 bg-white p-4 shadow-xl"><h2 className="font-bold">Payment notifications</h2><p className="text-sm text-slate-500">{requests.length} pending · {unread} unread</p><div className="my-3 max-h-52 space-y-2 overflow-auto">{requests.slice(0,20).map(p=><div key={p.id} className="rounded-lg bg-slate-50 p-2 text-sm"><strong>{p.plan_type==='yearly'?'Yearly':'Monthly'} · ₦{Number(p.amount).toLocaleString()}</strong><p className="text-xs text-slate-500">{new Date(p.created_at).toLocaleString()} · Awaiting review</p></div>)}{requests.length===0&&<p className="text-sm text-slate-500">No pending payment requests.</p>}</div><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={()=>{void markRead();setOpen(false);onReview()}}>Review payments</button><button className="btn-secondary" disabled={!ready} onClick={()=>void markRead()}>Mark read</button></div><div className="mt-4 space-y-2 border-t pt-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.email_enabled} disabled={!ready} onChange={e=>void update({email_enabled:e.target.checked})}/> Email alerts</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.push_enabled} disabled={!ready} onChange={e=>void update({push_enabled:e.target.checked})}/> Push alerts</label><button className="btn-secondary w-full" disabled={busy||!ready} onClick={()=>void enableDevice()}><BellRing size={16}/> Enable on this device</button><button className="btn-secondary w-full" disabled={busy} onClick={()=>void disableDevice()}>Disable on this device</button>{message&&<p role="status" className="break-words text-xs text-slate-600">{message}</p>}</div></div>}</div>
}
