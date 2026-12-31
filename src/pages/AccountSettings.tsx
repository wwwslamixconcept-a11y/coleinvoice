import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { User, Mail, Save, AlertCircle, CheckCircle, X, Building2, Lightbulb, Bug, ChevronRight } from 'lucide-react'

export default function AccountSettings() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', user!.id)

    if (error) {
      setError(error.message)
    } else {
      setSuccess('Profile updated successfully.')
      refreshProfile()
    }
    setSaving(false)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
      <p className="mt-1 text-sm text-slate-600">Manage your profile and account preferences</p>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto"><X className="h-4 w-4" /></button>
        </div>
      )}
      {success && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle className="h-4 w-4 flex-shrink-0" />
          {success}
          <button onClick={() => setSuccess(null)} className="ml-auto"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Profile info */}
      <div className="mt-6 card p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-600">
            <User className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{profile?.email}</p>
            <p className="text-sm text-slate-500">Member since {new Date(profile?.created_at || Date.now()).toLocaleDateString()}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-field" htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="label-field">Email Address</label>
            <div className="relative">
              <input
                className="input-field pl-10 bg-slate-50"
                value={profile?.email || ''}
                disabled
              />
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-1 text-xs text-slate-500">Email cannot be changed.</p>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      <Link to="/analytics" className="card mt-6 block p-6 hover:border-brand-300"><h2 className="font-bold text-slate-900">Business Analytics</h2><p className="mt-1 text-sm text-slate-500">Earnings and payment insights · Premium</p></Link>
      {/* Account info */}
      <div className="mt-6 card p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Business Settings</h2>
        <p className="mb-4 text-sm text-slate-600">
          Set your business name, contact details, and logo. New documents fill these in automatically.
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {profile?.business_logo_url ? (
              <img src={profile.business_logo_url} alt="Business logo" className="h-10 w-10 rounded-lg border border-slate-200 object-contain" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                <Building2 className="h-5 w-5" />
              </div>
            )}
            <p className="text-sm font-medium text-slate-900">{profile?.business_name || 'No business details yet'}</p>
          </div>
          <Link to="/settings/business" className="btn-secondary text-sm">Manage Business Info</Link>
        </div>
      </div>

      {/* Account info */}
      <div className="mt-6 card p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Account Information</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-600">Account Type</dt>
            <dd className="font-medium text-slate-900">{profile?.is_admin ? 'Administrator' : 'Standard User'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">Plan</dt>
            <dd className="font-medium text-slate-900">Free</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 card p-5">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Feedback</h2>
        <Link to="/settings/feedback/feature" className="flex items-center gap-3 rounded-lg py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"><Lightbulb className="h-5 w-5 text-brand-600"/>Request a feature<ChevronRight className="ml-auto h-4 w-4 text-slate-400"/></Link>
        <Link to="/settings/feedback/error" className="flex items-center gap-3 border-t border-slate-100 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"><Bug className="h-5 w-5 text-brand-600"/>Report an error<ChevronRight className="ml-auto h-4 w-4 text-slate-400"/></Link>
      </div>

      {/* Danger zone */}
      <div className="mt-6 card border-red-200 p-6">
        <h2 className="mb-2 text-lg font-semibold text-red-900">Sign Out</h2>
        <p className="mb-4 text-sm text-slate-600">Sign out of your account on this device.</p>
        <button onClick={() => signOut()} className="btn-danger">
          Sign Out
        </button>
      </div>
    </div>
  )
}
