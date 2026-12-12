import { InvoiceAttachment } from './InvoiceAttachment'
import { SignatureInk } from './SignatureInk'
import type { CSSProperties } from 'react'
import type { DocumentData } from '../lib/types'
import { calculateTotal, formatCurrency } from '../lib/calculations'
import { AdjacentPaymentStamp } from './InvoicePaymentStamp'

function CameraWatermark() {
  return (
    <svg
      viewBox="0 0 460 260"
      aria-hidden="true"
      className="pointer-events-none absolute -right-8 -top-8 h-full w-[62%] opacity-[.15]"
      preserveAspectRatio="xMidYMid meet"
    >
      <g fill="none" stroke="#E8D8C4" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M78 82h64l24-30h98l24 30h62a18 18 0 0 1 18 18v106a18 18 0 0 1-18 18H78a18 18 0 0 1-18-18V100a18 18 0 0 1 18-18Z"/>
        <circle cx="237" cy="151" r="58"/>
        <circle cx="237" cy="151" r="39"/>
        <circle cx="237" cy="151" r="12"/>
        <path d="M105 82V65h48v17M324 105h25M102 118h22"/>
        <rect x="345" y="117" width="18" height="18" rx="4"/>
      </g>
    </svg>
  )
}

export default function PhotoshootInvoicePreview({ doc }: { doc: DocumentData }) {
  const totals = calculateTotal(doc)
  const money = (amount: number) => formatCurrency(amount, doc.currency)
  const amountPaid = doc.type === 'invoice'
    ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? totals.total : 0)))
    : 0
  const balance = doc.type === 'invoice' ? Math.max(0, totals.total - amountPaid) : totals.total
  const accent = '#A67C52'

  return (
    <article
      className="invoice-paper invoice-preview mx-auto w-full max-w-[640px] overflow-hidden bg-white p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-[#282724] shadow-sm"
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': accent } as CSSProperties}
    >
      <header className="relative -mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#202126] px-[5.55%] pb-6 pt-6 text-white">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-[#B9956A]"/>
        <CameraWatermark/>
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-[.64em] font-black uppercase tracking-[.24em] text-[#DCC5A7]">Photography Studio · Session Invoice</p>
            <h2 className="text-[clamp(21px,4vw,34px)] font-black tracking-[.12em]">PHOTOSHOOT</h2>
            <p className="mt-1 text-[.76em] font-semibold text-white/60">SESSION REF. {doc.doc_number}</p>
            <div className="mt-5 flex items-center gap-3">
              {doc.logo_url
                ? <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" className="h-10 max-w-24 object-contain"/>
                : <span className="grid h-10 w-10 place-items-center rounded-lg border border-white/20 bg-white/10 text-xs font-black">{(doc.from_name || 'CI').slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0">
                <p className="break-words text-[1.05em] font-bold">{doc.from_name || 'Your photography studio'}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[.72em] leading-relaxed text-white/65">
                  {[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
          </div>
          <div data-invoice-option="document-details" className="relative z-10 shrink-0 text-right text-[.72em] leading-[1.9] text-white/75">
            <p><strong className="text-white">ISSUED</strong> {doc.issue_date}</p>
            <p><strong className="text-white">DUE</strong> {doc.due_date || 'On receipt'}</p>
            <p><strong className="text-white">STATUS</strong> {doc.status.replace(/_/g, ' ').toUpperCase()}</p>
          </div>
        </div>
        <div className="relative z-10 mt-5 h-px bg-white/20"/>
        <p className="relative z-10 mt-2 text-[.62em] font-bold uppercase tracking-[.2em] text-[#DCC5A7]">Portraits · Events · Commercial · Creative Direction</p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-xl border border-[#E8E0D6] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#A67C52]">Session for</p>
          <p className="break-words text-[.95em] font-bold text-slate-900">{doc.to_name || 'Client name'}</p>
          <div className="mt-1 space-y-0.5 break-words text-[.72em] leading-relaxed text-slate-500">
            {[doc.to_email, doc.to_phone, doc.to_address].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </section>
        <section className="rounded-xl border border-[#E8E0D6] bg-[#FAF7F2] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#A67C52]">Booking details</p>
          <p className="text-[.78em] font-bold text-slate-900">PHOTOGRAPHY SERVICES</p>
          <p className="mt-1 text-[.72em] leading-relaxed text-slate-500">Session fees, coverage, editing and deliverables are itemised below.</p>
          <p className="mt-2 text-[.68em] text-slate-500">Booking reference · {doc.doc_number}</p>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#E5D9C9] pb-2">
          <p className="text-[.68em] font-black uppercase tracking-[.18em] text-[#98734D]">Photography services</p>
          <span className="text-[.68em] font-semibold text-slate-400">{doc.items.length} service{doc.items.length === 1 ? '' : 's'}</span>
        </div>
        <table className="w-full table-fixed border-collapse text-left text-[.76em]">
          <thead className="bg-[#292A2D] text-white">
            <tr>
              <th className="w-[25%] p-2">Service</th>
              <th className="w-[30%] p-2">Session / deliverables</th>
              <th className="w-[10%] p-2 text-right">Qty</th>
              <th className="w-[17%] p-2 text-right">Rate</th>
              <th className="w-[18%] p-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.length ? doc.items.map((item, index) => (
              <tr key={item.id} className={index % 2 === 0 ? 'bg-[#FAF8F5]' : 'bg-white'}>
                <td className="break-words border-b border-[#EEE8DF] p-2 font-semibold">{item.name?.trim() || item.description || '—'}</td>
                <td className="break-words border-b border-[#EEE8DF] p-2 text-slate-500">{item.name?.trim() ? item.description : ''}</td>
                <td className="border-b border-[#EEE8DF] p-2 text-right">{item.quantity}</td>
                <td className="border-b border-[#EEE8DF] p-2 text-right">{money(item.unitPrice)}</td>
                <td className="border-b border-[#EEE8DF] p-2 text-right font-semibold">{money(item.quantity * item.unitPrice)}</td>
              </tr>
            )) : <tr><td colSpan={5} className="p-4 text-center text-slate-400">Photography services will appear here</td></tr>}
          </tbody>
        </table>
      </section>

      <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/>
        <section className="w-[72%] rounded-xl border border-[#E8E0D6] bg-white p-3">
          <div className="space-y-2">
            <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Subtotal</span><strong className="text-slate-800">{money(totals.subtotal)}</strong></div>
            {totals.discount > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Discount</span><strong className="text-slate-800">{money(-totals.discount)}</strong></div>}
            {totals.tax > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Tax ({doc.tax_rate}%)</span><strong className="text-slate-800">{money(totals.tax)}</strong></div>}
            {(doc.shipping || 0) > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Additional fees</span><strong className="text-slate-800">{money(doc.shipping || 0)}</strong></div>}
            {amountPaid > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Deposit / paid</span><strong className="text-emerald-700">{money(amountPaid)}</strong></div>}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#252629] p-3 text-white">
            <span className="text-[.76em] font-black uppercase tracking-wide">{doc.type === 'invoice' ? (doc.status === 'paid' && balance === 0 ? 'Payment completed' : 'Balance due') : doc.type === 'receipt' ? 'Total paid' : 'Estimated total'}</span>
            <strong className="text-[1.05em]">{money(doc.type === 'invoice' && doc.status === 'paid' && balance === 0 ? amountPaid : balance)}</strong>
          </div>
        </section>
      </div>

      <SignatureInk doc={doc} standalone/>{(doc.payment_method && doc.customization?.showPaymentMethod !== false || doc.notes && doc.customization?.showNotes !== false) && <footer className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E8E0D6] pt-4">
        <div className="min-w-0" data-invoice-option="payment-method">
          {doc.payment_method && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#98734D]">Payment details</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
        </div>
        <div className="min-w-0" data-invoice-option="notes">
          {doc.notes && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#98734D]">Session notes</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.notes}</p></>}
        </div>
      </footer>}
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[.62em] font-bold uppercase tracking-[.16em] text-slate-400">
        <span>Photography Studio · Session Copy</span>
        <span>Created with ColeInvoice</span>
      </div>
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
