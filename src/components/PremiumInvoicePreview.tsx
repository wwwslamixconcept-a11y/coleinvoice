import { InvoiceAttachment } from './InvoiceAttachment'
import { SignatureInk } from './SignatureInk'
import type { CSSProperties, ReactNode } from 'react'
import type { DocumentData } from '../lib/types'
import { calculateTotal, formatCurrency } from '../lib/calculations'
import { templateFor } from '../lib/templates'
import { AdjacentPaymentStamp } from './InvoicePaymentStamp'

type Totals = ReturnType<typeof calculateTotal>

function Title({ doc }: { doc: DocumentData }) {
  return <>{doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'}</>
}

function Business({ doc, inverse = false }: { doc: DocumentData; inverse?: boolean }) {
  return (
    <div className={`min-w-0 ${inverse ? 'text-white' : 'text-slate-800'}`}>
      <div className="mb-2 flex items-center gap-2">
        {doc.logo_url ? (
          <img className="h-10 max-w-24 object-contain" src={doc.logo_url} alt="Business logo" />
        ) : (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-black ${inverse ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {(doc.from_name || 'CI').trim().slice(0, 2).toUpperCase()}
          </span>
        )}
        <strong className="break-words text-[1.05em]">{doc.from_name || 'Your business'}</strong>
      </div>
      <div className={`space-y-0.5 text-[.78em] leading-relaxed ${inverse ? 'text-white/75' : 'text-slate-500'}`}>
        {[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
      </div>
    </div>
  )
}

function Meta({ doc, inverse = false }: { doc: DocumentData; inverse?: boolean }) {
  return (
    <div className={`space-y-1 text-[.78em] ${inverse ? 'text-white/80' : 'text-slate-600'}`}>
      <p><strong>NO.</strong> {doc.doc_number}</p>
      <p><strong>DATE</strong> {doc.issue_date}</p>
      <p><strong>DUE</strong> {doc.due_date || 'On receipt'}</p>
    </div>
  )
}

function Contact({ doc, label, accent, soft = false }: {
  doc: DocumentData
  label: string
  accent: string
  soft?: boolean
}) {
  const lines = [doc.to_email, doc.to_phone, doc.to_address].filter(Boolean)
  return (
    <div className={`min-w-0 ${soft ? 'rounded-xl bg-slate-50 p-3' : ''}`}>
      <p className="mb-2 text-[.68em] font-extrabold uppercase tracking-[.14em]" style={{ color: accent }}>{label}</p>
      <p className="break-words text-[.92em] font-bold text-slate-900">{doc.to_name || 'Client name'}</p>
      <div className="mt-1 space-y-0.5 break-words text-[.78em] leading-relaxed text-slate-500">
        {lines.length ? lines.map((line, index) => <p key={index}>{line}</p>) : <p>Client contact details</p>}
      </div>
    </div>
  )
}

function Details({ doc, accent, soft = false }: { doc: DocumentData; accent: string; soft?: boolean }) {
  return (
    <div className={`min-w-0 ${soft ? 'rounded-xl bg-slate-50 p-3' : ''}`}>
      <p className="mb-2 text-[.68em] font-extrabold uppercase tracking-[.14em]" style={{ color: accent }}>DOCUMENT DETAILS</p>
      <Meta doc={doc}/>
    </div>
  )
}

function Items({ doc, accent, money, dark = false, minimal = false }: {
  doc: DocumentData
  accent: string
  money: (amount: number) => string
  dark?: boolean
  minimal?: boolean
}) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-[.78em]">
      <thead style={{ background: dark ? '#171717' : minimal ? '#F1F5F9' : accent, color: minimal ? '#334155' : '#fff' }}>
        <tr>
          <th className="w-[25%] p-2">Item</th>
          <th className="w-[30%] p-2">Description</th>
          <th className="w-[10%] p-2 text-right">Qty</th>
          <th className="w-[17%] p-2 text-right">Price</th>
          <th className="w-[18%] p-2 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {doc.items.length ? doc.items.map((item, index) => (
          <tr key={item.id} className={index % 2 === 1 ? 'bg-slate-50' : ''}>
            <td className="break-words border-b border-slate-100 p-2 font-semibold">{item.name?.trim() || item.description || '—'}</td>
            <td className="break-words border-b border-slate-100 p-2 text-slate-500">{item.name?.trim() ? item.description : ''}</td>
            <td className="border-b border-slate-100 p-2 text-right">{item.quantity}</td>
            <td className="border-b border-slate-100 p-2 text-right">{money(item.unitPrice)}</td>
            <td className="border-b border-slate-100 p-2 text-right font-semibold">{money(item.quantity * item.unitPrice)}</td>
          </tr>
        )) : (
          <tr><td colSpan={5} className="p-4 text-center text-slate-400">Your invoice items will appear here</td></tr>
        )}
      </tbody>
    </table>
  )
}

