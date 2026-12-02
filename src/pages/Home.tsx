import { useEffect, useState } from 'react'
import InstallApp from '../components/InstallApp'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Receipt,
  Calculator,
  Users,
  LayoutTemplate,
  Download,
  Sparkles,
} from 'lucide-react'
import { InvoicePreview } from '../components/InvoicePreview'
import { TEMPLATES } from '../lib/templates'
import { createEmptyDocument } from '../lib/calculations'
import type { DocumentData } from '../lib/types'

/**
 * Real sample data rendered through the existing InvoicePreview component.
 * This keeps the homepage showcase connected to the actual invoice layouts.
 */
const sample: DocumentData = {
  ...createEmptyDocument('invoice'),
  id: 'coleinvoice-home-template-showcase',
  user_id: '',
  created_at: '',
  updated_at: '',
  doc_number: 'INV-2026-0148',
  issue_date: '2026-12-02',
  due_date: '2026-12-16',
  from_name: 'Studio North',
  from_email: 'hello@studionorth.ng',
  from_phone: '+234 800 000 0148',
  from_address: 'Victoria Island, Lagos',
  to_name: 'Acme Studio',
  to_email: 'accounts@acmestudio.ng',
  to_phone: '+234 800 555 0100',
  to_address: 'Ikoyi, Lagos',
  items: [
    {
      id: 'showcase-item-1',
      description: 'Brand identity design',
      quantity: 1,
      unitPrice: 185000,
    },
    {
      id: 'showcase-item-2',
      description: 'Website design and development',
      quantity: 1,
      unitPrice: 320000,
    },
    {
      id: 'showcase-item-3',
      description: 'Social media design package',
      quantity: 2,
      unitPrice: 45000,
    },
  ],
  status: 'unpaid',
}

const SHOWCASE_INTERVAL = 3800

