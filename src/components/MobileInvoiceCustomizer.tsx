import SignaturePad from './SignaturePad'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronLeft,
  Crown,
  ImagePlus,
  LayoutTemplate,
  PenLine,
  SlidersHorizontal,
  Type,
  Upload,
} from 'lucide-react'
import { TEMPLATES, type TemplateId, type TemplateCategory } from '../lib/templates'
import type { DocumentData, InvoiceCustomization, InvoiceFontSize } from '../lib/types'
import { resolveInvoiceCustomization } from '../lib/types'
import { InvoicePreview } from './InvoicePreview'
import './mobile-invoice-customizer.css'

type Template = (typeof TEMPLATES)[number]
type Tool = 'templates' | 'font-size' | 'options' | 'logo' | 'signature'

const CATEGORIES = [
  'Recommended',
  'Simple',
  'Classic',
  'Professional',
  'Creative',
  'Luxury',
  'Housing',
  'Printing',
  'Manual',
] as const

const PREVIEW_DOCUMENT: DocumentData = {
  id: 'mobile-template-preview',
  user_id: '',
  type: 'invoice',
  doc_number: 'INV-2026-0148',
  issue_date: '2026-12-01',
  due_date: '2026-12-15',
  currency: 'NGN',
  from_name: 'Northstar Creative Studio',
  from_email: 'hello@northstar.studio',
  from_phone: '+234 800 000 0148',
  from_address: 'Victoria Island, Lagos',
  logo_url: null,
  to_name: 'Apex Ventures Ltd.',
  to_email: 'accounts@apexventures.example',
  to_phone: '+234 800 555 0100',
  to_address: 'Ikoyi, Lagos',
  items: [
    { id: 'preview-1', name: 'Brand identity', description: 'Brand identity and art direction', quantity: 1, unitPrice: 185000 },
    { id: 'preview-2', name: 'Website design', description: 'Website design and development', quantity: 1, unitPrice: 320000 },
  ],
  discount_type: 'fixed',
  discount_value: 0,
  tax_rate: 7.5,
  template_id: 'classic',
  shipping: 0,
  payment_method: 'Bank transfer · Details supplied on request',
  paid_stamp: true,
  print_reference_image_url: null,
  print_format: 'portrait',
  customization: undefined,
  notes: 'Payment due within fourteen days. Thank you for your business.',
  status: 'unpaid',
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
}

function TemplateThumbnail({ template }: { template: Template }) {
  return (
    <div className="mobile-template-thumbnail" aria-hidden="true">
      <div className="mobile-template-thumbnail__page">
        <InvoicePreview doc={PREVIEW_DOCUMENT} template={template.id} />
      </div>
    </div>
  )
}