function Summary({ doc, totals, accent, money, dark = false, outline = false }: {
  doc: DocumentData
  totals: Totals
  accent: string
  money: (amount: number) => string
  dark?: boolean
  outline?: boolean
}) {
  const rows: [string, number][] = [
    ['Subtotal', totals.subtotal],
    ...(totals.discount > 0 ? [['Discount', -totals.discount] as [string, number]] : []),
    ...(totals.tax > 0 ? [[`Tax (${doc.tax_rate}%)`, totals.tax] as [string, number]] : []),
    ...((doc.shipping ?? 0) > 0 ? [['Shipping', doc.shipping ?? 0] as [string, number]] : []),
  ]
  const amountPaid = doc.type === 'invoice' ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? totals.total : 0))) : 0
  const balance = doc.type === 'invoice' ? Math.max(0, totals.total - amountPaid) : totals.total
  return (
    <div className={`max-w-full ${outline ? 'rounded-xl border p-3' : dark ? 'rounded-xl bg-slate-50 p-3' : 'border-l-[3px] pl-3'}`} style={{ borderColor: accent }}>
      <div className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-[.78em] text-slate-500">
            <span>{label}</span><span className="font-semibold text-slate-700">{money(value)}</span>
          </div>
        ))}
        {doc.type === 'invoice' && amountPaid > 0 && <div className="flex justify-between gap-3 text-[.78em] text-slate-500"><span>Amount paid</span><span className="font-semibold text-emerald-700">{money(amountPaid)}</span></div>}
        {doc.type !== 'invoice' && doc.status === 'paid' && <div className="flex justify-between gap-3 text-[.78em] text-slate-500"><span>Paid</span><span className="font-semibold text-emerald-700">{money(totals.total)}</span></div>}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg p-3 text-white" style={{ background: dark ? '#171717' : accent }}>
        <span className="text-[.78em] font-extrabold uppercase tracking-wide">
          {doc.type === 'invoice' ? (doc.status === 'paid' && balance === 0 ? 'Payment completed' : 'Balance due') : doc.type === 'estimate' ? 'Estimated total' : 'Total paid'}
        </span>
        <strong className="text-[1.12em]">{money(doc.type === 'invoice' && doc.status === 'paid' && balance === 0 ? amountPaid : balance)}</strong>
      </div>
    </div>
  )
}

function Notes({ doc, accent }: { doc: DocumentData; accent: string }) {
  if ((!doc.payment_method || doc.customization?.showPaymentMethod === false) && (!doc.notes || doc.customization?.showNotes === false)) return null
  return (
    <div className="mt-7 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
      <div className="min-w-0" data-invoice-option="payment-method">
        {doc.payment_method && <><p className="mb-1 text-[.68em] font-extrabold uppercase tracking-wider" style={{ color: accent }}>Payment details</p><p className="whitespace-pre-wrap break-words text-[.75em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
      </div>
      <div className="min-w-0" data-invoice-option="notes">
        {doc.notes && <><p className="mb-1 text-[.68em] font-extrabold uppercase tracking-wider" style={{ color: accent }}>Terms / Notes</p><p className="whitespace-pre-wrap break-words text-[.75em] leading-relaxed text-slate-500">{doc.notes}</p></>}
      </div>
    </div>
  )
}

function Signature({ doc, accent }: { doc: DocumentData; accent: string }) {
  return (
    <div data-invoice-option="signature" className="mt-7 grid grid-cols-2 items-end gap-5 border-t border-slate-200 pt-4">
      <div><SignatureInk doc={doc}/><div className="mb-2 h-7 border-b border-slate-400" /><p className="text-[.62em] font-extrabold uppercase tracking-[.16em]" style={{ color: accent }}>Authorized signature</p></div>
      <p className="pb-1 text-right text-[.78em] font-semibold text-slate-500">Thank you for your business.</p>
    </div>
  )
}

function ExistingPaidStamp({ doc }: { doc: DocumentData }) {
  if (doc.type === 'invoice') return null
  if (doc.status !== 'paid' || doc.paid_stamp === false) return null
  return <div className="mt-5 inline-block -rotate-6 rounded border-2 border-emerald-700 px-3 py-1 text-base font-black tracking-widest text-emerald-700">PAID</div>
}

type LayoutProps = {
  doc: DocumentData
  accent: string
  money: (amount: number) => string
  totals: Totals
}

function PinkLayout({ doc, accent, money, totals }: LayoutProps) {
  return <>
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-[#f1d3df] bg-[#fff3f7] p-4">
      <Business doc={doc}/>
      <div className="text-right">
        <p className="mb-1 text-[.65em] font-black uppercase tracking-[.2em] text-[#c04470]">Rose collection</p>
        <h2 className="text-[clamp(19px,3.6vw,30px)] font-black tracking-tight" style={{ color: accent }}><Title doc={doc}/></h2>
        <Meta doc={doc}/>
      </div>
    </div>
    <div className="my-5 grid grid-cols-2 gap-4">
      <Contact doc={doc} label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} accent={accent} soft/>
      <div className="rounded-xl bg-[#fff7fa] p-3"><p className="mb-2 text-[.68em] font-extrabold tracking-[.14em]" style={{ color: accent }}>DOCUMENT DETAILS</p><Meta doc={doc}/></div>
    </div>
    <Items doc={doc} accent={accent} money={money}/>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[64%]"><Summary doc={doc} totals={totals} accent={accent} money={money}/></div></div>
    <ExistingPaidStamp doc={doc}/>
    <Signature doc={doc} accent={accent}/>
    <Notes doc={doc} accent={accent}/>
  </>
}

function RedLayout({ doc, accent, money, totals }: LayoutProps) {
  return <>
    <div className="-mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#C62835] px-[5.55%] pb-7 pt-7" style={{ background: accent }}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.2em] text-white/70">Bold edition</p>
          <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight text-white"><Title doc={doc}/></h2>
          <p className="mt-1 text-[.78em] font-semibold text-white/75">#{doc.doc_number}</p>
          <div className="mt-5"><Business doc={doc} inverse/></div>
        </div>
        <div className="shrink-0 text-right"><Meta doc={doc} inverse/></div>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <Contact doc={doc} label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} accent={accent}/>
      <Details doc={doc} accent={accent} soft/>
    </div>
    <div className="mt-5"><Items doc={doc} accent={accent} money={money} dark/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[64%]"><Summary doc={doc} totals={totals} accent={accent} money={money} dark/></div></div>
    <ExistingPaidStamp doc={doc}/>
    <Signature doc={doc} accent={accent}/>
    <Notes doc={doc} accent={accent}/>
  </>
}

