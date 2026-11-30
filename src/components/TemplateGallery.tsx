import { TEMPLATES } from '../lib/templates'
import type { TemplateId } from '../pages/DocumentEditor'
import { Sheet } from './WorkspaceUI'
export default function TemplateGallery({current,premium,onSelect,onClose}:{current:TemplateId;premium:boolean;onSelect:(id:TemplateId)=>void;onClose:()=>void}){return <Sheet title="Select template" onClose={onClose}><div className="grid grid-cols-2 gap-3">{TEMPLATES.map(t=><button disabled={t.premium&&!premium} key={t.id} className="btn-secondary flex-col" onClick={()=>onSelect(t.id)}><span className="h-10 w-full rounded" style={{background:t.color}}/>{t.name}{t.id===current?' ✓':''}{t.premium?' · Pro':''}</button>)}</div></Sheet>}
