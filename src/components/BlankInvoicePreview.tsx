import { SignatureInk } from './SignatureInk'
import { InvoiceAttachment } from './InvoiceAttachment'
import type { DocumentData } from '../lib/types'

const WRITE_IN_FIELDS = ['Name', 'Address', 'Phone', 'Email'] as const

function BlankLine({ label }: { label: string }) {
  return (
    <div className="flex min-w-0 items-end gap-2">
      <span className="shrink-0 text-[.72em] font-medium text-slate-600">{label}</span>
      <span className="mb-[2px] h-[1.1em] min-w-0 flex-1 border-b border-slate-500"/>
    </div>
  )
}

export default function BlankInvoicePreview({ doc }: { doc: DocumentData }) {
  const title = doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'

  return (
    <article
      className="invoice-paper invoice-preview mx-auto w-full max-w-[640px] overflow-hidden bg-white p-[5.4%] text-[clamp(7px,1.45vw,12px)] text-slate-900 shadow-sm"
      data-template="blank"
      style={{ aspectRatio: '210 / 297', overflowWrap: 'anywhere' }}
    >
      <header className="flex items-start justify-between gap-4 border-b-2 border-slate-800 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          {doc.logo_url && <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" className="h-12 max-w-20 object-contain"/>}
          <h2 className="text-[2.55em] font-black tracking-[.08em]">{title}</h2>
        </div>
        <div data-invoice-option="document-details" className="w-[37%] shrink-0 space-y-3 pt-1">
          <BlankLine label="Invoice No."/>
          <BlankLine label="Date"/>
          <BlankLine label="Due Date"/>
        </div>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {(['BILL FROM', 'BILL TO'] as const).map((heading) => (
          <section key={heading} className="min-w-0 border border-slate-500 p-3">
            <h3 className="mb-3 border-b border-slate-400 pb-2 text-[.9em] font-black tracking-[.14em]">{heading}</h3>
            <div className="space-y-3">
              {WRITE_IN_FIELDS.map((field) => <BlankLine key={field} label={field}/>)}
            </div>
          </section>
        ))}
      </div>

      <section className="mt-6">
        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr className="border-y-2 border-slate-800 text-left text-[.78em] font-black uppercase tracking-[.08em]">
              <th className="w-[49%] py-2 pr-2">Item / Description</th>
              <th className="w-[13%] px-1 py-2 text-center">Qty</th>
              <th className="w-[18%] px-1 py-2 text-right">Unit Price</th>
              <th className="w-[20%] py-2 pl-1 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 7 }, (_, index) => (
              <tr key={index} className="h-[3.45em]">
                <td className="border-b border-slate-400"/>
                <td className="border-b border-l border-slate-300"/>
                <td className="border-b border-l border-slate-300"/>
                <td className="border-b border-l border-slate-300"/>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="mt-5 grid grid-cols-[1fr_43%] gap-5">
        <section className="space-y-4">
          <div data-invoice-option="payment-method">
            <h3 className="mb-3 text-[.82em] font-black uppercase tracking-[.12em]">Payment Details</h3>
            <div className="space-y-3">
              <BlankLine label="Bank"/>
              <BlankLine label="Account Name"/>
              <BlankLine label="Account No."/>
            </div>
          </div>
          <div data-invoice-option="notes">
            <h3 className="mb-3 text-[.82em] font-black uppercase tracking-[.12em]">Notes</h3>
            <div className="space-y-4">
              <div className="h-[1.2em] border-b border-slate-400"/>
              <div className="h-[1.2em] border-b border-slate-400"/>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          {['Subtotal', 'Discount', 'Tax', 'Shipping'].map((label) => (
            <BlankLine key={label} label={label}/>
          ))}
          <div className="border-y-2 border-slate-800 py-3">
            <BlankLine label="TOTAL"/>
          </div>
        </section>
      </div>

      <footer data-invoice-option="signature" className="mt-7 grid grid-cols-2 gap-8">
        <div className="pt-5">
          <div className="border-b border-slate-700"/>
          <p className="mt-2 text-[.7em] font-bold uppercase tracking-[.1em] text-slate-600">Date</p>
        </div>
        <div className="pt-5">
          <SignatureInk doc={doc}/><div className="border-b border-slate-700"/>
          <p className="mt-2 text-[.7em] font-bold uppercase tracking-[.1em] text-slate-600">Authorized Signature</p>
        </div>
      </footer>
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
