import { InvoiceAttachment } from './InvoiceAttachment'
import { SignatureInk } from './SignatureInk'
import type { CSSProperties } from 'react'
import type { DocumentData } from '../lib/types'

const NAVY = '#102E67'
const GOLD = '#F4B62D'
const INK = '#17233D'
const MUTED = '#596579'
const RULE = '#193768'

function FieldLine({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'end', gap: '.55em', minWidth: 0 }}>
      <span style={{ flex: '0 0 auto', color: INK, fontSize: '.92em', fontWeight: 700 }}>{label}</span>
      <span style={{ flex: 1, minWidth: 0, height: '1.25em', borderBottom: `1px solid ${RULE}` }}/>
    </div>
  )
}

function CompanyLine({ children }: { children?: string }) {
  if (!children?.trim()) return null
  return <p style={{ margin: '.18em 0 0', color: INK, fontSize: '.86em', lineHeight: 1.35, overflowWrap: 'anywhere' }}>{children}</p>
}

export default function CorporateWriteInInvoicePreview({ doc }: { doc: DocumentData }) {
  const title = doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'
  const companyDetails = [doc.from_address, doc.from_phone, doc.from_email].filter(Boolean)
  const page: CSSProperties = {
    position: 'relative',
    boxSizing: 'border-box',
    width: '100%',
    maxWidth: 640,
    aspectRatio: '210 / 297',
    margin: '0 auto',
    padding: '3.1em 3.15em 2.8em',
    overflow: 'hidden',
    background: '#FFFFFF',
    color: INK,
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: 'clamp(5px, 1.55vw, 10px)',
    lineHeight: 1.35,
    boxShadow: '0 3px 18px rgba(16, 46, 103, .10)',
    border: '1px solid #E7EAF0',
  }
  const pill: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: '2.5em',
    padding: '.35em .8em',
    borderRadius: '.45em',
    background: NAVY,
    color: '#FFFFFF',
    fontSize: '1.08em',
    fontWeight: 900,
    letterSpacing: '.015em',
  }
  const cell: CSSProperties = {
    border: `1px solid ${NAVY}`,
    padding: '.45em .5em',
    verticalAlign: 'middle',
  }

  return (
    <article className="invoice-paper invoice-preview" data-template="corporate-write-in" style={page}>
      <svg aria-hidden="true" viewBox="0 0 260 150" style={{ position: 'absolute', top: 0, right: 0, width: '30%', height: '13%', pointerEvents: 'none' }}>
        <path d="M105 0H260V150C235 86 180 28 105 0Z" fill={NAVY}/>
        <path d="M91 0H260V12C198 23 140 15 91 0Z" fill={GOLD}/>
        <path d="M145 0H260V7C218 15 174 10 145 0Z" fill="#FFFFFF" opacity=".22"/>
      </svg>

      <header style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '1.5em', minHeight: '8.6em', paddingRight: '3.2em', maxWidth: '82%' }}>
        {doc.logo_url ? (
          <img src={doc.logo_url} alt="Business logo" crossOrigin="anonymous" style={{ width: '6.4em', height: '6.4em', flex: '0 0 6.4em', borderRadius: '50%', objectFit: 'contain', background: '#FFFFFF' }}/>
        ) : (
          <div style={{ width: '6.4em', height: '6.4em', flex: '0 0 6.4em', display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#F0F4FA', color: NAVY, fontSize: '1.65em', fontWeight: 900 }}>
            {(doc.from_name || 'CI').trim().slice(0, 2).toUpperCase()}
          </div>
        )}
        <div style={{ width: '2px', alignSelf: 'stretch', background: NAVY, flex: '0 0 2px' }}/>
        <div style={{ minWidth: 0, paddingRight: '1em' }}>
          <h2 style={{ margin: 0, color: NAVY, fontSize: '1.9em', lineHeight: 1.12, fontWeight: 900, textTransform: 'uppercase', overflowWrap: 'anywhere' }}>
            {doc.from_name || 'YOUR BUSINESS NAME'}
          </h2>
          {companyDetails.map((detail, index) => <CompanyLine key={index}>{detail}</CompanyLine>)}
        </div>
      </header>

      <div style={{ display: 'flex', alignItems: 'center', gap: 0, margin: '1.25em 0 1.65em' }}>
        <span style={{ height: '.65em', flex: 1, background: NAVY }}/>
        <h1 style={{ margin: 0, padding: '.12em .8em .2em', borderRadius: '.35em', background: NAVY, color: '#FFFFFF', fontSize: '3.15em', lineHeight: 1.1, letterSpacing: '.025em', fontWeight: 900 }}>{title}</h1>
        <span style={{ height: '.65em', flex: 1, background: NAVY }}/>
      </div>

      <section style={{ display: 'grid', gridTemplateColumns: '1.13fr .87fr', gap: '2em', minHeight: '12.8em' }}>
        <div style={{ minWidth: 0 }}>
          <div style={pill}>Bill From:</div>
          <div style={{ marginTop: '.75em', paddingRight: '.5em' }}>
            <p style={{ margin: 0, color: NAVY, fontSize: '1.38em', lineHeight: 1.2, fontWeight: 900, textTransform: 'uppercase', overflowWrap: 'anywhere' }}>{doc.from_name || 'Your business name'}</p>
            {doc.from_address && <CompanyLine>{doc.from_address}</CompanyLine>}
            {doc.from_phone && <CompanyLine>{doc.from_phone}</CompanyLine>}
            {doc.from_email && <CompanyLine>{doc.from_email}</CompanyLine>}
          </div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={pill}>Bill To:</div>
          <div style={{ display: 'grid', gap: '.7em', marginTop: '.65em' }}>
            <div style={{ height: '1.25em', borderBottom: `1px solid ${RULE}` }}/>
            <FieldLine label="Address:"/>
            <FieldLine label="Number:"/>
            <FieldLine label="Date:"/>
          </div>
        </div>
      </section>

      <div data-invoice-option="document-details" style={{ display: 'flex', alignItems: 'center', gap: '.65em', margin: '1.25em 0 1.1em', padding: '.55em .75em', borderRadius: '.35em', background: '#E9EEF7' }}>
        <strong style={{ color: NAVY, fontSize: '1em', whiteSpace: 'nowrap' }}>Invoice No:</strong>
        <span style={{ flex: 1, height: '1.2em', borderBottom: `1px solid ${RULE}` }}/>
      </div>

      <section style={{ position: 'relative' }}>
        {doc.logo_url && <img src={doc.logo_url} alt="" crossOrigin="anonymous" style={{ position: 'absolute', zIndex: 0, width: '10em', height: '10em', objectFit: 'contain', opacity: .095, top: '50%', left: '50%', transform: 'translate(-50%, -42%)', pointerEvents: 'none' }}/>}
        {!doc.logo_url && <div aria-hidden="true" style={{ position: 'absolute', zIndex: 0, top: '50%', left: '50%', transform: 'translate(-50%, -42%)', color: '#102E67', opacity: .055, fontSize: '8em', fontWeight: 900, pointerEvents: 'none' }}>{(doc.from_name || 'CI').trim().slice(0, 2).toUpperCase()}</div>}
        <table style={{ position: 'relative', zIndex: 1, width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: '1em' }}>
          <thead>
            <tr style={{ background: NAVY, color: '#FFFFFF' }}>
              <th style={{ ...cell, width: '8%', textAlign: 'center' }}>S/N</th>
              <th style={{ ...cell, width: '45%', textAlign: 'center' }}>Description</th>
              <th style={{ ...cell, width: '12%', textAlign: 'center' }}>Qty</th>
              <th style={{ ...cell, width: '17%', textAlign: 'center' }}>Unit Price</th>
              <th style={{ ...cell, width: '18%', textAlign: 'center' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }, (_, index) => (
              <tr key={index} style={{ height: '5.2em' }}>
                <td style={{ ...cell, height: '5.2em' }}>&nbsp;</td>
                <td style={cell}>&nbsp;</td>
                <td style={cell}>&nbsp;</td>
                <td style={cell}>&nbsp;</td>
                <td style={cell}>&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.2em' }}>
        <div style={{ width: '44%', border: `2px solid ${NAVY}`, borderRadius: '.4em', overflow: 'hidden' }}>
          {['Subtotal', 'VAT (if applicable)', 'Total'].map((label, index) => (
            <div key={label} style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', minHeight: '2.75em', borderBottom: index === 2 ? 0 : `1px solid ${NAVY}` }}>
              <div style={{ display: 'flex', alignItems: 'center', padding: '.35em .65em', background: index === 2 ? GOLD : NAVY, color: index === 2 ? INK : '#FFFFFF', fontWeight: 900, fontSize: '1em' }}>{label}</div>
              <div style={{ background: '#FFFFFF', borderLeft: `1px solid ${NAVY}` }}/>
            </div>
          ))}
        </div>
      </section>

      <section data-invoice-option="notes" style={{ marginTop: '1.35em', paddingRight: '1em' }}>
        <div style={{ ...pill, minHeight: '2.15em', fontSize: '.95em' }}>Terms &amp; Conditions:</div>
        <ol style={{ margin: '.55em 0 0', paddingLeft: '1.8em', color: INK, fontSize: '.88em', lineHeight: 1.55, fontWeight: 600 }}>
          <li>This invoice is valid for the stated period only.</li>
          <li>Payment is due on or before the agreed date.</li>
          <li>Thank you for your business.</li>
        </ol>
      </section>

      <InvoiceAttachment doc={doc}/>
      <footer data-invoice-option="signature" style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: '2em', marginTop: '1.5em', padding: '0 1em 1.8em' }}>
        <div style={{ width: '43%', textAlign: 'center' }}>
          <SignatureInk doc={doc}/><div style={{ height: '2em', borderBottom: `1px solid ${NAVY}` }}/>
          <p style={{ margin: '.4em 0 0', color: NAVY, fontSize: '.85em', fontWeight: 800 }}>Authorised Signatory</p>
        </div>
        <p style={{ margin: 0, color: NAVY, fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 700, fontSize: '1.18em', textAlign: 'right' }}>Thank you for your business.</p>
      </footer>

      <svg aria-hidden="true" viewBox="0 0 640 46" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: '5.1%', pointerEvents: 'none' }}>
        <path d="M0 18C120 48 220 45 330 32C445 18 535 24 640 0V46H0Z" fill={NAVY}/>
        <path d="M0 10C120 40 220 38 330 25C445 11 535 17 640 -7" fill="none" stroke={GOLD} strokeWidth="5"/>
      </svg>
    </article>
  )
}
