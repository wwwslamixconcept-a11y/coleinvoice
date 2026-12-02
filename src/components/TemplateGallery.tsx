import { useMemo, useState } from 'react'
import { Check, Crown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TEMPLATES, type TemplateId, type TemplateCategory } from '../lib/templates'
import type { DocumentData } from '../lib/types'
import { InvoicePreview } from './InvoicePreview'
import { Sheet } from './WorkspaceUI'

type Template = (typeof TEMPLATES)[number]
const CATEGORIES = ['Recommended', 'Simple', 'Classic', 'Professional', 'Creative', 'Luxury', 'Housing'] as const

// Realistic sample data makes every card preview the same invoice content in a different layout.
// This is display-only and is never saved to Supabase.
const PREVIEW_DOCUMENT: DocumentData = {
  id: 'template-preview',
  user_id: '',
  type: 'invoice',
  doc_number: 'CI-2026-0148',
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
    { id: 'preview-1', description: 'Brand identity and art direction', quantity: 1, unitPrice: 185000 },
    { id: 'preview-2', description: 'Website design and development', quantity: 1, unitPrice: 320000 },
    { id: 'preview-3', description: 'Launch assets and social templates', quantity: 2, unitPrice: 45000 },
  ],
  discount_type: 'fixed',
  discount_value: 0,
  tax_rate: 7.5,
  template_id: 'classic',
  shipping: 0,
  payment_method: 'Bank transfer · Details supplied on request',
  paid_stamp: true,
  notes: 'Payment due within fourteen days. Thank you for your business.',
  status: 'sent',
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
}

function TemplateThumbnail({ template }: { template: Template }) {
  return (
    <div className="template-thumb" aria-hidden="true">
      <div className="template-thumb__canvas">
        <div className="template-thumb__scale">
          <InvoicePreview doc={PREVIEW_DOCUMENT} template={template.id}/>
        </div>
      </div>
    </div>
  )
}

export default function TemplateGallery({
  current,
  premium,
  onSelect,
  onUpgrade,
  onClose,
}: {
  current: TemplateId
  premium: boolean
  onSelect: (id: TemplateId) => void
  onUpgrade: () => void
  onClose: () => void
}) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Recommended')
  const visibleTemplates = useMemo(() => {
    if (category === 'Recommended') return TEMPLATES
    return TEMPLATES.filter((template) => template.category === category as TemplateCategory)
  }, [category])

  return (
    <Sheet title="Select a Template" onClose={onClose} className="template-gallery-sheet">
      <p className="mb-4 text-sm text-slate-500">
        Preview complete invoice designs. Pro includes distinct page layouts, information arrangements, table treatments and totals styling.
      </p>

      <div className="template-gallery-tabs" role="tablist" aria-label="Template categories">
        {CATEGORIES.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={category === name}
            className={`template-gallery-tab ${category === name ? 'is-active' : ''}`}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {visibleTemplates.map((template) => {
          const locked = template.premium && !premium
          const selected = current === template.id
          return (
            <button
              key={template.id}
              type="button"
              className={`template-card ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
              onClick={() => {
                if (locked) {
                  onClose()
                  onUpgrade()
                  return
                }
                onSelect(template.id)
              }}
              aria-label={`${template.name}${template.premium ? ', Pro template' : ''}${selected ? ', currently selected' : ''}`}
            >
              <div className="relative">
                <TemplateThumbnail template={template}/>
                {template.premium && (
                  <span className="template-pro-badge"><Crown size={11}/> PRO</span>
                )}
                {selected && <span className="template-selected-badge"><Check size={13}/> Selected</span>}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-bold text-slate-900">{template.name}</span>
                {selected && <Check size={16} className="shrink-0 text-emerald-600"/>}
              </div>
              <p className="mt-1 min-h-[34px] text-left text-[11px] leading-4 text-slate-500">{template.description}</p>
              {locked && <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">Unlock with Pro</span>}
            </button>
          )
        })}
      </div>

      {!premium && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-slate-900">Unlock all Pro invoice designs</p>
            <p className="text-sm text-slate-600">Get the full collection of distinctive professional layouts.</p>
          </div>
          <Link to="/pricing" onClick={onClose} className="btn-primary shrink-0">
            Explore Premium
          </Link>
        </div>
      )}
    </Sheet>
  )
}
