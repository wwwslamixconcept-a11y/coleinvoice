import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Crown, Lock, X } from 'lucide-react'
import type { TemplateId } from '../pages/DocumentEditor'

interface TemplateGalleryProps {
  current: TemplateId
  premium: boolean
  onSelect: (template: TemplateId) => void
  onClose: () => void
}

type Design = { name: string; description: string; accent: string; soft: string; style: 'classic' | 'split' | 'stripe' | 'dark' | 'minimal' | 'receipt' }

const freeDesigns: Array<Design & { id: TemplateId }> = [
  { id: 'classic', name: 'Classic Blue', description: 'Balanced and professional', accent: '#2f64ee', soft: '#eaf1ff', style: 'classic' },
  { id: 'blue', name: 'Clean Blue', description: 'Crisp modern layout', accent: '#2787f5', soft: '#eaf5ff', style: 'split' },
  { id: 'green', name: 'Modern Green', description: 'Fresh and confident', accent: '#15b879', soft: '#e8fbf3', style: 'stripe' },
]

const proDesigns: Design[] = [
  { name: 'Signature Gold', description: 'Premium with signature area', accent: '#e3a928', soft: '#fff6dc', style: 'minimal' },
  { name: 'Executive Dark', description: 'Bold dark navy statement', accent: '#0b1740', soft: '#e8edf8', style: 'dark' },
  { name: 'Minimal Pro', description: 'Refined whitespace and type', accent: '#6c63d9', soft: '#f0efff', style: 'minimal' },
  { name: 'Emerald Ledger', description: 'Detailed financial layout', accent: '#0d9f76', soft: '#e6f8f2', style: 'stripe' },
  { name: 'Coral Studio', description: 'Warm creative business style', accent: '#ef7257', soft: '#fff0ed', style: 'split' },
  { name: 'Indigo Report', description: 'Executive report format', accent: '#3657b8', soft: '#ebefff', style: 'dark' },
  { name: 'Soft Receipt', description: 'Compact receipt-ready format', accent: '#ef8b24', soft: '#fff4e5', style: 'receipt' },
  { name: 'Monochrome', description: 'Elegant black and white', accent: '#222831', soft: '#f1f3f5', style: 'classic' },
]

export default function TemplateGallery({ current, premium, onSelect, onClose }: TemplateGalleryProps) {
  const [category, setCategory] = useState('Recommended')
  const categories = ['Recommended', 'Simple', 'Classic', 'Professional']
  const designs = category === 'Professional' ? [...freeDesigns, ...proDesigns] : category === 'Classic' ? [freeDesigns[0], proDesigns[1], proDesigns[7]] : category === 'Simple' ? [freeDesigns[1], freeDesigns[2], proDesigns[2], proDesigns[6]] : [...freeDesigns, ...proDesigns]
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b1740]/45 sm:items-center sm:p-4" onClick={onClose}><div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-[#f3f6fc] p-5 sm:rounded-3xl sm:p-7" onClick={(event) => event.stopPropagation()}><div className="mb-5 flex items-start justify-between gap-4"><div><p className="section-label text-brand-600">Personalize every invoice</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0b1740]">Select a template</h2><p className="mt-2 text-sm text-slate-500">Three polished designs are free. Unlock the full professional collection with Pro.</p></div><button onClick={onClose} className="rounded-full bg-white p-2 text-slate-500"><X className="h-5 w-5" /></button></div><div className="mb-5 flex gap-2 overflow-x-auto pb-1">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${category === item ? 'bg-[#0b1740] text-white' : 'bg-white text-slate-500'}`}>{item}</button>)}</div><div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{designs.map((design) => { const isFree = freeDesigns.some((item) => item.name === design.name); const selected = isFree && current === (freeDesigns.find((item) => item.name === design.name)?.id || 'classic'); return <TemplateCard key={design.name} design={design} isFree={isFree} selected={selected} premium={premium} onSelect={() => isFree ? onSelect(freeDesigns.find((item) => item.name === design.name)!.id) : premium ? onSelect('classic') : undefined} /> })}</div><div className="mt-6 rounded-2xl bg-[#0b1740] p-5 text-white sm:flex sm:items-center sm:justify-between"><div><p className="font-extrabold">Make every invoice look like your brand.</p><p className="mt-1 text-sm text-slate-300">Pro includes {proDesigns.length} detailed designs, no watermark, and unlimited PDF downloads.</p></div><Link to="/pricing" onClick={onClose} className="mt-4 inline-flex rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-[#0b1740] sm:mt-0">View Pro benefits</Link></div></div></div>
}

