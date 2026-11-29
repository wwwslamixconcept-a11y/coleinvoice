import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { uploadLogo } from '../lib/storage'
import { Building2, Mail, Save, AlertCircle, CheckCircle, X, Upload, ArrowLeft } from 'lucide-react'

export default function BusinessSettings() {
  const { user, profile, refreshProfile } = useAuth()
  const [businessName, setBusinessName] = useState(profile?.business_name || '')
  const [businessEmail, setBusinessEmail] = useState(profile?.business_email || '')
  const [businessPhone, setBusinessPhone] = useState(profile?.business_phone || '')
  const [businessAddress, setBusinessAddress] = useState(profile?.business_address || '')
  const [logoUrl, setLogoUrl] = useState<string | null>(profile?.business_logo_url || null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setError(null)
    if (file.size > 2 * 1024 * 1024) {
      setError('Logo must be under 2MB.')
      return
    }
    setUploading(true)
    const { url, error: uploadError } = await uploadLogo(file, user.id)
    setUploading(false)
    if (uploadError) {
      setError(uploadError)
    } else if (url) {
      setLogoUrl(url)
      setSuccess('Logo uploaded. Click Save Changes to keep it.')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)

    const { error } = await supabase
      .from('profiles')
      .update({
        business_name: businessName,
        business_email: businessEmail,
        business_phone: businessPhone,
        business_address: businessAddress,
        business_logo_url: logoUrl,
      })
      .eq('id', user!.id)

    if (error) {
      setError(error.message)
    } else {
      setSuccess('Business details saved. New documents will use them automatically.')
      refreshProfile()
    }
    setSaving(false)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/settings" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to Account Settings
      </Link>
      <h1 className="text-2xl font-bold text-slate-900">Business Settings</h1>
      <p className="mt-1 text-sm text-slate-600">
        These details appear as the "From" section on every invoice, receipt, and estimate you create.
      </p>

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

      <form onSubmit={handleSave} className="mt-6 card p-6">
        <div className="mb-6">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Business Logo</h2>
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <img src={logoUrl} alt="Business logo" className="h-20 w-20 rounded-lg border border-slate-200 object-contain" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-slate-300">
                <Building2 className="h-8 w-8" />
              </div>
            )}
            <div>
              <label className="btn-secondary cursor-pointer text-sm">
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading...' : 'Upload Logo'}
                <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleLogoUpload} disabled={uploading} />
              </label>
              {logoUrl && (
                <button type="button" onClick={() => setLogoUrl(null)} className="mt-2 block text-sm text-red-600 hover:text-red-700">
                  Remove logo
                </button>
              )}
              <p className="mt-2 text-xs text-slate-500">PNG or JPEG, under 2MB.</p>
            </div>
          </div>
        </div>

        <h2 className="mb-4 text-lg font-semibold text-slate-900">Business Details</h2>
        <div className="space-y-4">
          <div>
            <label className="label-field" htmlFor="businessName">Business Name</label>
            <input
              id="businessName"
              className="input-field"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Your Business Ltd"
            />
          </div>
          <div>
            <label className="label-field" htmlFor="businessEmail">Business Email</label>
            <div className="relative">
              <input
                id="businessEmail"
                type="email"
                className="input-field pl-10"
                value={businessEmail}
                onChange={(e) => setBusinessEmail(e.target.value)}
                placeholder="contact@yourbusiness.com"
              />
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>
          </div>
          <div>
            <label className="label-field" htmlFor="businessPhone">Phone Number</label>
            <input
              id="businessPhone"
              className="input-field"
              value={businessPhone}
              onChange={(e) => setBusinessPhone(e.target.value)}
              placeholder="+234..."
            />
          </div>
          <div>
            <label className="label-field" htmlFor="businessAddress">Business Address</label>
            <input
              id="businessAddress"
              className="input-field"
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              placeholder="123 Main St, City"
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary mt-6">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
