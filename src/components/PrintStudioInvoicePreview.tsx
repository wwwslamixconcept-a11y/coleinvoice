import type { CSSProperties } from 'react'
import type { DocumentData, PrintFormat } from '../lib/types'
import { calculateTotal, formatCurrency } from '../lib/calculations'
import { InvoicePaymentStamp } from './InvoicePaymentStamp'

const FORMAT_LABELS: Record<PrintFormat, string> = {
  round: 'ROUND',
  oval: 'OVAL',
  portrait: 'PORTRAIT',
  landscape: 'LANDSCAPE',
}

function PrintingPressWatermark() {
  return (
    <svg
      viewBox="0 0 440 260"
      aria-hidden="true"
      className="pointer-events-none absolute -right-10 -top-8 h-full w-[62%] opacity-[.13]"
      preserveAspectRatio="xMidYMid meet"
    >
      <g fill="none" stroke="#E8DCC7" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="95" y="76" width="250" height="112" rx="14"/>
        <path d="M135 76V35h170v41M145 35V18h150v17"/>
        <path d="M122 115h196M140 137h160M140 157h110"/>
        <path d="M112 188v28h218v-28M145 216v20h152v-20"/>
        <path d="M82 111H55v66h40M355 111h28v66h-40"/>
        <circle cx="310" cy="137" r="12"/>
        <path d="M180 18v-8h80v8"/>
      </g>
    </svg>
  )
}

