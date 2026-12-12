import { InvoiceAttachment } from './InvoiceAttachment'
import { SignatureInk } from './SignatureInk'
import type { CSSProperties } from 'react'
import type { DocumentData, PrintFormat } from '../lib/types'
import { calculateTotal, formatCurrency } from '../lib/calculations'
import { AdjacentPaymentStamp } from './InvoicePaymentStamp'

const FORMAT_LABELS: Record<PrintFormat, string> = {
  round: 'ROUND',
  oval: 'OVAL',
  portrait: 'PORTRAIT',
  landscape: 'LANDSCAPE',
}

/**
 * A restrained line-art illustration of a wide-format roll-to-roll printer.
 * It is intentionally low contrast so it reads as a watermark, not a logo.
 */
function LargeFormatPrinterWatermark() {
  return (
    <svg
      viewBox="0 0 620 300"
      aria-hidden="true"
      className="pointer-events-none absolute -right-8 -top-8 h-[115%] w-[76%] opacity-[.075]"
      preserveAspectRatio="xMidYMid meet"
    >
      <g fill="none" stroke="#E8D9BD" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        {/* upper media roll and printer bridge */}
        <path d="M126 62h370l-24 36H150z"/>
        <path d="M150 98v-22h324v22"/>
        <path d="M183 98v55h258V98"/>
        <path d="M208 98v42h208V98"/>
        {/* print carriage */}
        <rect x="280" y="105" width="74" height="42" rx="7"/>
        <path d="M296 116h42M296 128h28"/>
        {/* wide media sheet */}
        <path d="M170 153h224l-18 62H188z"/>
        <path d="M192 167h180M198 181h168"/>
        {/* front housing and control panel */}
        <path d="M112 153h396a20 20 0 0 1 20 20v75H92v-75a20 20 0 0 1 20-20Z"/>
        <rect x="420" y="174" width="68" height="36" rx="5"/>
        <circle cx="437" cy="191" r="5"/>
        <path d="M451 187h24M451 197h18"/>
        {/* output roll */}
        <path d="M185 248v18h246v-18"/>
        <path d="M205 266v13h206v-13"/>
        {/* stand and feet */}
        <path d="M142 248v32M480 248v32M122 280h42M459 280h42"/>
        {/* subtle feed rollers */}
        <circle cx="177" cy="231" r="8"/>
        <circle cx="443" cy="231" r="8"/>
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
    <section className="min-w-0 rounded-xl border border-[#E5DED1] bg-[#F8F6F1] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[.65em] font-black uppercase tracking-[.17em] text-[#8B754F]">Project mockup</p>
          <p className="mt-1 text-[.68em] text-slate-500">Customer reference</p>
        </div>
        <span className="rounded-full border border-[#D9CDB8] px-2 py-1 text-[.62em] font-bold tracking-wider text-[#786344]">
          {FORMAT_LABELS[format]}
        </span>
      </div>
      <div className="flex min-h-[118px] items-center justify-center overflow-hidden rounded-lg bg-white p-2">
        <div className={`${shapeClass} shrink-0 overflow-hidden border border-[#D9D2C6] bg-white shadow-sm`}>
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

export default function PrintingBusinessInvoicePreview({ doc }: { doc: DocumentData }) {
  const totals = calculateTotal(doc)
  const money = (amount: number) => formatCurrency(amount, doc.currency)
  const amountPaid = doc.type === 'invoice'
    ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? totals.total : 0)))
    : 0
  const balance = doc.type === 'invoice' ? Math.max(0, totals.total - amountPaid) : totals.total
  const hasMockup = Boolean(doc.print_reference_image_url)
  const accent = '#A88B5C'

  return (
    <article
      className="invoice-paper invoice-preview mx-auto w-full max-w-[640px] overflow-hidden bg-white p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-[#292823] shadow-sm"
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': accent } as CSSProperties}
    >
      <header className="relative -mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#242522] px-[5.55%] pb-6 pt-6 text-white">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-[#B69A6C]"/>
        <LargeFormatPrinterWatermark/>
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-[.64em] font-black uppercase tracking-[.22em] text-[#D6C4A2]">
              PRINTING BUSINESS · PRODUCTION & FINISHING
            </p>
            <h2 className="text-[clamp(22px,4vw,34px)] font-black tracking-tight">
              {doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'}
            </h2>
            <p className="mt-1 text-[.76em] font-semibold text-white/60">DOCUMENT NO. {doc.doc_number}</p>
            <div className="mt-5 flex items-center gap-3">
              {doc.logo_url
                ? <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" className="h-10 max-w-24 object-contain"/>
                : <span className="grid h-10 w-10 place-items-center rounded-lg border border-white/20 bg-white/10 text-xs font-black">{(doc.from_name || 'CI').slice(0, 2).toUpperCase()}</span>}
              <div className="min-w-0">
                <p className="break-words text-[1.05em] font-bold">{doc.from_name || 'Your business'}</p>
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
        <p className="relative z-10 mt-2 text-[.62em] font-bold uppercase tracking-[.2em] text-[#D6C4A2]">
          Large format · Signage · Branding · Print production
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-xl border border-[#E6E0D6] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#8B754F]">Bill to</p>
          <p className="break-words text-[.95em] font-bold text-slate-900">{doc.to_name || 'Client name'}</p>
          <div className="mt-1 space-y-0.5 break-words text-[.72em] leading-relaxed text-slate-500">
            {[doc.to_email, doc.to_phone, doc.to_address].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </section>
        <section className="rounded-xl border border-[#E6E0D6] bg-[#F8F6F1] p-3">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.16em] text-[#8B754F]">Project details</p>
          <p className="text-[.78em] font-bold text-slate-900">PRINT PRODUCTION</p>
          <p className="mt-1 text-[.72em] leading-relaxed text-slate-500">Dimensions, material, finishing and quantity are listed in the job breakdown.</p>
          <p className="mt-2 text-[.68em] text-slate-500">Reference · {doc.doc_number}</p>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#D9D1C4] pb-2">
          <p className="text-[.68em] font-black uppercase tracking-[.18em] text-[#786344]">Job breakdown</p>
          <span className="text-[.68em] font-semibold text-slate-400">{doc.items.length} item{doc.items.length === 1 ? '' : 's'}</span>
        </div>
        <table className="w-full table-fixed border-collapse text-left text-[.76em]">
          <thead className="bg-[#30312D] text-white">
            <tr>
              <th className="w-[25%] p-2">Item</th>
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
            )) : <tr><td colSpan={5} className="p-4 text-center text-slate-400">Project items will appear here</td></tr>}
          </tbody>
        </table>
      </section>

      <div className={`mt-5 grid items-stretch gap-3 ${hasMockup ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <ProjectMockup doc={doc}/>
        <div className="invoice-summary-with-stamp"><AdjacentPaymentStamp doc={doc}/><section className={`min-w-0 rounded-xl border border-[#E5DED1] bg-white p-3 ${hasMockup ? '' : 'w-full'}`}>
          <div className="space-y-2">
            <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Subtotal</span><strong className="text-slate-800">{money(totals.subtotal)}</strong></div>
            {totals.discount > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Discount</span><strong className="text-slate-800">{money(-totals.discount)}</strong></div>}
            {totals.tax > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Tax ({doc.tax_rate}%)</span><strong className="text-slate-800">{money(totals.tax)}</strong></div>}
            {(doc.shipping || 0) > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Shipping</span><strong className="text-slate-800">{money(doc.shipping || 0)}</strong></div>}
            {amountPaid > 0 && <div className="flex justify-between gap-3 text-[.76em] text-slate-500"><span>Amount paid</span><strong className="text-emerald-700">{money(amountPaid)}</strong></div>}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#292A26] p-3 text-white">
            <span className="text-[.76em] font-black uppercase tracking-wide">{doc.type === 'invoice' ? (doc.status === 'paid' && balance === 0 ? 'Payment completed' : 'Balance due') : doc.type === 'receipt' ? 'Total paid' : 'Estimated total'}</span>
            <strong className="text-[1.05em]">{money(doc.type === 'invoice' && doc.status === 'paid' && balance === 0 ? amountPaid : balance)}</strong>
          </div>
        </section></div></div>

      <SignatureInk doc={doc} standalone/>{(doc.payment_method && doc.customization?.showPaymentMethod !== false || doc.notes && doc.customization?.showNotes !== false) && <footer className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E6E0D6] pt-4">
        <div className="min-w-0">
          {doc.payment_method && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#786344]">Payment details</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
        </div>
        <div className="min-w-0">
          {doc.notes && <><p className="mb-1 text-[.65em] font-black uppercase tracking-wider text-[#786344]">Notes</p><p className="whitespace-pre-wrap break-words text-[.72em] leading-relaxed text-slate-500">{doc.notes}</p></>}
        </div>
      </footer>}
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[.62em] font-bold uppercase tracking-[.16em] text-slate-400">
        <span>Production copy</span>
        <span>Created with ColeInvoice</span>
      </div>
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
