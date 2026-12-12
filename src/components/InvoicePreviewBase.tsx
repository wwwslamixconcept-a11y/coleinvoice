import { InvoiceAttachment } from './InvoiceAttachment'
import { SignatureInk } from './SignatureInk'
import type { CSSProperties, ReactNode } from 'react'
import type { DocumentData } from '../lib/types'
import { calculateTotal, formatCurrency } from '../lib/calculations'
import { templateFor, type TemplateLayout } from '../lib/templates'
import { AdjacentPaymentStamp } from './InvoicePaymentStamp'

type PreviewTotals = ReturnType<typeof calculateTotal>
type StandardTemplateLayout = Exclude<TemplateLayout, 'manual' | 'blank'>
type TableVariant = 'accent' | 'dark' | 'zebra' | 'minimal'
type TotalVariant = 'standard' | 'accent' | 'dark' | 'outline'

function DocumentTitle({ doc }: { doc: DocumentData }) {
  return <>{doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'}</>
}

function BrandBlock({ doc, inverse = false, align = 'left' }: {
  doc: DocumentData
  inverse?: boolean
  align?: 'left' | 'right'
}) {
  return (
    <div className={`min-w-0 ${align === 'right' ? 'text-right' : 'text-left'} ${inverse ? 'text-white' : 'text-slate-800'}`}>
      <div className={`mb-2 flex items-center gap-2 ${align === 'right' ? 'justify-end' : ''}`}>
        {doc.logo_url ? (
          <img className="h-10 max-w-24 object-contain" src={doc.logo_url} alt="Business logo" />
        ) : (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-black ${inverse ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {(doc.from_name || 'CI').trim().slice(0, 2).toUpperCase()}
          </span>
        )}
        <strong className="break-words text-[1.05em]">{doc.from_name || 'Your business'}</strong>
      </div>
      <div data-invoice-option="business-details" className={`space-y-0.5 text-[.78em] leading-relaxed ${inverse ? 'text-white/75' : 'text-slate-500'}`}>
        {[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
      </div>
    </div>
  )
}

function MetaLines({ doc, inverse = false, compact = false }: {
  doc: DocumentData
  inverse?: boolean
  compact?: boolean
}) {
  return (
    <div data-invoice-option="document-details" className={`space-y-1 text-[.78em] ${inverse ? 'text-white/85' : 'text-slate-600'} ${compact ? 'text-right' : ''}`}>
      <p><strong>NO.</strong> {doc.doc_number}</p>
      <p><strong>DATE</strong> {doc.issue_date}</p>
      <p><strong>DUE</strong> {doc.due_date || 'On receipt'}</p>
    </div>
  )
}

function ContactPanel({ label, doc, accent, soft = false }: {
  label: string
  doc: DocumentData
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

function MetaPanel({ doc, accent, soft = false }: { doc: DocumentData; accent: string; soft?: boolean }) {
  return (
    <div data-invoice-option="document-details" className={`min-w-0 ${soft ? 'rounded-xl bg-slate-50 p-3' : ''}`}>
      <p className="mb-2 text-[.68em] font-extrabold uppercase tracking-[.14em]" style={{ color: accent }}>DOCUMENT DETAILS</p>
      <MetaLines doc={doc} />
    </div>
  )
}

function ItemsTable({ doc, color, money, variant = 'accent' }: {
  doc: DocumentData
  color: string
  money: (value: number) => string
  variant?: TableVariant
}) {
  return (
    <table className={`invoice-items-table invoice-items-table--${variant} w-full table-fixed border-collapse text-left`}>
      <thead style={{ background: variant === 'dark' ? '#111827' : variant === 'minimal' ? '#F1F5F9' : color, color: variant === 'minimal' ? '#334155' : '#fff' }}>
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
          <tr key={item.id} className={variant === 'zebra' && index % 2 === 0 ? 'bg-slate-50' : ''}>
            <td className="break-words p-2 font-semibold">{item.name?.trim() || item.description || '—'}</td>
            <td className="break-words p-2 text-slate-500">{item.name?.trim() ? item.description : ''}</td>
            <td className="p-2 text-right">{item.quantity}</td>
            <td className="p-2 text-right">{money(item.unitPrice)}</td>
            <td className="p-2 text-right font-semibold">{money(item.quantity * item.unitPrice)}</td>
          </tr>
        )) : (
          <tr><td colSpan={5} className="p-4 text-center text-slate-400">Your invoice items will appear here</td></tr>
        )}
      </tbody>
    </table>
  )
}

function TotalsPanel({ doc, totals, color, money, variant = 'standard' }: {
  doc: DocumentData
  totals: PreviewTotals
  color: string
  money: (value: number) => string
  variant?: TotalVariant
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
    <div className={`invoice-totals invoice-totals--${variant}`} style={{ '--invoice-accent': color } as CSSProperties}>
      <div className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-[.78em] text-slate-500">
            <span>{label}</span><span className="font-semibold text-slate-700">{money(value)}</span>
          </div>
        ))}
        {doc.type === 'invoice' && amountPaid > 0 && <div className="flex justify-between gap-3 text-[.78em] text-slate-500"><span>Amount paid</span><span className="font-semibold text-emerald-700">{money(amountPaid)}</span></div>}
        {doc.type !== 'invoice' && doc.status === 'paid' && <div className="flex justify-between gap-3 text-[.78em] text-slate-500"><span>Paid</span><span className="font-semibold text-emerald-700">{money(totals.total)}</span></div>}
      </div>
      <div className="invoice-total-due mt-3 flex items-center justify-between gap-3 rounded-lg p-3 text-white" style={{ background: variant === 'dark' ? '#111827' : color }}>
        <span className="text-[.78em] font-extrabold uppercase tracking-wide">{doc.type === 'invoice' ? (doc.status === 'paid' && balance === 0 ? 'Payment completed' : 'Balance due') : doc.type === 'estimate' ? 'Estimated total' : 'Total paid'}</span>
        <strong className="text-[1.12em]">{money(doc.type === 'invoice' && doc.status === 'paid' && balance === 0 ? amountPaid : balance)}</strong>
      </div>
    </div>
  )
}

