import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Banknote, CreditCard, Crown, FileText, LayoutTemplate, ListPlus, SlidersHorizontal, Stamp, Trash2, Users, Building2, Plus, MoreVertical, Check, ImagePlus, PenLine } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getSubscriptionStatus } from '../lib/subscription'
import { uploadPrintReference } from '../lib/storage'
import { prepareBusinessLogo, snapshotLogo } from '../lib/logo'
import ContactImport from '../components/ContactImport'
import { cleanSignature } from '../lib/signature'
import { loadSavedSignature, saveAccountSignature, forgetAccountSignature } from '../lib/savedSignature'
import SavedSignatureOptions from '../components/SavedSignatureOptions'
import { matchesContact } from '../lib/contacts'
import { prepareInvoiceAttachment } from '../lib/invoiceAttachment'
import SignaturePad from '../components/SignaturePad'
import { calculateTotal, createEmptyDocument, formatCurrency, CURRENCIES, invoiceDueDate } from '../lib/calculations'
import { templateFor, type TemplateId } from '../lib/templates'
import { rememberedTemplate, rememberTemplate, TERMS_PRESETS, addTerm } from '../lib/editorPreferences'
import { resolveInvoiceCustomization, type Customer, type DocumentData, type InvoiceCustomization, type LineItem, type PrintFormat } from '../lib/types'
import { Field, Notice, Row, ScreenHeader, Section, Sheet } from '../components/WorkspaceUI'
import { InvoicePreview } from '../components/InvoicePreview'
import MobileInvoiceCustomizer from '../components/MobileInvoiceCustomizer'
export { InvoicePreview } from '../components/InvoicePreview'
export type { TemplateId } from '../lib/templates'

