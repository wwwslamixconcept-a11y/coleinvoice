import type { DocumentData } from '../lib/types'
import { resolveInvoiceCustomization } from '../lib/types'
import { useId } from 'react'

function starburstPoints(): string {
  return Array.from({ length: 72 }, (_, index) => {
    const angle = (index / 72) * Math.PI * 2 - Math.PI / 2
    const radius = index % 2 === 0 ? 112 : 103
    return `${120 + Math.cos(angle) * radius},${120 + Math.sin(angle) * radius}`
  }).join(' ')
}

export function InvoicePaymentStamp({ status }: { status: string }) {
  const stampId = useId().replace(/:/g, '')
  if (status !== 'paid' && status !== 'partially_paid') return null

  if (status === 'paid') {
    return (
      <div className="invoice-payment-stamp my-6 flex w-full justify-center" aria-label="Paid invoice stamp">
        <svg role="img" viewBox="0 0 240 240" className="block h-auto w-[40%] max-w-[240px]" style={{ transform: 'rotate(-8deg)', opacity: 0.94 }}>
          <title>Paid — thank you</title>
          <polygon points={starburstPoints()} fill="#E31837" />
          <circle cx="120" cy="120" r="94" fill="#FFFFFF" stroke="#E31837" strokeWidth="5" />
          <circle cx="120" cy="120" r="81" fill="none" stroke="#E31837" strokeWidth="3.5" />
          <path id={`${stampId}-paid-top`} d="M 48 120 A 72 72 0 0 1 192 120" fill="none" />
          <path id={`${stampId}-paid-bottom`} d="M 48 120 A 72 72 0 0 0 192 120" fill="none" />
          <text fill="#E31837" fontSize="15" fontWeight="800" letterSpacing="2.2">
            <textPath href={`#${stampId}-paid-top`} startOffset="50%" textAnchor="middle">THANK YOU</textPath>
          </text>
          <text fill="#E31837" fontSize="15" fontWeight="800" letterSpacing="2.2">
            <textPath href={`#${stampId}-paid-bottom`} startOffset="50%" textAnchor="middle">THANK YOU</textPath>
          </text>
          <text x="120" y="132" textAnchor="middle" fill="#E31837" fontSize="52" fontWeight="950" letterSpacing="1">PAID</text>
          {Array.from({ length: 12 }, (_, index) => {
            const angle = (index / 12) * Math.PI * 2
            return <circle key={index} cx={120 + Math.cos(angle) * 68} cy={120 + Math.sin(angle) * 68} r="2.5" fill="#E31837" />
          })}
        </svg>
      </div>
    )
  }

  return (
    <div className="invoice-payment-stamp my-6 flex w-full justify-center" aria-label="Part payment invoice stamp">
      <svg role="img" viewBox="0 0 430 130" className="block h-auto w-[62%] max-w-[360px]" style={{ transform: 'rotate(-5deg)', opacity: 0.92 }}>
        <title>Part payment</title>
        <defs>
          <filter id={`${stampId}-part-rough`} x="-3%" y="-8%" width="106%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="4" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" />
          </filter>
        </defs>
        <g fill="none" stroke="#B42318" filter={`url(#${stampId}-part-rough)`}>
          <path d="M 12 12 L 418 12 L 418 118 L 12 118 Z" strokeWidth="7" />
          <path d="M 24 23 L 406 23 L 406 107 L 24 107 Z" strokeWidth="3.5" />
        </g>
        <text x="215" y="82" textAnchor="middle" fill="#B42318" fontSize="39" fontWeight="950" letterSpacing="2">PART PAYMENT</text>
      </svg>
    </div>
  )
}

export function AdjacentPaymentStamp({doc}: {doc: DocumentData}) {
  if (doc.type !== 'invoice' || !resolveInvoiceCustomization(doc.customization).showPaidStamp || (doc.status !== 'paid' && doc.status !== 'partially_paid')) return null
  return <div className="invoice-adjacent-stamp" data-invoice-option="paid-stamp"><InvoicePaymentStamp status={doc.status}/></div>
}
