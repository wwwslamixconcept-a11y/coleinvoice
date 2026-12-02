import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { FileText, Receipt, Calculator, Plus, Search, Trash2, AlertCircle, SlidersHorizontal, ChevronRight } from 'lucide-react'
import { calculateTotal,formatCurrency } from '../lib/calculations'
import type { DocumentData } from '../lib/types'

export default function MyDocuments() {
  const [documents, setDocuments] = useState<DocumentData[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'invoice' | 'receipt' | 'estimate'>('all')
  const [search, setSearch] = useState('')
  const [statusFilter,setStatusFilter]=useState('all')
  const statusOf=(d:DocumentData)=>d.status==='unpaid'&&d.due_date&&d.due_date<new Date().toISOString().slice(0,10)?'overdue':d.status
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { loadDocuments() }, [])
  async function loadDocuments() {
    const { data, error } = await supabase.from('documents').select('*').order('updated_at', { ascending: false })
    if (error) setError(error.message); else setDocuments((data || []) as DocumentData[])
    setLoading(false)
  }
  async function handleDelete(id: string) {
    const { error } = await supabase.from('documents').delete().eq('id', id)
    if (error) setError(error.message); else setDocuments((current) => current.filter((document) => document.id !== id))
    setDeleteId(null)
  }
  const filtered = useMemo(() => documents.filter((doc) => {
    const term = search.toLowerCase()
    return (statusFilter==='all'||statusOf(doc)===statusFilter) && (filter === 'all' || doc.type === filter) && (!term || doc.doc_number.toLowerCase().includes(term) || (doc.to_name || '').toLowerCase().includes(term))
  }), [documents, filter, search,statusFilter])
  const totals = { paid: documents.filter((doc) => doc.status === 'paid').length, partial: documents.filter((doc) => doc.status === 'partially_paid').length, unpaid: documents.filter((doc) => statusOf(doc) === 'unpaid').length, overdue: documents.filter((doc) => statusOf(doc) === 'overdue').length }
  const filterTabs = [{ key: 'all', label: 'All' }, { key: 'invoice', label: 'Invoices' }, { key: 'receipt', label: 'Receipts' }, { key: 'estimate', label: 'Estimates' }] as const

  return <div className="app-canvas"><div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
    <div className="mb-7 flex items-start justify-between gap-4"><div><p className="section-label">Workspace</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0b1740]">Documents</h1><p className="mt-1 text-sm text-slate-500">Create, manage and share your documents.</p></div><Link to="/documents/new/invoice" className="btn-primary hidden sm:inline-flex"><Plus className="h-4 w-4" /> New invoice</Link></div>
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4"><SummaryCard label="Paid" value={totals.paid} tone="green" /><SummaryCard label="Partially paid" value={totals.partial} tone="amber" /><SummaryCard label="Unpaid" value={totals.unpaid} tone="blue" /><SummaryCard label="Overdue" value={totals.overdue} tone="red" /></div>
    {error && <div className="mb-5 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="h-4 w-4" />{error}</div>}
    <div className="mb-5 flex gap-2 overflow-x-auto pb-1"><select aria-label="Payment status filter" className="rounded-xl border bg-white px-2 text-sm" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{['all','draft','unpaid','partially_paid','paid','overdue'].map(s=><option key={s} value={s}>{s==='all'?'All statuses':s.replace(/_/g,' ')}</option>)}</select>{filterTabs.map((tab) => <button key={tab.key} onClick={() => setFilter(tab.key)} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${filter === tab.key ? 'bg-brand-100 text-brand-700' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{tab.label}</button>)}</div>
    <div className="relative mb-5"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search invoices or clients" className="input-field pl-11" /></div>
    {loading ? <div className="flex h-48 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" /></div> : filtered.length === 0 ? <div className="card flex min-h-[420px] flex-col items-center justify-center p-8 text-center"><div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-50 text-brand-300"><FileText className="h-10 w-10" /></div><h2 className="mt-5 text-xl font-extrabold text-[#0b1740]">No matching documents</h2><p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">Create your first professional invoice and keep your business moving.</p><Link to="/documents/new/invoice" className="btn-primary mt-6">Create your first invoice</Link></div> : <div className="space-y-3">{filtered.map((doc) => <DocumentRow key={doc.id} doc={doc} onDelete={() => setDeleteId(doc.id)} />)}</div>}
    <Link to="/documents/new/invoice" className="fixed bottom-24 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-xl transition-transform hover:scale-105 sm:hidden"><Plus className="h-7 w-7" /></Link>
    {deleteId && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1740]/40 p-4" onClick={() => setDeleteId(null)}><div className="card w-full max-w-sm p-6" onClick={(event) => event.stopPropagation()}><h3 className="text-lg font-extrabold text-[#0b1740]">Delete invoice?</h3><p className="mt-2 text-sm text-slate-500">This action cannot be undone.</p><div className="mt-6 flex gap-3"><button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">Cancel</button><button onClick={() => handleDelete(deleteId)} className="btn-danger flex-1">Delete</button></div></div></div>}
  </div></div>
}

function SummaryCard({ label, value, tone }: { label: string; value: number; tone: 'green' | 'blue' | 'red' | 'amber' }) { const tones = { green: 'bg-emerald-50 text-emerald-600', blue: 'bg-brand-50 text-brand-700', red: 'bg-red-50 text-red-500', amber: 'bg-amber-50 text-amber-700' }; return <div className={`rounded-2xl p-4 ${tones[tone]}`}><p className="text-sm font-semibold opacity-80">{label}</p><p className="mt-2 text-2xl font-extrabold">{value}</p></div> }
function DocumentRow({ doc, onDelete }: { doc: DocumentData; onDelete: () => void }) { const Icon = doc.type === 'invoice' ? FileText : doc.type === 'receipt' ? Receipt : Calculator; const iconTone = doc.type === 'invoice' ? 'bg-brand-50 text-brand-600' : doc.type === 'receipt' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'; return <div className="card flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"><div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconTone}`}><Icon className="h-5 w-5" /></div><Link to={`/documents/${doc.id}`} className="min-w-0 flex-1"><p className="truncate font-bold text-[#0b1740]">{doc.doc_number}</p><p className="mt-1 truncate text-sm text-slate-500">{doc.to_name || 'No client'} · {new Date(doc.updated_at).toLocaleDateString()}</p></Link><span className="text-sm font-bold">{formatCurrency(calculateTotal(doc).total,doc.currency)}</span><span className={`hidden rounded-full px-3 py-1 text-xs font-bold capitalize sm:inline-flex ${doc.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : doc.status === 'partially_paid' ? 'bg-amber-50 text-amber-800' : doc.status === 'overdue' ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'}`}>{doc.status.replace(/_/g,' ')}</span><button onClick={onDelete} className="rounded-lg p-2 text-slate-300 hover:bg-red-50 hover:text-red-500"><Trash2 className="h-4 w-4" /></button><ChevronRight className="h-4 w-4 text-slate-300" /></div> }
