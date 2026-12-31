import { useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bug, CheckCircle, Lightbulb, Send, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { prepareFeedbackScreenshot } from '../lib/feedback'

export default function UserFeedback() {
  const { kind } = useParams()
  if (kind !== 'feature' && kind !== 'error') return <Navigate to="/settings" replace />
  return <FeedbackForm key={kind} kind={kind}/>
}

function FeedbackForm({ kind }: { kind: 'feature' | 'error' }) {
  const { user } = useAuth()
  const isError = kind === 'error'
  const Icon = isError ? Bug : Lightbulb
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [page, setPage] = useState('')
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')
  const request = useRef<string | null>(null)
  const uploading = useRef(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy || reference || uploading.current) return
    if (title.trim().length < 3 || description.trim().length < 10) {
      setError('Enter a title and at least 10 characters describing your request.'); return
    }
    setError(''); setBusy(true)
    try {
      request.current ||= crypto.randomUUID()
      const { data, error: failure } = await supabase.rpc('submit_user_feedback', {
        p_id: request.current, p_kind: kind, p_title: title.trim(), p_description: description.trim(),
        p_page: isError ? page.trim() || null : null, p_screenshot: isError ? screenshot : null,
      })
      if (failure) throw failure
      if (data !== request.current) throw new Error('Submission could not be verified. Please retry.')
      setReference(data)
    } catch (err) {
      setError((err as { message?: string }).message || 'Could not submit feedback. Please retry.')
    } finally { setBusy(false) }
  }

  return <div className="mx-auto max-w-2xl px-4 pt-7 pb-28 sm:px-6 md:pb-12">
    <Link to="/settings" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4"/> Back to More</Link>
    <div className="mt-6 flex items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-6 w-6"/></div>
      <div><h1 className="text-2xl font-bold text-slate-900">{isError ? 'Report an error' : 'Request a feature'}</h1><p className="mt-1 text-sm text-slate-600">{isError ? 'Tell us what went wrong.' : 'Tell us what would make ColeInvoice better for you.'}</p></div>
    </div>
    {reference ? <div className="card mt-6 p-6 text-center" role="status">
      <CheckCircle className="mx-auto h-12 w-12 text-green-600"/>
      <h2 className="mt-4 text-xl font-bold">Thank you for your feedback!</h2>
      <p className="mt-2 text-sm text-slate-600">Your submission has been saved. We'll email you about your request at your registered email address.</p>
      <p className="mt-3 break-all text-xs text-slate-500">Reference: {reference}</p>
      <Link to="/settings" className="btn-primary mt-6">Back to More</Link>
    </div> : <form onSubmit={submit} className="card mt-6 space-y-5 p-5 sm:p-6">
      {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div><label className="label-field" htmlFor="feedback-title">Title</label><input required id="feedback-title" className="input-field" maxLength={120} minLength={3} value={title} onChange={e=>setTitle(e.target.value)} placeholder={isError?'e.g. PDF export fails':'e.g. Recurring invoices'} disabled={busy}/></div>
      {isError && <div><label htmlFor="feedback-page" className="label-field">Page or feature affected (optional)</label><input id="feedback-page" maxLength={120} className="input-field" value={page} onChange={e=>setPage(e.target.value)} placeholder="e.g. Invoice editor" disabled={busy}/></div>}
      <div><label htmlFor="feedback-description" className="label-field">Description</label><textarea required id="feedback-description" rows={6} className="input-field" minLength={10} maxLength={4000} value={description} disabled={busy} onChange={e=>setDescription(e.target.value)} placeholder={isError?'Describe what happened and how we can reproduce it.':'Describe the feature and how it would help you.'}/><p className="mt-1 text-right text-xs text-slate-500">{description.length}/4000</p></div>
      {isError && <div>
        <label htmlFor="feedback-image" className="label-field">Screenshot (optional)</label>
        <input id="feedback-image" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy||preparing} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-3 file:font-semibold file:text-brand-700" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value='';if(!file)return
          uploading.current=true;setPreparing(true);setError('')
          try{setScreenshot(await prepareFeedbackScreenshot(file))}
          catch(err){setError((err as Error).message)}
          finally{uploading.current=false;setPreparing(false)}
        }}/>
        {preparing && <p className="mt-2 text-sm text-slate-500">Preparing screenshot…</p>}
        {screenshot && <div className="mt-3 rounded-xl border border-slate-200 p-3">
          <img src={screenshot} alt="Screenshot preview" className="mx-auto max-h-72 max-w-full object-contain"/>
          <button type="button" className="mt-3 inline-flex items-center gap-1 text-sm text-red-700" onClick={()=>setScreenshot(null)} disabled={busy||preparing}><X className="h-4 w-4"/> Remove screenshot</button>
        </div>}
        <p className="mt-2 text-xs text-slate-500">Remove any private client information, passwords or payment details before attaching.</p>
      </div>}
      <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 break-words">We'll respond to <strong>{user?.email}</strong>. Your feedback is private and visible to ColeInvoice administrators only.</p>
      <button type="submit" className="btn-primary w-full" disabled={busy||preparing}><Send className="h-4 w-4"/>{busy?'Submitting…':isError?'Submit error report':'Submit feature request'}</button>
    </form>}
  </div>
}
