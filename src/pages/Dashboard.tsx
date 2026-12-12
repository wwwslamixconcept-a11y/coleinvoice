import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getSubscriptionStatus, type SubscriptionInfo } from '../lib/subscription'
import { FileText, Receipt, Calculator, FolderOpen, Crown, TrendingUp, Clock, CheckCircle } from 'lucide-react'
import type { DocumentData } from '../lib/types'

export default function Dashboard() {
  const { profile } = useAuth()
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [documents, setDocuments] = useState<DocumentData[]>([])
  const [stats, setStats] = useState({ invoices: 0, receipts: 0, estimates: 0 })

  useEffect(() => {
    Promise.all([
      getSubscriptionStatus(),
      supabase
        .from('documents')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(5),
      supabase.from('documents').select('type'),
    ]).then(([subResult, docResult, allResult]) => {
      setSubscription(subResult)
      if (docResult.data) {
        setDocuments(docResult.data as DocumentData[])
      }
      if (allResult.data) {
        const all = allResult.data as Array<{ type: string }>
        setStats({
          invoices: all.filter((d) => d.type === 'invoice').length,
          receipts: all.filter((d) => d.type === 'receipt').length,
          estimates: all.filter((d) => d.type === 'estimate').length,
        })
      }
    })
  }, [])

  const createCards = [
    { type: 'invoice', title: 'New Invoice', description: 'Create a professional invoice', icon: FileText, color: 'bg-brand-50 text-brand-600' },
    { type: 'receipt', title: 'New Receipt', description: 'Generate a payment receipt', icon: Receipt, color: 'bg-green-50 text-green-600' },
    { type: 'estimate', title: 'New Estimate', description: 'Send a quote or estimate', icon: Calculator, color: 'bg-amber-50 text-amber-600' },
  ] as const

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {profile?.full_name || profile?.email}
        </h1>
        <p className="mt-1 text-slate-600">What would you like to create today?</p>
      </div>

      {/* Subscription banner */}
      {subscription && !subscription.is_premium && (
        <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-xl bg-brand-600 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Crown className="h-8 w-8 text-brand-100" />
            <div>
              <p className="font-semibold text-white">You're on the Free Plan</p>
              <p className="text-sm text-brand-100">Upgrade to Premium for unlimited PDFs, no watermark, and more.</p>
            </div>
          </div>
          <Link
            to="/pricing"
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50"
          >
            Upgrade Now
          </Link>
        </div>
      )}

      {subscription?.is_premium && (
        <div className="mb-8 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
          <CheckCircle className="h-6 w-6 text-green-600" />
          <div>
            <p className="font-semibold text-green-900">Premium Active</p>
            <p className="text-sm text-green-700">
              {subscription.expires_at && `Expires on ${new Date(subscription.expires_at).toLocaleDateString()}`}
            </p>
          </div>
        </div>
      )}

      <Link to="/analytics" className="card mb-6 flex items-center justify-between gap-4 p-5 transition-colors hover:border-brand-300">
        <div className="flex items-center gap-3"><TrendingUp className="h-8 w-8 shrink-0 text-brand-600"/><div><h2 className="font-bold text-slate-900">Business Analytics</h2><p className="text-sm text-slate-500">Track your earnings and payments</p></div></div><span className="shrink-0 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{subscription?.is_premium ? 'View' : 'Premium'}</span>
      </Link>
      {/* Create cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {createCards.map((card) => {
          const Icon = card.icon
          return (
            <Link
              key={card.type}
              to={`/documents/new/${card.type}`}
              className="card group p-6 transition-all hover:shadow-md hover:border-brand-300"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{card.description}</p>
            </Link>
          )
        })}
      </div>

      {/* Stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard icon={FileText} label="Invoices" value={stats.invoices} color="text-brand-600" />
        <StatCard icon={Receipt} label="Receipts" value={stats.receipts} color="text-green-600" />
        <StatCard icon={Calculator} label="Estimates" value={stats.estimates} color="text-amber-600" />
      </div>

      {/* Recent documents */}
      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent Documents</h2>
          <Link to="/documents" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            View all
          </Link>
        </div>

        {documents.length === 0 ? (
          <div className="card p-12 text-center">
            <FolderOpen className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No documents yet. Create your first one above.</p>
          </div>
        ) : (
          <div className="card divide-y divide-slate-200">
            {documents.map((doc) => {
              const Icon = doc.type === 'invoice' ? FileText : doc.type === 'receipt' ? Receipt : Calculator
              return (
                <Link
                  key={doc.id}
                  to={`/documents/${doc.id}`}
                  className="flex items-center gap-4 p-4 transition-colors hover:bg-slate-50"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    doc.type === 'invoice' ? 'bg-brand-50 text-brand-600' :
                    doc.type === 'receipt' ? 'bg-green-50 text-green-600' :
                    'bg-amber-50 text-amber-600'
                  }`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900">{doc.doc_number}</p>
                    <p className="text-sm text-slate-500 truncate">
                      {doc.to_name || 'No customer'} · {doc.type}
                    </p>
                    <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${doc.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : doc.status === 'partially_paid' ? 'bg-amber-50 text-amber-800' : doc.status === 'unpaid' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-500'}`}>{doc.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500">
                      {new Date(doc.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof FileText; label: string; value: number; color: string }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <Icon className={`h-8 w-8 ${color}`} />
        <div>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
          <p className="text-sm text-slate-600">{label}</p>
        </div>
      </div>
    </div>
  )
}
