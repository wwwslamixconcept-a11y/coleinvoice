import { useId } from 'react'
import type { DocumentData } from '../lib/types'
import { calculateTotal } from '../lib/calculations'
import { templateFor } from '../lib/templates'
import { InvoicePreview as ExistingInvoicePreview } from './InvoicePreviewBase'
import PremiumInvoicePreview from './PremiumInvoicePreview'

type PreviewTotals = ReturnType<typeof calculateTotal>

const NEW_PREMIUM_TEMPLATES = new Set([
  'pink',
  'red',
  'black',
  'gold-white',
  'gold-black',
  'housing',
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
  const stampId = useId().replace(/:/g, '')
  const isNewPremiumTemplate = NEW_PREMIUM_TEMPLATES.has(selected.id)

  return (
    <div className="relative w-full">
      {isNewPremiumTemplate ? (
        <PremiumInvoicePreview doc={doc} templateId={selected.id}/>
      ) : (
        <ExistingInvoicePreview doc={doc} totals={totals} template={selected.id}/>
      )}

      {doc.type === 'invoice' && (doc.status === 'paid' || doc.status === 'partially_paid') && (
        <svg
          aria-label={doc.status === 'paid' ? 'Paid invoice stamp' : 'Partially paid invoice stamp'}
          role="img"
          viewBox={doc.status === 'paid' ? '0 0 220 220' : '0 0 430 130'}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-auto w-[48%] max-w-[430px] -translate-x-1/2 -translate-y-1/2"
          style={{ transform: 'translate(-50%, -50%) rotate(-13deg)', opacity: 0.84 }}
        >
          <defs>
            <filter id={stampId} x="-8%" y="-8%" width="116%" height="116%">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.7" />
            </filter>
          </defs>
          <g fill="none" stroke="#B42318" strokeWidth="5" filter={`url(#${stampId})`}>
            {doc.status === 'paid' ? <><circle cx="110" cy="110" r="91"/><circle cx="110" cy="110" r="78"/></> : <><rect x="12" y="14" width="406" height="102" rx="4"/><rect x="22" y="23" width="386" height="84" rx="2" strokeWidth="3"/></>}
          </g>
          <text x={doc.status === 'paid' ? '110' : '215'} y={doc.status === 'paid' ? '124' : '83'} textAnchor="middle" fill="#B42318" fontSize={doc.status === 'paid' ? '43' : '35'} fontWeight="900" letterSpacing="2" filter={`url(#${stampId})`}>{doc.status === 'paid' ? 'PAID' : 'PARTIALLY PAID'}</text>
        </svg>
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
