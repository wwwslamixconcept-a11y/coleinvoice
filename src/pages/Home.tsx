import { Link } from 'react-router-dom'
import { FileText, Receipt, Calculator, Crown, Check, Shield, Zap, Users } from 'lucide-react'

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Invoice, Receipt and
              <span className="text-brand-600"> Estimate Maker</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
              Create professional invoices, receipts, and estimates in minutes. Free to use,
              with premium features for growing businesses.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Get Started Free
              </Link>
              <Link to="/pricing" className="btn-secondary px-6 py-3 text-base">
                View Pricing
              </Link>
            </div>
            <p className="mt-4 text-sm text-slate-500">No credit card required. Unlimited document creation.</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-900">Everything you need</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-slate-600">
            Simple, professional, and built for businesses of all sizes.
          </p>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={FileText}
              title="Invoices"
              description="Create and send professional invoices with automatic calculations, discounts, and taxes."
            />
            <FeatureCard
              icon={Receipt}
              title="Receipts"
              description="Generate clean payment receipts for your customers in seconds."
            />
            <FeatureCard
              icon={Calculator}
              title="Estimates"
              description="Send detailed estimates and quotes. Convert them to invoices when ready."
            />
            <FeatureCard
              icon={Crown}
              title="Premium Templates"
              description="Access multiple professional templates with advanced customization options."
            />
            <FeatureCard
              icon={Users}
              title="Saved Customers"
              description="Save customer profiles and reuse them across all your documents."
            />
            <FeatureCard
              icon={Shield}
              title="Secure & Private"
              description="Your data is protected with row-level security. Only you can access your documents."
            />
          </div>
        </div>
      </section>

      {/* Plans Preview */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-900">Simple Pricing</h2>
          <div className="mx-auto mt-12 grid max-w-4xl gap-8 md:grid-cols-2">
            {/* Free Plan */}
            <div className="card p-8">
              <h3 className="text-lg font-semibold text-slate-900">Free Plan</h3>
              <p className="mt-1 text-sm text-slate-500">Perfect for getting started</p>
              <p className="mt-4 text-4xl font-bold text-slate-900">₦0<span className="text-base font-normal text-slate-500">/month</span></p>
              <ul className="mt-6 space-y-3">
                <Feature text="Unlimited document creation" />
                <Feature text="5 PDF downloads per month" />
                <Feature text="Business logo upload" />
                <Feature text="Automatic calculations" />
                <Feature text="Save and edit documents" />
                <Feature text="Document preview" />
              </ul>
              <Link to="/register" className="btn-secondary mt-8 w-full justify-center">
                Start Free
              </Link>
            </div>

            {/* Premium Plan */}
            <div className="card border-brand-200 bg-brand-50 p-8">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-brand-600" />
                <h3 className="text-lg font-semibold text-brand-900">Premium Plan</h3>
              </div>
              <p className="mt-1 text-sm text-brand-700">For growing businesses</p>
              <p className="mt-4 text-4xl font-bold text-slate-900">₦2,000<span className="text-base font-normal text-slate-500">/month</span></p>
              <ul className="mt-6 space-y-3">
                <Feature text="Unlimited PDF downloads" />
                <Feature text="Document printing" />
                <Feature text="No watermark on PDFs" />
                <Feature text="Multiple professional templates" />
                <Feature text="Saved customer profiles" />
                <Feature text="Recurring invoices" />
                <Feature text="Business reports & analytics" />
              </ul>
              <Link to="/pricing" className="btn-primary mt-8 w-full justify-center">
                Upgrade Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand-600 py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white">Ready to get started?</h2>
          <p className="mt-4 text-lg text-brand-100">
            Join thousands of businesses using Swift Invoice to create professional documents.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex items-center justify-center rounded-lg bg-white px-6 py-3 text-base font-semibold text-brand-600 transition-colors hover:bg-brand-50"
          >
            Create Your Free Account
          </Link>
        </div>
      </section>
    </div>
  )
}

function FeatureCard({ icon: Icon, title, description }: { icon: typeof FileText; title: string; description: string }) {
  return (
    <div className="card p-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-50">
        <Icon className="h-6 w-6 text-brand-600" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  )
}

function Feature({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2">
      <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-600" />
      <span className="text-sm text-slate-700">{text}</span>
    </li>
  )
}
