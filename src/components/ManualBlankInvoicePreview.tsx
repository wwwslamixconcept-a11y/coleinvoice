import { SignatureInk } from './SignatureInk'
import { InvoiceAttachment } from './InvoiceAttachment'
import type { CSSProperties, ReactNode } from 'react'
import type { DocumentData } from '../lib/types'

const C = {
  ink: '#17243A',
  navy: '#213B5B',
  blue: '#2D6A91',
  pale: '#F3F7FA',
  paleBlue: '#EAF2F7',
  line: '#C8D3DE',
  muted: '#64748B',
  white: '#FFFFFF',
}

function WriteLine({
  label,
  lines = 1,
  lineHeight = 25,
}: {
  label?: string
  lines?: number
  lineHeight?: number
}) {
  return (
    <div style={{ minWidth: 0 }}>
      {label && (
        <div style={{
          marginBottom: 5,
          color: C.muted,
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: '0.11em',
          textTransform: 'uppercase',
        }}>
          {label}
        </div>
      )}
      {Array.from({ length: lines }, (_, index) => (
        <div
          key={index}
          style={{
            height: lineHeight,
            borderBottom: `1px solid ${C.line}`,
          }}
        />
      ))}
    </div>
  )
}

function FilledField({
  label,
  value,
}: {
  label: string
  value?: string | null
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{
        marginBottom: 4,
        color: C.muted,
        fontSize: 8,
        fontWeight: 800,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
      }}>
        {label}
      </div>
      {value?.trim() ? (
        <div style={{
          minHeight: 20,
          color: C.ink,
          fontSize: 11,
          fontWeight: 600,
          lineHeight: 1.45,
          overflowWrap: 'anywhere',
        }}>
          {value}
        </div>
      ) : (
        <div style={{ height: 20, borderBottom: `1px solid ${C.line}` }} />
      )}
    </div>
  )
}

function SectionTitle({
  children,
  aside,
}: {
  children: ReactNode
  aside?: string
}) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      marginBottom: 12,
      paddingBottom: 8,
      borderBottom: `2px solid ${C.navy}`,
    }}>
      <h2 style={{
        margin: 0,
        color: C.navy,
        fontSize: 11,
        fontWeight: 900,
        letterSpacing: '0.13em',
      }}>
        {children}
      </h2>
      {aside && (
        <span style={{
          color: C.muted,
          fontSize: 8,
          fontWeight: 700,
          letterSpacing: '0.08em',
        }}>
          {aside}
        </span>
      )}
    </div>
  )
}

function MetaWriteField({ label }: { label: string }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{
        marginBottom: 7,
        color: C.muted,
        fontSize: 8,
        fontWeight: 800,
        letterSpacing: '0.1em',
      }}>
        {label}
      </div>
      <div style={{ height: 22, borderBottom: `1px solid ${C.line}` }} />
    </div>
  )
}

