import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Bug, Lightbulb, RefreshCw, Mail, MessageSquare } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { feedbackLabels, feedbackStatuses, feedbackMailStatuses, isFeedbackScreenshot } from '../lib/feedback'
import type { FeedbackSummary, FeedbackDetail, FeedbackStatus } from '../lib/feedback'

export default function AdminUserFeedback() {
  const [kind,setKind]=useState('')
  const [status,setStatus]=useState('')
  const [offset,setOffset]=useState(0)
  const [data,setData]=useState<{total:number;items:FeedbackSummary[]}>({total:0,items:[]})
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [selected,setSelected]=useState<string|null>(null)
  const generation=useRef(0)
  const load=useCallback(async()=>{
    const g=++generation.current
    setLoading(true);setError('')
    try{
      const {data:result,error:err}=await supabase.rpc('admin_feedback_list',{p_kind:kind,p_status:status,p_offset:offset})
      if(err)throw err
      if(g===generation.current)setData(result)
    }catch(err){if(g===generation.current)setError((err as Error).message||'Could not load feedback.')}
    finally{if(g===generation.current)setLoading(false)}
  },[kind,status,offset])
  useEffect(()=>{void load();return()=>{generation.current++}},[load])
  if(selected)return <FeedbackDetails key={selected} id={selected} onBack={()=>{setSelected(null);void load()}}/>
  return <section className="space-y-4 pb-24 md:pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold text-slate-900">User Feedback</h2><p className="text-sm text-slate-500">Manage feature requests and error reports.</p></div>
      <button type="button" className="btn-secondary" onClick={()=>void load()} disabled={loading}><RefreshCw className="h-4 w-4"/> Refresh</button>
    </div>
    <div className="card grid gap-3 p-4 sm:grid-cols-2">
      <div><label htmlFor="filter-kind" className="label-field">Type</label><select id="filter-kind" className="input-field" value={kind} onChange={e=>{setKind(e.target.value);setOffset(0)}}><option value="">All feedback</option><option value="feature">Feature requests</option><option value="error">Error reports</option></select></div>
      <div><label htmlFor="filter-status" className="label-field">Status</label><select id="filter-status" className="input-field" value={status} onChange={e=>{setStatus(e.target.value);setOffset(0)}}><option value="">All statuses</option>{Object.entries(feedbackStatuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div>
    </div>
    {error?<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>:loading?<p role="status" className="card p-8 text-center text-slate-500">Loading feedback…</p>:data.items.length===0?<div className="card p-10 text-center text-slate-500"><MessageSquare className="mx-auto mb-3 h-9 w-9 text-slate-300"/>No feedback found.</div>:<div className="card divide-y divide-slate-100">
      {data.items.map(item=>{const Icon=item.kind==='error'?Bug:Lightbulb;return <button type="button" key={item.id} className="flex w-full items-start gap-3 p-4 text-left hover:bg-slate-50" onClick={()=>setSelected(item.id)}>
        <div className="rounded-lg bg-brand-50 p-2 text-brand-600"><Icon className="h-5 w-5"/></div><div className="min-w-0 flex-1"><p className="break-words font-semibold text-slate-900">{item.title}</p><p className="mt-1 break-all text-sm text-slate-500">{item.email||'No email'} · {feedbackLabels[item.kind]}</p><p className="mt-1 text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p></div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{feedbackStatuses[item.status]}</span>
      </button>})}
    </div>}
    {!loading&&!error&&<div className="flex items-center justify-between gap-3"><button className="btn-secondary" disabled={offset===0} onClick={()=>setOffset(Math.max(offset-25,0))}>Previous</button><p className="text-xs text-slate-500">{data.total} submissions</p><button className="btn-secondary" disabled={offset+25>=data.total} onClick={()=>setOffset(offset+25)}>Next</button></div>}
  </section>
}

function FeedbackDetails({id,onBack}:{id:string;onBack:()=>void}){
 const [item,setItem]=useState<FeedbackDetail|null>(null)
 const [status,setStatus]=useState<FeedbackStatus>('pending')
 const [reply,setReply]=useState('')
 const [busy,setBusy]=useState(false)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [success,setSuccess]=useState('')
 const action=useRef<string|null>(null)
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const {data,error}=await supabase.rpc('admin_feedback_detail',{p_id:id})
   if(error)throw error
   if(!data)throw new Error('Feedback no longer available.')
   setItem(data);setStatus(data.status)
  }catch(err){setError((err as Error).message||'Could not load request.');setItem(null)}
  finally{setLoading(false)}
 },[id])
 useEffect(()=>{void load()},[load])
 async function update(e:React.FormEvent){
  e.preventDefault()
  if(busy||!item||(!reply.trim()&&status===item.status))return
  setBusy(true);setError('');setSuccess('')
  try{
   action.current ||= crypto.randomUUID()
   const {error}=await supabase.rpc('admin_update_feedback',{p_id:id,p_action_id:action.current,p_status:status,p_reply:reply.trim()})
   if(error)throw error
   action.current=null;setReply('');setSuccess('Update saved. Email queued for this user.');await load()
  }catch(err){setError((err as Error).message||'Could not save the update. Please retry.')}
  finally{setBusy(false)}
 }
 return <section className="mx-auto max-w-3xl space-y-4 pb-24 md:pb-8">
  <div className="flex items-center justify-between gap-3"><button type="button" className="btn-secondary" onClick={onBack} disabled={busy}><ArrowLeft className="h-4 w-4"/> Back to feedback</button><button type="button" className="btn-secondary" onClick={()=>void load()} disabled={busy||loading}><RefreshCw className="h-4 w-4"/> Refresh</button></div>
  {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  {success&&<p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
  {loading?<p role="status" className="card p-6 text-slate-500">Loading request…</p>:item&&<>
   <article className="card space-y-4 p-5">
    <div><p className="text-sm font-semibold text-brand-600">{feedbackLabels[item.kind]} · {feedbackStatuses[item.status]}</p><h2 className="mt-2 break-words text-xl font-bold">{item.title}</h2><p className="mt-2 break-all text-sm text-slate-600">{item.full_name||'Registered user'} · {item.email||'No email'}</p><p className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString()} · {item.id}</p></div>
    {item.affected_page&&<p className="break-words text-sm"><strong>Page:</strong> {item.affected_page}</p>}
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{item.description}</p>
    {isFeedbackScreenshot(item.screenshot)&&<div><h3 className="mb-2 text-sm font-semibold">Screenshot</h3><img className="mx-auto max-h-[650px] max-w-full rounded-lg border border-slate-200 object-contain" src={item.screenshot} alt="User-submitted error screenshot"/></div>}
   </article>
   <form onSubmit={update} className="card space-y-4 p-5">
    <h3 className="font-bold">Respond to user</h3>
    <div><label htmlFor="feedback-status" className="label-field">Status</label><select id="feedback-status" className="input-field" value={status} disabled={busy} onChange={e=>setStatus(e.target.value as FeedbackStatus)}>{Object.entries(feedbackStatuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>
    <div><label htmlFor="feedback-reply" className="label-field">Email response (optional)</label><textarea id="feedback-reply" rows={5} maxLength={4000} value={reply} disabled={busy} onChange={e=>setReply(e.target.value)} className="input-field" placeholder="Write a helpful response…"/></div>
    <p className="break-words text-sm text-slate-500">A status change or reply queues a support email to this user only. No campaign is created.</p>
    <button className="btn-primary" disabled={busy||(!reply.trim()&&status===item.status)} type="submit"><Mail className="h-4 w-4"/>{busy?'Saving…':'Save & email user'}</button>
   </form>
   <div className="card divide-y divide-slate-100">
    <h3 className="p-4 font-bold">Email history</h3>
    {item.emails.length===0?<p className="p-4 text-sm text-slate-500">No email history.</p>:item.emails.map((mail,i)=><div key={i} className="space-y-2 p-4 text-sm">
     <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{mail.audience==='owner'?'Admin notification':mail.kind==='confirmation'?'User confirmation':'User update'}</p><span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{feedbackMailStatuses[mail.status]||mail.status}</span></div>
     <p className="whitespace-pre-wrap break-words text-slate-600">{mail.message}</p>
     {mail.last_error&&<p className="text-xs text-red-700">{mail.last_error}</p>}
     <p className="text-xs text-slate-500">{new Date(mail.created_at).toLocaleString()}</p>
    </div>)}
   </div>
  </>}
 </section>
}