function TemplateCard({ design, isFree, selected, premium, onSelect }: { design: Design; isFree: boolean; selected: boolean; premium: boolean; onSelect: () => void }) { return <div className={`relative rounded-2xl border-2 bg-white p-3 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${selected ? 'border-brand-500' : 'border-transparent'}`}><button onClick={onSelect} className="block w-full text-left"><DetailedMockup design={design} locked={!isFree && !premium} /><div className="mt-3 flex items-start justify-between gap-2"><div><p className="text-sm font-extrabold text-[#0b1740]">{design.name}</p><p className="mt-1 text-[11px] leading-4 text-slate-500">{design.description}</p></div>{isFree ? <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-700">FREE</span> : <span className="rounded-full bg-[#0b1740] px-2 py-1 text-[10px] font-extrabold text-white">PRO</span>}</div></button>{selected && <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-600"><Check className="h-3 w-3" /> Selected</span>}{!isFree && !premium && <Link to="/pricing" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-600"><Lock className="h-3 w-3" /> Upgrade to unlock</Link>}{!isFree && premium && <button onClick={onSelect} className="mt-2 text-xs font-bold text-brand-600">Use this design</button>}</div> }

function DetailedMockup({ design, locked }: { design: Design; locked: boolean }) { return <div className={`relative aspect-[0.72] overflow-hidden rounded-lg border border-slate-200 bg-white p-2 ${locked ? 'opacity-75' : ''}`}><div className="flex items-start justify-between"><div className="flex gap-1.5"><span className="h-6 w-6 rounded bg-slate-200" /><div><div className="h-1.5 w-14 rounded bg-slate-800" /><div className="mt-1 h-1 w-10 rounded bg-slate-300" /></div></div><span className="text-[10px] font-black" style={{ color: design.accent }}>INVOICE</span></div><div className="mt-3 flex gap-2"><div className="h-8 flex-1 rounded p-1" style={{ background: design.soft }}><div className="h-1 w-10 rounded bg-slate-500" /><div className="mt-1 h-1 w-14 rounded bg-slate-300" /></div><div className="h-8 flex-1 rounded p-1" style={{ background: design.soft }}><div className="h-1 w-10 rounded bg-slate-500" /><div className="mt-1 h-1 w-14 rounded bg-slate-300" /></div></div><div className="mt-3 h-4 rounded" style={{ background: design.accent }} /><div className="mt-1 space-y-1.5">{[1, 2, 3, 4, 5].map((line) => <div key={line} className="grid grid-cols-[1fr_24px_30px] gap-1"><span className="h-1 rounded bg-slate-200" /><span className="h-1 rounded bg-slate-100" /><span className="h-1 rounded bg-slate-200" /></div>)}</div><div className="mt-3 ml-auto w-20 rounded p-1" style={{ background: design.soft }}><div className="h-1 w-12 rounded bg-slate-400" /><div className="mt-1 h-2 w-16 rounded" style={{ background: design.accent }} /></div><div className="absolute bottom-2 left-2 right-2 flex justify-between border-t border-slate-100 pt-1"><span className="h-1 w-16 rounded bg-slate-200" /><span className="h-1 w-10 rounded bg-slate-300" /></div>{locked && <div className="absolute inset-0 flex items-center justify-center bg-[#0b1740]/10"><span className="flex items-center gap-1 rounded-full bg-[#0b1740] px-2 py-1 text-[10px] font-bold text-white"><Crown className="h-3 w-3 text-amber-400" /> PRO</span></div>}</div> }
