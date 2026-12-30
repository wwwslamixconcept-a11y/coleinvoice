import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import '../src/index.css'
import { InvoicePreview } from '../src/components/InvoicePreview'
import { createEmptyDocument } from '../src/lib/calculations'
import { TEMPLATES } from '../src/lib/templates'
import { captureInvoicePreview, previewImageFile, previewPdfFile } from '../src/lib/previewExport'
import { prepareBusinessLogo, snapshotLogo } from '../src/lib/logo'
import type { DocumentData } from '../src/lib/types'

const makeLogo = async () => {
  const canvas = document.createElement('canvas')
  canvas.width = 200; canvas.height = 100
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, 200, 100)
  const blob = await new Promise<Blob>(r => canvas.toBlob(b => r(b!), 'image/png'))
  const url = URL.createObjectURL(blob)
  try { return (await snapshotLogo(url))! } finally { URL.revokeObjectURL(url) }
}
const root = createRoot(document.querySelector('#root')!)
let doc: DocumentData
async function render(template: string, status = 'unpaid', fontSize: 'normal'|'small'|'large' = 'normal') {
  const logo = await makeLogo()
  doc = { ...createEmptyDocument('invoice'), id:'test',user_id:'test', created_at:'',updated_at:'', template_id: template, status, amount_paid:status==='paid'?50000:status==='partially_paid'?20000:0, logo_url:JSON.parse(JSON.stringify(logo)),
    from_name:'Test Business', from_email:'test@example.com',from_phone:'+2348000000000',to_name:'Client Example',to_email:'client@example.com',from_address:'Lagos, Nigeria',to_address:'Abuja, Nigeria',
    items:[{id:'item',name:'Design service',description:'Project artwork',quantity:2,unitPrice:25000}],notes:'Thank you for your business.',payment_method:'Bank transfer', customization:{...createEmptyDocument('invoice').customization!,fontSize} }
  flushSync(() => root.render(<div className="mx-auto max-w-5xl px-4 pb-5"><div id="preview" className="rounded-2xl bg-[#e5eaf3] p-3 sm:p-6"><InvoicePreview doc={doc}/></div></div>))
  await document.fonts.ready
  await Promise.all(Array.from(document.querySelectorAll('#preview img')).map(img => (img as HTMLImageElement).decode()))
}
async function capture() {
  const container=document.querySelector<HTMLElement>('#preview')
  const canvas=await captureInvoicePreview(container,false)
  const bytes=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data
  let pink=0, nonWhite=0
  for(let i=0;i<bytes.length;i+=4){if(bytes[i]>230&&bytes[i+1]<40&&bytes[i+2]>230)pink++;if(bytes[i]<235||bytes[i+1]<235||bytes[i+2]<235)nonWhite++}
  return {width:canvas.width,height:canvas.height,pink,nonWhite,data:canvas.toDataURL('image/png')}
}
function openShareDialog() {
  const dialog = document.createElement('dialog')
  dialog.textContent = 'Share document'
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
Object.assign(window,{render,capture,openShareDialog,templates:TEMPLATES.map(t=>t.id),files:async()=>{
  const container=document.querySelector<HTMLElement>('#preview')
  const image=await previewImageFile(container,doc,false),pdf=await previewPdfFile(container,doc,false)
  return {image:image.size,pdf:pdf.size,imageName:image.name,pdfName:pdf.name,pdfHeader:await pdf.slice(0,5).text(),pdfBytes:Array.from(new Uint8Array(await pdf.arrayBuffer()))}
}})
