import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function EmailUnsubscribe() {
 const [q]=useSearchParams()
 const token=q.get('token')||''
 const valid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('')
 async function unsubscribe(){
  setBusy(true);setError('')
  try{const {error}=await supabase.rpc('unsubscribe_campaign_email',{p_token:token});if(error)throw error;setDone(true)}
  catch{setError('Could not update your preference. Please try again.')}
  finally{setBusy(false)}
 }
 return <section className="mx-auto max-w-lg px-5 py-16">
  <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
   <h1 className="text-2xl font-bold text-slate-900">{done?'Unsubscribed':'Email preferences'}</h1>
   <p className="mt-4 text-slate-600">{done?'You will no longer receive ColeInvoice update and greeting emails. Your account is unchanged.':valid?'Unsubscribe from ColeInvoice updates and greetings? Your account and essential account emails will stay unchanged.':'This unsubscribe link is invalid. Please use the unsubscribe link in a recent ColeInvoice campaign email.'}</p>
   {error&&<p role="alert" className="mt-3 text-red-600">{error}</p>}
   {valid&&!done&&<button className="btn-primary mt-6" disabled={busy} onClick={unsubscribe}>{busy?'Saving…':'Unsubscribe'}</button>}
   <Link to="/" className="mt-5 block text-sm font-medium text-blue-700">Return to ColeInvoice</Link>
  </div>
 </section>
}