export default function ManualBlankInvoicePreview({
  doc,
}: {
  doc: DocumentData
}) {
  const title = doc.type === 'receipt'
    ? 'RECEIPT'
    : doc.type === 'estimate'
      ? 'ESTIMATE'
      : 'INVOICE'

  const pageStyle: CSSProperties = {
    boxSizing: 'border-box',
    width: '100%',
    maxWidth: 640,
    minHeight: 900,
    margin: '0 auto',
    padding: '32px 34px 28px',
    background: C.white,
    color: C.ink,
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: 12,
    lineHeight: 1.4,
    overflow: 'hidden',
    border: '1px solid #E2E8F0',
    boxShadow: '0 3px 16px rgba(23, 36, 58, 0.08)',
  }

  const tableCell: CSSProperties = {
    padding: '9px 7px',
    border: `1px solid ${C.line}`,
    verticalAlign: 'middle',
  }

  const billFromHasDetails = Boolean(
    doc.from_name?.trim()
    || doc.from_address?.trim()
    || doc.from_phone?.trim()
    || doc.from_email?.trim()
  )

  return (
    <article
      className="invoice-paper invoice-preview invoice-preview--manual"
      data-template="manual"
      style={pageStyle}
    >
      <div style={{
        height: 7,
        margin: '-32px -34px 25px',
        background: `linear-gradient(90deg, ${C.navy} 0%, ${C.blue} 100%)`,
      }} />

      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 18,
        paddingBottom: 20,
        borderBottom: `1px solid ${C.line}`,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 13,
          minWidth: 0,
        }}>
          {doc.logo_url ? (
            <img
              src={doc.logo_url}
              alt=""
              crossOrigin="anonymous"
              style={{
                width: 54,
                height: 54,
                flex: '0 0 54px',
                borderRadius: '50%',
                border: `1px solid ${C.line}`,
                objectFit: 'contain',
                padding: 3,
                background: C.white,
              }}
            />
          ) : (
            <div style={{
              display: 'grid',
              placeItems: 'center',
              width: 54,
              height: 54,
              flex: '0 0 54px',
              borderRadius: '50%',
              background: C.navy,
              color: C.white,
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: '-0.04em',
            }}>
              CI
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <div style={{
              color: C.navy,
              fontSize: 10,
              fontWeight: 900,
              letterSpacing: '0.13em',
            }}>
              BUSINESS DOCUMENT
            </div>
            <div style={{
              marginTop: 4,
              color: C.muted,
              fontSize: 9,
              lineHeight: 1.4,
            }}>
              Print-ready manual fill-in layout
            </div>
          </div>
        </div>

        <div style={{ flex: '0 0 auto', textAlign: 'right' }}>
          <div style={{
            color: C.navy,
            fontSize: 29,
            lineHeight: 1.05,
            fontWeight: 900,
            letterSpacing: '0.045em',
          }}>
            {title}
          </div>
          <div style={{
            marginTop: 7,
            color: C.blue,
            fontSize: 8,
            fontWeight: 900,
            letterSpacing: '0.16em',
          }}>
            MANUAL COPY
          </div>
        </div>
      </header>

      <section data-invoice-option="document-details" style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: 16,
        marginTop: 20,
        padding: '13px 15px',
        borderRadius: 5,
        background: C.pale,
      }}>
        <MetaWriteField label="Document No." />
        <MetaWriteField label="Date" />
        <MetaWriteField label="Due Date" />
      </section>

      <section style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 16,
        marginTop: 22,
      }}>
        <div style={{
          minWidth: 0,
          padding: '15px 15px 14px',
          border: `1px solid ${C.line}`,
          borderTop: `3px solid ${C.blue}`,
          borderRadius: 5,
          background: '#FBFDFF',
        }}>
          <SectionTitle aside="EDIT IN BILL FROM">
            BILL FROM
          </SectionTitle>
          <div style={{ display: 'grid', gap: 10 }}>
            <FilledField label="Business name" value={doc.from_name} />
            <FilledField label="Business address" value={doc.from_address} />
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}>
              <FilledField label="Phone" value={doc.from_phone} />
              <FilledField label="Email" value={doc.from_email} />
            </div>
            {!billFromHasDetails && (
              <div style={{
                marginTop: 2,
                color: C.blue,
                fontSize: 8,
                fontWeight: 700,
              }}>
                Add your business details in the Bill From editor.
              </div>
            )}
          </div>
        </div>

        <div style={{
          minWidth: 0,
          padding: '15px 15px 14px',
          border: `1px solid ${C.line}`,
          borderTop: `3px solid ${C.navy}`,
          borderRadius: 5,
          background: C.white,
        }}>
          <SectionTitle aside="COMPLETE BY HAND">
            {doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO'}
          </SectionTitle>
          <div style={{ display: 'grid', gap: 9 }}>
            <WriteLine label="Name" lineHeight={22} />
            <WriteLine label="Address" lines={2} lineHeight={22} />
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 9,
            }}>
              <WriteLine label="Phone" lineHeight={22} />
              <WriteLine label="Email" lineHeight={22} />
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 23 }}>
        <SectionTitle aside="WRITE ITEM DETAILS AFTER PRINTING">
          ITEMS / SERVICES
        </SectionTitle>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed',
          color: C.ink,
          fontSize: 9,
        }}>
          <thead>
            <tr style={{ background: C.paleBlue }}>
              <th style={{ ...tableCell, width: '23%', textAlign: 'left', color: C.navy }}>ITEM</th>
              <th style={{ ...tableCell, width: '29%', textAlign: 'left', color: C.navy }}>DESCRIPTION</th>
              <th style={{ ...tableCell, width: '11%', textAlign: 'center', color: C.navy }}>QTY</th>
              <th style={{ ...tableCell, width: '18%', textAlign: 'right', color: C.navy }}>UNIT PRICE</th>
              <th style={{ ...tableCell, width: '19%', textAlign: 'right', color: C.navy }}>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }, (_, index) => (
              <tr key={index} style={{ height: 43 }}>
                {Array.from({ length: 5 }, (_, cell) => (
                  <td key={cell} style={{ ...tableCell, height: 43 }}>
                    &nbsp;
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{
        display: 'grid',
        gridTemplateColumns: '1fr 0.92fr',
        gap: 20,
        marginTop: 22,
      }}>
        <div data-invoice-option="payment-method" style={{
          display: 'grid',
          gap: 13,
          alignContent: 'start',
          padding: '14px 15px',
          border: `1px solid ${C.line}`,
          borderRadius: 5,
          background: '#FBFDFF',
        }}>
          <WriteLine label="Payment method" lineHeight={22} />
          <div data-invoice-option="notes"><WriteLine label="Notes / terms" lines={2} lineHeight={23} /></div>
        </div>

        <div style={{
          padding: '13px 15px',
          border: `1px solid ${C.line}`,
          borderRadius: 5,
          background: C.pale,
        }}>
          <div style={{
            marginBottom: 9,
            color: C.navy,
            fontSize: 10,
            fontWeight: 900,
            letterSpacing: '0.12em',
          }}>
            SUMMARY
          </div>
          <div style={{ display: 'grid', gap: 9 }}>
            {['Subtotal', 'Discount', 'Tax', 'Shipping'].map((label) => (
              <div key={label} style={{
                display: 'grid',
                gridTemplateColumns: '78px 1fr',
                alignItems: 'end',
                gap: 8,
              }}>
                <span style={{
                  color: C.muted,
                  fontSize: 9,
                  fontWeight: 800,
                }}>{label}</span>
                <span style={{ height: 18, borderBottom: `1px solid ${C.line}` }} />
              </div>
            ))}
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '78px 1fr',
            alignItems: 'end',
            gap: 8,
            marginTop: 12,
            paddingTop: 10,
            borderTop: `2px solid ${C.navy}`,
          }}>
            <span style={{
              color: C.navy,
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}>TOTAL</span>
            <span style={{ height: 23, borderBottom: `2px solid ${C.blue}` }} />
          </div>
        </div>
      </section>

      <footer data-invoice-option="signature" style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 24,
        marginTop: 24,
        paddingTop: 16,
        borderTop: `1px solid ${C.line}`,
      }}>
        <div><SignatureInk doc={doc}/><WriteLine label="Prepared by / signature" lineHeight={31} /></div>
        <WriteLine label="Customer signature" lineHeight={31} />
      </footer>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 17,
        paddingTop: 9,
        borderTop: `1px solid ${C.paleBlue}`,
        color: C.muted,
        fontSize: 7,
        fontWeight: 800,
        letterSpacing: '0.1em',
      }}>
        <span>COLEINVOICE · MANUAL FILL-IN</span>
        <span>COMPLETE THE BLANK FIELDS BY HAND</span>
      </div>
      <InvoiceAttachment doc={doc}/>
    </article>
  )
}