function DocumentFooter({ doc, accent }: { doc: DocumentData; accent: string }) {
  if ((!doc.payment_method || doc.customization?.showPaymentMethod === false) && (!doc.notes || doc.customization?.showNotes === false)) return null
  return (
    <div className="invoice-preview-footer mt-7 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
      <div className="min-w-0" data-invoice-option="payment-method">
        {doc.payment_method && <><p className="mb-1 text-[.68em] font-extrabold uppercase tracking-wider" style={{ color: accent }}>Payment details</p><p className="whitespace-pre-wrap break-words text-[.75em] leading-relaxed text-slate-500">{doc.payment_method}</p></>}
      </div>
      <div className="min-w-0" data-invoice-option="notes">
        {doc.notes && <><p className="mb-1 text-[.68em] font-extrabold uppercase tracking-wider" style={{ color: accent }}>Terms / Notes</p><p className="whitespace-pre-wrap break-words text-[.75em] leading-relaxed text-slate-500">{doc.notes}</p></>}
      </div>
    </div>
  )
}

function PaidStamp({ doc }: { doc: DocumentData }) {
  if (doc.type === 'invoice') return null
  if (doc.status !== 'paid' || doc.paid_stamp === false) return null
  return <div data-invoice-option="paid-stamp" className="mt-5 inline-block -rotate-6 rounded border-2 border-emerald-700 px-3 py-1 text-base font-black tracking-widest text-emerald-700">PAID</div>
}

function SignaturePanel({ doc, accent, inverse = false }: { doc: DocumentData; accent: string; inverse?: boolean }) {
  return (
    <div data-invoice-option="signature" className={`invoice-signature-panel mt-7 grid grid-cols-2 items-end gap-5 ${inverse ? 'invoice-signature-panel--inverse' : ''}`}>
      <div className="min-w-0">
        <SignatureInk doc={doc}/><div className="mb-2 h-7 border-b" style={{ borderColor: inverse ? 'rgba(255,255,255,.55)' : '#94a3b8' }} />
        <p className="text-[.62em] font-extrabold uppercase tracking-[.16em]" style={{ color: inverse ? '#e2e8f0' : accent }}>Authorized signature</p>
      </div>
      <p className="pb-1 text-right text-[.78em] font-semibold" style={{ color: inverse ? '#e2e8f0' : '#64748b' }}>Thank you for your business.</p>
    </div>
  )
}

function ClassicLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="flex items-start justify-between gap-4">
      <BrandBlock doc={doc} />
      <div className="text-right">
        <h2 className="text-[clamp(18px,3.4vw,29px)] font-black tracking-tight" style={{ color }}><DocumentTitle doc={doc}/></h2>
        <MetaLines doc={doc} compact />
      </div>
    </div>
    <div className="my-5 grid grid-cols-2 gap-4 border-y border-slate-200 py-4">
      <ContactPanel label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} doc={doc} accent={color}/>
      <MetaPanel doc={doc} accent={color}/>
    </div>
    <ItemsTable doc={doc} color={color} money={money}/>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[62%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money}/></div></div>
    <PaidStamp doc={doc}/>
    {doc.customization?.signatureUrl && <SignaturePanel doc={doc} accent={color}/>}
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function OceanLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-ocean-header flex items-start justify-between gap-4 border-b-4 pb-4" style={{ borderColor: color }}>
      <div>
        <h2 className="text-[clamp(20px,3.7vw,31px)] font-black tracking-tight" style={{ color }}><DocumentTitle doc={doc}/></h2>
        <p className="mt-1 text-[.78em] font-semibold text-slate-500">#{doc.doc_number}</p>
      </div>
      <BrandBlock doc={doc} align="right"/>
    </div>
    <div className="mt-5 grid grid-cols-2 gap-4">
      <ContactPanel label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} doc={doc} accent={color} soft/>
      <MetaPanel doc={doc} accent={color} soft/>
    </div>
    <div className="mt-5"><ItemsTable doc={doc} color={color} money={money} variant="zebra"/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[60%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="accent"/></div></div>
    <PaidStamp doc={doc}/>
    {doc.customization?.signatureUrl && <SignaturePanel doc={doc} accent={color}/>}
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function ModernLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-modern-header flex items-start justify-between gap-4 rounded-2xl p-4">
      <BrandBlock doc={doc}/>
      <div className="text-right">
        <h2 className="text-[clamp(18px,3.4vw,28px)] font-black" style={{ color }}><DocumentTitle doc={doc}/></h2>
        <MetaLines doc={doc} compact/>
      </div>
    </div>
    <div className="my-5 grid grid-cols-2 gap-3">
      <ContactPanel label="BILL TO" doc={doc} accent={color} soft/>
      <MetaPanel doc={doc} accent={color} soft/>
    </div>
    <ItemsTable doc={doc} color={color} money={money} variant="minimal"/>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[60%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="accent"/></div></div>
    <PaidStamp doc={doc}/>
    {doc.customization?.signatureUrl && <SignaturePanel doc={doc} accent={color}/>}
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function AuroraLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-aurora-header flex items-start justify-between gap-4">
      <BrandBlock doc={doc}/>
      <div className="text-right">
        <p className="mb-1 text-[.68em] font-black uppercase tracking-[.2em] text-slate-400">Prepared for you</p>
        <h2 className="text-[clamp(19px,3.6vw,30px)] font-black tracking-tight" style={{ color }}><DocumentTitle doc={doc}/></h2>
        <MetaLines doc={doc} compact/>
      </div>
    </div>
    <div className="invoice-aurora-rule my-5"/>
    <div className="grid grid-cols-2 gap-4">
      <ContactPanel label={doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'} doc={doc} accent={color}/>
      <MetaPanel doc={doc} accent={color}/>
    </div>
    <div className="mt-5"><ItemsTable doc={doc} color={color} money={money} variant="zebra"/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[62%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="accent"/></div></div>
    <PaidStamp doc={doc}/>
    <SignaturePanel doc={doc} accent={color}/>
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function PrismLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-prism-hero -mx-[5.55%] -mt-[5.55%] mb-6 px-[5.55%] pb-7 pt-7">
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight text-white"><DocumentTitle doc={doc}/></h2>
          <p className="mt-2 text-[.78em] font-semibold text-white/75">#{doc.doc_number}</p>
          <div className="mt-5"><BrandBlock doc={doc} inverse/></div>
        </div>
        <div className="shrink-0 text-right"><MetaLines doc={doc} inverse compact/></div>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <ContactPanel label="BILL TO" doc={doc} accent={color}/>
      <MetaPanel doc={doc} accent={color}/>
    </div>
    <div className="mt-5"><ItemsTable doc={doc} color={color} money={money} variant="dark"/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[62%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="dark"/></div></div>
    <PaidStamp doc={doc}/>
    {doc.customization?.signatureUrl && <SignaturePanel doc={doc} accent={color}/>}
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function MidnightLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-midnight-hero -mx-[5.55%] -mt-[5.55%] mb-6 px-[5.55%] pb-7 pt-7">
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-[.68em] font-bold uppercase tracking-[.22em] text-white/60">ColeInvoice Professional</p>
          <h2 className="text-[clamp(20px,3.8vw,32px)] font-black tracking-tight text-white"><DocumentTitle doc={doc}/></h2>
          <div className="mt-4"><BrandBlock doc={doc} inverse/></div>
        </div>
        <MetaLines doc={doc} inverse compact/>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <ContactPanel label="BILL TO" doc={doc} accent={color} soft/>
      <MetaPanel doc={doc} accent={color} soft/>
    </div>
    <div className="mt-5"><ItemsTable doc={doc} color={color} money={money} variant="dark"/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[62%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="dark"/></div></div>
    <PaidStamp doc={doc}/>
    <SignaturePanel doc={doc} accent={color}/>
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function BlueprintLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-blueprint-header flex items-start justify-between gap-4 pb-4">
      <div><p className="mb-2 text-[.68em] font-black uppercase tracking-[.22em]" style={{ color }}>DOCUMENT / {doc.type.toUpperCase()}</p><h2 className="text-[clamp(20px,3.8vw,31px)] font-black tracking-tight text-slate-900"><DocumentTitle doc={doc}/></h2><p className="mt-1 text-[.78em] text-slate-500">Reference {doc.doc_number}</p></div>
      <BrandBlock doc={doc} align="right"/>
    </div>
    <div className="my-5 grid grid-cols-2 gap-4 border-y border-slate-300 py-4">
      <ContactPanel label="BILL TO" doc={doc} accent={color}/>
      <MetaPanel doc={doc} accent={color}/>
    </div>
    <ItemsTable doc={doc} color={color} money={money} variant="minimal"/>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[62%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="outline"/></div></div>
    <PaidStamp doc={doc}/>
    {doc.customization?.signatureUrl && <SignaturePanel doc={doc} accent={color}/>}
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

function CorporateLayout({ doc, totals, color, money }: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) {
  return <>
    <div className="invoice-corporate-header flex items-start justify-between gap-4 pb-4">
      <BrandBlock doc={doc}/>
      <div className="text-right">
        <h2 className="text-[clamp(20px,3.8vw,31px)] font-black tracking-tight" style={{ color }}><DocumentTitle doc={doc}/></h2>
        <p className="mt-1 text-[.78em] font-semibold text-slate-500">#{doc.doc_number}</p>
        <MetaLines doc={doc} compact/>
      </div>
    </div>
    <div className="invoice-corporate-band my-4" style={{ background: color }}/>
    <div className="grid grid-cols-2 gap-4">
      <ContactPanel label="BILL TO" doc={doc} accent={color}/>
      <MetaPanel doc={doc} accent={color}/>
    </div>
    <div className="mt-5"><ItemsTable doc={doc} color={color} money={money} variant="zebra"/></div>
    <div className="mt-5 flex justify-end"><AdjacentPaymentStamp doc={doc}/><div className="w-[62%]"><TotalsPanel doc={doc} totals={totals} color={color} money={money} variant="accent"/></div></div>
    <PaidStamp doc={doc}/>
    <SignaturePanel doc={doc} accent={color}/>
    <DocumentFooter doc={doc} accent={color}/>
  </>
}

const LAYOUTS: Record<StandardTemplateLayout, (props: { doc: DocumentData; totals: PreviewTotals; color: string; money: (value: number) => string }) => ReactNode> = {
  classic: (props) => <ClassicLayout {...props}/>,
  ocean: (props) => <OceanLayout {...props}/>,
  modern: (props) => <ModernLayout {...props}/>,
  aurora: (props) => <AuroraLayout {...props}/>,
  prism: (props) => <PrismLayout {...props}/>,
  midnight: (props) => <MidnightLayout {...props}/>,
  blueprint: (props) => <BlueprintLayout {...props}/>,
  corporate: (props) => <CorporateLayout {...props}/>,
}

export function InvoicePreview({ doc, totals = calculateTotal(doc), template }: {
  doc: DocumentData
  totals?: PreviewTotals
  template?: string
}) {
  const selected = templateFor(template || doc.template_id)
  // The manual write-in layouts have dedicated renderers in InvoicePreview.tsx.
  // Keep them out of this standard layout registry.
  if (selected.layout === 'manual' || selected.layout === 'blank') return null
  const money = (amount: number) => formatCurrency(amount, doc.currency)
  return (
    <article
      className={`invoice-paper invoice-preview invoice-preview--${selected.layout} mx-auto w-full max-w-[640px] bg-white p-[5.55%] text-[clamp(8px,1.6vw,13px)] text-slate-800 shadow-sm`}
      style={{ minHeight: 'min(120vw, 760px)', overflowWrap: 'anywhere', '--invoice-accent': selected.color } as CSSProperties}
    >
      {LAYOUTS[selected.layout]({ doc, totals, color: selected.color, money })}
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
