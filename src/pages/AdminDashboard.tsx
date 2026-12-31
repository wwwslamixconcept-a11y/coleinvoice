import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../lib/auth'
import AdminPlatformActivity from '../components/AdminPlatformActivity'
import AdminUserFeedback from '../components/AdminUserFeedback'
import AdminEmailCampaigns from '../components/AdminEmailCampaigns'
import AdminPaymentNotifications from '../components/AdminPaymentNotifications'
import { supabase } from '../lib/supabase'
import { Users, Crown, Clock, CheckCircle, X, DollarSign, TrendingUp, Settings, Shield, AlertCircle, Save, Mail, BarChart3, MessageSquare } from 'lucide-react'
import type { UserProfile, PaymentRequest, Subscription, AdminSettings } from '../lib/types'

type Tab = 'overview' | 'users' | 'payments' | 'subscriptions' | 'settings' | 'activity' | 'campaigns' | 'feedback'

export default function AdminDashboard() {
  const { profile } = useAuth()
  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState(true)

  // Data states
  const [users, setUsers] = useState<UserProfile[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [payments, setPayments] = useState<PaymentRequest[]>([])
  const [settings, setSettings] = useState<AdminSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [usersRes, subsRes, paymentsRes, settingsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('subscriptions').select('*').order('created_at', { ascending: false }),
      supabase.from('payment_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('admin_settings').select('*').maybeSingle(),
    ])

    const failures = [usersRes, subsRes, paymentsRes, settingsRes]
      .filter((result) => result.error)
      .map((result) => result.error?.message)
      .filter(Boolean)

    setUsers((usersRes.data || []) as UserProfile[])
    setSubscriptions((subsRes.data || []) as Subscription[])
    setPayments((paymentsRes.data || []) as PaymentRequest[])
    setSettings((settingsRes.data || null) as AdminSettings | null)

    if (failures.length) {
      setError(`Some admin data could not be loaded: ${failures.join(' | ')}. Check that the ColeInvoice Supabase setup SQL has been run and this account has admin access.`)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const stats = {
    totalUsers: users.length,
    premiumUsers: subscriptions.filter((s) => s.status === 'active').length,
    pendingPayments: payments.filter((p) => p.status === 'pending').length,
    approvedPayments: payments.filter((p) => p.status === 'approved').length,
    revenue: payments.filter((p) => p.status === 'approved').reduce((sum, p) => sum + Number(p.amount), 0),
  }

  const handleApprove = async (paymentId: string, planType: string = 'monthly') => {
    setError(null)
    if (planType !== 'monthly' && planType !== 'yearly') { setError('This plan is no longer available.'); return }
    const { data, error } = await supabase.rpc('approve_payment', { p_payment_id: paymentId })
    if (error || (data && data.error)) {
      setError(error?.message || data?.error || 'Failed to approve payment.')
    } else {
      setSuccess(planType === 'yearly' ? 'Payment approved. Yearly Premium activated for one year.' : 'Payment approved. Monthly Premium activated for 30 days.')
      loadData()
    }
  }

  const handleReject = async (paymentId: string, note: string) => {
    setError(null)
    const { data, error } = await supabase.rpc('reject_payment', { p_payment_id: paymentId, p_note: note })
    if (error || (data && data.error)) {
      setError(error?.message || data?.error || 'Failed to reject payment.')
    } else {
      setSuccess('Payment rejected.')
      loadData()
    }
  }

  const handleSetSubscription = async (userId: string, status: string) => {
    setError(null)
    const { data, error } = await supabase.rpc('admin_set_subscription', { p_user_id: userId, p_status: status })
    if (error || (data && data.error)) {
      setError(error?.message || data?.error || 'Failed to update subscription.')
    } else {
      setSuccess(`Subscription set to ${status}.`)
      loadData()
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return
    setError(null)
    setSuccess(null)
    const { data, error } = await supabase.rpc('admin_update_settings', {
      p_subscription_price: settings.subscription_price,
      p_currency: settings.currency,
      p_bank_name: settings.bank_name,
      p_account_number: settings.account_number,
      p_account_name: settings.account_name,
      p_free_pdf_limit: settings.free_pdf_limit,
      p_website_url: settings.website_url,
    })
    if (error || (data && data.error)) {
      setError(error?.message || data?.error || 'Failed to save settings.')
    } else {
      setSuccess('Settings saved successfully.')
    }
  }

  const tabs: { key: Tab; label: string; icon: typeof Users }[] = [
    { key: 'overview', label: 'Overview', icon: TrendingUp },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'activity', label: 'Activity', icon: BarChart3 },
    { key: 'campaigns', label: 'Email Campaigns', icon: Mail },
    { key: 'feedback', label: 'User Feedback', icon: MessageSquare },
    { key: 'payments', label: 'Payments', icon: DollarSign },
    { key: 'subscriptions', label: 'Subscriptions', icon: Crown },
    { key: 'settings', label: 'Settings', icon: Settings },
  ]

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600"></div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600">
          <Shield className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-600">Manage users, payments, and settings</p>
        </div>
        <AdminPaymentNotifications key={profile?.id} onReview={()=>{setTab('payments');void loadData()}}/>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto"><X className="h-4 w-4" /></button>
        </div>
      )}
      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle className="h-4 w-4 flex-shrink-0" />
          {success}
          <button onClick={() => setSuccess(null)} className="ml-auto"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                tab === t.key
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {tab === 'activity' && <AdminPlatformActivity/>}
      {tab === 'campaigns' && <AdminEmailCampaigns/>}
      {tab === 'feedback' && <AdminUserFeedback/>}

      {/* Overview */}
      {tab === 'overview' && (
        <div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Users} label="Total Users" value={stats.totalUsers} color="text-brand-600 bg-brand-50" />
            <StatCard icon={Crown} label="Premium Subscribers" value={stats.premiumUsers} color="text-green-600 bg-green-50" />
            <StatCard icon={Clock} label="Pending Payments" value={stats.pendingPayments} color="text-amber-600 bg-amber-50" />
            <StatCard icon={DollarSign} label="Total Revenue" value={`₦${stats.revenue.toLocaleString()}`} color="text-purple-600 bg-purple-50" />
          </div>

          {/* Recent payments */}
          <div className="mt-8">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Recent Payment Requests</h2>
            {payments.length === 0 ? (
              <div className="card p-8 text-center text-slate-500">No payment requests yet.</div>
            ) : (
              <div className="card divide-y divide-slate-200">
                {payments.slice(0, 5).map((payment) => {
                  const user = users.find((u) => u.id === payment.user_id)
                  return (
                    <div key={payment.id} className="flex items-center justify-between p-4">
                      <div>
                        <p className="font-medium text-slate-900">{user?.email || 'Unknown user'}</p>
                        <p className="text-sm text-slate-500">₦{Number(payment.amount).toLocaleString()} · Ref: {payment.payment_reference}</p>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                        payment.status === 'approved' ? 'bg-green-50 text-green-700' :
                        payment.status === 'rejected' ? 'bg-red-50 text-red-700' :
                        'bg-amber-50 text-amber-700'
                      }`}>
                        {payment.status}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const sub = subscriptions.find((s) => s.user_id === u.id)
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-900">{u.email}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{u.full_name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        u.is_admin ? 'bg-purple-50 text-purple-700' :
                        sub?.status === 'active' ? 'bg-green-50 text-green-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {u.is_admin ? 'Admin' : sub?.status === 'active' ? (sub.plan_type === 'yearly' ? 'Yearly Premium' : 'Premium') : 'Free'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Payments */}
      {tab === 'payments' && (
        <div>
          {payments.length === 0 ? (
            <div className="card p-12 text-center">
              <DollarSign className="mx-auto h-12 w-12 text-slate-300" />
              <p className="mt-4 text-slate-500">No payment requests yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {payments.map((payment) => {
                const user = users.find((u) => u.id === payment.user_id)
                return (
                  <PaymentCard
                    key={payment.id}
                    payment={payment}
                    userEmail={user?.email || 'Unknown'}
                    onApprove={() => handleApprove(payment.id, payment.plan_type || 'monthly')}
                    onReject={(note) => handleReject(payment.id, note)}
                  />
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Subscriptions */}
      {tab === 'subscriptions' && (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Activated</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Expires</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subscriptions.map((sub) => {
                const user = users.find((u) => u.id === sub.user_id)
                return (
                  <tr key={sub.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-900">{user?.email || 'Unknown'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                        sub.status === 'active' ? 'bg-green-50 text-green-700' :
                        sub.status === 'pending' ? 'bg-amber-50 text-amber-700' :
                        sub.status === 'suspended' ? 'bg-red-50 text-red-700' :
                        sub.status === 'expired' ? 'bg-slate-100 text-slate-600' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {sub.status === 'active' ? (sub.plan_type === 'yearly' ? 'Yearly Premium' : 'Monthly Premium') : sub.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {sub.activated_at ? new Date(sub.activated_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {sub.expires_at ? new Date(sub.expires_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleSetSubscription(sub.user_id, 'active')}
                          className="rounded px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-50"
                        >
                          Activate
                        </button>
                        <button
                          onClick={() => handleSetSubscription(sub.user_id, 'suspended')}
                          className="rounded px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50"
                        >
                          Suspend
                        </button>
                        <button
                          onClick={() => handleSetSubscription(sub.user_id, 'expired')}
                          className="rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Expire
                        </button>
                        <button
                          onClick={() => handleSetSubscription(sub.user_id, 'free')}
                          className="rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Free
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Settings */}
      {tab === 'settings' && settings && (
        <form onSubmit={handleSaveSettings} className="max-w-2xl space-y-6">
          <div className="card p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Subscription Settings</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Subscription Price (₦)</label>
                <input
                  type="number"
                  className="input-field"
                  value={settings.subscription_price}
                  onChange={(e) => setSettings({ ...settings, subscription_price: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label-field">Free PDF Limit (per month)</label>
                <input
                  type="number"
                  className="input-field"
                  value={settings.free_pdf_limit}
                  onChange={(e) => setSettings({ ...settings, free_pdf_limit: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label-field">Currency</label>
                <input
                  className="input-field"
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                />
              </div>
              <div>
                <label className="label-field">Website URL</label>
                <input
                  className="input-field"
                  value={settings.website_url}
                  onChange={(e) => setSettings({ ...settings, website_url: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Bank Account Details</h2>
            <p className="mb-4 text-sm text-slate-500">These details are shown to users when they upgrade.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-field">Bank Name</label>
                <input
                  className="input-field"
                  value={settings.bank_name}
                  onChange={(e) => setSettings({ ...settings, bank_name: e.target.value })}
                />
              </div>
              <div>
                <label className="label-field">Account Number</label>
                <input
                  className="input-field"
                  value={settings.account_number}
                  onChange={(e) => setSettings({ ...settings, account_number: e.target.value })}
                />
              </div>
              <div>
                <label className="label-field">Account Name</label>
                <input
                  className="input-field"
                  value={settings.account_name}
                  onChange={(e) => setSettings({ ...settings, account_name: e.target.value })}
                />
              </div>
            </div>
          </div>

          <button type="submit" className="btn-primary">
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </form>
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Users; label: string; value: string | number; color: string }) {
  return (
    <div className="card p-6">
      <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${color}`}>
        <Icon className="h-6 w-6" />
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </div>
  )
}

function PaymentCard({ payment, userEmail, onApprove, onReject }: {
  payment: PaymentRequest
  userEmail: string
  onApprove: () => void | Promise<void>
  onReject: (note: string) => void | Promise<void>
}) {
  const [showReject, setShowReject] = useState(false)
  const [rejectNote, setRejectNote] = useState('')
  const [showReceipt, setShowReceipt] = useState(false)

  return (
    <div className="card p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <p className="font-semibold text-slate-900">{userEmail}</p>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
              payment.status === 'approved' ? 'bg-green-50 text-green-700' :
              payment.status === 'rejected' ? 'bg-red-50 text-red-700' :
              'bg-amber-50 text-amber-700'
            }`}>
              {payment.status}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-sm text-slate-600">
            <p>Plan: <span className="font-medium text-slate-900">{payment.plan_type === 'yearly' ? 'Yearly Premium' : payment.plan_type === 'monthly' ? 'Monthly Premium' : 'Retired plan'}</span></p>
            <p>Amount: <span className="font-medium text-slate-900">₦{Number(payment.amount).toLocaleString()}</span></p>
            <p>Reference: <span className="font-medium text-slate-900">{payment.payment_reference}</span></p>
            <p>Submitted: {new Date(payment.created_at).toLocaleString()}</p>
            {payment.admin_note && <p className="text-red-600">Admin note: {payment.admin_note}</p>}
          </div>
        </div>

        {payment.status === 'pending' && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button onClick={onApprove} disabled={payment.plan_type !== 'monthly' && payment.plan_type !== 'yearly'} className="btn-primary text-sm">
              <CheckCircle className="h-4 w-4" /> Approve
            </button>
            <button onClick={() => setShowReject(true)} className="btn-danger text-sm">
              <X className="h-4 w-4" /> Reject
            </button>
          </div>
        )}
      </div>

      {/* View receipt */}
      <div className="mt-4 border-t border-slate-100 pt-4">
        <button
          onClick={() => setShowReceipt(!showReceipt)}
          className="text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          {showReceipt ? 'Hide' : 'View'} proof of payment
        </button>
        {showReceipt && (
          <div className="mt-3">
            {payment.receipt_url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
              <img src={payment.receipt_url} alt="Proof of payment" className="max-h-96 rounded-lg border border-slate-200" />
            ) : (
              <a href={payment.receipt_url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-600 hover:underline">
                Open receipt file
              </a>
            )}
          </div>
        )}
      </div>

      {/* Reject form */}
      {showReject && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <label className="label-field">Rejection reason (optional)</label>
          <textarea
            className="input-field min-h-[60px]"
            placeholder="e.g. Payment amount doesn't match..."
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => { onReject(rejectNote); setShowReject(false); setRejectNote('') }}
              className="btn-danger text-sm"
            >
              Confirm Rejection
            </button>
            <button onClick={() => setShowReject(false)} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