// Lay out the document at its normal paper width, then scale the whole page.
// This prevents narrow viewports from wrapping INVOICE or squeezing columns.
function LivePaper({ doc }: { doc: DocumentData }) {
  const frame = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ scale: 0.5, height: 453 })
  useLayoutEffect(() => {
    const frameEl = frame.current
    const pageEl = page.current
    if (!frameEl || !pageEl) return
    const measure = () => {
      const scale = Math.min(1, frameEl.clientWidth / 640)
      const height = Math.ceil(pageEl.offsetHeight * scale)
      setSize(previous => previous.scale === scale && previous.height === height ? previous : { scale, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frameEl)
    observer.observe(pageEl)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={frame} className="mobile-customizer-preview-paper">
      <div className="mobile-customizer-paper-frame" style={{ height: size.height }}>
        <div ref={page} className="mobile-customizer-paper-page" style={{ transform: `scale(${size.scale})` }}>
          <InvoicePreview doc={doc}/>
        </div>
      </div>
    </div>
  )
}

function ToolbarButton({
  active,
  label,
  children,
  onClick,
}: {
  active: boolean
  label: string
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`mobile-customizer-tool ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
    >
      <span className="mobile-customizer-tool__icon">{children}</span>
      <span>{label}</span>
    </button>
  )
}

export default function MobileInvoiceCustomizer({
  doc,
  premium,
  saving,
  error,
  onSelectTemplate,
  onCustomizationChange,
  onLogoUpload,
  onSignatureUpload,
  onRemoveLogo,
  onRemoveSignature,
  onSave,
  onClose,
  onUpgrade,
}: {
  doc: DocumentData
  premium: boolean
  saving: boolean
  error: string
  onSelectTemplate: (id: TemplateId) => void
  onCustomizationChange: (patch: Partial<InvoiceCustomization>) => void
  onLogoUpload: (file: File) => void
  onSignatureUpload: (file: File) => void
  onRemoveLogo: () => void
  onRemoveSignature: () => void
  onSave: () => void
  onClose: () => void
  onUpgrade: () => void
}) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Recommended')
  const [activeTool, setActiveTool] = useState<Tool>('templates')
  const logoInput = useRef<HTMLInputElement>(null)
  const signatureInput = useRef<HTMLInputElement>(null)
  const [signatureMode,setSignatureMode]=useState<'draw'|'upload'>('draw')
  const [signatureNotice,setSignatureNotice]=useState('')
  const signatureKey=`coleinvoice-signature:${doc.user_id}`
  const customization = resolveInvoiceCustomization(doc.customization)
  const paymentRecorded = doc.status === 'paid' || doc.status === 'partially_paid' || Number(doc.amount_paid || 0) > 0
  const visibleTemplates = useMemo(
    () => category === 'Recommended'
      ? TEMPLATES
      : TEMPLATES.filter((template) => template.category === category as TemplateCategory),
    [category],
  )

  const chooseTemplate = (template: Template) => {
    if (template.premium && !premium) {
      onUpgrade()
      return
    }
    onSelectTemplate(template.id)
  }

  const updateFontSize = (fontSize: InvoiceFontSize) => onCustomizationChange({ fontSize })
  const updateOption = (key: keyof InvoiceCustomization, checked: boolean) => {
    onCustomizationChange({ [key]: checked } as Partial<InvoiceCustomization>)
  }

  return (
    <div className="mobile-invoice-customizer" role="dialog" aria-modal="true" aria-label="Customize invoice">
      <header className="mobile-customizer-header">
        <button type="button" className="mobile-customizer-back" aria-label="Back to invoice editor" onClick={onClose}>
          <ChevronLeft size={25}/>
        </button>
        <h1>Customize</h1>
        <button type="button" className="mobile-customizer-save" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </header>

      {error && <div className="mobile-customizer-error" role="alert">{error}</div>}

      <main className="mobile-customizer-preview-region">
        <div className="mobile-customizer-preview-scroll">
          <LivePaper doc={doc}/>
        </div>
      </main>

      <section className={`mobile-customizer-panel mobile-customizer-panel--${activeTool}`}>
        {activeTool === 'templates' && (
          <>
            <div className="mobile-customizer-categories" role="tablist" aria-label="Template categories">
              {CATEGORIES.map((name) => (
                <button
                  type="button"
                  key={name}
                  role="tab"
                  aria-selected={category === name}
                  className={`mobile-customizer-category ${category === name ? 'is-active' : ''}`}
                  onClick={() => setCategory(name)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="mobile-customizer-template-carousel" aria-label="Invoice templates">
              {visibleTemplates.map((template) => {
                const selected = doc.template_id === template.id
                const locked = template.premium && !premium
                return (
                  <button
                    type="button"
                    key={template.id}
                    className={`mobile-customizer-template-card ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                    onClick={() => chooseTemplate(template)}
                    aria-label={`${template.name}${locked ? ', Pro template' : ''}${selected ? ', selected' : ''}`}
                  >
                    <span className="mobile-customizer-template-art">
                      <TemplateThumbnail template={template}/>
                      {locked && <span className="mobile-customizer-pro"><Crown size={10}/> PRO</span>}
                      {selected && <span className="mobile-customizer-selected"><Check size={11}/></span>}
                    </span>
                    <span className="mobile-customizer-template-name">{template.name}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}

        {activeTool === 'font-size' && (
          <div className="mobile-customizer-tool-panel">
            <div>
              <h2>Font Size</h2>
              <p>Adjust the text size used throughout your invoice.</p>
            </div>
            <div className="mobile-font-size-options">
              {([
                ['small', 'Small', 'A'],
                ['normal', 'Standard', 'A'],
                ['large', 'Large', 'A'],
              ] as [InvoiceFontSize, string, string][]).map(([value, label, sample]) => (
                <button
                  type="button"
                  key={value}
                  className={`mobile-font-size-choice ${customization.fontSize === value ? 'is-selected' : ''}`}
                  aria-pressed={customization.fontSize === value}
                  onClick={() => updateFontSize(value)}
                >
                  <span className={`mobile-font-size-sample mobile-font-size-sample--${value}`}>{sample}</span>
                  <span>{label}</span>
                  {customization.fontSize === value && <Check size={15}/>}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'options' && (
          <div className="mobile-customizer-tool-panel mobile-customizer-options">
            <div>
              <h2>Invoice Options</h2>
              <p>Choose which supporting sections appear on your invoice. Payment details and notes are automatically hidden after payment is recorded.</p>
            </div>
            {([
              ['showDocumentDetails', 'Document number and dates', 'Show invoice number, issue date and due date.'],
              ['showPaymentMethod', 'Payment details', 'Show your payment instructions.'],
              ['showNotes', 'Terms and notes', 'Show the notes or terms section.'],
              ['showPaidStamp', 'Payment stamp', 'Show the automatic paid or part-payment stamp.'],
              ['showSignature', 'Signature', 'Show your uploaded signature.'],
            ] as [keyof InvoiceCustomization, string, string][]).map(([key, label, description]) => (
              <label className="mobile-customizer-option" key={key}>
                <span>
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(customization[key]) && !(paymentRecorded && (key === 'showPaymentMethod' || key === 'showNotes'))}
                  disabled={paymentRecorded && (key === 'showPaymentMethod' || key === 'showNotes')}
                  onChange={(event) => updateOption(key, event.target.checked)}
                />
              </label>
            ))}
          </div>
        )}

        {activeTool === 'logo' && (
          <div className="mobile-customizer-tool-panel mobile-customizer-upload-panel">
            <div>
              <h2>Business Logo</h2>
              <p>Your saved business logo appears in the invoice header.</p>
            </div>
            {doc.logo_url && <img className="mobile-customizer-upload-preview" src={doc.logo_url} alt="Current business logo"/>}
            <div className="mobile-customizer-upload-actions">
              <button type="button" className="mobile-customizer-primary-action" disabled={saving} onClick={() => logoInput.current?.click()}>
                <Upload size={16}/> {doc.logo_url ? 'Change logo' : 'Upload logo'}
              </button>
              {doc.logo_url && <button type="button" className="mobile-customizer-secondary-action" disabled={saving} onClick={onRemoveLogo}>Remove</button>}
            </div>
            <input
              ref={logoInput}
              disabled={saving}
              className="mobile-customizer-file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) onLogoUpload(file)
              }}
            />
          </div>
        )}

        {activeTool === 'signature' && (
          <div className="mobile-customizer-tool-panel mobile-customizer-upload-panel">
            <div>
              <h2>Signature</h2>
              <p>Draw your signature or upload dark ink on plain light paper. Background removal happens on your device.</p>
            </div>
            <div className="mobile-customizer-upload-actions"><button type="button" className="mobile-customizer-secondary-action" aria-pressed={signatureMode==='draw'} onClick={()=>setSignatureMode('draw')}>Draw signature</button><button type="button" className="mobile-customizer-secondary-action" aria-pressed={signatureMode==='upload'} onClick={()=>setSignatureMode('upload')}>Upload signature</button></div>
            {signatureMode==='draw' && <SignaturePad onUse={onSignatureUpload} disabled={saving}/>}
            {customization.signatureUrl && <img className="mobile-customizer-upload-preview mobile-customizer-signature-preview" src={customization.signatureUrl} alt="Current signature"/>}
            <div className="mobile-customizer-upload-actions">
              {signatureMode==='upload' && <button type="button" disabled={saving} className="mobile-customizer-primary-action" onClick={() => signatureInput.current?.click()}>
                <Upload size={16}/> {customization.signatureUrl ? 'Change signature' : 'Upload signature'}
              </button>}
              {customization.signatureUrl && <button type="button" className="mobile-customizer-secondary-action" onClick={onRemoveSignature}>Remove</button>}
            </div>
            {customization.signatureUrl && <><label>Signature size <input type="range" min={35} max={100} value={customization.signatureSize??75} onChange={e=>onCustomizationChange({signatureSize:Number(e.target.value)})}/></label><button type="button" className="mobile-customizer-secondary-action" onClick={()=>{try{localStorage.setItem(signatureKey,customization.signatureUrl!);setSignatureNotice('Signature saved on this device.')}catch{setSignatureNotice('Unable to save signature on this device.')}}}>Save for future invoices</button></>}
            <div className="mobile-customizer-upload-actions"><button type="button" disabled={saving} className="mobile-customizer-secondary-action" onClick={()=>{try{const saved=localStorage.getItem(signatureKey);if(saved){onCustomizationChange({signatureUrl:saved,showSignature:true});setSignatureNotice('Saved signature applied.')}else setSignatureNotice('No saved signature on this device.')}catch{setSignatureNotice('Unable to read saved signature.')}}}>Use saved signature</button><button type="button" className="mobile-customizer-secondary-action" onClick={()=>{try{localStorage.removeItem(signatureKey);setSignatureNotice('Saved signature cleared.')}catch{setSignatureNotice('Unable to clear saved signature.')}}}>Forget saved signature</button></div>
            {signatureNotice && <p role="status">{signatureNotice}</p>}
            <input
              ref={signatureInput}
              className="mobile-customizer-file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) onSignatureUpload(file)
              }}
            />
          </div>
        )}
      </section>

      <nav className="mobile-customizer-toolbar" aria-label="Invoice customization tools">
        <ToolbarButton active={activeTool === 'templates'} label="Templates" onClick={() => setActiveTool('templates')}>
          <LayoutTemplate size={23}/>
        </ToolbarButton>
        <ToolbarButton active={activeTool === 'font-size'} label="Font Size" onClick={() => setActiveTool('font-size')}>
          <Type size={24}/>
        </ToolbarButton>
        <ToolbarButton active={activeTool === 'options'} label="Options" onClick={() => setActiveTool('options')}>
          <SlidersHorizontal size={23}/>
        </ToolbarButton>
        <ToolbarButton active={activeTool === 'logo'} label="Logo" onClick={() => setActiveTool('logo')}>
          <ImagePlus size={23}/>
        </ToolbarButton>
        <ToolbarButton active={activeTool === 'signature'} label="Signature" onClick={() => setActiveTool('signature')}>
          <PenLine size={23}/>
        </ToolbarButton>
      </nav>
    </div>
  )
}
