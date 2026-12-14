import type { CSSProperties } from 'react'
import type { DocumentData } from '../lib/types'
import { resolveInvoiceCustomization } from '../lib/types'
import './invoice-customization.css'
import './invoice-logo-round.css'
import { calculateTotal } from '../lib/calculations'
import { invoiceNotes } from '../lib/editorPreferences'
import { templateFor } from '../lib/templates'
import { InvoicePreview as ExistingInvoicePreview } from './InvoicePreviewBase'
import PremiumInvoicePreview from './PremiumInvoicePreview'
import PrintStudioInvoicePreview from './PrintStudioInvoicePreview'
import PrintWorksInvoicePreview from './PrintWorksInvoicePreview'
import PhotoshootInvoicePreview from './PhotoshootInvoicePreview'
import ManualBlankInvoicePreview from './ManualBlankInvoicePreview'
import BlankInvoicePreview from './BlankInvoicePreview'
import CorporateWriteInInvoicePreview from './CorporateWriteInInvoicePreview'

type PreviewTotals = ReturnType<typeof calculateTotal>

const NEW_PREMIUM_TEMPLATES = new Set([
  'pink',
  'red',
  'black',
  'gold-white',
  'gold-black',
  'housing',
  'photoshoot',
])

export function InvoicePreview({
  doc,
  totals = calculateTotal(doc),
  template,
  showcaseStamp = false,
}: {
  doc: DocumentData
  totals?: PreviewTotals
  template?: string
  showcaseStamp?: boolean
}) {
  const selected = templateFor(template || doc.template_id)
  const isNewPremiumTemplate = NEW_PREMIUM_TEMPLATES.has(selected.id)
  const customization = resolveInvoiceCustomization(doc.customization)
  const paymentRecorded = doc.status === 'paid' || doc.status === 'partially_paid' || Number(doc.amount_paid || 0) > 0
  doc = paymentRecorded ? { ...doc, payment_method: '', notes: '' } : { ...doc, notes: invoiceNotes(doc) }

  return (
    <div
      className="invoice-customization-root relative w-full"
      data-font-size={customization.fontSize}
      data-show-document-details={customization.showDocumentDetails}
      data-show-payment-method={!paymentRecorded && customization.showPaymentMethod}
      data-show-notes={!paymentRecorded && customization.showNotes}
      data-show-paid-stamp={customization.showPaidStamp}
      data-show-signature={customization.showSignature}
      style={{ '--invoice-font-scale': customization.fontSize === 'small' ? 0.9 : customization.fontSize === 'large' ? 1.12 : 1 } as CSSProperties}
    >
      {selected.id === 'blank' ? (
        <BlankInvoicePreview doc={doc}/>
      ) : selected.id === 'corporate-write-in' ? (
        <CorporateWriteInInvoicePreview doc={doc}/>
      ) : selected.id === 'manual' ? (
        <ManualBlankInvoicePreview doc={doc}/>
      ) : selected.id === 'print-studio' ? (
        <PrintStudioInvoicePreview doc={doc}/>
      ) : selected.id === 'print-works' ? (
        <PrintWorksInvoicePreview doc={doc}/>
      ) : selected.id === 'photoshoot' ? (
        <PhotoshootInvoicePreview doc={doc}/>
      ) : isNewPremiumTemplate ? (
        <PremiumInvoicePreview doc={doc} templateId={selected.id}/>
      ) : (
        <ExistingInvoicePreview doc={doc} totals={totals} template={selected.id}/>
      )}

      {showcaseStamp && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            zIndex: 30,
            top: '49%',
            left: '50%',
            transform: 'translate(-50%, -50%) rotate(-24deg)',
            pointerEvents: 'none',
            maxWidth: '86%',
            minWidth: '66%',
            padding: '9px 18px',
            border: `4px solid ${selected.premium ? '#B7791F' : '#16834A'}`,
            borderRadius: '5px',
            color: selected.premium ? '#9A650F' : '#087443',
            background: selected.premium ? 'rgba(255, 248, 226, .64)' : 'rgba(232, 251, 241, .64)',
            boxShadow: '0 3px 12px rgba(15, 23, 42, .10)',
            textAlign: 'center',
            fontSize: 'clamp(22px, 4.8vw, 42px)',
            lineHeight: 1,
            fontWeight: 950,
            letterSpacing: '.18em',
            opacity: .86,
            whiteSpace: 'nowrap',
          }}
        >
          {selected.premium ? 'PAID' : 'FREE'}
        </div>
      )}
    </div>
  )
}
