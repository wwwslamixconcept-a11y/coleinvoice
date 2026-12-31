import { useEffect,useState } from 'react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
export default function EmailPreferences(){
 const {user}=useAuth()
 const [enabled,setEnabled]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 useEffect(()=>{let active=true;setLoading(true);if(user)void supabase.rpc('get_campaign_email_preference').then(({data,error})=>{if(active){if(error)setNotice('Email preferences are temporarily unavailable.');else{setEnabled(data===true);setLoading(false)}}});return()=>{active=false}},[user?.id])
 async function change(value:boolean){setBusy(true);setNotice('');const {error}=await supabase.rpc('set_campaign_email_preference',{p_enabled:value});if(error)setNotice('Could not save preferences. Try again.');else{setEnabled(value);setNotice(value?'Subscribed to optional email campaigns.':'Unsubscribed from optional email campaigns.')}setBusy(false)}
 return <div className="card mt-6 space-y-3 p-6"><h2 className="text-lg font-semibold">Email preferences</h2><label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={enabled} disabled={loading||busy} onChange={e=>void change(e.target.checked)}/><span>Receive optional ColeInvoice updates, announcements and seasonal greetings by email.</span></label><p className="text-xs text-slate-500">You can unsubscribe at any time. Essential account and security emails are unaffected.</p>{notice&&<p role="status" className="text-sm text-slate-600">{notice}</p>}</div>
}
