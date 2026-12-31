import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { Crown, Download, FileImage, FileText, MoreHorizontal, Pencil, Share2, SlidersHorizontal, ZoomIn, Wallet, CheckCircle2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { recordPlatformActivity } from '../lib/platformActivity'
import { getPdfDownloadStatus, getSubscriptionStatus, recordPdfDownload, type PdfDownloadStatus } from '../lib/subscription'
import { previewImageFile, previewPdfFile } from '../lib/previewExport'
import { deliverFile, isIOSDevice } from '../lib/image'
import { calculateTotal, formatCurrency, generateDocNumber } from '../lib/calculations'
import type { DocumentData, InvoicePayment } from '../lib/types'
import { InvoicePreview } from '../components/InvoicePreview'
import { ScreenHeader, Sheet, Notice, Field } from '../components/WorkspaceUI'
import { templateFor } from '../lib/templates'

type SheetName = 'status' | 'share' | 'download' | 'payment' | 'more' | ''
const today = () => new Date().toISOString().slice(0, 10)

export default function DocumentView() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [doc, setDoc] = useState<DocumentData | null>(null)
  const [payments, setPayments] = useState<InvoicePayment[]>([])
  const [loading, setLoading] = useState(true)
  const location = useLocation()
  const [notification, setNotification] = useState({ message: '', success: false })
  const { message: notice, success: noticeSuccess } = notification
  const previewRef = useRef<HTMLDivElement>(null)
  const [preparedPdf, setPreparedPdf] = useState<File | null>(null)
  const [preparedImage, setPreparedImage] = useState<File | null>(null)
  const setNotice = (message: string, success = false) => setNotification({ message, success })
  useEffect(() => {
    if (location.state?.saved) {
      setNotice('Document saved successfully.', true)
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location.state, location.pathname, location.search, navigate])
  const [sheet, setSheet] = useState<SheetName>('')
  const [busy, setBusy] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [pdfUsage, setPdfUsage] = useState<PdfDownloadStatus | null>(null)
  const [usageLoading, setUsageLoading] = useState(false)
  const [usageError, setUsageError] = useState('')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(today())
  const [paymentMethod, setPaymentMethod] = useState('')
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')

  const refreshDocument = useCallback(async (): Promise<DocumentData | null> => {
    if (!user || !id) return null
    const { data, error } = await supabase.from('documents').select('*').eq('id', id).eq('user_id', user.id).single()
    if (error) throw error
    const nextDoc = data as DocumentData
    setDoc(nextDoc)
    if (nextDoc.type === 'invoice') {
      const result = await supabase.from('invoice_payments').select('*').eq('document_id', id).eq('user_id', user.id).order('paid_at', { ascending: false })
      if (result.error) throw result.error
      setPayments((result.data || []) as InvoicePayment[])
    } else setPayments([])
    return nextDoc
  }, [id, user?.id])

  useEffect(() => {
    let active = true
    setLoading(true)

    refreshDocument().then(async loadedDoc => {
      if (!active || !loadedDoc) return

      const url = new URL(window.location.href)
      const paymentIntent = url.searchParams.get('recordPayment')
      if (paymentIntent !== 'partial' && paymentIntent !== 'full') return

      // Remove the one-time intent so a page refresh cannot open a second payment form.
      url.searchParams.delete('recordPayment')
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)

      if (loadedDoc.type !== 'invoice' || loadedDoc.template_id === 'corporate-write-in') return

      let currentDoc = loadedDoc

      // The SQL RPC correctly rejects Draft invoices. Issue it as Unpaid first.
      if (currentDoc.status === 'draft') {
        const { error } = await supabase.from('documents')
          .update({ status: 'unpaid', updated_at: new Date().toISOString() })
          .eq('id', currentDoc.id)
          .eq('user_id', user!.id)

        if (error) throw error

        currentDoc = { ...currentDoc, status: 'unpaid' }
        if (active) setDoc(currentDoc)
      }

      if (!active) return

      const balanceDue = Math.max(0, calculateTotal(currentDoc).total - Number(currentDoc.amount_paid || 0))
      if (balanceDue <= 0) {
        setNotice('This invoice is already fully paid.')
        return
      }

      setPaymentAmount(paymentIntent === 'full' ? balanceDue.toFixed(2) : '')
      setPaymentDate(today())
      setPaymentMethod('')
      setPaymentReference('')
      setPaymentNotes('')
      setSheet('payment')
    }).catch(error => {
      if (active) setNotice(error instanceof Error ? error.message : 'Unable to load this document.')
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => { active = false }
  }, [refreshDocument, user?.id])

  useEffect(() => { setPreparedImage(null); setPreparedPdf(null) }, [doc])

  const refreshPdfUsage = useCallback(async () => {
    setUsageError('')
    try {
      const usage = await getPdfDownloadStatus()
      setPdfUsage(usage)
      return usage
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not check your monthly PDF limit.'
      setUsageError(message)
      setPdfUsage(null)
      throw error
    }
  }, [])

  async function openExportSheet(kind: 'share' | 'download') {
    if (busy) return
    setPreparedImage(null)
    setPreparedPdf(null)
    setSheet(kind)
    setPdfUsage(null)
    setUsageLoading(true)
    try { await refreshPdfUsage() }
    catch { /* The PDF action remains disabled until its limit can be verified. */ }
    finally { setUsageLoading(false) }
  }

  async function exportImage(action: 'share' | 'download') {
    if (!doc || busy) return
    setBusy(true)
    setNotice('')
    try {
      const subscription = await getSubscriptionStatus()
      if (templateFor(doc.template_id).premium && !subscription.is_premium) {
        throw new Error('This invoice uses a Premium template. Renew Premium or select a free template before exporting.')
      }
      const file = await previewImageFile(previewRef.current, doc, !subscription.is_premium)
      if (action === 'share' || isIOSDevice()) { setPreparedImage(file); return }
      const result = await deliverFile(file, action)
      setSheet('')
      if (result === 'shared') setNotice('Choose Save Image from the share sheet to save the PNG to Photos.', true)
      else setNotice('Invoice image downloaded successfully.', true)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') { setSheet(''); setNotice((error as Error).message || 'Image export failed.') }
    } finally { setBusy(false) }
  }

  async function deliverPreparedImage() {
    if (!preparedImage || busy) return
    setBusy(true)
    try {
      // Call native sharing directly from the second tap, before any network or canvas work.
      const result = await deliverFile(preparedImage, sheet === 'download' ? 'download' : 'share')
      setPreparedImage(null)
      setSheet('')
      setNotice(result === 'shared' ? (sheet === 'download' ? 'Image save/share sheet completed.' : 'Share request completed.') : 'Image downloaded. Open it from your downloads.', true)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') { setSheet(''); setNotice((error as Error).message || 'Could not share the image.') }
    } finally { setBusy(false) }
  }

  async function exportPdf(action: 'share' | 'download') {
    if (!doc || busy) return
    setBusy(true)
    setNotice('')
    try {
      const subscription = await getSubscriptionStatus()
      if (templateFor(doc.template_id).premium && !subscription.is_premium) {
        throw new Error('This invoice uses a Premium template. Renew Premium or select a free template before exporting.')
      }
      const file = await previewPdfFile(previewRef.current, doc, !subscription.is_premium)
      const result = await recordPdfDownload()
      if (!result) throw new Error('Could not verify your PDF allowance. Check your connection and try again.')
      if (!result.allowed) {
        await refreshPdfUsage().catch(() => undefined)
        throw new Error('Your monthly PDF limit has been reached. Image downloads and sharing are still unlimited.')
      }
      if (result.needs_watermark === subscription.is_premium) throw new Error('Your plan status changed. Please retry the PDF export.')
      if (action === 'share' || isIOSDevice()) { setPreparedPdf(file); await refreshPdfUsage().catch(() => undefined); return }
      const delivery = await deliverFile(file, action)
      recordPlatformActivity('pdf_export')
      await refreshPdfUsage().catch(() => undefined)
      setSheet('')
      if (delivery === 'shared') setNotice('Choose Save to Files from the iPhone share sheet to save your PDF.', true)
      else setNotice('PDF downloaded successfully.', true)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNotice((error as Error).message || 'PDF export failed.')
    } finally { setBusy(false) }
  }

  async function deliverPreparedPdf() {
    if (!preparedPdf || busy) return
    setBusy(true)
    try {
      const result = await deliverFile(preparedPdf, sheet === 'download' ? 'download' : 'share')
      recordPlatformActivity('pdf_export')
      setPreparedPdf(null); setSheet('')
      setNotice(result === 'shared' ? (sheet === 'download' ? 'PDF save/share sheet completed.' : 'Share request completed.') : 'PDF downloaded. Open it from your downloads.', true)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNotice((error as Error).message || 'Could not share the PDF.')
    } finally { setBusy(false) }
  }

  async function updateStatus(status: string) {
    if (!doc || !user) return
    if (doc.type === 'invoice' && Number(doc.amount_paid || 0) > 0) {
      setNotice('Invoice payment status is controlled by the recorded payments.')
      setSheet('')
      return
    }
    if (doc.type === 'invoice' && (status === 'paid' || status === 'partially_paid')) {
      setNotice('Record a payment to update an invoice to Partially Paid or Paid.')
      setSheet('')
      return
    }
    const { error } = await supabase.from('documents').update({ status, updated_at: new Date().toISOString() }).eq('id', doc.id).eq('user_id', user.id)
    if (error) setNotice(error.message)
    else setDoc({ ...doc, status })
    setSheet('')
  }

  async function beginPayment(mode: 'partial' | 'full') {
    if (!doc || !user || busy || doc.type !== 'invoice') return

    let currentDoc = doc

    // Allow payment recording directly from Draft, but issue the invoice first.
    if (currentDoc.status === 'draft') {
      setBusy(true)
      try {
        const { error } = await supabase.from('documents')
          .update({ status: 'unpaid', updated_at: new Date().toISOString() })
          .eq('id', currentDoc.id)
          .eq('user_id', user.id)

        if (error) throw error

        currentDoc = { ...currentDoc, status: 'unpaid' }
        setDoc(currentDoc)
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Could not issue this invoice.')
        return
      } finally {
        setBusy(false)
      }
    }

    const balanceDue = Math.max(0, calculateTotal(currentDoc).total - Number(currentDoc.amount_paid || 0))
    if (balanceDue <= 0) {
      setNotice('This invoice is already fully paid.')
      setSheet('')
      return
    }

    setPaymentAmount(mode === 'full' ? balanceDue.toFixed(2) : '')
    setPaymentDate(today())
    setPaymentMethod('')
    setPaymentReference('')
    setPaymentNotes('')
    setSheet('payment')
  }

  async function recordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!doc || !user || busy) return
    const total = calculateTotal(doc).total
    const paid = Number(doc.amount_paid || 0)
    const balance = Math.max(0, total - paid)
    const amount = Math.round(Number(paymentAmount) * 100) / 100
    if (!Number.isFinite(amount) || amount <= 0) { setNotice('Enter a payment amount greater than zero.'); return }
    if (amount > balance + 0.001) { setNotice(`The payment cannot exceed the remaining balance of ${formatCurrency(balance, doc.currency)}.`); return }
    setBusy(true)
    setNotice('')
    try {
      const paidAt = new Date(`${paymentDate}T12:00:00`).toISOString()
      const { data, error } = await supabase.rpc('record_invoice_payment', {
        p_document_id: doc.id,
        p_amount: amount,
        p_paid_at: paidAt,
        p_method: paymentMethod.trim() || null,
        p_reference: paymentReference.trim() || null,
        p_notes: paymentNotes.trim() || null,
      })
      if (error) throw error
      if (data?.error) throw new Error(String(data.error))
      await refreshDocument()
      setPaymentAmount('')
      setPaymentDate(today())
      setPaymentMethod('')
      setPaymentReference('')
      setPaymentNotes('')
      setSheet('')
      setNotice(`Payment recorded. Invoice status is now ${String(data?.status || 'updated').replace('_', ' ')}.`, true)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not record this payment.')
    } finally { setBusy(false) }
  }

  async function duplicate() {
    if (!doc || !user || busy) return
    setBusy(true)
    const { id: _id, user_id: _uid, created_at: _created, updated_at: _updated, amount_paid: _amountPaid, ...draft } = doc
    const { data, error } = await supabase.from('documents').insert({ ...draft, doc_number: generateDocNumber(doc.type), status: 'draft', amount_paid: 0 }).select('id').single()
    setBusy(false)
    if (error) setNotice(error.message)
    else navigate(`/documents/${data.id}/edit`)
  }

  async function remove() {
    if (!doc || !user || !window.confirm('Permanently delete this document?')) return
    const { error } = await supabase.from('documents').delete().eq('id', doc.id).eq('user_id', user.id)
    if (error) setNotice(error.message)
    else navigate('/documents')
  }

  if (loading) return <p className="p-16 text-center">Loading document…</p>
  if (!doc) return <div className="p-8"><Notice>{notice || 'Document not found'}</Notice><Link to="/documents" className="btn-secondary mt-4">Back to documents</Link></div>

  const title = doc.type[0].toUpperCase() + doc.type.slice(1)
  const totals = calculateTotal(doc)
  const total = totals.total
  const amountPaid = doc.type === 'invoice' ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? total : 0))) : 0
  const balance = Math.max(0, total - amountPaid)
  const isInvoice = doc.type === 'invoice'
  const isBlankTemplate = doc.template_id === 'blank'
  const isCorporateWriteIn = doc.template_id === 'corporate-write-in'
  const hasRecordedPayment = amountPaid > 0
  const pdfDisabled = usageLoading || !pdfUsage || !pdfUsage.allowed
  const statusLabel = doc.status.replace(/_/g, ' ')

  return <div className="mx-auto max-w-5xl px-4 pb-5">
    <ScreenHeader title={isCorporateWriteIn ? 'Corporate Write-In Invoice' : isBlankTemplate ? 'Blank Invoice' : doc.doc_number} right={<><Link to="/pricing" className="icon-button" aria-label="Premium"><Crown className="text-amber-500"/></Link><button className="icon-button" aria-label="Zoom preview" onClick={() => setZoom(value => !value)}><ZoomIn size={21}/></button></>}/>
    <div className={`grid gap-5 ${zoom ? '' : 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'}`}>
      <div ref={previewRef} className="rounded-2xl bg-[#e5eaf3] p-3 sm:p-6"><InvoicePreview doc={doc}/></div>
      <div className="space-y-3">
        {notice && <Notice success={noticeSuccess}>{notice}</Notice>}
        <section className="workspace-card p-5">
          {isBlankTemplate || isCorporateWriteIn ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-900">{isCorporateWriteIn ? 'Corporate write-in invoice' : 'Blank printable invoice'}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{isCorporateWriteIn ? 'Your saved business profile appears under Bill From. Bill To, address, number, date, item details and all prices remain blank for handwriting after printing.' : 'All writing spaces are empty. Download the PDF for printing, or download the image for a quick copy.'}</p>
            </div>
          ) : (
            <>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-slate-500">{doc.due_date ? `Due ${doc.due_date}` : 'Due on receipt'}</span>
            <button className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${doc.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : doc.status === 'partially_paid' ? 'bg-amber-50 text-amber-800' : doc.status === 'unpaid' ? 'bg-rose-50 text-rose-700' : 'bg-brand-50 text-brand-700'}`} onClick={() => setSheet('status')}>{statusLabel} ▾</button>
          </div>
          <p className="mt-3 text-3xl font-extrabold">{formatCurrency(total, doc.currency)}</p>
          <p className="mt-2 font-semibold">{doc.to_name || 'No client'}</p>
          {isInvoice && <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Amount paid</span><strong className="text-emerald-700">{formatCurrency(amountPaid, doc.currency)}</strong></div>
            <div className="mt-2 flex items-center justify-between text-sm"><span className="text-slate-500">Balance remaining</span><strong>{formatCurrency(balance, doc.currency)}</strong></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${total > 0 ? Math.min(100, amountPaid / total * 100) : 0}%` }}/></div>
            {balance > 0 && <div className="mt-4 grid grid-cols-2 gap-2">
              <button disabled={busy} className="btn-primary w-full" onClick={() => void beginPayment('partial')}><Wallet size={17}/> Part payment</button>
              <button disabled={busy} className="btn-secondary w-full" onClick={() => void beginPayment('full')}>Pay full balance</button>
            </div>}
            {doc.status === 'paid' && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle2 size={15}/> Fully paid</p>}
          </div>}
          <p className="mt-3 text-xs text-slate-500">Delivery status is not tracked by the app.</p>
            </>
          )}
          <button disabled={busy} className="btn-primary mt-5 w-full" onClick={() => void openExportSheet('share')}><Share2 size={19}/> Share {title}</button>
          <div className="mt-6 grid grid-cols-5 gap-1">
            <Action icon={<Download size={20}/>} label="Download" onClick={() => void openExportSheet('download')}/>
            <Action icon={<Share2 size={20}/>} label="Share" onClick={() => void openExportSheet('share')}/>
            <Link className="doc-action" to={`/documents/${id}/edit`}><span><Pencil size={20}/></span>Edit</Link>
            <Link className="doc-action" to={`/documents/${id}/edit?panel=templates`}><span><SlidersHorizontal size={20}/></span>Customize</Link>
            <Action icon={<MoreHorizontal size={20}/>} label="More" onClick={() => setSheet('more')}/>
          </div>
        </section>

        {isInvoice && !isBlankTemplate && !isCorporateWriteIn && <section className="workspace-card p-5">
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold">Payment history</h2><span className="text-xs text-slate-500">{payments.length} {payments.length === 1 ? 'payment' : 'payments'}</span></div>
          {payments.length ? <div className="mt-3 divide-y divide-slate-100">{payments.map(payment => <div key={payment.id} className="flex items-start justify-between gap-3 py-3"><div className="min-w-0"><p className="font-semibold">{formatCurrency(Number(payment.amount), doc.currency)}</p><p className="mt-1 text-xs text-slate-500">{new Date(payment.paid_at).toLocaleDateString()} {payment.method ? `· ${payment.method}` : ''}</p>{payment.reference && <p className="mt-1 truncate text-xs text-slate-400">Ref: {payment.reference}</p>}</div><span className="text-xs font-semibold text-emerald-700">Received</span></div>)}</div> : <p className="mt-3 text-sm text-slate-500">{doc.status === 'paid' && amountPaid > 0 ? 'This invoice was already marked Paid before payment history was added. New payment records will appear here.' : 'No payments have been recorded yet.'}</p>}
        </section>}
      </div>
    </div>

    {sheet === 'status' && <Sheet title="Payment status" onClose={() => setSheet('')}>
      {isInvoice ? <div className="space-y-3">
        <p className="text-sm text-slate-600">Choose Draft or Unpaid, or record a payment. ColeInvoice applies the correct status and stamp automatically.</p>
        {!hasRecordedPayment ? <div className="space-y-2">
          <button className="btn-secondary w-full text-left" onClick={() => void updateStatus('draft')}>Draft</button>
          <button className="btn-secondary w-full text-left" onClick={() => void updateStatus('unpaid')}>Unpaid</button>
        </div> : <div className="rounded-xl bg-slate-50 p-4">
          <p className="font-bold capitalize">{statusLabel}</p>
          <p className="mt-1 text-sm text-slate-500">{formatCurrency(amountPaid, doc.currency)} received of {formatCurrency(total, doc.currency)}.</p>
        </div>}
        {balance > 0 && <div className="space-y-2 pt-1">
          <button disabled={busy} className="btn-secondary w-full text-left" onClick={() => void beginPayment('partial')}>
            <strong className="block">Partially Paid</strong>
            <span className="mt-1 block text-xs font-normal text-slate-500">Enter the amount received. A rectangular red stamp is applied automatically.</span>
          </button>
          <button disabled={busy} className="btn-secondary w-full text-left" onClick={() => void beginPayment('full')}>
            <strong className="block">Paid</strong>
            <span className="mt-1 block text-xs font-normal text-slate-500">Record the remaining balance. A circular red stamp is applied automatically.</span>
          </button>
        </div>}
      </div> : <div className="space-y-2">{['draft', 'unpaid', 'paid'].map(status => <button key={status} className="btn-secondary w-full capitalize" onClick={() => void updateStatus(status)}>{status}</button>)}</div>}
    </Sheet>}

    {(sheet === 'share' || sheet === 'download') && <Sheet title={sheet === 'share' ? 'Share document' : 'Download document'} onClose={() => { if (!busy) setSheet('') }}>
      <div className="space-y-3">
        <button disabled={busy} className="flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-left transition-colors hover:bg-blue-100 disabled:opacity-60" onClick={() => void (preparedImage ? deliverPreparedImage() : exportImage(sheet === 'share' ? 'share' : 'download'))}>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-brand-600"><FileImage size={22}/></span>
          <span className="min-w-0 flex-1"><strong className="block">{preparedImage ? (sheet === 'download' ? 'Image ready — tap to save' : 'Image ready — tap to share') : busy ? 'Preparing file…' : sheet === 'share' ? 'Share as Image' : 'Download as Image'}</strong><span className="mt-1 block text-xs text-slate-600">{preparedImage ? 'Tap to open your device share menu' : 'High-quality PNG · Unlimited'}</span></span>
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-extrabold text-emerald-700">UNLIMITED</span>
        </button>

        <button disabled={busy || (pdfDisabled && !(preparedPdf))} className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${pdfDisabled && !(preparedPdf) ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-60 grayscale' : 'border-slate-200 bg-white hover:bg-slate-50'}`} onClick={() => void (preparedPdf ? deliverPreparedPdf() : exportPdf(sheet === 'share' ? 'share' : 'download'))}>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-600"><FileText size={22}/></span>
          <span className="min-w-0 flex-1"><strong className="block">{preparedPdf ? (sheet === 'download' ? 'PDF ready — tap to save' : 'PDF ready — tap to share') : sheet === 'share' ? 'Share as PDF' : 'Download as PDF'}</strong><span className="mt-1 block text-xs">{usageLoading ? 'Checking monthly PDF allowance…' : pdfUsage?.is_premium ? 'Premium · Unlimited PDF exports' : pdfUsage ? `${pdfUsage.used} of ${pdfUsage.limit} PDF exports used this month` : 'Could not verify your PDF allowance'}</span></span>
          {pdfUsage?.is_premium ? <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-extrabold text-emerald-700">UNLIMITED</span> : <span className="text-xs font-bold">{pdfUsage ? `${pdfUsage.remaining} left` : '—'}</span>}
        </button>
        {usageError && <Notice>{usageError}</Notice>}
        {pdfUsage && !pdfUsage.is_premium && pdfUsage.remaining <= 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Monthly PDF limit reached.</strong><p className="mt-1">Your {pdfUsage.limit} monthly PDF exports have been used. Image downloads and sharing remain unlimited.</p><Link to="/pricing" onClick={() => setSheet('')} className="mt-2 inline-flex font-bold underline">Explore Premium</Link></div>}
        <p className="text-xs leading-5 text-slate-500">On iPhone, the system share sheet opens for file saving. Choose Save Image for PNG files or Save to Files for PDFs.</p>
      </div>
    </Sheet>}

    {sheet === 'payment' && <Sheet title="Record invoice payment" onClose={() => setSheet('')}>
      <form className="space-y-4" onSubmit={event => void recordPayment(event)}>
        <div className="rounded-xl bg-slate-50 p-3 text-sm"><div className="flex justify-between"><span className="text-slate-500">Invoice total</span><strong>{formatCurrency(total, doc.currency)}</strong></div><div className="mt-2 flex justify-between"><span className="text-slate-500">Already paid</span><strong className="text-emerald-700">{formatCurrency(amountPaid, doc.currency)}</strong></div><div className="mt-2 flex justify-between"><span className="text-slate-500">Balance due</span><strong>{formatCurrency(balance, doc.currency)}</strong></div></div>
        <Field label="Amount received"><input required autoFocus className="input-field" type="number" min="0.01" max={balance} step="0.01" inputMode="decimal" placeholder="Enter amount received" value={paymentAmount} onChange={event => setPaymentAmount(event.target.value)}/></Field>
        <button type="button" className="text-sm font-semibold text-brand-700 underline" onClick={() => setPaymentAmount(balance.toFixed(2))}>Use the full remaining balance</button>
        <Field label="Payment date"><input required className="input-field" type="date" value={paymentDate} onChange={event => setPaymentDate(event.target.value)}/></Field>
        <Field label="Payment method (optional)"><input className="input-field" placeholder="Bank transfer, cash, POS…" value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}/></Field>
        <Field label="Reference (optional)"><input className="input-field" placeholder="Transaction reference" value={paymentReference} onChange={event => setPaymentReference(event.target.value)}/></Field>
        <Field label="Notes (optional)"><textarea className="input-field min-h-20" placeholder="Additional payment details" value={paymentNotes} onChange={event => setPaymentNotes(event.target.value)}/></Field>
        <button type="submit" disabled={busy || !paymentAmount || Number(paymentAmount) <= 0 || Number(paymentAmount) > balance} className="btn-primary w-full">{busy ? 'Recording payment…' : 'Record payment'}</button>
      </form>
    </Sheet>}

    {sheet === 'more' && <Sheet title="Document actions" onClose={() => setSheet('')}><div className="space-y-3"><button disabled={busy} className="btn-secondary w-full" onClick={() => void duplicate()}>Duplicate document</button><button className="btn-danger w-full" onClick={() => void remove()}>Delete document</button></div></Sheet>}
  </div>
}

function Action({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return <button type="button" className="doc-action" onClick={onClick}><span>{icon}</span>{label}</button>
}
