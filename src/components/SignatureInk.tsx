import type { DocumentData } from '../lib/types'
import { resolveInvoiceCustomization } from '../lib/types'
export function SignatureInk({doc, standalone = false}: {doc: DocumentData; standalone?: boolean}) {
  const c = resolveInvoiceCustomization(doc.customization)
  if (!c.showSignature || !c.signatureUrl) return null
  const image = <img className="invoice-signature-ink" style={{width: `${c.signatureSize ?? 75}%`}} src={c.signatureUrl} alt="Authorized signature" crossOrigin="anonymous"/>
  return standalone ? <div className="invoice-signature-standalone" data-invoice-option="signature">{image}<div>Authorized signature</div></div> : image
}