function MockupPanel({ doc }: { doc: DocumentData }) {
  if (!doc.print_reference_image_url) return null

  const format = doc.print_format || 'portrait'
  const shapeClass = format === 'round'
    ? 'h-28 w-28 rounded-full'
    : format === 'oval'
      ? 'h-20 w-40 rounded-[50%]'
      : format === 'portrait'
        ? 'h-36 w-28 rounded-lg'
        : 'h-24 w-40 rounded-lg'

  return (
    <section className="min-w-0 rounded-xl border border-[#E6DED1] bg-[#FAF8F4] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[.65em] font-black uppercase tracking-[.17em] text-[#987849]">Project mockup</p>
          <p className="mt-1 text-[.68em] text-slate-500">Customer reference</p>
        </div>
        <span className="rounded-full border border-[#D9C9AE] px-2 py-1 text-[.62em] font-bold tracking-wider text-[#80633D]">
          {FORMAT_LABELS[format]}
        </span>
      </div>
      <div className="flex min-h-[118px] items-center justify-center overflow-hidden rounded-lg bg-white p-2">
        <div className={`${shapeClass} shrink-0 overflow-hidden border border-[#D8D0C3] bg-white shadow-sm`}>
          <img
            src={doc.print_reference_image_url}
            alt="Customer-approved print project mockup"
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
  const accent = '#A7895A'
  const hasMockup = Boolean(doc.print_reference_image_url)

  return (
    <article
      className="invoice-paper invoice-preview mx-auto w-full max-w-[640px] overflow-hidden bg-white p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-[#292823] shadow-sm"
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': accent } as CSSProperties}
    >
      <header className="relative -mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#20201E] px-[5.55%] pb-6 pt-6 text-white">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-[#B89A68]"/>
        <PrintingPressWatermark/>
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-[.64em] font-black uppercase tracking-[.24em] text-[#D8C29D]">The Print House · Production Order</p>
            <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight">
              {doc.type === 'receipt' ? 'PRINT RECEIPT' : doc.type === 'estimate' ? 'PRINT QUOTATION' : 'PRINT INVOICE'}
            </h2>
            <p className="mt-1 text-[.76em] font-semibold text-white/60">JOB REF. {doc.doc_number}</p>
            <div className="mt-5 flex items-center gap-3">
              {doc.logo_url
                ? <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" className="h-10 max-w-24 object-contain"/>
                : <span className="grid h-10 w-10 place-items-center rounded-lg border border-white/20 bg-white/10 text-xs font-black">{(doc.from_name || 'CI').slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0">
                <p className="break-words text-[1.05em] font-bold">{doc.from_name || 'Your print business'}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[.72em] leading-relaxed text-white/65">
                  {[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
          </div>
          <div className="relative z-10 shrink-0 text-right text-[.72em] leading-[1.9] text-white/75">
            <p><strong className="text-white">ISSUED</strong> {doc.issue_date}</p>
            <p><strong className="text-white">DUE</strong> {doc.due_date || 'On receipt'}</p>
            <p><strong className="text-white">STATUS</strong> {doc.status.replace(/_/g, ' ').toUpperCase()}</p>
          </div>
        </div>
        <div className="relative z-10 mt-5 h-px bg-white/20"/>
        <p className="relative z-10 mt-2 text-[.62em] font-bold uppercase tracking-[.2em] text-[#D8C29D]">Artwork · Materials · Finishing · Delivery</p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-xl border border-[#E7E1D6] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#987849]">Print job for</p>
          <p className="break-words text-[.95em] font-bold text-slate-900">{doc.to_name || 'Client name'}</p>
          <div className="mt-1 space-y-0.5 break-words text-[.72em] leading-relaxed text-slate-500">
            {[doc.to_email, doc.to_phone, doc.to_address].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </section>
        <section className="rounded-xl border border-[#E7E1D6] bg-[#F8F6F1] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#987849]">Production specification</p>
          <p className="text-[.78em] font-bold text-slate-900">{FORMAT_LABELS[doc.print_format || 'portrait']} FORMAT</p>
          <p className="mt-1 text-[.72em] leading-relaxed text-slate-500">Print dimensions, stock, quantity and finishing are detailed in the job breakdown.</p>
          <p className="mt-2 text-[.68em] text-slate-500">Job reference · {doc.doc_number}</p>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#D8D0C3] pb-2">
          <p className="text-[.68em] font-black uppercase tracking-[.18em] text-[#80633D]">Production breakdown</p>
          <span className="text-[.68em] font-semibold text-slate-400">{doc.items.length} line item{doc.items.length === 1 ? '' : 's'}</span>
        </div>
        <table className="w-full table-fixed border-collapse text-left text-[.76em]">
          <thead className="bg-[#292925] text-white">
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
              <tr key={item.id} className={index % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-white'}>
                <td className="break-words border-b border-[#EEEAE2] p-2 font-semibold">{item.name?.trim() || item.description || '—'}</td>
                <td className="break-words border-b border-[#EEEAE2] p-2 text-slate-500">{item.name?.trim() ? item.description : ''}</td>
                <td className="border-b border-[#EEEAE2] p-2 text-right">{item.quantity}</td>
                <td className="border-b border-[#EEEAE2] p-2 text-right">{money(item.unitPrice)}</td>
                <td className="border-b border-[#EEEAE2] p-2 text-right font-semibold">{money(item.quantity * item.unitPrice)}</td>
              </tr>
            )) : <tr><td colSpan={5} className="p-4 text-center text-slate-400">Print job items will appear here</td></tr>}
          </tbody>
        </table>
      </section>

      <div className={`mt-5 grid items-stretch gap-3 ${hasMockup ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <MockupPanel doc={doc}/>
        <section className={`min-w-0 rounded-xl border border-[#E6DED1] bg-white p-3 ${hasMockup ? '' : 'ml-auto w-[72%]'}`}>
          <div className="space-y-2">
            <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Subtotal</span><strong className="text-slate-800">{money(totals.subtotal)}</strong></div>
            {totals.discount > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Discount</span><strong className="text-slate-800">{money(-totals.discount)}</strong></div>}
            {totals.tax > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Tax ({doc.tax_rate}%)</span><strong className="text-slate-800">{money(totals.tax)}</strong></div>}
            {(doc.shipping || 0) > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Shipping</span><strong className="text-slate-800">{money(doc.shipping || 0)}</strong></div>}
            {amountPaid > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Amount paid</span><strong className="text-emerald-700">{money(amountPaid)}</strong></div>}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#242421] p-3 text-white">
            <span className="text-[.76em] font-black uppercase tracking-wide">{doc.type === 'invoice' ? 'Balance due' : doc.type === 'receipt' ? 'Total paid' : 'Estimated total'}</span>
            <strong className="text-[1.05em]">{money(balance)}</strong>
          </div>
        </section>
      </div>

      <div className="mt-1">
        <InvoicePaymentStamp status={doc.status}/>
      </div>

      <footer className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E6DED1] pt-4">
        <div className="min-w-0">
          {doc.payment_method && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#80633D]">Payment details</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
        </div>
        <div className="min-w-0">
          {doc.notes && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#80633D]">Terms / Notes</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.notes}</p></>}
        </div>
      </footer>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[.62em] font-bold uppercase tracking-[.16em] text-slate-400">
        <span>The Print House · Production Copy</span>
        <span>Created with ColeInvoice</span>
      </div>
    </article>
  )
}