type Draft = Omit<DocumentData,'id'|'user_id'|'created_at'|'updated_at'>
type BusinessService = { id: string; user_id: string; name: string; description: string; created_at: string; updated_at: string }
type BusinessServiceDraft = { name: string; description: string }
const statusStyles:Record<string,string>={draft:'border-slate-300 bg-slate-50 text-slate-700',unpaid:'border-rose-300 bg-rose-50 text-rose-800',partially_paid:'border-amber-300 bg-amber-50 text-amber-900',paid:'border-emerald-300 bg-emerald-50 text-emerald-800'}
const statusStyle=(status:string)=>statusStyles[status]||statusStyles.draft
const statusName=(status:string)=>status==='partially_paid'?'Partially Paid':status.charAt(0).toUpperCase()+status.slice(1)
const emptyItem = ():LineItem => ({id:crypto.randomUUID(),name:'',description:'',quantity:1,unitPrice:0})
export default function DocumentEditor(){
 const {id,type}=useParams(); const navigate=useNavigate(); const [query]=useSearchParams(); const {user,refreshProfile}=useAuth()
 const kind = type==='receipt'||type==='estimate'?type:'invoice'
 const [doc,setDoc]=useState<Draft|null>(null),[clients,setClients]=useState<Customer[]>([]),[premium,setPremium]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sheet,setSheet]=useState(()=>query.get('panel')==='templates'?'customize':''),[dirty,setDirty]=useState(false),[businessDirty,setBusinessDirty]=useState(false)
 const [item,setItem]=useState<LineItem>(emptyItem),[itemPriceDraft,setItemPriceDraft]=useState<string|null>(null),[amountDrafts,setAmountDrafts]=useState<Partial<Record<'discount_value'|'tax_rate'|'shipping',string>>>({}),[client,setClient]=useState({name:'',phone:'',email:'',address:''}),[adjust,setAdjust]=useState(false)
 const blankBackup = useRef<{ draft: Draft; businessDirty: boolean; autoDue: boolean } | null>(null)
 const [autoDue,setAutoDue]=useState(!id&&kind==='invoice')
 const [signatureMode,setSignatureMode]=useState<'draw'|'upload'>('draw')
 const [savedSignature,setSavedSignature]=useState<string|null>(null),[rememberSignature,setRememberSignature]=useState(true),[signatureNotice,setSignatureNotice]=useState(''),[signatureSaving,setSignatureSaving]=useState(false)
 const [clientSearch,setClientSearch]=useState('')
 useEffect(()=>{let active=true;setSavedSignature(null);setSignatureNotice('');setRememberSignature(true);if(user)void loadSavedSignature(user.id).then(value=>{if(active)setSavedSignature(value)}).catch(()=>{if(active)setSignatureNotice('Saved signature storage is unavailable. Your document can still use a new signature.')});return()=>{active=false}},[user?.id])
 useEffect(()=>{if(sheet==='clients')setClientSearch('')},[sheet])
 const [services,setServices]=useState<BusinessService[]>([]),[serviceDraft,setServiceDraft]=useState<BusinessServiceDraft>({name:'',description:''}),[editingServiceId,setEditingServiceId]=useState<string|null>(null),[serviceSaving,setServiceSaving]=useState(false),[serviceSetupNeeded,setServiceSetupNeeded]=useState(false),[serviceReturnSheet,setServiceReturnSheet]=useState<'services'|'item'>('services')
 useEffect(()=>{let active=true; if(!user)return; blankBackup.current=null; setLoading(true); setDoc(null); setError(''); setAmountDrafts({}); setItemPriceDraft(null); (async()=>{try{const [sub,customers,source,serviceResult,recentDocument]=await Promise.all([getSubscriptionStatus(),supabase.from('customers').select('*').eq('user_id',user.id).order('name'),id?supabase.from('documents').select('*').eq('id',id).eq('user_id',user.id).single():supabase.from('profiles').select('business_name,business_email,business_phone,business_address,business_logo_url').eq('id',user.id).maybeSingle(),supabase.from('business_services').select('*').eq('user_id',user.id).order('name'),id?Promise.resolve({data:null,error:null}):supabase.from('documents').select('currency').eq('user_id',user.id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1).maybeSingle()]);if(!active)return;setPremium(sub.is_premium);setClients((customers.data||[]) as Customer[]);setServices((serviceResult.data||[]) as BusinessService[]);setServiceSetupNeeded(Boolean(serviceResult.error));if(source.error)throw source.error;if(recentDocument.error)throw new Error('Unable to load your previous currency. Please try again.');if(id){const d=source.data as unknown as DocumentData;const {id:_id,user_id:_uid,created_at:_c,updated_at:_u,...rest}=d;setDoc({...rest,items:Array.isArray(rest.items)?rest.items:[]});setAutoDue(false)}else{const p=source.data as {business_name?:string;business_email?:string;business_phone?:string;business_address?:string;business_logo_url?:string}|null;setAutoDue(kind==='invoice');setDoc({...createEmptyDocument(kind,recentDocument.data?.currency),...(kind==='invoice'?{template_id:rememberedTemplate(user.id,sub.is_premium)||'classic'}:{}),from_name:p?.business_name||'',from_email:p?.business_email||'',from_phone:p?.business_phone||'',from_address:p?.business_address||'',logo_url:p?.business_logo_url||null})}setDirty(false);setBusinessDirty(false)}catch(e){if(active)setError(e instanceof Error?e.message:'Unable to load document.')}finally{if(active)setLoading(false)}})();return()=>{active=false}},[id,kind,user?.id])
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty])
 function update<K extends keyof Draft>(key:K,value:Draft[K]){setDoc(d=>d?{...d,[key]:value}:d);if(['from_name','from_email','from_phone','from_address','logo_url'].includes(key as string))setBusinessDirty(true);setDirty(true)}
 function changeIssueDate(value:string){setDoc(d=>d?{...d,issue_date:value,...(autoDue&&d.type==='invoice'?{due_date:invoiceDueDate(value)}:{})}:d);setDirty(true)}
 function changeDueDate(value:string){setAutoDue(false);update('due_date',value||null)}
 function resetDueDate(){if(!doc)return;setAutoDue(true);update('due_date',invoiceDueDate(doc.issue_date))}
 function updateCustomization(patch:Partial<InvoiceCustomization>){setDoc(d=>d?{...d,customization:{...resolveInvoiceCustomization(d.customization),...patch}}:d);setDirty(true)}
 const close=()=>{setSheet('');setError('')};
 function selectTemplate(templateId:TemplateId,closeAfter=false){
  if (!doc || busy) return
  if (templateId === 'blank' && doc.template_id !== 'blank') {
   blankBackup.current = { draft: doc, businessDirty, autoDue }
  } else if (templateId !== 'blank' && doc.template_id === 'blank' && blankBackup.current) {
   const backup = blankBackup.current
   blankBackup.current = null
   setDoc({...backup.draft,template_id:templateId})
   setBusinessDirty(backup.businessDirty); setAutoDue(backup.autoDue); setDirty(true)
   if(closeAfter)close()
   return
  }
  setDoc(current=>current?templateId==='blank'?{
   ...current,
   template_id:'blank',
   due_date:null,
   from_name:'',
   from_email:'',
   from_phone:'',
   from_address:'',
   logo_url:null,
   to_name:'',
   to_email:'',
   to_phone:'',
   to_address:'',
   items:[],
   discount_value:0,
   tax_rate:0,
   shipping:0,
   payment_method:'',
   notes:'',
   status:'draft',
   paid_stamp:false,
   amount_paid:0,
   print_reference_image_url:null,
   customization:{...resolveInvoiceCustomization(current.customization),signatureUrl:null,attachmentUrl:null,demurrageText:null},
  }:{...current,template_id:templateId}:current)
  if(templateId==='blank'){setBusinessDirty(false);setAutoDue(false)}
  setDirty(true)
  if(closeAfter)close()
 }
 const openTemplates=()=>{setError('');setSheet('customize')}
 const applyClient=(c:typeof client)=>{setDoc(d=>d?{...d,to_name:c.name,to_email:c.email,to_phone:c.phone,to_address:c.address}:d);setDirty(true);close()}
 async function saveClient(){if(!client.name.trim())return;setBusy(true);setError('');try{const {data,error}=await supabase.from('customers').insert({...client,name:client.name.trim()}).select('*').single();if(error)throw error;setClients(c=>[...c,data as Customer]);applyClient(data as Customer)}catch(e){setError((e as Error).message||'Unable to save client.')}finally{setBusy(false)}}
 async function save(paymentIntent?:'partial'|'full'){if(!doc||!user||busy)return;if(paymentIntent&&(kind!=='invoice'||doc.template_id==='blank')){setError('Payment recording is not available for a blank printable form.');return}const isCorporateWriteIn=doc.template_id==='corporate-write-in';const isBlankTemplate=doc.template_id==='blank';setError('');if(!isBlankTemplate&&(!doc.from_name.trim()||(!isCorporateWriteIn&&(!doc.doc_number.trim()||!doc.issue_date||!doc.to_name.trim())))){setError(isCorporateWriteIn?'Add your business name in Bill From before saving.':'Enter a document number, issue date, business and client.');return}if(!isCorporateWriteIn&&!isBlankTemplate&&(!doc.items.length||doc.items.some(i=>(!i.name?.trim()&&!i.description.trim())||!Number.isFinite(i.quantity)||i.quantity<=0||!Number.isFinite(i.unitPrice)||i.unitPrice<0))){setError('Add at least one valid item with an item name, positive quantity and non-negative price.');return}if(!isCorporateWriteIn&&!isBlankTemplate&&doc.due_date&&doc.due_date<doc.issue_date){setError('Due date cannot precede issue date.');return}if(templateFor(doc.template_id).premium&&!premium){setError('Choose a free template or upgrade.');return}setBusy(true);try{
  const logoSnapshot = await snapshotLogo(doc.logo_url)
  // Save Bill From to the user's reusable business profile on the first invoice,
  // and whenever they deliberately edit the business details on an invoice.
  // New invoices already load these values from profiles during initialization.
  if(kind==='invoice'&&doc.template_id!=='blank'&&businessDirty){
   const {data:profile,error:profileError}=await supabase.from('profiles').update({
    business_name:doc.from_name.trim(),
    business_email:doc.from_email.trim(),
    business_phone:doc.from_phone.trim(),
    business_address:doc.from_address.trim(),
    business_logo_url:logoSnapshot
   }).eq('id',user.id).select('id').maybeSingle();
   if(profileError)throw profileError;
   if(!profile)throw new Error('Your business details could not be saved to your profile. Please try again.');
   void refreshProfile()
  }
  const {amount_paid:_amountPaid,...editableDoc}=doc;const paymentStatus=paymentIntent&&Number(doc.amount_paid||0)<=0?'unpaid':doc.status;const payload={...editableDoc,logo_url:logoSnapshot,...(paymentIntent?{status:paymentStatus}:{}),updated_at:new Date().toISOString()};const result=id?await supabase.from('documents').update(payload).eq('id',id).eq('user_id',user.id).select('id').single():await supabase.from('documents').insert(payload).select('id').single();if(result.error)throw result.error;if(kind==='invoice')rememberTemplate(user.id,doc.template_id,premium);setDirty(false);setBusinessDirty(false);navigate(`/documents/${result.data.id}${paymentIntent?`?recordPayment=${paymentIntent}`:''}`,{replace:true,state:{saved: true}})}catch(e){setError((e as Error).message||'Could not save document.')}finally{setBusy(false)}}
 async function remove(){if(!id||!user||!window.confirm('Permanently delete this document?'))return;const {error}=await supabase.from('documents').delete().eq('id',id).eq('user_id',user.id);if(error)setError(error.message);else navigate('/documents')}
 async function logo(file?:File){
  if(!file||!user||busy)return
  setBusy(true);setError('')
  try{update('logo_url',await prepareBusinessLogo(file))}
  catch(e){setError(e instanceof Error?e.message:'Could not upload the logo.')}
  finally{setBusy(false)}
 }
 async function rememberCurrentSignature(image:string){
  if(!user||signatureSaving)return
  setSignatureSaving(true);setSignatureNotice('')
  try{await saveAccountSignature(user.id,image);setSavedSignature(image);setSignatureNotice('Signature saved privately for next use.')}
  catch{setSignatureNotice('Signature could not be remembered. It is still attached to this document.')}
  finally{setSignatureSaving(false)}
 }
 async function forgetSignature(){
  if(!user||signatureSaving||!window.confirm('Forget your reusable signature? Existing documents and the current draft will not change.'))return
  setSignatureSaving(true);setSignatureNotice('')
  try{await forgetAccountSignature(user.id);setSavedSignature(null);setSignatureNotice('Reusable signature removed.');setRememberSignature(false)}
  catch{setSignatureNotice('Unable to forget the saved signature. Please try again.')}
  finally{setSignatureSaving(false)}
 }
 const signatureOptions=()=> <SavedSignatureOptions remember={rememberSignature} onRemember={setRememberSignature} savedSignature={savedSignature} notice={signatureNotice} busy={busy||signatureSaving} hasCurrent={Boolean(doc?.customization?.signatureUrl)} onUse={()=>{if(savedSignature)updateCustomization({signatureUrl:savedSignature,showSignature:true})}} onForget={()=>void forgetSignature()} onSaveCurrent={()=>{if(doc?.customization?.signatureUrl)void rememberCurrentSignature(doc.customization.signatureUrl)}}/>
 async function signature(file?:File){
  if(!file||!user)return
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024){setError('Use a PNG, JPEG or WebP signature image under 2 MB.');return}
  setBusy(true);setError('')
  try{const signatureUrl=await cleanSignature(file);updateCustomization({signatureUrl,showSignature:true});if(rememberSignature&&user)await rememberCurrentSignature(signatureUrl)}
  catch(e){setError(e instanceof Error?e.message:'Could not upload the signature.')}
  finally{setBusy(false)}
 }
 async function attachment(file?:File){if(!file||!user)return;setBusy(true);setError('');try{const attachmentUrl=await prepareInvoiceAttachment(file);updateCustomization({attachmentUrl})}catch(e){setError(e instanceof Error?e.message:'Could not attach image.')}finally{setBusy(false)}}
 async function printReference(file?:File){if(!file||!user||!['print-studio','print-works'].includes(doc?.template_id||''))return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){setError('Use a PNG, JPEG or WebP reference image under 8 MB.');return}setBusy(true);setError('');try{const result=await uploadPrintReference(file,user.id);if(result.error)throw new Error(result.error);update('print_reference_image_url',result.url)}catch(e){setError(e instanceof Error?e.message:'Could not upload the print reference image.')}finally{setBusy(false)}}
 function openServiceManager(returnTo:'services'|'item'='services'){setServiceReturnSheet(returnTo);setError('');setSheet('services')}
 function startServiceEditor(service?:BusinessService){setEditingServiceId(service?.id||null);setServiceDraft({name:service?.name||'',description:service?.description||''});setError('');setSheet('service-edit')}
 async function persistService(){if(!user||!serviceDraft.name.trim()||serviceSaving)return;if(serviceSetupNeeded){setError('Brand Services needs its database migration. Run the included SQL migration in Supabase, then reload ColeInvoice.');return}setServiceSaving(true);setError('');try{const values={name:serviceDraft.name.trim(),description:serviceDraft.description.trim(),updated_at:new Date().toISOString()};const result=editingServiceId?await supabase.from('business_services').update(values).eq('id',editingServiceId).eq('user_id',user.id).select('*').single():await supabase.from('business_services').insert({...values,user_id:user.id}).select('*').single();if(result.error)throw result.error;if(!result.data)throw new Error('The service was not saved. Please try again.');const saved=result.data as BusinessService;setServices(previous=>[...previous.filter(service=>service.id!==saved.id),saved].sort((a,b)=>a.name.localeCompare(b.name)));if(serviceReturnSheet==='item'){setItem(previous=>({...previous,name:saved.name,description:saved.description}));setSheet('item')}else{setSheet('services')}}catch(e){setError((e as Error).message||'Unable to save brand service.')}finally{setServiceSaving(false)}}
 async function removeService(serviceId:string){if(!user||!window.confirm('Delete this saved brand service? Existing invoices will not be changed.'))return;setError('');try{const {error}=await supabase.from('business_services').delete().eq('id',serviceId).eq('user_id',user.id);if(error)throw error;setServices(previous=>previous.filter(service=>service.id!==serviceId))}catch(e){setError((e as Error).message||'Unable to delete brand service.')}}
 if(loading)return <div className="p-16 text-center text-slate-500">Loading document…</div>
 if(!doc)return <div className="p-8"><Notice>{error||'Document not found.'}</Notice><Link to="/documents" className="btn-secondary mt-4">Back to documents</Link></div>
 const total=calculateTotal(doc),title=doc.type.charAt(0).toUpperCase()+doc.type.slice(1),money=(n:number)=>formatCurrency(n,doc.currency),previewDoc={...doc,id:id||'',user_id:user?.id||'',created_at:'',updated_at:''} as DocumentData,isCorporateWriteIn=doc.template_id==='corporate-write-in',isBlankTemplate=doc.template_id==='blank'
 const textField=(label:string,key:'from_name'|'from_email'|'from_phone'|'from_address'|'doc_number'|'notes'|'payment_method',multiline=false)=><Field label={label}>{multiline?<textarea className="input-field min-h-24" value={doc[key]||''} onChange={e=>update(key,e.target.value)}/>:<input className="input-field" value={doc[key]||''} onChange={e=>update(key,e.target.value)}/>}</Field>
 const numberField=(label:string,key:'discount_value'|'tax_rate'|'shipping',max?:number)=>{
  const storedAmount=Number(doc[key]??0)
  const value=amountDrafts[key]??(storedAmount>0?String(storedAmount):'')
  return <Field label={label}><input
   className="input-field"
   type="text"
   inputMode="decimal"
   min="0"
   value={value}
   onChange={e=>{
    const raw=e.target.value
    if(!/^\d*\.?\d*$/.test(raw))return
    setAmountDrafts(previous=>({...previous,[key]:raw}))
    const parsed=raw===''||raw==='.'?0:Number(raw)
    update(key,Math.min(max??1e12,Math.max(0,Number.isFinite(parsed)?parsed:0)))
   }}
   onBlur={()=>setAmountDrafts(previous=>{const next={...previous};delete next[key];return next})}
  /></Field>
 }
 return <div className="mx-auto max-w-6xl px-4 lg:px-8"><ScreenHeader title={`${id?'Edit':'Create'} ${title}`} right={<><Link to="/pricing" className="icon-button" aria-label="Premium"><Crown size={22} className="text-amber-500"/></Link><button aria-label="More actions" className="icon-button" onClick={()=>setSheet('more')}><MoreVertical size={20}/></button></>}/><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><div className="space-y-3 pb-4">{error&&!sheet&&<Notice>{error}</Notice>}
 {!isCorporateWriteIn&&!isBlankTemplate&&<Section><Row title={doc.doc_number} subtitle={doc.due_date?`Due ${doc.due_date}`:'Due on receipt'} onClick={()=>setSheet('details')}/></Section>}
 <Section><Row icon={<LayoutTemplate/>} title="Templates" value={templateFor(doc.template_id).name} onClick={openTemplates}/></Section>
 <Section><Row icon={<ImagePlus/>} title="Add Image" subtitle={doc.customization?.attachmentUrl?'Image attached — tap to edit':'Attach a product photo or project reference'} onClick={()=>setSheet('attachment')}/><Row icon={<PenLine/>} title="Signature" subtitle={doc.customization?.signatureUrl?'Signature added — tap to edit':'Draw or upload your signature'} onClick={()=>{setSignatureMode('draw');setSheet('signature')}}/></Section>
 {['print-studio','print-works'].includes(doc.template_id||'')&&premium&&<Section><div className="space-y-3 p-4"><div><p className="font-bold text-slate-900">Print project reference</p><p className="mt-1 text-sm text-slate-500">Upload the customer's reference artwork. It will appear on the invoice preview and in both JPEG and PDF exports.</p></div><Field label="Reference shape / orientation"><select className="input-field" value={doc.print_format||'portrait'} onChange={e=>update('print_format',e.target.value as PrintFormat)}><option value="round">Round</option><option value="oval">Oval</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></Field><Field label="Upload reference image"><input type="file" accept="image/png,image/jpeg,image/webp" className="input-field" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void printReference(file)}}/></Field>{doc.print_reference_image_url&&<div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><img src={doc.print_reference_image_url} alt="Print reference preview" className="mx-auto max-h-48 max-w-full rounded-lg object-contain"/><button type="button" className="btn-secondary mt-3 w-full" onClick={()=>update('print_reference_image_url',null)}>Remove reference image</button></div>}</div></Section>}
 {!isBlankTemplate&&<Section><Row icon={<span className="rounded-full bg-brand-50 p-3 text-brand-600"><Building2 size={20}/></span>} title="Bill From" subtitle={doc.from_name||'Add business'} add onClick={()=>setSheet('business')}/>{!isCorporateWriteIn&&<Row icon={<span className="rounded-full bg-amber-50 p-3 text-amber-600"><Users size={20}/></span>} title={doc.type==='receipt'?'Received From':'Bill To'} subtitle={doc.to_name||'Add client'} add onClick={()=>setSheet('clients')}/>}</Section>}
 {isBlankTemplate?<Section><div className="space-y-2 p-4"><p className="font-bold text-slate-900">Blank printable invoice</p><p className="text-sm leading-6 text-slate-600">Bill From, Bill To, invoice number, dates, item rows, quantities, prices, totals, payment details and signature spaces are intentionally left empty. Your saved business profile and customer details are not used. Save this form, then download and print it to complete by hand.</p></div></Section>:isCorporateWriteIn?<Section><div className="space-y-2 p-4"><p className="font-bold text-slate-900">Print-and-write invoice</p><p className="text-sm leading-6 text-slate-600">Bill From uses your saved business profile. Bill To, address, number, date, item details, quantities and prices are intentionally left blank for handwriting after printing. You can save this template without entering a client or invoice items.</p></div></Section>:<>
 <Section><Row icon={<span className="rounded-full bg-violet-50 p-3 text-violet-600"><ListPlus size={20}/></span>} title="Brand services" subtitle={services.length?`${services.length} saved services`:'Add the services your company offers'} add onClick={()=>openServiceManager('services')}/></Section>
 <Section><Row icon={<span className="rounded-full bg-emerald-50 p-3 text-emerald-600"><ListPlus size={20}/></span>} title="Items" subtitle="Add items" add onClick={()=>{setItem(emptyItem());setItemPriceDraft('');setSheet('item')}}/>{doc.items.map(i=><div key={i.id} className="flex items-center gap-2 px-4 py-2 border-t border-slate-100"><button className="flex-1 text-left text-sm" onClick={()=>{setItem({...i,name:i.name||i.description,description:i.name?i.description:''});setItemPriceDraft(i.unitPrice>0?String(i.unitPrice):'');setSheet('item')}}><strong className="block break-words">{i.name||i.description||'Untitled item'}</strong>{i.name&&i.description&&<span className="block break-words text-slate-500">{i.description}</span>}<span className="text-slate-500">{i.quantity} × {money(i.unitPrice)}</span></button><strong className="text-sm">{money(i.quantity*i.unitPrice)}</strong><button aria-label="Remove item" className="icon-button text-rose-600" onClick={()=>update('items',doc.items.filter(x=>x.id!==i.id))}><Trash2 size={17}/></button></div>)}<div className="workspace-total"><span>Subtotal</span><span>{money(total.subtotal)}</span></div></Section>
 <Section><Row icon={<SlidersHorizontal/>} title="Adjustment" subtitle="Add Discount, Tax & Shipping" onClick={()=>setAdjust(v=>!v)}/>{adjust&&<div className="space-y-3 px-4 pb-4"><Field label="Discount type"><select className="input-field" value={doc.discount_type} onChange={e=>{update('discount_type',e.target.value as Draft['discount_type']);update('discount_value',0);setAmountDrafts(previous=>{const next={...previous};delete next.discount_value;return next})}}><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></Field>{numberField('Discount','discount_value',doc.discount_type==='percentage'?100:undefined)}{numberField('Tax (%)','tax_rate',100)}{numberField('Shipping','shipping')}</div>}<div className="workspace-total"><span>Total</span><span>{money(total.total)}</span></div></Section>
 <Section><Row icon={<Banknote/>} title="Currency" value={doc.currency} onClick={()=>setSheet('currency')}/><Row icon={<CreditCard/>} title="Payment Method" subtitle={doc.payment_method||undefined} onClick={()=>setSheet('payment')}/><Row icon={<FileText/>} title="Terms & Conditions / Notes" subtitle={doc.notes||doc.customization?.demurrageText||undefined} onClick={()=>setSheet('notes')}/></Section>
 <Section>{doc.type==='invoice'?<><Row icon={<Stamp/>} title="Payment status" value={<span className={`rounded-full border px-2 py-1 text-xs font-bold ${statusStyle(doc.status)}`}>{statusName(doc.status)}</span>} subtitle={Number(doc.amount_paid||0)>0?'Automatically updated from recorded payments':'Choose Draft or Unpaid. Record payments from the saved invoice.'} onClick={()=>setSheet('status')}/>{Number(doc.amount_paid||0)>0&&<p className="px-4 pb-4 text-sm text-slate-500">Amount paid: {money(Number(doc.amount_paid||0))}. Payment status cannot be manually changed.</p>}</>:<><Row icon={<Stamp/>} title="Mark as" value={doc.status} onClick={()=>setSheet('status')}/><label className="flex items-center justify-between gap-3 p-4 font-medium"><span>Show ‘PAID’ stamp</span><input type="checkbox" className="h-5 w-5 accent-brand-600" checked={doc.paid_stamp!==false} onChange={e=>update('paid_stamp',e.target.checked)}/></label></>}</Section>
 </>}
 {id&&<Section><button className="flex w-full items-center justify-center gap-2 p-5 font-semibold text-rose-600" onClick={remove}><Trash2 size={19}/> Delete {title}</button></Section>}
 <div className="editor-actions rounded-xl"><button className="btn-secondary flex-1" onClick={()=>setSheet('preview')}>Preview</button><button disabled={busy} className="btn-primary flex-[2]" onClick={()=>void save()}>{busy?'Saving…':'Save'}</button></div></div>
 <aside className="hidden lg:block"><div className="sticky top-5"><p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">Live preview</p><InvoicePreview doc={previewDoc} totals={total}/></div></aside></div>
 {sheet==='customize'&&<MobileInvoiceCustomizer
  doc={previewDoc}
  premium={premium}
  saving={busy}
  error={error}
  onSelectTemplate={id=>selectTemplate(id,false)}
  onCustomizationChange={updateCustomization}
  onLogoUpload={file=>void logo(file)}
  onSignatureUpload={file=>void signature(file)}
  signatureOptions={signatureOptions()}
  onRemoveLogo={()=>{if(!busy)update('logo_url',null)}}
  onRemoveSignature={()=>updateCustomization({signatureUrl:null})}
  onSave={()=>void save()}
  onClose={close}
  onUpgrade={()=>navigate('/pricing')}
 />}
 {sheet&&sheet!=='customize'&&<Sheet title={sheet==='client'?'Create Client':sheet==='preview'?`${title} preview`:sheet==='item'?'Edit item':sheet==='clients'?'Choose client':sheet==='business'?'Business details':sheet==='services'?'Brand services':sheet==='service-edit'?(editingServiceId?'Edit brand service':'Add brand service'):sheet==='details'?'Document details':sheet==='more'?'More actions':sheet==='payment'?'Payment method':sheet==='notes'?'Terms & conditions':sheet==='attachment'?'Add Image':sheet==='signature'?'Authorized signature':sheet==='status'?'Payment status':'Currency'} onClose={close}>{error&&<div className="mb-3"><Notice>{error}</Notice></div>}
 {sheet==='attachment'&&<div className="space-y-4"><p className="text-sm text-slate-600">Optional product photo or artwork. It appears on your invoice and all exports.</p><Field label="Upload image"><input type="file" accept="image/png,image/jpeg,image/webp" className="input-field" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void attachment(file)}}/></Field>{doc.customization?.attachmentUrl&&<><img src={doc.customization.attachmentUrl} alt="Attached image" className="mx-auto max-h-56 max-w-full object-contain"/><Field label="Image size"><input type="range" min={30} max={100} value={doc.customization.attachmentSize??70} onChange={e=>updateCustomization({attachmentSize:Number(e.target.value)})}/></Field><button type="button" className="btn-secondary w-full" disabled={busy} onClick={()=>updateCustomization({attachmentUrl:null})}>Remove image</button></>}<button type="button" className="btn-primary w-full" disabled={busy} onClick={close}>Done</button></div>}
 {sheet==='signature'&&<div className="space-y-4">{signatureOptions()}<div className="grid grid-cols-2 gap-2"><button type="button" className={signatureMode==='draw'?'btn-primary':'btn-secondary'} onClick={()=>setSignatureMode('draw')}>Draw signature</button><button type="button" className={signatureMode==='upload'?'btn-primary':'btn-secondary'} onClick={()=>setSignatureMode('upload')}>Upload signature</button></div>{signatureMode==='draw'?<SignaturePad onUse={file=>void signature(file)} disabled={busy}/>:<Field label="Upload dark signature on light paper"><input type="file" accept="image/png,image/jpeg,image/webp" className="input-field" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void signature(file)}}/></Field>}{doc.customization?.signatureUrl&&<><img src={doc.customization.signatureUrl} alt="Signature preview" className="mx-auto max-h-24 max-w-full object-contain"/><Field label="Signature size"><input type="range" min={35} max={100} value={doc.customization.signatureSize??75} onChange={e=>updateCustomization({signatureSize:Number(e.target.value)})}/></Field><button type="button" className="btn-secondary w-full" disabled={busy} onClick={()=>updateCustomization({signatureUrl:null})}>Remove signature</button></>}<button type="button" className="btn-primary w-full" disabled={busy} onClick={close}>Done</button></div>}
 {sheet==='details'&&<div className="space-y-4">{textField('Document number','doc_number')}<Field label="Issue date"><input type="date" className="input-field" value={doc.issue_date} onChange={e=>changeIssueDate(e.target.value)}/></Field><Field label="Due date (blank = on receipt)"><input type="date" className="input-field" value={doc.due_date||''} onChange={e=>changeDueDate(e.target.value)}/></Field>{doc.type==='invoice'&&<button type="button" className="btn-secondary w-full" onClick={resetDueDate}>Reset to 7 days after issue date</button>}</div>}
 {sheet==='business'&&<div className="space-y-4">{textField('Business name','from_name')}{textField('Email','from_email')}{textField('Phone','from_phone')}{textField('Address','from_address',true)}<Field label="Business logo"><input type="file" accept="image/png,image/jpeg,image/webp" className="input-field" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void logo(file)}}/></Field>{doc.logo_url&&<button className="btn-secondary" disabled={busy} onClick={()=>update('logo_url',null)}>Remove logo</button>}</div>}
 {sheet==='services'&&<div className="space-y-4"><div><p className="text-sm text-slate-600">Save the services your company provides. You can reuse them on any invoice, receipt or estimate.</p></div>{serviceSetupNeeded&&<Notice>Brand Services database setup is required. Run the included supabase/migrations/20261204010000_add_business_services.sql in Supabase SQL Editor, then reload this page.</Notice>}<button type="button" disabled={serviceSetupNeeded} className="btn-primary w-full" onClick={()=>startServiceEditor()}><Plus size={18}/> Add a brand service</button>{services.map(service=><div key={service.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3"><button type="button" className="min-w-0 flex-1 text-left" onClick={()=>startServiceEditor(service)}><strong className="block break-words">{service.name}</strong>{service.description&&<span className="mt-1 block break-words text-sm text-slate-500">{service.description}</span>}</button><button type="button" className="icon-button" aria-label={`Edit ${service.name}`} onClick={()=>startServiceEditor(service)}><MoreVertical size={18}/></button><button type="button" className="icon-button text-rose-600" aria-label={`Delete ${service.name}`} onClick={()=>void removeService(service.id)}><Trash2 size={17}/></button></div>)}{!services.length&&!serviceSetupNeeded&&<p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No services saved yet. Add the services your company offers to reuse them when creating invoices.</p>}</div>}
 {sheet==='service-edit'&&<form className="space-y-4" onSubmit={e=>{e.preventDefault();void persistService()}}><Field label="Service name *"><input required maxLength={120} className="input-field" value={serviceDraft.name} placeholder="e.g. Brand identity design" onChange={e=>setServiceDraft(previous=>({...previous,name:e.target.value}))}/></Field><Field label="Description"><textarea maxLength={1000} className="input-field min-h-24" value={serviceDraft.description} placeholder="Describe what the service includes" onChange={e=>setServiceDraft(previous=>({...previous,description:e.target.value}))}/></Field><p className="text-xs text-slate-500">This service is saved to your business account and can be reused on future invoices.</p><button type="submit" disabled={serviceSaving||serviceSetupNeeded||!serviceDraft.name.trim()} className="btn-primary w-full">{serviceSaving?'Saving…':editingServiceId?'Save changes':'Save service'}</button><button type="button" className="btn-secondary w-full" onClick={()=>setSheet('services')}>Back to services</button></form>}

 {sheet==='clients'&&<div className="space-y-2"><button className="btn-primary w-full" onClick={()=>{setClient({name:doc.to_name,email:doc.to_email,phone:doc.to_phone,address:doc.to_address});setSheet('client')}}><Plus size={18}/> Create client</button><Field label="Search saved clients"><input type="search" className="input-field" placeholder="Name, phone or email" value={clientSearch} onChange={e=>setClientSearch(e.target.value)}/></Field>{clients.filter(c=>matchesContact(c,clientSearch)).map(c=><button key={c.id} className="workspace-row rounded-xl bg-white" onClick={()=>applyClient(c)}><span className="text-left"><strong className="block">{c.name}</strong><span className="text-sm text-slate-500">{c.email||c.phone}</span></span></button>)}{!clients.filter(c=>matchesContact(c,clientSearch)).length&&<p className="p-3 text-sm text-slate-500">{clients.length?'No matching clients.':'No saved clients yet.'}</p>}</div>}
 {sheet==='client'&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();void saveClient()}}><ContactImport disabled={busy} onContact={c=>setClient(v=>({...v,name:c.name??v.name,email:c.email??v.email,phone:c.phone??v.phone,address:c.address??v.address}))}/><div className="workspace-card space-y-4 p-4">{(['name','phone','email'] as const).map(k=><Field key={k} label={k==='name'?'Name *':k[0].toUpperCase()+k.slice(1)}><input required={k==='name'} type={k==='email'?'email':k==='phone'?'tel':'text'} className="input-field" value={client[k]} placeholder={k==='name'?'Client name':'Optional'} onChange={e=>setClient(c=>({...c,[k]:e.target.value}))}/></Field>)}</div><div className="workspace-card p-4"><Field label="Billing address"><textarea className="input-field min-h-24" value={client.address} onChange={e=>setClient(c=>({...c,address:e.target.value}))} placeholder="Street, city, state, postal code"/></Field></div><button type="submit" disabled={busy||!client.name.trim()} className="btn-primary w-full">{busy?'Saving…':'Save client'}</button></form>}
 {sheet==='item'&&<form className="space-y-4" onSubmit={e=>{e.preventDefault();if(!item.name?.trim()||item.quantity<=0||item.unitPrice<0)return;update('items',doc.items.some(x=>x.id===item.id)?doc.items.map(x=>x.id===item.id?item:x):[...doc.items,item]);close()}}><Field label="Item name *"><input required className="input-field" value={item.name||''} placeholder="e.g. Website design" onChange={e=>setItem({...item,name:e.target.value})}/></Field><Field label="Description (optional)"><textarea className="input-field min-h-20" value={item.description||''} placeholder="Add details about this item" onChange={e=>setItem({...item,description:e.target.value})}/></Field><Field label="Quantity"><input required type="number" min="0.01" step="any" className="input-field" value={item.quantity} onChange={e=>setItem({...item,quantity:Number(e.target.value)})}/></Field><Field label="Unit price"><input
 required
 type="text"
 inputMode="decimal"

 className="input-field"
 value={itemPriceDraft??(item.unitPrice>0?String(item.unitPrice):'')}
 onChange={e=>{
  const raw=e.target.value
  if(!/^\d*\.?\d*$/.test(raw))return
  setItemPriceDraft(raw)
  const parsed=raw===''||raw==='.'?0:Number(raw)
  setItem(previous=>({...previous,unitPrice:Number.isFinite(parsed)?parsed:0}))
 }}
 onBlur={()=>setItemPriceDraft(null)}
/></Field><p className="font-bold">Amount: {money(item.quantity*item.unitPrice)}</p><button className="btn-primary w-full">Save item</button></form>}

 {sheet==='currency'&&<div className="space-y-2">{!id&&<p className="text-sm text-slate-500">Your most recently created document sets the starting currency for your next new document.</p>}{CURRENCIES.map(c=><Row key={c} title={c} value={doc.currency===c?<Check size={17}/>:undefined} onClick={()=>{update('currency',c);close()}}/>)}</div>}
 {sheet==='status'&&<div className="space-y-3">{doc.type==='invoice'?<>
  <p className="text-sm text-slate-600">Choose Draft or Unpaid, or record a payment. ColeInvoice will apply the correct payment status and stamp automatically.</p>
  {Number(doc.amount_paid||0)<=0?<div className="space-y-2">
    <button type="button" className={`w-full rounded-xl border p-3 text-left ${statusStyle('draft')}`} onClick={()=>{update('status','draft');close()}}><strong className="block">Draft</strong><span className="text-xs">Save without issuing the invoice</span></button>
    <button type="button" className={`w-full rounded-xl border p-3 text-left ${statusStyle('unpaid')}`} onClick={()=>{update('status','unpaid');close()}}><strong className="block">Unpaid</strong><span className="text-xs">Issue the invoice with no payment received</span></button>
  </div>:<div className="rounded-xl bg-slate-50 p-4 text-sm">
    <p className="font-bold capitalize">{doc.status.replace(/_/g,' ')}</p>
    <p className="mt-1 text-slate-600">Amount received: {money(Number(doc.amount_paid||0))}. Payment status is calculated from recorded payments.</p>
  </div>}
  {doc.status!=='paid'&&<div className="space-y-2 pt-1">
    <button type="button" disabled={busy} className={`w-full rounded-xl border p-3 text-left ${statusStyle('partially_paid')}`} onClick={()=>void save('partial')}>
      <strong className="block">Partially Paid</strong>
      <span className="mt-1 block text-xs font-normal text-slate-500">Save the invoice and enter the amount received. The rectangular red stamp appears automatically.</span>
    </button>
    <button type="button" disabled={busy} className={`w-full rounded-xl border p-3 text-left ${statusStyle('paid')}`} onClick={()=>void save('full')}>
      <strong className="block">Paid</strong>
      <span className="mt-1 block text-xs font-normal text-slate-500">Save the invoice and record the full remaining balance. The circular red stamp appears automatically.</span>
    </button>
  </div>}
</>:['draft','unpaid','paid'].map(s=><Row key={s} title={s[0].toUpperCase()+s.slice(1)} onClick={()=>{update('status',s);close()}}/>)}</div>}
 {sheet==='payment'&&textField('Payment instructions','payment_method',true)}{sheet==='notes'&&<div className="space-y-4">
  {doc.type==='invoice'&&<><p className="text-sm text-slate-600">Choose any suggested clause, then edit it to match your agreement.</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{TERMS_PRESETS.map(term=><button type="button" key={term.label} className="btn-secondary text-left" onClick={()=>update('notes',addTerm(doc.notes||'',term.text))}>{term.label}</button>)}</div></>}
  {textField('Terms and conditions / notes','notes',true)}
  {doc.type==='invoice'&&<div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
    <div className="flex items-center gap-2 font-semibold"><Crown size={17} className="text-amber-700"/> Demurrage <span className="ml-auto text-xs text-amber-800">Premium</span></div>
    {premium?<><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={doc.customization?.demurrageText!=null} onChange={e=>updateCustomization({demurrageText:e.target.checked?'':null})}/> Include demurrage clause</label>{doc.customization?.demurrageText!=null&&<Field label="Editable demurrage terms"><textarea className="input-field min-h-24" maxLength={1500} placeholder="Enter agreed demurrage conditions or rate" value={doc.customization.demurrageText} onChange={e=>updateCustomization({demurrageText:e.target.value})}/></Field>}<p className="text-xs text-slate-600">Optional written terms only. No fee is added automatically to the invoice total.</p></>:<><p className="text-sm text-slate-700">Upgrade to add or edit a demurrage clause.</p>{doc.customization?.demurrageText&&<p className="whitespace-pre-wrap text-xs text-slate-600">Existing clause: {doc.customization.demurrageText}</p>}<Link className="btn-secondary w-full" to="/pricing">View premium plans</Link></>}
  </div>}
 </div>}{sheet==='preview'&&<InvoicePreview doc={previewDoc} totals={total}/>}
 {sheet==='more'&&<div className="space-y-2"><button className="btn-secondary w-full" onClick={()=>setSheet('preview')}>Preview</button><button className="btn-secondary w-full" onClick={()=>{if(!dirty||window.confirm('Discard unsaved changes?'))navigate('/documents')}}>Exit editor</button>{id&&<button className="btn-danger w-full" onClick={remove}>Delete document</button>}</div>}
 {['details','business','payment','notes'].includes(sheet)&&<button className="btn-primary mt-5 w-full" onClick={close}>Done</button>}</Sheet>}
 </div>
}
