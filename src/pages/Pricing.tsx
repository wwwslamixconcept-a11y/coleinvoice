import { brandName } from '../lib/brand'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { getSubscriptionStatus, submitPaymentRequest, type SubscriptionInfo } from '../lib/subscription'
import { uploadReceipt } from '../lib/storage'
import { supabase } from '../lib/supabase'
import { Check, Crown, AlertCircle, CheckCircle, Clock, Upload, FileText, X } from 'lucide-react'
import type { AdminSettings, PaymentRequest } from '../lib/types'

export default function Pricing() {
  const { user } = useAuth()
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [settings, setSettings] = useState<AdminSettings | null>(null)
  const [payments, setPayments] = useState<PaymentRequest[]>([])
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly' | 'lifetime'>('monthly')
  const [loading, setLoading] = useState(true)

  // Payment form state
  const [paymentRef, setPaymentRef] = useState('')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      getSubscriptionStatus(),
      supabase.from('admin_settings').select('*').maybeSingle(),
      user ? supabase.from('payment_requests').select('*').order('created_at', { ascending: false }).then(({ data }) => data || []) : Promise.resolve([]),
    ]).then(([sub, settingsRes, paymentData]) => {
      setSubscription(sub as SubscriptionInfo)
      setSettings((settingsRes.data || null) as AdminSettings | null)
      setPayments(paymentData as PaymentRequest[])
      setLoading(false)
    })
  }, [user])

  const refreshPayments = async () => {
    if (!user) return
    const { data } = await supabase.from('payment_requests').select('*').order('created_at', { ascending: false })
    setPayments((data || []) as PaymentRequest[])
  }

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!user || !settings) return
    if (!paymentRef.trim()) {
      setError('Please enter a payment reference.')
      return
    }
    if (!receiptFile) {
      setError('Please upload proof of payment.')
      return
    }
    if (receiptFile.size > 5 * 1024 * 1024) {
      setError('Receipt file must be under 5MB.')
      return
    }

    setSubmitting(true)
    const { url, error: uploadError } = await uploadReceipt(receiptFile, user.id)
    if (uploadError || !url) {
      setError(uploadError || 'Failed to upload receipt.')
      setSubmitting(false)
      return
    }

    const selectedAmount = selectedPlan === 'monthly' ? settings.subscription_price : 20000
    const { error: submitError } = await submitPaymentRequest(
      selectedAmount,
      paymentRef,
      url,
      selectedPlan
    )
    if (submitError) {
      setError(submitError)
    } else {
      setSuccess(selectedPlan === 'lifetime'
        ? 'Lifetime payment submitted! Your one-time access will be activated after admin verification.'
        : `Payment submitted! Your ${selectedPlan} subscription is awaiting verification by our admin.`)
      setShowPaymentForm(false)
      setPaymentRef('')
      setReceiptFile(null)
      refreshPayments()
    }
    setSubmitting(false)
  }

  const freeFeatures = [
    'Unlimited document creation',
    `${settings?.free_pdf_limit ?? 5} PDF downloads per month`,
    'Three free template colors',
    'Business logo upload',
    'Saved customer profiles',
    'Automatic calculations',
    'Document preview, saving & editing',
    `${brandName} watermark on PDFs`,
  ]

  const premiumFeatures = [
    'Everything in Free, plus:',
    'Unlimited PDF downloads',
    `No ${brandName} watermark`,
    'Additional premium template colors',
  ]

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600"></div>
      </div>
    )
  }

  return (
    <div className="app-canvas px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="section-label text-brand-600">{brandName} Pro</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#0b1740] sm:text-5xl">Upgrade to <span className="text-brand-600">PRO</span><br />for unlimited access</h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-500">Sign your way, create polished documents, and keep your business looking professional every time.</p>
        <div className="mx-auto mt-7 max-w-md rounded-3xl border border-brand-100 bg-white p-4 shadow-sm"><div className="invoice-hero-card"><span className="text-2xl font-extrabold text-emerald-500">INVOICE</span><div className="mt-4 h-2 rounded bg-emerald-100" /><div className="mt-3 grid grid-cols-3 gap-2">{[1, 2, 3].map((item) => <div key={item} className="h-10 rounded bg-slate-50" />)}</div></div><p className="mt-4 text-sm font-bold text-[#0b1740]">Sign your way — draw or upload</p></div>
      </div>

      {/* Current subscription status */}
      {user && subscription && (
        <div className="mx-auto mt-8 max-w-2xl">
          {subscription.is_premium ? (
            <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <div>
                <p className="font-semibold text-green-900">{subscription.plan_type === 'lifetime' ? "You're on Lifetime" : subscription.plan_type === 'yearly' ? "You're on Yearly Premium" : "You're on Premium"}</p>
                <p className="text-sm text-green-700">
                  {subscription.plan_type === 'lifetime' ? 'Lifetime access · no renewal' : subscription.expires_at ? `Active until ${new Date(subscription.expires_at).toLocaleDateString()}` : 'Premium access active'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <Crown className="h-6 w-6 text-slate-400" />
              <div>
                <p className="font-semibold text-slate-900">You're on the Free Plan</p>
                <p className="text-sm text-slate-600">Upgrade below to unlock premium features.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {success && !showPaymentForm && (
        <div className="mx-auto mt-6 flex max-w-2xl items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" />
          <span className="flex-1">{success}</span>
          <button type="button" aria-label="Dismiss success message" onClick={() => setSuccess(null)} className="text-green-700">×</button>
        </div>
      )}

      {/* Plans */}
      <div className="mx-auto mt-12 grid max-w-6xl gap-6 md:grid-cols-2 xl:grid-cols-4">
        {/* Free Plan */}
        <div className="card p-8">
          <h3 className="text-lg font-semibold text-slate-900">Free Plan</h3>
          <p className="mt-1 text-sm text-slate-500">Perfect for getting started</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">
            ₦0<span className="text-base font-normal text-slate-500">/month</span>
          </p>
          <ul className="mt-6 space-y-3">
            {freeFeatures.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-600" />
                <span className="text-sm text-slate-700">{f}</span>
              </li>
            ))}
          </ul>
          {!user ? (
            <Link to="/register" className="btn-secondary mt-8 w-full justify-center">Start Free</Link>
          ) : (
            <div className="mt-8 rounded-lg bg-slate-50 p-3 text-center text-sm text-slate-600">
              You're currently on this plan
            </div>
          )}
        </div>

        {/* Premium Plan */}
        <div className="card border-2 border-brand-200 bg-brand-50 p-8">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-brand-600" />
            <h3 className="text-lg font-semibold text-brand-900">Monthly Premium</h3>
          </div>
          <p className="mt-1 text-sm text-brand-700">For growing businesses</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">
            ₦{settings?.subscription_price.toLocaleString() || '2,000'}
            <span className="text-base font-normal text-slate-500">/month</span>
          </p>
          <ul className="mt-6 space-y-3">
            {premiumFeatures.map((f, i) => (
              <li key={f} className="flex items-start gap-2">
                <Check className={`mt-0.5 h-5 w-5 flex-shrink-0 ${i === 0 ? 'opacity-0' : 'text-brand-600'}`} />
                <span className={`text-sm ${i === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>{f}</span>
              </li>
            ))}
          </ul>
          {user && subscription?.is_premium ? (
            <div className="mt-8 rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-700">
              {subscription.plan_type === 'lifetime' ? 'Included in Lifetime' : subscription.plan_type === 'yearly' ? 'Included in Yearly Premium' : 'Premium Active'}
            </div>
          ) : user ? (
            <button
              onClick={() => { setSelectedPlan('monthly'); setError(null); setSuccess(null); setShowPaymentForm(true) }}
              className="btn-primary mt-8 w-full justify-center"
            >
              Upgrade to Premium
            </button>
          ) : (
            <Link to="/register" className="btn-primary mt-8 w-full justify-center">Sign up to Upgrade</Link>
          )}
        </div>

        {/* Yearly Premium */}
        <div className="card border-2 border-brand-200 bg-white p-8">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-brand-600" />
            <h3 className="text-lg font-semibold text-brand-900">Yearly Premium</h3>
          </div>
          <p className="mt-1 text-sm text-brand-700">Full premium access for one year</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">₦20,000<span className="text-base font-normal text-slate-500">/year</span></p>
          <ul className="mt-6 space-y-3">
            {premiumFeatures.slice(1).map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-600" />
                <span className="text-sm text-slate-700">{f}</span>
              </li>
            ))}
          </ul>
          {user && subscription?.is_premium && subscription.plan_type === 'lifetime' ? (
            <div className="mt-8 rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-700">Included in Lifetime</div>
          ) : user ? (
            <button disabled={!settings} onClick={() => { setSelectedPlan('yearly'); setError(null); setSuccess(null); setShowPaymentForm(true) }} className="btn-primary mt-8 w-full justify-center">
              {subscription?.is_premium && subscription.plan_type === 'yearly' ? 'Renew Yearly Premium' : 'Get Yearly Premium'}
            </button>
          ) : (
            <Link to="/register" className="btn-primary mt-8 w-full justify-center">Sign up for Yearly Premium</Link>
          )}
        </div>

        {/* Lifetime Plan — additional option; existing plan prices remain unchanged */}
        {settings?.lifetime_plan_enabled !== false && <div className="card border-2 border-amber-200 bg-amber-50/60 p-8">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-600" />
            <h3 className="text-lg font-semibold text-amber-950">Lifetime</h3>
          </div>
          <p className="mt-1 text-sm text-amber-800">Pay once, use ColeInvoice for life</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">
            ₦20,000
            <span className="block pt-1 text-base font-normal text-slate-500">one-time payment</span>
          </p>
          <ul className="mt-6 space-y-3">
            {premiumFeatures.slice(1).map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
                <span className="text-sm text-slate-700">{f}</span>
              </li>
            ))}
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
              <span className="text-sm text-slate-700">No monthly renewal</span>
            </li>
          </ul>
          {user && subscription?.plan_type === 'lifetime' && subscription.is_premium ? (
            <div className="mt-8 rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-700">
              Lifetime Active
            </div>
          ) : user ? (
            <button
              onClick={() => { setSelectedPlan('lifetime'); setError(null); setSuccess(null); setShowPaymentForm(true) }}
              className="btn-primary mt-8 w-full justify-center"
            >
              Get Lifetime Access
            </button>
          ) : (
            <Link to="/register" className="btn-primary mt-8 w-full justify-center">Sign up for Lifetime</Link>
          )}
        </div>}
      </div>

      {/* Payment requests history */}
      {user && payments.length > 0 && (
        <div className="mx-auto mt-12 max-w-4xl">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Your Payment Submissions</h2>
          <div className="card divide-y divide-slate-200">
            {payments.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    payment.status === 'approved' ? 'bg-green-50 text-green-600' :
                    payment.status === 'rejected' ? 'bg-red-50 text-red-600' :
                    'bg-amber-50 text-amber-600'
                  }`}>
                    {payment.status === 'approved' ? <CheckCircle className="h-5 w-5" /> :
                     payment.status === 'rejected' ? <X className="h-5 w-5" /> :
                     <Clock className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">₦{payment.amount.toLocaleString()} · {payment.plan_type === 'lifetime' ? 'Lifetime' : payment.plan_type === 'yearly' ? 'Yearly Premium' : 'Monthly Premium'}</p>
                    <p className="text-sm text-slate-500">Ref: {payment.payment_reference}</p>
                    {payment.admin_note && (
                      <p className="text-xs text-slate-500 mt-1">Admin note: {payment.admin_note}</p>
                    )}
                  </div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                  payment.status === 'approved' ? 'bg-green-50 text-green-700' :
                  payment.status === 'rejected' ? 'bg-red-50 text-red-700' :
                  'bg-amber-50 text-amber-700'
                }`}>
                  {payment.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment form modal */}
      {showPaymentForm && settings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowPaymentForm(false)}>
          <div className="card max-h-[90vh] max-w-lg overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">{selectedPlan === 'lifetime' ? 'Get Lifetime Access' : selectedPlan === 'yearly' ? 'Get Yearly Premium' : 'Upgrade to Premium'}</h2>
              <button onClick={() => setShowPaymentForm(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 flex items-start gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                {success}
              </div>
            )}

            {/* Bank details */}
            <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 font-semibold text-slate-900">Payment Instructions</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Amount:</span>
                  <span className="font-semibold text-slate-900">₦{(selectedPlan === 'monthly' ? settings.subscription_price : 20000).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Bank:</span>
                  <span className="font-semibold text-slate-900">{settings.bank_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Account Number:</span>
                  <span className="font-semibold text-slate-900">{settings.account_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Account Name:</span>
                  <span className="font-semibold text-slate-900">{settings.account_name}</span>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Transfer the amount to the account above, then submit your proof of payment below. {selectedPlan === 'lifetime' ? 'Your lifetime access' : selectedPlan === 'yearly' ? 'Your yearly Premium access' : 'Your monthly Premium access'} will be activated after admin verification.
              </p>
            </div>

            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <div>
                <label className="label-field">Payment Reference</label>
                <input
                  className="input-field"
                  placeholder="e.g. Transfer reference number"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label-field">Proof of Payment (Screenshot or photo)</label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 p-6 text-sm text-slate-500 hover:border-brand-400 hover:bg-brand-50">
                  <Upload className="h-5 w-5" />
                  {receiptFile ? receiptFile.name : 'Click to upload (max 5MB)'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,application/pdf"
                    className="hidden"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full justify-center">
                {submitting ? 'Submitting...' : selectedPlan === 'lifetime' ? 'Submit Lifetime Payment' : selectedPlan === 'yearly' ? 'Submit Yearly Payment' : 'Submit Monthly Payment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
