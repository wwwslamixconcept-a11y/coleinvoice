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

function WideFormatPressArtwork() {
  return (
    <svg
      viewBox="0 0 520 270"
      aria-hidden="true"
      className="pointer-events-none absolute -right-4 -top-2 h-[108%] w-[62%] opacity-[.16]"
      preserveAspectRatio="xMidYMid meet"
    >
      <g fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M72 66h370l-24 34H96z"/>
        <path d="M105 100v-25h304v25"/>
        <path d="M130 100v58h252v-58"/>
        <path d="M153 100v42h205v-42"/>
        <rect x="218" y="109" width="78" height="43" rx="7"/>
        <path d="M234 122h46M234 136h34"/>
        <path d="M118 158h296a22 22 0 0 1 22 22v58H96v-58a22 22 0 0 1 22-22Z"/>
        <rect x="354" y="177" width="58" height="35" rx="5"/>
        <circle cx="369" cy="194" r="4"/>
        <path d="M382 190h20M382 199h15"/>
        <path d="M145 238v18M390 238v18M126 256h38M371 256h38"/>
        <path d="M164 216h205M178 226h176"/>
      </g>
    </svg>
  )
}

function ProjectMockup({ doc }: { doc: DocumentData }) {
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
    <section className="min-w-0 rounded-2xl border border-[#D8E3FF] bg-[#F1F5FF] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[.66em] font-black uppercase tracking-[.17em] text-[#2457E8]">Project mockup</p>
          <p className="mt-1 text-[.7em] text-slate-500">Customer reference artwork</p>
        </div>
        <span className="rounded-full bg-[#2457E8] px-2.5 py-1 text-[.62em] font-black tracking-wider text-white">
          {FORMAT_LABELS[format]}
        </span>
      </div>
      <div className="flex min-h-[150px] items-center justify-center overflow-hidden rounded-xl border border-[#E3EAFE] bg-white p-2">
        <div className={`${shapeClass} shrink-0 overflow-hidden border border-[#D9E1F3] bg-white shadow-sm`}>
          <img
            src={doc.print_reference_image_url}
            alt="Customer project mockup reference"
            className="h-full w-full object-contain"
            crossOrigin="anonymous"
          />
        </div>
      </div>
    </section>
  )
}

