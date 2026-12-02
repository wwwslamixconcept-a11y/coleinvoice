import { brandName } from '../lib/brand'
import BrandLogo from './BrandLogo'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { CheckCircle2, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: InstallPrompt | null = null
const mode = window.matchMedia('(display-mode: standalone)')
const isStandalone = () => mode.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
let installed = isStandalone()
let version = 0
const listeners = new Set<() => void>()
const notify = () => { version += 1; listeners.forEach(listener => listener()) }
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
  const safari = /Safari/i.test(navigator.userAgent) && !/(CriOS|FxiOS|EdgiOS|OPiOS)/i.test(navigator.userAgent)

  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal() }, [open])
  useEffect(() => { if (installed) { dialog.current?.close(); setOpen(false) } }, [installed])
  if (installed) return null

  async function install() {
    if (ios || !deferred) { setOpen(true); return }
    const prompt = deferred
    deferred = null
    notify()
    setBusy(true)
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      if (choice.outcome === 'accepted') { installed = true; notify() }
      else setOpen(true)
    } catch { setOpen(true) }
    finally { setBusy(false) }
  }

  return <>
    <button type="button" onClick={install} disabled={busy} className={compact ? 'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50' : 'btn-secondary'} aria-label={`Install ${brandName} app`}>
      <Download size={18}/><span>{busy ? 'Installing…' : ios ? 'Add to Home Screen' : 'Install app'}</span>
    </button>
    <dialog ref={dialog} onClose={() => setOpen(false)} className="sheet pwa-install-dialog" aria-labelledby={titleId}>
      <div className="sheet-inner bg-white">
        <div className="flex items-start justify-between gap-4">
          <div><BrandLogo className="mb-4 w-[164px]"/><p className="section-label">{brandName} app</p><h2 id={titleId} className="mt-2 text-2xl font-bold tracking-tight">Add {brandName} to your phone</h2></div>
          <button type="button" aria-label="Close installation instructions" className="icon-button" onClick={() => dialog.current?.close()}><X size={22}/></button>
        </div>

        {ios ? <>
          <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex items-center gap-3"><Smartphone className="text-brand-600" size={25}/><div><p className="font-bold text-slate-900">iPhone installation</p><p className="text-xs text-slate-600">Use Safari. There is no App Store download or separate installer.</p></div></div>
          </div>
          {!safari && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">Tap Share in your current browser and choose Open in Safari, or copy coleinvoice.site into Safari. Then follow the steps below.</p>}
          <div className="mt-5 space-y-4">
            <div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-extrabold">1</span><div><p className="font-bold">Open ColeInvoice in Safari</p><p className="mt-1 text-sm leading-5 text-slate-600">Visit <strong>coleinvoice.site</strong> in the Safari browser on your iPhone.</p></div></div>
            <div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-extrabold">2</span><div><p className="font-bold">Tap the Share button</p><p className="mt-1 text-sm leading-5 text-slate-600">Tap the square with the upward arrow. In Safari on iPhone, it is usually on the bottom toolbar.</p><div className="mt-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600"><Share size={18} className="text-brand-600"/> Share</div></div></div>
            <div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-extrabold">3</span><div><p className="font-bold">Choose Add to Home Screen</p><p className="mt-1 text-sm leading-5 text-slate-600">Scroll down in the Share menu if you cannot see it straight away, then tap <strong>Add to Home Screen</strong>.</p><div className="mt-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600"><PlusSquare size={18} className="text-brand-600"/> Add to Home Screen</div></div></div>
            <div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-extrabold">4</span><div><p className="font-bold">Tap Add</p><p className="mt-1 text-sm leading-5 text-slate-600">Keep the ColeInvoice name. If you see <strong>Open as Web App</strong>, switch it on, then tap <strong>Add</strong>.</p></div></div>
          </div>
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm leading-5 text-emerald-800"><CheckCircle2 size={19} className="mt-0.5 shrink-0"/><p><strong>That's it.</strong> Find the ColeInvoice icon on your iPhone Home Screen and tap it whenever you want to use the app.</p></div>
        </> : android ? <>
          <p className="mt-3 text-sm leading-6 text-slate-600">Install ColeInvoice from Chrome so it opens like an app from your Home Screen.</p>
          <ol className="mt-5 list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-700"><li>Open coleinvoice.site in Chrome.</li><li>Tap the three-dot menu in the top-right corner.</li><li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li><li>Confirm. The ColeInvoice icon will appear on your Home Screen.</li></ol>
        </> : <>
          <p className="mt-3 text-sm leading-6 text-slate-600">Open ColeInvoice in Chrome or Edge, then choose the install icon in the address bar or select <strong>Install app</strong> from the browser menu.</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">On a supported Mac browser, use the browser's Add to Dock option.</p>
        </>}

        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">ColeInvoice is a web app. You do not need to search for it in the App Store or Play Store. Installation requires an internet connection for the initial setup.</p>
        <button type="button" className="btn-primary mt-5 w-full" onClick={() => dialog.current?.close()}>Got it</button>
      </div>
    </dialog>
  </>
}
