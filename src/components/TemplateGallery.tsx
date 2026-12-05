import { useMemo, useState } from 'react'
import { Check, ChevronLeft, Crown, FileText, Image as ImageIcon, Palette, PenLine, Settings2, Type } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TEMPLATES, type TemplateId, type TemplateCategory } from '../lib/templates'
import type { DocumentData } from '../lib/types'
import { InvoicePreview } from './InvoicePreview'
import { calculateTotal } from '../lib/calculations'
import './template-gallery-responsive.css'

type Template = (typeof TEMPLATES)[number]
const CATEGORIES = ['Recommended', 'Simple', 'Classic', 'Professional', 'Creative', 'Luxury', 'Housing', 'Printing', 'Manual'] as const

type Tool = 'templates' | 'color' | 'font' | 'options' | 'logo' | 'signature'

export default function TemplateGallery({
  current,
  premium,
  doc,
  onSelect,
  onUpgrade,
  onClose,
  onSave,
  onLogo,
  saving = false,
  error = '',
}: {
  current: TemplateId
  premium: boolean
  doc: DocumentData
  onSelect: (id: TemplateId) => void
  onUpgrade: () => void
  onClose: () => void
  onSave: () => void
  onLogo: () => void
  saving?: boolean
  error?: string
}) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Recommended')
  const [tool, setTool] = useState<Tool>('templates')
  const [previewScale, setPreviewScale] = useState<'fit' | 'large'>('fit')
  const [showPaperFrame, setShowPaperFrame] = useState(true)
  const visibleTemplates = useMemo(() => {
    if (category === 'Recommended') return TEMPLATES
    return TEMPLATES.filter((template) => template.category === category as TemplateCategory)
  }, [category])
  const totals = calculateTotal(doc)

  function chooseTool(next: Tool) {
    setTool(next)
    if (next === 'logo') onLogo()
  }

  function selectTemplate(template: Template) {
    if (template.premium && !premium) {
      onUpgrade()
      return
    }
    onSelect(template.id)
  }

  return (
    <div className="template-customizer" role="dialog" aria-modal="true" aria-label="Customize invoice">
      <header className="customizer-header">
        <button type="button" className="customizer-back" aria-label="Back" onClick={onClose}><ChevronLeft size={27}/></button>
        <h2>Customize</h2>
        <button type="button" className="customizer-save" onClick={onSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </header>
      {error && <div className="customizer-error" role="alert">{error}</div>}

      <main className="customizer-preview-area">
        <div className={`customizer-paper-wrap ${previewScale === 'large' ? 'is-large' : ''} ${showPaperFrame ? '' : 'no-paper-frame'}`}>
          <InvoicePreview doc={doc} totals={totals}/>
        </div>
      </main>

      <section className="customizer-template-panel" aria-label="Template selection">
        <div className="customizer-categories" role="tablist" aria-label="Template categories">
          {CATEGORIES.map((name) => (
            <button key={name} type="button" role="tab" aria-selected={category === name}
              className={`customizer-category ${category === name ? 'is-active' : ''}`}
              onClick={() => { setCategory(name); setTool('templates') }}>
              {name}
            </button>
          ))}
        </div>
        <div className="customizer-template-strip">
          {visibleTemplates.map((template) => {
            const locked = template.premium && !premium
            const selected = current === template.id
            return (
              <button key={template.id} type="button"
                className={`customizer-template-card ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                onClick={() => selectTemplate(template)}
                aria-label={`${template.name}${locked ? ', Pro template' : ''}${selected ? ', selected' : ''}`}>
                <span className="customizer-template-thumb">
                  <InvoicePreview doc={doc} template={template.id} totals={totals}/>
                </span>
                {locked && <span className="customizer-pro-badge"><Crown size={10}/> PRO</span>}
                {selected && <span className="customizer-selected-mark"><Check size={13}/></span>}
                <span className="customizer-template-name">{template.name}</span>
              </button>
            )
          })}
        </div>
        {!premium && <div className="customizer-upgrade"><span>Unlock all Pro invoice designs</span><Link to="/pricing" onClick={onClose}>Explore Premium</Link></div>}
      </section>

      {tool === 'color' && (
        <div className="customizer-tool-panel" aria-label="Template color choices">
          <p>Choose a design color</p>
          <div className="customizer-color-swatches">
            {TEMPLATES.filter((template) => !template.premium || premium).map((template) => (
              <button key={template.id} type="button" aria-label={`${template.name} color`} title={template.name}
                className={current === template.id ? 'is-current' : ''} style={{ backgroundColor: template.color }}
                onClick={() => selectTemplate(template)}/>
            ))}
          </div>
        </div>
      )}
      {tool === 'font' && (
        <div className="customizer-tool-panel customizer-font-panel">
          <p>Preview size</p>
          <button type="button" className={previewScale === 'fit' ? 'is-current' : ''} onClick={() => setPreviewScale('fit')}>Fit screen</button>
          <button type="button" className={previewScale === 'large' ? 'is-current' : ''} onClick={() => setPreviewScale('large')}>Larger preview</button>
        </div>
      )}
      {tool === 'options' && (
        <div className="customizer-tool-panel customizer-font-panel">
          <p>Preview options</p>
          <button type="button" className={showPaperFrame ? 'is-current' : ''} onClick={() => setShowPaperFrame(value => !value)}>
            {showPaperFrame ? 'Paper edge on' : 'Paper edge off'}
          </button>
          <span className="customizer-option-hint">Preview display option only.</span>
        </div>
      )}
      {tool === 'signature' && (
        <div className="customizer-tool-panel"><p>Signature</p><span className="customizer-option-hint">Signature image controls are not available in this version yet.</span></div>
      )}

      <nav className="customizer-toolbar" aria-label="Invoice customization tools">
        <button type="button" className={tool === 'templates' ? 'is-active' : ''} onClick={() => chooseTool('templates')}><FileText/><span>Templates</span></button>
        <button type="button" className={tool === 'color' ? 'is-active' : ''} onClick={() => chooseTool('color')}><Palette/><span>Color</span></button>
        <button type="button" className={tool === 'font' ? 'is-active' : ''} onClick={() => chooseTool('font')}><Type/><span>Font Size</span></button>
        <button type="button" className={tool === 'options' ? 'is-active' : ''} onClick={() => chooseTool('options')}><Settings2/><span>Options</span></button>
        <button type="button" className={tool === 'logo' ? 'is-active' : ''} onClick={() => chooseTool('logo')}><ImageIcon/><span>Logo</span></button>
        <button type="button" className={tool === 'signature' ? 'is-active' : ''} onClick={() => chooseTool('signature')}><PenLine/><span>Signature</span></button>
      </nav>
    </div>
  )
}