export default function PrintWorksInvoicePreview({ doc }: { doc: DocumentData }) {
  const totals = calculateTotal(doc)
  const money = (amount: number) => formatCurrency(amount, doc.currency)
  const amountPaid = doc.type === 'invoice'
    ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? totals.total : 0)))
    : 0
  const balance = doc.type === 'invoice' ? Math.max(0, totals.total - amountPaid) : totals.total
  const hasMockup = Boolean(doc.print_reference_image_url)
  const accent = '#2457E8'

  return (
    <article
      className="invoice-paper invoice-preview mx-auto w-full max-w-[640px] overflow-hidden bg-[#FFFEFC] p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-[#202A3B] shadow-sm"
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': accent } as CSSProperties}
    >
      <header className="relative -mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#2457E8] px-[5.55%] pb-6 pt-6 text-white">
        <div className="absolute inset-x-0 top-0 grid h-[5px] grid-cols-4">
          <span className="bg-[#20C7E8]"/>
          <span className="bg-[#F04B9A]"/>
          <span className="bg-[#FFD43B]"/>
          <span className="bg-[#FF8247]"/>
        </div>
        <WideFormatPressArtwork/>
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-[.64em] font-black uppercase tracking-[.22em] text-[#DCE7FF]">
              PRINT PRODUCTION · LARGE FORMAT · FINISHING
            </p>
            <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight">
              {doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'}
            </h2>
            <p className="mt-1 text-[.76em] font-semibold text-white/75">DOCUMENT NO. {doc.doc_number}</p>
            <div className="mt-5 flex items-center gap-3">
              {doc.logo_url
                ? <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" className="h-10 max-w-24 rounded-lg bg-white p-1 object-contain"/>
                : <span className="grid h-10 w-10 place-items-center rounded-lg border border-white/30 bg-white/15 text-xs font-black">{(doc.from_name || 'CI').slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0">
                <p className="break-words text-[1.05em] font-bold">{doc.from_name || 'Your business'}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[.72em] leading-relaxed text-white/75">
                  {[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
          </div>
          <div className="relative z-10 shrink-0 rounded-xl border border-white/20 bg-[#173FAE]/35 p-2 text-right text-[.7em] leading-[1.9] text-white/85 backdrop-blur-[1px]">
            <p><strong className="text-white">ISSUED</strong> {doc.issue_date}</p>
            <p><strong className="text-white">DUE</strong> {doc.due_date || 'On receipt'}</p>
            <p><strong className="text-white">STATUS</strong> {doc.status.replace(/_/g, ' ').toUpperCase()}</p>
          </div>
        </div>
        <div className="relative z-10 mt-5 flex h-[5px] overflow-hidden rounded-full bg-white/20">
          <span className="w-[34%] bg-[#20C7E8]"/>
          <span className="w-[22%] bg-[#F04B9A]"/>
          <span className="w-[24%] bg-[#FFD43B]"/>
          <span className="w-[20%] bg-[#FF8247]"/>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <section className="relative overflow-hidden rounded-xl border border-[#DCE6FF] bg-[#F1F5FF] p-3">
          <div className="absolute bottom-0 left-0 top-0 w-1 bg-[#2457E8]"/>
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#2457E8]">Bill to</p>
          <p className="break-words text-[.95em] font-bold text-slate-900">{doc.to_name || 'Client name'}</p>
          <div className="mt-1 space-y-0.5 break-words text-[.72em] leading-relaxed text-slate-500">
            {[doc.to_email, doc.to_phone, doc.to_address].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </section>
        <section className="relative overflow-hidden rounded-xl border border-[#FFE0CB] bg-[#FFF4EA] p-3">
          <div className="absolute bottom-0 left-0 top-0 w-1 bg-[#FF8247]"/>
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#D65B27]">Production details</p>
          <p className="text-[.78em] font-black text-slate-900">{FORMAT_LABELS[doc.print_format || 'portrait']} FORMAT</p>
          <p className="mt-1 text-[.72em] leading-relaxed text-slate-500">
            Print dimensions, stock, quantity and finishing are recorded in the job breakdown.
          </p>
          <p className="mt-2 text-[.68em] font-semibold text-[#D65B27]">JOB REF. {doc.doc_number}</p>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[.68em] font-black uppercase tracking-[.18em] text-[#2457E8]">Production breakdown</p>
            <p className="mt-1 text-[.68em] text-slate-400">Print items, specifications and finishing</p>
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#20C7E8]"/>
            <span className="h-2.5 w-2.5 rounded-full bg-[#F04B9A]"/>
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFD43B]"/>
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF8247]"/>
          </div>
        </div>
        <table className="w-full table-fixed border-collapse text-left text-[.76em]">
          <thead className="bg-[#2457E8] text-white">
            <tr>
              <th className="w-[25%] rounded-l-md p-2">Item</th>
              <th className="w-[30%] p-2">Specification</th>
              <th className="w-[10%] p-2 text-right">Qty</th>
              <th className="w-[17%] p-2 text-right">Rate</th>
              <th className="w-[18%] rounded-r-md p-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.length ? doc.items.map((item, index) => (
              <tr key={item.id} className={index % 2 === 0 ? 'bg-[#F2F6FF]' : 'bg-white'}>
                <td className="break-words border-b border-[#E7EDFC] p-2 font-semibold">{item.name?.trim() || item.description || '—'}</td>
                <td className="break-words border-b border-[#E7EDFC] p-2 text-slate-500">{item.name?.trim() ? item.description : ''}</td>
                <td className="border-b border-[#E7EDFC] p-2 text-right">{item.quantity}</td>
                <td className="border-b border-[#E7EDFC] p-2 text-right">{money(item.unitPrice)}</td>
                <td className="border-b border-[#E7EDFC] p-2 text-right font-bold">{money(item.quantity * item.unitPrice)}</td>
              </tr>
            )) : <tr><td colSpan={5} className="p-4 text-center text-slate-400">Production items will appear here</td></tr>}
          </tbody>
        </table>
      </section>

      <div className={`mt-5 grid items-stretch gap-3 ${hasMockup ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <ProjectMockup doc={doc}/>
        <section className={`min-w-0 rounded-2xl border border-[#DCE6FF] bg-white p-3 ${hasMockup ? '' : 'ml-auto w-[72%]'}`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[.66em] font-black uppercase tracking-[.16em] text-[#2457E8]">Payment summary</p>
            <span className="h-2 w-8 rounded-full bg-[#FF8247]"/>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Subtotal</span><strong className="text-slate-800">{money(totals.subtotal)}</strong></div>
            {totals.discount > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Discount</span><strong className="text-slate-800">{money(-totals.discount)}</strong></div>}
            {totals.tax > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Tax ({doc.tax_rate}%)</span><strong className="text-slate-800">{money(totals.tax)}</strong></div>}
            {(doc.shipping || 0) > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Shipping</span><strong className="text-slate-800">{money(doc.shipping || 0)}</strong></div>}
            {amountPaid > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Amount paid</span><strong className="text-emerald-700">{money(amountPaid)}</strong></div>}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#FF8247] p-3 text-white">
            <span className="text-[.76em] font-black uppercase tracking-wide">{doc.type === 'invoice' ? 'Balance due' : doc.type === 'receipt' ? 'Total paid' : 'Estimated total'}</span>
            <strong className="text-[1.05em]">{money(balance)}</strong>
          </div>
        </section>
      </div>

      <div className="mt-1">
        <InvoicePaymentStamp status={doc.status}/>
      </div>

      <footer className="mt-6 grid grid-cols-2 gap-4 border-t border-[#DCE6FF] pt-4">
        <div className="min-w-0">
          {doc.payment_method && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#2457E8]">Payment details</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
        </div>
        <div className="min-w-0">
          {doc.notes && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#D65B27]">Terms / notes</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.notes}</p></>}
        </div>
      </footer>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[.62em] font-bold uppercase tracking-[.16em] text-slate-400">
        <span>Production copy</span>
        <span>Created with ColeInvoice</span>
      </div>
    </article>
  )
}