function BlackLayout({ doc, accent, money, totals }: LayoutProps) {
  return <>
    <div className="-mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#171717] px-[5.55%] pb-7 pt-7">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.22em] text-white/55">Black edition</p>
          <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight text-white"><Title doc={doc}/></h2>
          <div className="mt-4"><Business doc={doc} inverse/></div>
        </div>
        <div className="shrink-0 text-right"><Meta doc={doc} inverse/></div>
      </div>
      <div className="mt-5 h-[3px] w-full bg-white/25"/>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <Contact doc={doc} label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} accent={accent} soft/>
      <Details doc={doc} accent={accent}/>
    </div>
    <div className="mt-5"><Items doc={doc} accent={accent} money={money} dark/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[64%]"><Summary doc={doc} totals={totals} accent={accent} money={money} dark/></div></div>
    <ExistingPaidStamp doc={doc}/>
    <Signature doc={doc} accent={accent}/>
    <Notes doc={doc} accent={accent}/>
  </>
}

function GoldWhiteLayout({ doc, accent, money, totals }: LayoutProps) {
  return <>
    <div className="rounded-xl border border-[#e8d8b5] bg-[#fffdf8] p-4">
      <div className="mb-4 h-[4px] rounded-full bg-[#B58B3A]" style={{ background: accent }}/>
      <div className="flex items-start justify-between gap-4">
        <Business doc={doc}/>
        <div className="text-right">
          <p className="mb-1 text-[.62em] font-black uppercase tracking-[.22em] text-[#9d7a38]">Pure gold collection</p>
          <h2 className="font-serif text-[clamp(20px,3.8vw,31px)] font-bold tracking-wide" style={{ color: accent }}><Title doc={doc}/></h2>
          <Meta doc={doc}/>
        </div>
      </div>
    </div>
    <div className="my-5 grid grid-cols-2 gap-4 border-b border-[#eadfc9] pb-4">
      <Contact doc={doc} label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} accent={accent}/>
      <Details doc={doc} accent={accent}/>
    </div>
    <Items doc={doc} accent={accent} money={money} minimal/>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[64%]"><Summary doc={doc} totals={totals} accent={accent} money={money} outline/></div></div>
    <ExistingPaidStamp doc={doc}/>
    <Signature doc={doc} accent={accent}/>
    <Notes doc={doc} accent={accent}/>
  </>
}

