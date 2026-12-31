type Props={remember:boolean; onRemember:(value:boolean)=>void; savedSignature:string|null; notice:string; busy:boolean; onUse:()=>void; onForget:()=>void; onSaveCurrent:()=>void; hasCurrent:boolean}
export default function SavedSignatureOptions({remember,onRemember,savedSignature,notice,busy,onUse,onForget,onSaveCurrent,hasCurrent}:Props){
 return <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
  <label className="flex items-start gap-2 text-slate-700"><input className="mt-1" type="checkbox" checked={remember} disabled={busy} onChange={e=>onRemember(e.target.checked)}/><span><strong>Remember signature for next use</strong><span className="mt-1 block text-xs text-slate-500">Save privately to your account when you upload or draw a signature. Apply it yourself to each new document.</span></span></label>
  {savedSignature&&<div className="flex items-center gap-3"><img src={savedSignature} alt="Saved signature" className="h-12 max-w-[120px] object-contain"/><div className="min-w-0 flex-1 space-y-2"><button type="button" className="btn-secondary w-full" disabled={busy} onClick={onUse}>Use saved signature</button><button type="button" className="btn-secondary w-full" disabled={busy} onClick={onForget}>Forget saved signature</button></div></div>}
  {hasCurrent&&<button type="button" disabled={busy} className="btn-secondary w-full" onClick={onSaveCurrent}>Save current signature for next use</button>}
  {notice&&<p role="status" className="text-xs text-slate-600">{notice}</p>}
 </div>
}
