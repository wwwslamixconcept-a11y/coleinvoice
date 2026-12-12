import { InvoiceAttachment } from './InvoiceAttachment'
import { SignatureInk } from './SignatureInk'
import type { CSSProperties } from 'react'
import type { DocumentData } from '../lib/types'
import { calculateTotal, formatCurrency } from '../lib/calculations'
import { AdjacentPaymentStamp } from './InvoicePaymentStamp'

const FORMAT_LABELS = {
  round: 'ROUND',
  oval: 'OVAL',
  portrait: 'PORTRAIT',
  landscape: 'LANDSCAPE',
} as const

function ReferenceArtwork({ doc }: { doc: DocumentData }) {
  if (!doc.print_reference_image_url) return null
  const format = doc.print_format || 'portrait'
  const shapeClass = format === 'round'
    ? 'aspect-square w-40 rounded-full sm:w-48'
    : format === 'oval'
      ? 'aspect-[5/3] w-56 rounded-[50%] sm:w-64'
      : format === 'portrait'
        ? 'aspect-[3/4] w-40 rounded-xl sm:w-48'
        : 'aspect-[16/9] w-56 rounded-xl sm:w-64'

  return (
    <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[.68em] font-black uppercase tracking-[.18em] text-[#0E8A91]">Artwork reference</p>
          <p className="mt-1 text-[.76em] text-slate-500">Customer-approved project reference</p>
        </div>
        <span className="rounded-full bg-slate-900 px-3 py-1 text-[.68em] font-bold tracking-wider text-white">
          {FORMAT_LABELS[format]}
        </span>
      </div>
      <div className="flex justify-center">
        <div className={`${shapeClass} grid shrink-0 place-items-center overflow-hidden border border-slate-200 bg-white shadow-sm`}>
          <img
            src={doc.print_reference_image_url}
            alt="Customer print project reference"
            className="h-full w-full object-contain"
            crossOrigin="anonymous"
          />
        </div>
      </div>
    </section>
  )
}

export default function PrintStudioInvoicePreview({ doc }: { doc: DocumentData }) {
  const totals = calculateTotal(doc)
  const money = (amount: number) => formatCurrency(amount, doc.currency)
  const amountPaid = doc.type === 'invoice'
    ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? totals.total : 0)))
    : 0
  const balance = doc.type === 'invoice' ? Math.max(0, totals.total - amountPaid) : totals.total
  const accent = '#0E8A91'

  return (
    <article
      className="invoice-paper invoice-preview mx-auto w-full max-w-[640px] bg-white p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-slate-800 shadow-sm"
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': accent } as CSSProperties}
    >
      <header className="relative -mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#111827] px-[5.55%] pb-6 pt-6 text-white">
        <div className="mb-5 flex h-1.5 overflow-hidden rounded-full">
          <span className="w-1/4 bg-cyan-400"/>
          <span className="w-1/4 bg-fuchsia-500"/>
          <span className="w-1/4 bg-yellow-300"/>
          <span className="w-1/4 bg-white"/>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-[.64em] font-black uppercase tracking-[.24em] text-cyan-300">Print Studio · Production Desk</p>
            <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight">{doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'}</h2>
            <p className="mt-1 text-[.76em] font-semibold text-white/65">JOB REF. {doc.doc_number}</p>
            <div className="mt-5 flex items-center gap-3">
              {doc.logo_url
                ? <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" className="h-10 max-w-24 object-contain"/>
                : <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 text-xs font-black">{(doc.from_name || 'CI').slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0">
                <p className="break-words text-[1.05em] font-bold">{doc.from_name || 'Your print business'}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[.72em] leading-relaxed text-white/65">{[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
          </div>
          <div data-invoice-option="document-details" className="shrink-0 text-right text-[.72em] leading-[1.9] text-white/75">
            <p><strong className="text-white">ISSUED</strong> {doc.issue_date}</p>
            <p><strong className="text-white">DUE</strong> {doc.due_date || 'On receipt'}</p>
            <p><strong className="text-white">STATUS</strong> {doc.status.replace(/_/g, ' ').toUpperCase()}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-xl border border-slate-200 p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#0E8A91]">Print job for</p>
          <p className="break-words text-[.95em] font-bold text-slate-900">{doc.to_name || 'Client name'}</p>
          <div className="mt-1 space-y-0.5 break-words text-[.72em] leading-relaxed text-slate-500">
            {[doc.to_email, doc.to_phone, doc.to_address].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </section>
        <section className="rounded-xl bg-[#F1F7F7] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#0E8A91]">Production details</p>
          <p className="text-[.78em] font-bold text-slate-900">{FORMAT_LABELS[doc.print_format || 'portrait']} FORMAT</p>
          <p className="mt-1 text-[.72em] leading-relaxed text-slate-500">Reference artwork and print specifications are attached to this job.</p>
          <p className="mt-2 text-[.68em] text-slate-500">Invoice no. {doc.doc_number}</p>
        </section>
      </div>

      <ReferenceArtwork doc={doc}/>

      <section className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[.68em] font-black uppercase tracking-[.18em] text-[#0E8A91]">Print job breakdown</p>
          <span className="text-[.68em] font-semibold text-slate-400">{doc.items.length} line item{doc.items.length === 1 ? '' : 's'}</span>
        </div>
        <table className="w-full table-fixed border-collapse text-left text-[.76em]">
          <thead className="bg-[#111827] text-white">
            <tr>
              <th className="w-[25%] p-2">Print item</th>
              <th className="w-[30%] p-2">Specification</th>
              <th className="w-[10%] p-2 text-right">Qty</th>
              <th className="w-[17%] p-2 text-right">Rate</th>
              <th className="w-[18%] p-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.length ? doc.items.map((item, index) => (
              <tr key={item.id} className={index % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                <td className="break-words border-b border-slate-100 p-2 font-semibold">{item.name?.trim() || item.description || '—'}</td>
                <td className="break-words border-b border-slate-100 p-2 text-slate-500">{item.name?.trim() ? item.description : ''}</td>
                <td className="border-b border-slate-100 p-2 text-right">{item.quantity}</td>
                <td className="border-b border-slate-100 p-2 text-right">{money(item.unitPrice)}</td>
                <td className="border-b border-slate-100 p-2 text-right font-semibold">{money(item.quantity * item.unitPrice)}</td>
              </tr>
            )) : <tr><td colSpan={5} className="p-4 text-center text-slate-400">Print job items will appear here</td></tr>}
          </tbody>
        </table>
      </section>

      <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/>
        <div className="w-[68%] space-y-2 rounded-xl border border-slate-200 p-3">
          <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Subtotal</span><strong className="text-slate-800">{money(totals.subtotal)}</strong></div>
          {totals.discount > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Discount</span><strong className="text-slate-800">{money(-totals.discount)}</strong></div>}
          {totals.tax > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Tax ({doc.tax_rate}%)</span><strong className="text-slate-800">{money(totals.tax)}</strong></div>}
          {(doc.shipping || 0) > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Shipping</span><strong className="text-slate-800">{money(doc.shipping || 0)}</strong></div>}
          {amountPaid > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Amount paid</span><strong className="text-emerald-700">{money(amountPaid)}</strong></div>}
          <div className="flex justify-between gap-3 rounded-lg bg-[#111827] p-3 text-white">
            <span className="text-[.76em] font-black uppercase tracking-wide">{doc.type === 'invoice' ? (doc.status === 'paid' && balance === 0 ? 'Payment completed' : 'Balance due') : doc.type === 'receipt' ? 'Total paid' : 'Estimated total'}</span>
            <strong className="text-[1.05em]">{money(doc.type === 'invoice' && doc.status === 'paid' && balance === 0 ? amountPaid : balance)}</strong>
          </div>
        </div>
      </div>

      <SignatureInk doc={doc} standalone/>{(doc.payment_method && doc.customization?.showPaymentMethod !== false || doc.notes && doc.customization?.showNotes !== false) && <footer className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
        <div className="min-w-0" data-invoice-option="payment-method">
          {doc.payment_method && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#0E8A91]">Payment details</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
        </div>
        <div className="min-w-0" data-invoice-option="notes">
          {doc.notes && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#0E8A91]">Terms / Notes</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.notes}</p></>}
        </div>
      </footer>}
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[.62em] font-bold uppercase tracking-[.16em] text-slate-400">
        <span>Print Studio · Production Copy</span>
        <span>Created with ColeInvoice</span>
      </div>
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
