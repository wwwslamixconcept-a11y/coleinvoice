import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getSubscriptionStatus, recordPdfDownload, type SubscriptionInfo } from '../lib/subscription'
import { uploadLogo } from '../lib/storage'
import { generatePDF } from '../lib/pdf'
import { calculateTotal, formatCurrency, createEmptyDocument, CURRENCIES } from '../lib/calculations'
import type { DocumentData, LineItem, Customer } from '../lib/types'
import TemplateGallery from '../components/TemplateGallery'
import { AlertCircle, ArrowLeft, ChevronDown, ChevronRight, Check, CheckCircle, Crown, FileText, LayoutTemplate, MoreVertical, Plus, Receipt, Send, Trash2, Upload, UserPlus, Users, X } from 'lucide-react'

export type TemplateId = 'classic' | 'blue' | 'green'

export default function DocumentEditor() {
  const { type, id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [doc, setDoc] = useState<DocumentData | null>(null)
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showTemplates, setShowTemplates] = useState(false)
  const [showClientForm, setShowClientForm] = useState(false)
  const [showClients, setShowClients] = useState(false)
  const [template, setTemplate] = useState<TemplateId>('classic')
  const previewRef = useRef<HTMLDivElement>(null)
  const docType = (type as DocumentData['type']) || 'invoice'

  useEffect(() => {
    let active = true
    Promise.all([
      getSubscriptionStatus(),
      id ? loadDocument(id) : Promise.resolve(createEmptyDocument(docType)),
      supabase.from('customers').select('*').order('name'),
    ]).then(async ([sub, loaded, customerResult]) => {
      if (!active) return
      setSubscription(sub)
      setCustomers((customerResult.data || []) as Customer[])
      if (id) setDoc(loaded as DocumentData)
      else {
        const { data: business } = await supabase.from('profiles').select('business_name, business_email, business_phone, business_address, business_logo_url').maybeSingle()
        const empty = loaded as DocumentData
        setDoc(business ? { ...empty, from_name: business.business_name || '', from_email: business.business_email || '', from_phone: business.business_phone || '', from_address: business.business_address || '', logo_url: business.business_logo_url || null } : empty)
      }
      setLoading(false)
    })
    return () => { active = false }
  }, [id, docType])

  async function loadDocument(documentId: string): Promise<DocumentData | null> {
    const { data, error: loadError } = await supabase.from('documents').select('*').eq('id', documentId).maybeSingle()
    if (loadError || !data) { setError('Document not found.'); return null }
    const value = data as DocumentData
    const items = typeof value.items === 'string' ? JSON.parse(value.items as unknown as string) as LineItem[] : value.items
    return { ...value, items: Array.isArray(items) ? items : [] }
  }

  const updateField = useCallback(<K extends keyof DocumentData>(field: K, value: DocumentData[K]) => {
    setDoc((current) => current ? { ...current, [field]: value, updated_at: new Date().toISOString() } : current)
  }, [])
  const updateItem = useCallback((itemId: string, field: keyof LineItem, value: string | number) => setDoc((current) => current ? { ...current, items: current.items.map((item) => item.id === itemId ? { ...item, [field]: value } : item) } : current), [])
  const addItem = () => setDoc((current) => current ? { ...current, items: [...current.items, { id: crypto.randomUUID(), description: '', quantity: 1, unitPrice: 0 }] } : current)
  const removeItem = (itemId: string) => setDoc((current) => current ? { ...current, items: current.items.filter((item) => item.id !== itemId) } : current)

  const applyCustomer = (customer: Customer) => {
    updateField('to_name', customer.name); updateField('to_email', customer.email || ''); updateField('to_phone', customer.phone || ''); updateField('to_address', customer.address || ''); setShowClients(false)
  }
  const saveClient = async (values: { name: string; phone: string; email: string; address: string }) => {
    const { data, error: insertError } = await supabase.from('customers').insert(values).select('*').maybeSingle()
    if (insertError || !data) { setError(insertError?.message || 'Could not save client.'); return }
    setCustomers((current) => [...current, data as Customer].sort((a, b) => a.name.localeCompare(b.name)))
    applyCustomer(data as Customer); setShowClientForm(false); setSuccess('Client saved and added to this invoice.')
  }
  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !doc || !user) return
    if (file.size > 2 * 1024 * 1024) { setError('Logo must be under 2MB.'); return }
    const { url, error: uploadError } = await uploadLogo(file, user.id)
    if (uploadError) setError(uploadError); else if (url) updateField('logo_url', url)
  }
  const payloadFor = (value: DocumentData) => ({ type: value.type, doc_number: value.doc_number, issue_date: value.issue_date, due_date: value.due_date, currency: value.currency, from_name: value.from_name, from_email: value.from_email, from_phone: value.from_phone, from_address: value.from_address, logo_url: value.logo_url, to_name: value.to_name, to_email: value.to_email, to_phone: value.to_phone, to_address: value.to_address, items: value.items, discount_type: value.discount_type, discount_value: value.discount_value, tax_rate: value.tax_rate, notes: value.notes, status: value.status })
  const handleSave = async () => {
    if (!doc || !user) return
    if (doc.items.length === 0 || doc.items.every((item) => !item.description.trim())) { setError('Add at least one item with a description.'); return }
    setSaving(true); setError(null); setSuccess(null)
    const result = id ? await supabase.from('documents').update(payloadFor(doc)).eq('id', id).select('*').maybeSingle() : await supabase.from('documents').insert(payloadFor(doc)).select('*').maybeSingle()
    if (result.error) setError(result.error.message); else if (result.data) { setSuccess('Invoice saved successfully.'); if (!id) navigate(`/documents/${result.data.id}/edit`, { replace: true }) }
    setSaving(false)
  }
  const handleDownload = async () => {
    if (!doc) return
    setDownloading(true); setError(null)
    const result = await recordPdfDownload()
    if (!result) { setError('Could not process download. Please try again.'); setDownloading(false); return }
    if (!result.allowed) { setError('Your free monthly PDF limit has been reached. Upgrade for unlimited downloads.'); setDownloading(false); return }
    try { generatePDF(doc, result.needs_watermark, 'https://swiftinvoice.app').save(`${doc.type}-${doc.doc_number}.pdf`); setSuccess(result.needs_watermark ? 'PDF downloaded with the free watermark.' : 'PDF downloaded successfully.') } catch { setError('Failed to generate PDF. Please try again.') }
    setDownloading(false)
  }

  if (loading) return <div className="flex h-96 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" /></div>
  if (!doc) return <div className="mx-auto max-w-xl px-4 py-16 text-center"><p className="text-slate-600">Invoice not found.</p><Link to="/documents" className="mt-4 inline-block text-brand-600">Back to invoices</Link></div>
  const totals = calculateTotal(doc)
  const title = doc.type === 'invoice' ? 'Invoice' : doc.type === 'receipt' ? 'Receipt' : 'Estimate'

  return <div className="app-canvas"><div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 lg:px-8">
    <header className="mb-5 flex items-center justify-between"><div className="flex items-center gap-3"><Link to="/documents" className="rounded-xl p-2 text-slate-500 hover:bg-white"><ArrowLeft className="h-5 w-5" /></Link><div><p className="section-label">Workspace</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0b1740]">Create {title}</h1></div></div><button className="rounded-xl p-2 text-slate-500 hover:bg-white"><MoreVertical className="h-5 w-5" /></button></header>
    {error && <Alert message={error} tone="error" onClose={() => setError(null)} />}{success && <Alert message={success} tone="success" onClose={() => setSuccess(null)} />}
    <div className="mb-4 flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm"><div><p className="font-extrabold text-[#0b1740]">{doc.doc_number}</p><p className="text-sm text-slate-500">Due {doc.due_date ? new Date(doc.due_date).toLocaleDateString() : 'on receipt'}</p></div><ChevronRight className="h-5 w-5 text-slate-400" /></div>
    <button onClick={() => setShowTemplates(true)} className="mb-4 flex w-full items-center justify-between rounded-2xl bg-white p-4 text-left shadow-sm"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><LayoutTemplate className="h-5 w-5" /></div><div><p className="font-bold text-[#0b1740]">Templates</p><p className="text-sm text-slate-500">{template === 'classic' ? 'Classic blue' : template === 'blue' ? 'Clean blue' : 'Modern green'}</p></div></div><ChevronRight className="h-5 w-5 text-slate-400" /></button>
    <section className="card mb-4 p-2"><EditorCard icon={<Users className="h-5 w-5" />} tone="blue" title="Bill To" subtitle={doc.to_name || 'Add client'} onClick={() => setShowClientForm(true)} /><div className="my-1 border-t border-dashed border-slate-200" /><EditorCard icon={<FileText className="h-5 w-5" />} tone="green" title="Items" subtitle={`${doc.items.length} item${doc.items.length === 1 ? '' : 's'} · ${formatCurrency(totals.subtotal, doc.currency)}`} onClick={() => previewRef.current?.scrollIntoView({ behavior: 'smooth' })} /><div className="my-1 border-t border-dashed border-slate-200" /><EditorCard icon={<Receipt className="h-5 w-5" />} tone="amber" title="Adjustment" subtitle={doc.discount_value || doc.tax_rate ? 'Discount and tax added' : 'Add discount, tax and shipping'} onClick={() => previewRef.current?.scrollIntoView({ behavior: 'smooth' })} /></section>
    <div className="mb-4 grid grid-cols-2 gap-3"><SummaryRow label="Subtotal" value={formatCurrency(totals.subtotal, doc.currency)} /><SummaryRow label="Total" value={formatCurrency(totals.total, doc.currency)} strong /></div>
    <section className="card mb-4 p-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-extrabold text-[#0b1740]">Invoice details</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize text-slate-600">{doc.status}</span></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Invoice number"><input className="input-field" value={doc.doc_number} onChange={(event) => updateField('doc_number', event.target.value)} /></Field><Field label="Currency"><select className="input-field" value={doc.currency} onChange={(event) => updateField('currency', event.target.value)}>{CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}</select></Field><Field label="Issue date"><input type="date" className="input-field" value={doc.issue_date} onChange={(event) => updateField('issue_date', event.target.value)} /></Field><Field label="Due date"><input type="date" className="input-field" value={doc.due_date || ''} onChange={(event) => updateField('due_date', event.target.value || null)} /></Field></div></section>
    <section className="card mb-4 p-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-extrabold text-[#0b1740]">Your business</h2><label className="btn-secondary cursor-pointer px-3 py-2 text-xs"><Upload className="h-3 w-3" /> Logo<input type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleLogoUpload} /></label></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Business name"><input className="input-field" value={doc.from_name} onChange={(event) => updateField('from_name', event.target.value)} placeholder="Your business" /></Field><Field label="Email"><input className="input-field" value={doc.from_email} onChange={(event) => updateField('from_email', event.target.value)} placeholder="you@business.com" /></Field><Field label="Phone"><input className="input-field" value={doc.from_phone} onChange={(event) => updateField('from_phone', event.target.value)} placeholder="Optional" /></Field><Field label="Address"><input className="input-field" value={doc.from_address} onChange={(event) => updateField('from_address', event.target.value)} placeholder="Optional" /></Field></div></section>
    <section className="card mb-4 p-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-extrabold text-[#0b1740]">Items</h2><button onClick={addItem} className="btn-secondary px-3 py-2 text-xs"><Plus className="h-3 w-3" /> Add item</button></div><div className="space-y-3">{doc.items.map((item) => <div key={item.id} className="rounded-xl border border-slate-200 p-3"><div className="grid gap-3 sm:grid-cols-[1fr_100px_120px_auto]"><input className="input-field" placeholder="Description" value={item.description} onChange={(event) => updateItem(item.id, 'description', event.target.value)} /><input type="number" min="0" className="input-field" placeholder="Qty" value={item.quantity} onChange={(event) => updateItem(item.id, 'quantity', Number(event.target.value) || 0)} /><input type="number" min="0" step="0.01" className="input-field" placeholder="Price" value={item.unitPrice} onChange={(event) => updateItem(item.id, 'unitPrice', Number(event.target.value) || 0)} /><button onClick={() => removeItem(item.id)} disabled={doc.items.length === 1} className="flex items-center justify-center rounded-xl p-2 text-red-400 hover:bg-red-50 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button></div><p className="mt-2 text-right text-sm font-bold text-slate-600">{formatCurrency(item.quantity * item.unitPrice, doc.currency)}</p></div>)}</div></section>
    <section ref={previewRef} className="mb-24"><InvoicePreview doc={doc} totals={totals} template={template} /></section>
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0"><div className="mx-auto flex max-w-3xl gap-3"><button onClick={handleDownload} disabled={downloading} className="btn-secondary flex-1">{downloading ? 'Preparing...' : 'Preview PDF'}</button><button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Save invoice'}</button></div></div>
    {showClients && <ClientPicker customers={customers} onSelect={applyCustomer} onClose={() => setShowClients(false)} />}
    {showClientForm && <ClientForm onSave={saveClient} onClose={() => setShowClientForm(false)} onImport={() => { setShowClientForm(false); setShowClients(true) }} />}
    {showTemplates && <TemplateGallery current={template} premium={subscription?.is_premium ?? false} onSelect={(value) => { setTemplate(value); setShowTemplates(false) }} onClose={() => setShowTemplates(false)} />}
  </div></div>
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="label-field">{label}</span>{children}</label> }
function Alert({ message, tone, onClose }: { message: string; tone: 'error' | 'success'; onClose: () => void }) { return <div className={`mb-4 flex items-start gap-2 rounded-xl p-3 text-sm ${tone === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{tone === 'error' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />}<span className="flex-1">{message}</span><button onClick={onClose}><X className="h-4 w-4" /></button></div> }
function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) { return <div className={`rounded-2xl bg-white p-4 ${strong ? 'border-2 border-brand-100' : ''}`}><p className="text-sm font-semibold text-slate-500">{label}</p><p className={`mt-2 ${strong ? 'text-xl text-brand-600' : 'text-lg text-[#0b1740]'} font-extrabold`}>{value}</p></div> }
function EditorCard({ icon, tone, title, subtitle, onClick }: { icon: React.ReactNode; tone: 'blue' | 'green' | 'amber'; title: string; subtitle: string; onClick: () => void }) { const tones = { blue: 'bg-blue-50 text-brand-600', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600' }; return <button onClick={onClick} className="flex w-full items-center gap-3 p-3 text-left"><div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}>{icon}</div><div className="min-w-0 flex-1"><p className="font-bold text-[#0b1740]">{title}</p><p className="truncate text-sm text-slate-500">{subtitle}</p></div><div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white"><Plus className="h-4 w-4" /></div></button> }
function ClientForm({ onSave, onClose, onImport }: { onSave: (values: { name: string; phone: string; email: string; address: string }) => void; onClose: () => void; onImport: () => void }) { const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState(''); const [address, setAddress] = useState(''); const [more, setMore] = useState(false); return <Modal title="Create Client" onClose={onClose}><button onClick={onImport} className="mx-auto mb-5 flex items-center gap-2 rounded-full border border-brand-200 px-5 py-2.5 text-sm font-bold text-brand-600"><Users className="h-4 w-4" /> Import from contacts</button><div className="space-y-4 rounded-2xl bg-white p-5"><Field label="Name *"><input autoFocus required className="input-field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Client name" /></Field><Field label="Phone"><input className="input-field" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Optional" /></Field><Field label="Email"><input type="email" className="input-field" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Optional" /></Field></div><div className="mt-4 rounded-2xl bg-white p-5"><Field label="Billing address"><textarea className="input-field min-h-24" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Optional" /></Field></div><button onClick={() => setMore(!more)} className="mx-auto mt-5 flex items-center gap-2 text-sm font-bold text-[#0b1740]">{more ? 'Hide extra fields' : 'Show more fields'}<ChevronDown className={`h-4 w-4 transition-transform ${more ? 'rotate-180' : ''}`} /></button>{more && <div className="mt-4 rounded-2xl bg-white p-5"><p className="text-sm text-slate-500">Additional client fields can be added to the invoice after saving.</p></div>}<button onClick={() => name.trim() && onSave({ name: name.trim(), phone, email, address })} disabled={!name.trim()} className="btn-primary mt-6 w-full">Save client</button></Modal> }
function ClientPicker({ customers, onSelect, onClose }: { customers: Customer[]; onSelect: (customer: Customer) => void; onClose: () => void }) { return <Modal title="Choose a client" onClose={onClose}><div className="space-y-2">{customers.length ? customers.map((customer) => <button key={customer.id} onClick={() => onSelect(customer)} className="flex w-full items-center justify-between rounded-xl bg-white p-4 text-left hover:bg-brand-50"><span><strong className="block text-[#0b1740]">{customer.name}</strong><span className="text-sm text-slate-500">{customer.email || customer.phone || 'No contact details'}</span></span><ChevronRight className="h-4 w-4 text-slate-400" /></button>) : <p className="rounded-xl bg-white p-5 text-center text-sm text-slate-500">No saved clients yet.</p>}</div></Modal> }
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) { return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b1740]/40 sm:items-center sm:p-4" onClick={onClose}><div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#f3f6fc] p-5 sm:rounded-3xl" onClick={(event) => event.stopPropagation()}><div className="mb-5 flex items-center justify-between"><h2 className="text-2xl font-extrabold text-[#0b1740]">{title}</h2><button onClick={onClose} className="rounded-full bg-white p-2 text-slate-500"><X className="h-5 w-5" /></button></div>{children}</div></div> }
function TemplatePicker({ current, premium, onSelect, onClose }: { current: TemplateId; premium: boolean; onSelect: (template: TemplateId) => void; onClose: () => void }) { const free = [{ id: 'classic' as const, name: 'Classic Blue', accent: 'navy' as const }, { id: 'blue' as const, name: 'Clean Blue', accent: 'blue' as const }, { id: 'green' as const, name: 'Modern Green', accent: 'green' as const }]; return <Modal title="Select a template" onClose={onClose}><p className="mb-4 text-sm text-slate-500">Three templates are free. Premium templates are visible so you can preview the full collection.</p><div className="grid grid-cols-2 gap-3">{free.map((item) => <button key={item.id} onClick={() => onSelect(item.id)} className={`rounded-2xl border-2 bg-white p-3 text-left ${current === item.id ? 'border-brand-500' : 'border-transparent'}`}><InvoiceMockup accent={item.accent} /><p className="mt-3 text-sm font-bold text-[#0b1740]">{item.name}</p>{current === item.id && <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand-600"><Check className="h-3 w-3" /> Selected</span>}</button>)}{['Signature Gold', 'Executive Dark', 'Minimal Pro'].map((name) => <div key={name} className="relative rounded-2xl border border-slate-200 bg-white p-3"><div className="pointer-events-none opacity-60"><InvoiceMockup accent="gold" /></div><div className="absolute inset-x-3 top-3 flex items-center justify-between"><span className="rounded-full bg-[#0b1740] px-2 py-1 text-[10px] font-bold text-white">PRO</span><Crown className="h-4 w-4 text-amber-500" /></div><p className="mt-3 text-sm font-bold text-[#0b1740]">{name}</p>{premium ? <button onClick={() => onSelect('classic')} className="mt-2 text-xs font-bold text-brand-600">Use template</button> : <Link to="/pricing" onClick={onClose} className="mt-2 inline-block text-xs font-bold text-brand-600">Upgrade to unlock</Link>}</div>)}</div></Modal> }
function InvoiceMockup({ accent }: { accent: 'navy' | 'blue' | 'green' | 'gold' }) { const colors = { navy: 'bg-[#0b1740]', blue: 'bg-blue-500', green: 'bg-emerald-500', gold: 'bg-amber-400' }; return <div className="aspect-[0.72] rounded-lg border border-slate-200 bg-white p-2 shadow-sm"><div className="flex justify-between"><div><div className="h-2 w-12 rounded bg-slate-800" /><div className="mt-2 h-1 w-16 rounded bg-slate-200" /></div><div className={`h-5 w-14 rounded ${colors[accent]}`} /></div><div className={`mt-4 h-3 rounded ${colors[accent]}`} /><div className="mt-2 space-y-2">{[1, 2, 3, 4].map((line) => <div key={line} className="flex gap-2"><div className="h-1.5 flex-1 rounded bg-slate-200" /><div className="h-1.5 w-8 rounded bg-slate-100" /></div>)}</div><div className="mt-5 ml-auto h-7 w-16 rounded bg-slate-100" /></div> }

export function InvoicePreview({ doc, totals, template = 'classic' }: { doc: DocumentData; totals: { subtotal: number; discount: number; tax: number; total: number }; template?: TemplateId }) { const accent = template === 'green' ? 'text-emerald-600' : 'text-brand-600'; return <div className="card overflow-hidden"><div className="border-b border-slate-200 bg-slate-50 px-4 py-3"><p className="text-sm font-bold text-slate-600">Invoice preview</p></div><div className="bg-white p-5 sm:p-8"><div className="flex items-start justify-between gap-5"><div className="min-w-0">{doc.logo_url && <img src={doc.logo_url} alt="Business logo" className="h-14 w-14 rounded-lg object-contain" />}<p className="mt-3 break-words text-sm font-bold text-slate-900">{doc.from_name || 'Your business'}</p></div><div className="shrink-0 text-right"><h2 className={`text-2xl font-extrabold ${accent}`}>{doc.type.toUpperCase()}</h2><p className="mt-1 text-xs text-slate-500">#{doc.doc_number}</p><p className="text-xs text-slate-500">Date: {doc.issue_date}</p>{doc.due_date && <p className="text-xs text-slate-500">Due: {doc.due_date}</p>}</div></div><div className="mt-7 grid grid-cols-2 gap-3 border-y border-slate-100 py-5"><InfoBlock title="FROM" values={[doc.from_name, doc.from_email, doc.from_phone, doc.from_address]} /><InfoBlock title={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} values={[doc.to_name, doc.to_email, doc.to_phone, doc.to_address]} /></div><div className="mt-6 overflow-hidden rounded-xl border border-slate-100"><div className={`grid grid-cols-[minmax(0,1fr)_56px_82px_88px] gap-2 ${template === 'green' ? 'bg-emerald-500' : 'bg-brand-600'} px-3 py-3 text-[11px] font-bold uppercase text-white`}><span>Description</span><span className="text-right">Qty</span><span className="text-right">Price</span><span className="text-right">Amount</span></div>{doc.items.map((item) => <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_56px_82px_88px] gap-2 border-t border-slate-100 px-3 py-3 text-xs text-slate-600"><span className="min-w-0 break-words">{item.description || '—'}</span><span className="text-right">{item.quantity}</span><span className="text-right whitespace-nowrap">{formatCurrency(item.unitPrice, doc.currency)}</span><span className="text-right font-bold whitespace-nowrap">{formatCurrency(item.quantity * item.unitPrice, doc.currency)}</span></div>)}</div><div className="mt-5 ml-auto max-w-xs space-y-2 text-sm"><SummaryLine label="Subtotal" value={formatCurrency(totals.subtotal, doc.currency)} />{totals.discount > 0 && <SummaryLine label="Discount" value={`-${formatCurrency(totals.discount, doc.currency)}`} />}{doc.tax_rate > 0 && <SummaryLine label={`Tax (${doc.tax_rate}%)`} value={formatCurrency(totals.tax, doc.currency)} />}<div className={`flex justify-between border-t-2 border-slate-200 pt-3 text-base font-extrabold ${accent}`}><span>Total</span><span>{formatCurrency(totals.total, doc.currency)}</span></div></div>{doc.notes && <div className="mt-7 border-t border-slate-200 pt-4"><p className="text-xs font-bold uppercase text-slate-500">Notes</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">{doc.notes}</p></div>}</div></div> }
function InfoBlock({ title, values }: { title: string; values: Array<string | null | undefined> }) { return <div className="min-w-0"><p className="text-xs font-extrabold text-slate-900">{title}</p>{values.filter(Boolean).map((value, index) => <p key={`${value}-${index}`} className={`break-words text-sm ${index === 0 ? 'font-semibold text-slate-700' : 'text-slate-500'}`}>{value}</p>)}</div> }
function SummaryLine({ label, value }: { label: string; value: string }) { return <div className="flex justify-between gap-4 text-slate-500"><span>{label}</span><span className="whitespace-nowrap text-slate-700">{value}</span></div> }
