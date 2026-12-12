import type { DocumentData } from '../lib/types'
export function InvoiceAttachment({doc}: {doc: DocumentData}) {
  const c = doc.customization
  if (!c?.attachmentUrl) return null
  const size = Math.max(30, Math.min(100, Number(c.attachmentSize) || 70))
  return <section className="invoice-attachment" style={{marginTop:'1.25em',marginBottom:'1em'}}>
    <p style={{fontSize:'.72em',fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase',color:'var(--invoice-accent, #64748b)',marginBottom:'.6em'}}>Product / project image</p>
    <img src={c.attachmentUrl} alt="Product or project reference" style={{display:'block',width:`${size}%`,maxHeight:'24em',objectFit:'contain',objectPosition:'left center',borderRadius:4}}/>
  </section>
}
