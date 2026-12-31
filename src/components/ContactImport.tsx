import { useRef, useState } from 'react'
import { Users, Upload } from 'lucide-react'
import { parseVcards, parseContactText, pickDeviceContact, supportsContactPicker, type ContactDetails } from '../lib/contacts'

export default function ContactImport({ onContact, disabled = false }: { onContact: (contact: Partial<ContactDetails>) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [cards, setCards] = useState<ContactDetails[]>([])
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const [pasteOpen,setPasteOpen]=useState(false)
  const [pasted,setPasted]=useState('')
  const native = supportsContactPicker()
  async function importNative() {
    setError('')
    try {
      const contact = await pickDeviceContact()
      if (contact) onContact(contact)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError('Contact access failed. Import a contact file or enter the details below.')
    }
  }
  async function readContact(file?: File) {
    if (!file) return
    setError(''); setCards([]); setReading(true)
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose a contact file smaller than 5 MB.')
      const contacts = parseVcards(await file.text())
      if (!contacts.length) throw new Error('No contacts found. Choose a .vcf file exported from Contacts.')
      if (contacts.length === 1) onContact(contacts[0])
      else setCards(contacts)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to read this contact file.')
    } finally { setReading(false) }
  }
  return <div className="space-y-2">
    {native && <button type="button" disabled={disabled || reading} className="btn-secondary w-full" onClick={() => void importNative()}><Users size={18}/> Import from contacts</button>}
    <button type="button" disabled={disabled || reading} className="btn-secondary w-full" onClick={() => input.current?.click()}><Upload size={18}/> {reading ? 'Reading contact…' : 'Import contact file (.vcf)'}</button>
    <input ref={input} type="file" className="hidden" accept=".vcf,.vcard,text/vcard,text/x-vcard" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void readContact(file) }}/>
    <button type="button" disabled={disabled||reading} className="btn-secondary w-full" onClick={()=>setPasteOpen(v=>!v)}>Paste contact details</button>
    {pasteOpen&&<div className="space-y-2 rounded-xl border border-slate-200 p-3"><label className="block text-sm font-semibold" htmlFor="contact-smart-paste">Copied name, phone and email</label><textarea id="contact-smart-paste" className="input-field min-h-24" value={pasted} maxLength={5000} onChange={e=>setPasted(e.target.value)} placeholder={'Jane Smith\n+1 202 555 0100\njane@example.com'}/><button type="button" disabled={disabled||!pasted.trim()} className="btn-primary w-full" onClick={()=>{const parsed=parseContactText(pasted);if(!Object.keys(parsed).length){setError('No recognizable contact details. Please enter the fields manually.');return}onContact(parsed);setError('');setPasteOpen(false);setPasted('')}}>Fill contact details</button><p className="text-xs text-slate-500">Review the populated fields before saving.</p></div>}
    {!native && <p className="text-xs leading-5 text-slate-500">On iPhone, open Contacts, choose a contact, tap Share Contact and save the vCard to Files. Import that file here, or enter details manually.</p>}
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {cards.length > 0 && <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border p-2">
      <p className="text-xs font-semibold text-slate-600">Choose a contact</p>
      {cards.map((c, i) => <button type="button" key={i} disabled={disabled} className="workspace-row w-full text-left" onClick={() => { onContact(c); setCards([]) }}><span><strong className="block">{c.name || c.phone || c.email}</strong><span className="text-xs text-slate-500">{c.email || c.phone}</span></span></button>)}
    </div>}
  </div>
}
