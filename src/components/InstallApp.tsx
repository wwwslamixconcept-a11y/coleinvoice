import { brandName } from '../lib/brand'
import BrandLogo from './BrandLogo'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { Download, X } from 'lucide-react'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: InstallPrompt | null = null
const mode = window.matchMedia('(display-mode: standalone)')
const isStandalone = () => mode.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
let installed = isStandalone()
let version = 0
const listeners = new Set<() => void>()
const notify = () => { version++; listeners.forEach(listener => listener()) }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const snapshot = () => version
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); deferred = event as InstallPrompt; notify() })
window.addEventListener('appinstalled', () => { installed = true; deferred = null; notify() })
const onModeChange = () => { installed = isStandalone(); notify() }
if (mode.addEventListener) mode.addEventListener('change', onModeChange)
else mode.addListener(onModeChange)

export default function InstallApp({ compact = false }: { compact?: boolean }) {
  useSyncExternalStore(subscribe, snapshot)
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = /Android/i.test(navigator.userAgent)
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal() }, [open])
  useEffect(() => { if (installed) { dialog.current?.close(); setOpen(false) } }, [installed])
  if (installed) return null
  async function install() {
    if (!deferred) { setOpen(true); return }
    const prompt = deferred
    deferred = null
    notify()
    setBusy(true)
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      if (choice.outcome === 'accepted') { installed = true; notify() }
    } catch { setOpen(true) }
    finally { setBusy(false) }
  }
  return <>
    <button type="button" onClick={install} disabled={busy} className={compact ? 'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50' : 'btn-secondary'} aria-label={`Install ${brandName} app`}><Download size={18}/><span>{busy ? 'Installing…' : 'Install app'}</span></button>
    <dialog ref={dialog} onClose={() => setOpen(false)} className="sheet pwa-install-dialog" aria-labelledby={titleId}>
      <div className="sheet-inner bg-white">
        <div className="flex items-start justify-between gap-4"><div><BrandLogo className="mb-4 w-[164px]"/><p className="section-label">{brandName} app</p><h2 id={titleId} className="mt-2 text-2xl font-bold tracking-tight">Install {brandName}</h2></div><button type="button" aria-label="Close installation instructions" className="icon-button" onClick={() => dialog.current?.close()}><X size={22}/></button></div>
        <p className="mt-3 text-sm leading-6 text-slate-600">Open {brandName} from your home screen or desktop, in its own app window.</p>
        <ol className="mt-5 list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-700">
          {ios ? <><li>Open this website in Safari.</li><li>Tap the Share button, then choose <strong>Add to Home Screen</strong>.</li><li>Turn on Open as Web App if offered, then tap Add.</li></> : android ? <><li>Open this website in Chrome.</li><li>Tap the three-dot menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li><li>Confirm the installation.</li></> : <><li>Open this website in Chrome or Edge.</li><li>Look for the install icon in the address bar or the Install app option in the browser menu.</li><li>On supported versions of Safari for Mac, choose File → Add to Dock.</li></>}
        </ol>
        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">Installation depends on your browser and requires a secure website. An internet connection is needed to access or save invoices. If the app is already installed, open it from your device.</p>
        <button type="button" className="btn-primary mt-5 w-full" onClick={() => dialog.current?.close()}>Done</button>
      </div>
    </dialog>
  </>
}
