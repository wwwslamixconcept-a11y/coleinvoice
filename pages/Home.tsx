import { useEffect, useState } from 'react'
import InstallApp from '../components/InstallApp'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  FileText,
  Receipt,
  Calculator,
  Users,
  LayoutTemplate,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { InvoicePreview } from '../components/InvoicePreview'
import { createEmptyDocument } from '../lib/calculations'
import { TEMPLATES } from '../lib/templates'
import type { DocumentData } from '../lib/types'
import '../template-showcase.css'

const sample: DocumentData = {
  ...createEmptyDocument('invoice'),
  id: 'sample',
  user_id: '',
  created_at: '',
  updated_at: '',
  doc_number: 'INV-2026-0148',
  issue_date: '2026-12-02',
  due_date: '2026-12-16',
  currency: 'NGN',
  from_name: 'Studio North',
  from_email: 'hello@studionorth.ng',
  from_phone: '+234 800 000 0148',
  from_address: 'Victoria Island, Lagos',
  to_name: 'Acme Studio',
  to_email: 'accounts@acmestudio.ng',
  to_phone: '+234 800 555 0100',
  to_address: 'Ikoyi, Lagos',
  items: [
    { id: 'preview-1', description: 'Brand identity design', quantity: 1, unitPrice: 185000 },
    { id: 'preview-2', description: 'Website design and development', quantity: 1, unitPrice: 320000 },
    { id: 'preview-3', description: 'Social media design package', quantity: 2, unitPrice: 45000 },
  ],
  status: 'unpaid',
}

function TemplateShowcase() {
  const [activeIndex, setActiveIndex] = useState(0)
  const activeTemplate = TEMPLATES[activeIndex] ?? TEMPLATES[0]

  // Cycle through every real template and return to the first one forever.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % TEMPLATES.length)
    }, 3800)

    return () => window.clearInterval(interval)
  }, [])

  const showPrevious = () => {
    setActiveIndex((current) => (current - 1 + TEMPLATES.length) % TEMPLATES.length)
  }

  const showNext = () => {
    setActiveIndex((current) => (current + 1) % TEMPLATES.length)
  }

  return (
    <div className="template-showcase" aria-label="ColeInvoice invoice template showcase">
      <div className="template-showcase__heading">
        <div>
          <p className="template-showcase__eyebrow">DESIGNED FOR YOUR BUSINESS</p>
          <h2 className="template-showcase__title">Invoice preview</h2>
          <p className="template-showcase__subtitle">Explore all our invoice designs</p>
        </div>
        <span className="template-showcase__live">
          <span className="template-showcase__live-dot" /> LIVE PREVIEW
        </span>
      </div>

      <div className="template-showcase__stage">
        <div className="template-showcase__preview" key={activeTemplate.id}>
          <div className="landing-paper">
            <InvoicePreview doc={sample} template={activeTemplate.id} />
          </div>
        </div>
      </div>

      <div className="template-showcase__details">
        <div className="template-showcase__copy">
          <div className="template-showcase__name-row">
            <h3 className="template-showcase__name">{activeTemplate.name}</h3>
            {activeTemplate.premium ? (
              <span className="template-showcase__badge template-showcase__badge--premium">
                PAID · PREMIUM
              </span>
            ) : (
              <span className="template-showcase__badge template-showcase__badge--free">
                FREE
              </span>
            )}
          </div>
          <p className="template-showcase__description">{activeTemplate.description}</p>
          <p className="template-showcase__count">
            {String(activeIndex + 1).padStart(2, '0')} / {String(TEMPLATES.length).padStart(2, '0')} TEMPLATES
          </p>
        </div>

        <div className="template-showcase__controls">
          <button
            type="button"
            className="template-showcase__arrow template-showcase__arrow--secondary"
            onClick={showPrevious}
            aria-label="Show previous invoice template"
          >
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            className="template-showcase__arrow template-showcase__arrow--primary"
            onClick={showNext}
            aria-label="Show next invoice template"
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>

      <div className="template-showcase__indicators" aria-label="Choose invoice template">
        {TEMPLATES.map((template, index) => (
          <button
            key={template.id}
            type="button"
            className={`template-showcase__indicator${index === activeIndex ? ' is-active' : ''}`}
            onClick={() => setActiveIndex(index)}
            aria-label={`Show ${template.name}${template.premium ? ', premium template' : ', free template'}`}
            aria-pressed={index === activeIndex}
          />
        ))}
      </div>

      <p className="template-showcase__footnote">
        Automatically previewing all {TEMPLATES.length} available templates
      </p>
    </div>
  )
}

export default function Home() {
  return (
    <div className="bg-white">
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:py-20">
        <div>
          <span className="inline-flex rounded-full bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
            BUILT FOR INDEPENDENT BUSINESSES
          </span>
          <h1 className="mt-6 max-w-xl text-5xl font-extrabold leading-[1.06] tracking-[-.055em] sm:text-6xl">
            Less paperwork.<br />
            <span className="text-brand-600">More business.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-600">
            Create beautiful invoices, receipts and estimates. Manage clients and keep your business documents organized in one place.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary">
              Create your first invoice <ArrowRight size={18} />
            </Link>
            <Link to="/pricing" className="btn-secondary">View plans</Link>
            <InstallApp />
          </div>
          <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
            <Check size={16} className="text-emerald-600" /> Free to start · No credit card required
          </div>
        </div>

        <div className="rounded-[28px] bg-[#eef1f6] p-5 sm:p-7">
          <TemplateShowcase />
        </div>
      </section>

      <section className="border-y border-slate-100 bg-[#f8fafc] px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold tracking-tight">Everything you need to get organized.</h2>
          <p className="mt-2 text-slate-600">A straightforward toolkit for everyday business.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [FileText, 'Invoices', 'Bill clients with clear line items, tax and discounts.'],
              [Receipt, 'Receipts', 'Create a record of a payment received.'],
              [Calculator, 'Estimates', 'Prepare quotes for upcoming work.'],
              [Users, 'Saved clients', 'Reuse client contact information.'],
              [LayoutTemplate, 'Template colors', 'Choose a style that suits your business.'],
              [Download, 'PDF exports', 'Save and share professional documents.'],
            ].map(([Icon, title, desc]) => {
              const Component = Icon as typeof FileText
              return (
                <div key={String(title)} className="card p-6">
                  <Component className="text-brand-600" size={25} />
                  <h3 className="mt-4 text-lg font-bold">{String(title)}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{String(desc)}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-16 text-center">
        <h2 className="text-3xl font-bold tracking-tight">Make your next invoice count.</h2>
        <p className="mt-3 text-slate-600">Start free and explore Premium when you need more downloads and customization.</p>
        <Link to="/register" className="btn-primary mt-6">
          Get started <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  )
}
