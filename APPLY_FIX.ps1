$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$adminPath = Join-Path $root 'src\pages\AdminDashboard.tsx'
$pricingPath = Join-Path $root 'src\pages\Pricing.tsx'

if (!(Test-Path $adminPath)) { throw 'src/pages/AdminDashboard.tsx was not found. Extract this ZIP into the ColeInvoice project root.' }
if (!(Test-Path $pricingPath)) { throw 'src/pages/Pricing.tsx was not found. Extract this ZIP into the ColeInvoice project root.' }

$admin = [System.IO.File]::ReadAllText($adminPath) -replace "`r`n", "`n"
$pricing = [System.IO.File]::ReadAllText($pricingPath) -replace "`r`n", "`n"

function Replace-Once([string]$text, [string]$old, [string]$new, [string]$label) {
  $count = ([regex]::Matches($text, [regex]::Escape($old))).Count
  if ($count -ne 1) { throw "${label}: expected one matching source block, found $count. No source files were changed." }
  return $text.Replace($old, $new)
}

# Validate and patch both files in memory before writing either one.
$oldAdminHandler = @'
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
'@
$newAdminHandler = @'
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
      return
    }

    const { data: lifetimeData, error: lifetimeError } = await supabase.rpc('admin_set_lifetime_plan_enabled', {
      p_enabled: settings.lifetime_plan_enabled !== false,
    })
    if (lifetimeError || (lifetimeData && lifetimeData.error)) {
      setError(lifetimeError?.message || lifetimeData?.error || 'Failed to save Lifetime availability.')
      return
    }

    setSuccess('Settings saved successfully.')
  }
'@
$admin = Replace-Once $admin $oldAdminHandler $newAdminHandler 'Admin settings save handler'

$oldAdminPanel = @'
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Bank Account Details</h2>
'@
$newAdminPanel = @'
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">Lifetime plan availability</p>
                <p className="mt-1 text-sm text-slate-500">Allow new customers to purchase the ₦20,000 one-time Lifetime plan. Turning this off hides the plan but does not affect existing Lifetime subscribers.</p>
              </div>
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-2">
                <span className="text-sm font-semibold text-slate-700">{settings.lifetime_plan_enabled !== false ? 'ON' : 'OFF'}</span>
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-brand-600"
                  checked={settings.lifetime_plan_enabled !== false}
                  onChange={(e) => setSettings({ ...settings, lifetime_plan_enabled: e.target.checked })}
                />
              </label>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Bank Account Details</h2>
'@
$admin = Replace-Once $admin $oldAdminPanel $newAdminPanel 'Lifetime toggle in Admin Settings'

$oldPricingGrid = '<div className="mx-auto mt-12 grid max-w-6xl gap-6 md:grid-cols-2 xl:grid-cols-3">'
$newPricingGrid = @'
<div className={`mx-auto mt-12 grid max-w-6xl gap-6 md:grid-cols-2 ${settings?.lifetime_plan_enabled === false ? 'xl:grid-cols-2' : 'xl:grid-cols-3'}`}>
'@
$pricing = Replace-Once $pricing $oldPricingGrid $newPricingGrid 'Pricing plan grid'

$oldSubmitGuard = @'
    if (!user || !settings) return
    if (!paymentRef.trim()) {
'@
$newSubmitGuard = @'
    if (!user || !settings) return
    if (selectedPlan === 'lifetime' && settings.lifetime_plan_enabled === false) {
      setError('Lifetime access is currently unavailable. Please choose Monthly Premium.')
      return
    }
    if (!paymentRef.trim()) {
'@
$pricing = Replace-Once $pricing $oldSubmitGuard $newSubmitGuard 'Lifetime payment form guard'

$oldLifetimeOpen = @'
        {/* Lifetime Plan — additional option; existing plan prices remain unchanged */}
        <div className="card border-2 border-amber-200 bg-amber-50/60 p-8">
'@
$newLifetimeOpen = @'
        {/* Lifetime Plan — additional option; existing plan prices remain unchanged */}
        {settings?.lifetime_plan_enabled !== false && (
        <div className="card border-2 border-amber-200 bg-amber-50/60 p-8">
'@
$pricing = Replace-Once $pricing $oldLifetimeOpen $newLifetimeOpen 'Lifetime plan visibility start'

$oldLifetimeClose = @'
          )}
        </div>
      </div>

      {/* Payment requests history */}
'@
$newLifetimeClose = @'
          )}
        </div>
        )}
      </div>

      {/* Payment requests history */}
'@
$pricing = Replace-Once $pricing $oldLifetimeClose $newLifetimeClose 'Lifetime plan visibility end'

$backupDir = Join-Path $root ('.coleinvoice-backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $backupDir | Out-Null
Copy-Item $adminPath (Join-Path $backupDir 'AdminDashboard.tsx')
Copy-Item $pricingPath (Join-Path $backupDir 'Pricing.tsx')

[System.IO.File]::WriteAllText($adminPath, $admin, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText($pricingPath, $pricing, [System.Text.UTF8Encoding]::new($false))

Write-Host ''
Write-Host 'ColeInvoice source changes applied.' -ForegroundColor Green
Write-Host "Backups saved in: $backupDir"
Write-Host 'No npm command was run. No GitHub changes were made.'