function TemplateShowcase() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  const activeTemplate = TEMPLATES[activeIndex]
  const templateCount = TEMPLATES.length

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = () => setReducedMotion(mediaQuery.matches)

    updateMotionPreference()
    mediaQuery.addEventListener('change', updateMotionPreference)

    return () => {
      mediaQuery.removeEventListener('change', updateMotionPreference)
    }
  }, [])

  useEffect(() => {
    if (paused || reducedMotion || templateCount <= 1) return

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % templateCount)
    }, SHOWCASE_INTERVAL)

    return () => window.clearInterval(interval)
  }, [paused, reducedMotion, templateCount, activeIndex])

  const showPrevious = () => {
    setActiveIndex((current) => (current - 1 + templateCount) % templateCount)
  }

  const showNext = () => {
    setActiveIndex((current) => (current + 1) % templateCount)
  }

  const selectTemplate = (index: number) => {
    setActiveIndex(index)
  }

  return (
    <section
      className="ci-template-showcase"
      aria-label="ColeInvoice invoice template showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setPaused(false)
        }
      }}
    >
      <div className="ci-showcase-heading">
        <div>
          <div className="ci-showcase-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            DESIGNED FOR YOUR BUSINESS
          </div>
          <h2>Find your invoice style.</h2>
          <p>Explore the designs available in ColeInvoice.</p>
        </div>

        <span className="ci-live-indicator">
          <span className="ci-live-dot" />
          LIVE PREVIEW
        </span>
      </div>

      <div className="ci-showcase-stage">
        <div className="ci-showcase-paper-frame">
          <div key={activeTemplate.id} className="ci-showcase-paper-enter">
            <InvoicePreview doc={sample} template={activeTemplate.id} />
          </div>
        </div>

        <div className="ci-showcase-stage-footer">
          <span>INVOICE DESIGN PREVIEW</span>
          <span>{String(activeIndex + 1).padStart(2, '0')} / {String(templateCount).padStart(2, '0')}</span>
        </div>
      </div>

      <div className="ci-showcase-details">
        <div className="ci-showcase-template-copy">
          <div className="ci-showcase-title-line">
            <h3>{activeTemplate.name}</h3>
            {activeTemplate.premium ? (
              <span className="ci-template-badge ci-template-badge-premium">
                PAID <span>·</span> PREMIUM
              </span>
            ) : (
              <span className="ci-template-badge ci-template-badge-free">
                FREE
              </span>
            )}
          </div>
          <p>{activeTemplate.description}</p>
          <span className="ci-template-category">{activeTemplate.category} COLLECTION</span>
        </div>

        <div className="ci-showcase-arrows">
          <button
            type="button"
            onClick={showPrevious}
            className="ci-showcase-arrow ci-showcase-arrow-light"
            aria-label="Show previous invoice template"
          >
            <ArrowLeft size={17} />
          </button>
          <button
            type="button"
            onClick={showNext}
            className="ci-showcase-arrow ci-showcase-arrow-primary"
            aria-label="Show next invoice template"
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>

      <div className="ci-showcase-progress" aria-label="Choose invoice template">
        {TEMPLATES.map((template, index) => (
          <button
            key={template.id}
            type="button"
            onClick={() => selectTemplate(index)}
            className={`ci-showcase-progress-item${activeIndex === index ? ' is-active' : ''}`}
            aria-label={`Show ${template.name}${template.premium ? ', premium template' : ', free template'}`}
            aria-pressed={activeIndex === index}
          >
            <span />
          </button>
        ))}
      </div>

      <div className="ci-showcase-legend">
        <span><i className="ci-legend-free" /> Free templates</span>
        <span><i className="ci-legend-premium" /> Paid / Premium templates</span>
        <span className="ci-showcase-loop">
          {paused ? 'PREVIEW PAUSED' : reducedMotion ? 'MANUAL PREVIEW' : 'AUTO-PLAYING'}
        </span>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <div className="bg-white">
      <style>{`
        .ci-template-showcase {
          width: 100%;
          min-width: 0;
          color: #0b1740;
        }

        .ci-showcase-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          margin-bottom: 18px;
        }

        .ci-showcase-eyebrow {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #174de8;
          font-size: 10px;
          font-weight: 850;
          letter-spacing: .13em;
        }

        .ci-showcase-heading h2 {
          margin: 8px 0 4px;
          color: #0b1740;
          font-size: clamp(20px, 2.3vw, 27px);
          line-height: 1.15;
          font-weight: 850;
          letter-spacing: -.045em;
        }

        .ci-showcase-heading p {
          margin: 0;
          color: #718096;
          font-size: 12px;
          line-height: 1.5;
        }

        .ci-live-indicator {
          display: inline-flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 7px;
          padding: 8px 10px;
          border: 1px solid #dce7ff;
          border-radius: 999px;
          background: #fff;
          color: #174de8;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .08em;
          white-space: nowrap;
        }

        .ci-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #16a36a;
          box-shadow: 0 0 0 4px rgba(22,163,106,.12);
          animation: ci-live-pulse 1.8s ease-in-out infinite;
        }

        .ci-showcase-stage {
          overflow: hidden;
          padding: clamp(10px, 2vw, 18px);
          border: 1px solid #dce3ef;
          border-radius: 17px;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(23,77,232,.08), transparent 55%),
            linear-gradient(145deg, #f8faff, #e9eef7);
          box-shadow: 0 16px 42px rgba(15, 35, 82, .09);
        }

        .ci-showcase-paper-frame {
          width: 100%;
          overflow: hidden;
          border-radius: 3px;
          background: white;
          box-shadow: 0 9px 28px rgba(18, 35, 69, .15);
        }

        .ci-showcase-paper-enter {
          width: 100%;
          transform-origin: top center;
          animation: ci-template-enter 620ms cubic-bezier(.2,.72,.24,1) both;
        }

        .ci-showcase-paper-enter .invoice-paper {
          max-width: 640px;
          width: 100%;
          margin-left: auto;
          margin-right: auto;
        }

        .ci-showcase-stage-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 11px 2px 0;
          color: #8290a8;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .11em;
        }

        .ci-showcase-details {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          padding: 17px 1px 0;
        }

        .ci-showcase-template-copy {
          min-width: 0;
        }

        .ci-showcase-title-line {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 9px;
        }

        .ci-showcase-title-line h3 {
          margin: 0;
          color: #0b1740;
          font-size: 17px;
          line-height: 1.25;
          font-weight: 850;
          letter-spacing: -.025em;
        }

        .ci-template-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          border-radius: 6px;
          padding: 5px 7px;
          font-size: 9px;
          line-height: 1;
          font-weight: 950;
          letter-spacing: .07em;
          white-space: nowrap;
        }

        .ci-template-badge-free {
          border: 1px solid #b9ebd2;
          background: #e8fbf1;
          color: #087443;
        }

        .ci-template-badge-premium {
          border: 1px solid #f1d59a;
          background: #fff5dd;
          color: #98600a;
        }

        .ci-showcase-template-copy > p {
          margin: 6px 0 4px;
          color: #69778f;
          font-size: 12px;
          line-height: 1.5;
        }

        .ci-template-category {
          color: #9aa5b7;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .1em;
        }

        .ci-showcase-arrows {
          display: flex;
          flex: 0 0 auto;
          gap: 7px;
        }

        .ci-showcase-arrow {
          display: grid;
          width: 39px;
          height: 39px;
          place-items: center;
          border: 1px solid transparent;
          border-radius: 11px;
          cursor: pointer;
          transition: transform .18s ease, background .18s ease, border-color .18s ease;
        }

        .ci-showcase-arrow:hover {
          transform: translateY(-2px);
        }

        .ci-showcase-arrow-light {
          border-color: #dfe6f1;
          background: #fff;
          color: #33415d;
        }

        .ci-showcase-arrow-light:hover {
          border-color: #a9bce9;
          background: #f7f9ff;
        }

        .ci-showcase-arrow-primary {
          background: #174de8;
          color: #fff;
          box-shadow: 0 5px 12px rgba(23,77,232,.2);
        }

        .ci-showcase-arrow-primary:hover {
          background: #123fc4;
        }

        .ci-showcase-progress {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 5px;
          margin-top: 17px;
        }

        .ci-showcase-progress-item {
          display: grid;
          width: 19px;
          height: 20px;
          place-items: center;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
        }

        .ci-showcase-progress-item span {
          display: block;
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: #c4cddd;
          transition: width .25s ease, background .25s ease;
        }

        .ci-showcase-progress-item:hover span {
          background: #8298c5;
        }

        .ci-showcase-progress-item.is-active span {
          width: 19px;
          background: #174de8;
        }

        .ci-showcase-progress-item:focus-visible,
        .ci-showcase-arrow:focus-visible {
          outline: 2px solid #174de8;
          outline-offset: 3px;
        }

        .ci-showcase-legend {
          display: flex;
          justify-content: center;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px 15px;
          margin-top: 12px;
          color: #8793a7;
          font-size: 10px;
          font-weight: 650;
        }

        .ci-showcase-legend > span {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .ci-showcase-legend i {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
        }

        .ci-legend-free { background: #16a36a; }
        .ci-legend-premium { background: #d99a22; }

        .ci-showcase-legend .ci-showcase-loop {
          color: #174de8;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .08em;
        }

        @keyframes ci-template-enter {
          from { opacity: 0; transform: translateX(22px) translateY(5px) scale(.99); }
          to { opacity: 1; transform: translateX(0) translateY(0) scale(1); }
        }

        @keyframes ci-live-pulse {
          0%, 100% { box-shadow: 0 0 0 3px rgba(22,163,106,.10); }
          50% { box-shadow: 0 0 0 6px rgba(22,163,106,.16); }
        }

        @media (max-width: 520px) {
          .ci-showcase-heading { gap: 8px; }
          .ci-live-indicator { padding: 7px 8px; font-size: 8px; }
          .ci-showcase-heading p { max-width: 230px; }
          .ci-showcase-details { align-items: flex-start; }
          .ci-showcase-title-line h3 { font-size: 15px; }
          .ci-showcase-arrow { width: 35px; height: 35px; }
          .ci-showcase-legend { gap: 8px 11px; font-size: 9px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .ci-showcase-paper-enter,
          .ci-live-dot { animation: none !important; }
          .ci-showcase-arrow,
          .ci-showcase-progress-item span { transition: none !important; }
        }
      `}</style>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:py-20">
        <div>
          <span className="inline-flex rounded-full bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
            BUILT FOR INDEPENDENT BUSINESSES
          </span>

          <h1 className="mt-6 max-w-xl text-5xl font-extrabold leading-[1.06] tracking-[-.055em] sm:text-6xl">
            Less paperwork.
            <br />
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
            <Check size={16} className="text-emerald-600" />
            Free to start · No credit card required
          </div>
        </div>

        <div className="rounded-[28px] bg-[#eef1f6] p-4 sm:p-7 lg:p-8">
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
              [LayoutTemplate, 'Template designs', 'Choose a layout that suits your business.'],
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
        <p className="mt-3 text-slate-600">
          Start free and explore Premium when you need more downloads and customization.
        </p>
        <Link to="/register" className="btn-primary mt-6">
          Get started <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  )
}