function GoldBlackLayout({ doc, accent, money, totals }: LayoutProps) {
  return <>
    <div className="-mx-[5.55%] -mt-[5.55%] mb-6 overflow-hidden bg-[#111111] px-[5.55%] pb-7 pt-7">
      <div className="mb-5 h-[3px] w-full" style={{ background: accent }}/>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-[.65em] font-black uppercase tracking-[.24em]" style={{ color: accent }}>Pure gold collection</p>
          <h2 className="font-serif text-[clamp(20px,3.8vw,31px)] font-bold tracking-wide text-white"><Title doc={doc}/></h2>
          <div className="mt-5"><Business doc={doc} inverse/></div>
        </div>
        <div className="shrink-0 text-right"><Meta doc={doc} inverse/></div>
      </div>
      <div className="mt-5 h-px w-full" style={{ background: accent, opacity: .7 }}/>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <Contact doc={doc} label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} accent={accent}/>
      <Details doc={doc} accent={accent}/>
    </div>
    <div className="mt-5"><Items doc={doc} accent={accent} money={money} dark/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[64%]"><Summary doc={doc} totals={totals} accent={accent} money={money} dark/></div></div>
    <ExistingPaidStamp doc={doc}/>
    <Signature doc={doc} accent={accent}/>
    <Notes doc={doc} accent={accent}/>
  </>
}

function HousingLayout({ doc, accent, money, totals }: LayoutProps) {
  return <>
    <div className="relative overflow-hidden rounded-2xl border border-[#d5e3de] bg-[#f0f6f3] p-4">
      <svg
        viewBox="0 0 260 150"
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -top-3 h-40 w-64"
        style={{ opacity: .15 }}
      >
        <g fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 76 94 18l76 58v58H18Z"/>
          <path d="M72 134V91h43v43M31 83h28v26H31ZM125 83h28v26h-28Z"/>
          <path d="m170 78 36-28 36 28v56h-72Z"/>
          <path d="M193 134V99h27v35M183 88h12v13h-12ZM222 88h12v13h-12Z"/>
          <path d="M8 137h244M28 145h205"/>
        </g>
      </svg>
      <div className="relative z-10">
        <div className="mb-3 flex items-center gap-2 text-[.65em] font-black uppercase tracking-[.2em]" style={{ color: accent }}>
          <span className="h-2 w-2 rounded-full" style={{ background: accent }}/>
          Property & Housing
        </div>
        <div className="flex items-start justify-between gap-4">
          <Business doc={doc}/>
          <div className="text-right">
            <h2 className="text-[clamp(19px,3.6vw,30px)] font-black tracking-tight" style={{ color: accent }}><Title doc={doc}/></h2>
            <Meta doc={doc}/>
          </div>
        </div>
      </div>
    </div>
    <div className="my-5 grid grid-cols-2 gap-4">
      <Contact doc={doc} label={doc.type === 'receipt' ? 'PAYMENT RECEIVED FROM' : 'BILL TO / CLIENT'} accent={accent} soft/>
      <Details doc={doc} accent={accent}/>
    </div>
    <div className="mb-4 rounded-lg border border-[#dce8e3] bg-[#f8fbf9] px-3 py-2">
      <p className="text-[.65em] font-extrabold uppercase tracking-[.15em]" style={{ color: accent }}>Property services & home management</p>
      <p className="mt-1 text-[.76em] text-slate-500">A clear record for housing, property and home-related services.</p>
    </div>
    <Items doc={doc} accent={accent} money={money}/>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[64%]"><Summary doc={doc} totals={totals} accent={accent} money={money}/></div></div>
    <ExistingPaidStamp doc={doc}/>
    <Signature doc={doc} accent={accent}/>
    <Notes doc={doc} accent={accent}/>
  </>
}

export default function PremiumInvoicePreview({
  doc,
  templateId,
}: {
  doc: DocumentData
  templateId: string
}) {
  const template = templateFor(templateId)
  const accent = template.color
  const totals = calculateTotal(doc)
  const money = (amount: number) => formatCurrency(amount, doc.currency)
  const props: LayoutProps = { doc, accent, money, totals }

  let body: ReactNode
  switch (templateId) {
    case 'pink': body = <PinkLayout {...props}/>; break
    case 'red': body = <RedLayout {...props}/>; break
    case 'black': body = <BlackLayout {...props}/>; break
    case 'gold-white': body = <GoldWhiteLayout {...props}/>; break
    case 'gold-black': body = <GoldBlackLayout {...props}/>; break
    case 'housing': body = <HousingLayout {...props}/>; break
    default: body = <PinkLayout {...props}/>
  }

  return (
    <article
      className={`invoice-paper invoice-preview invoice-preview--${template.layout} mx-auto w-full max-w-[640px] bg-white p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-slate-800 shadow-sm`}
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': accent } as CSSProperties}
    >
      {body}
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
