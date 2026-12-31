export type ContactDetails = { name: string; email: string; phone: string; address: string }
type NativeContact = { name?: string[]; email?: string[]; tel?: string[] }
type ContactPicker = { select: (fields: string[], options: { multiple: boolean }) => Promise<NativeContact[]> }

function picker(): ContactPicker | undefined {
  return (navigator as Navigator & { contacts?: ContactPicker }).contacts
}

export function supportsContactPicker(): boolean {
  return typeof picker()?.select === 'function'
}

export async function pickDeviceContact(): Promise<Partial<ContactDetails> | null> {
  const contacts = picker()
  if (!contacts) throw new Error('The contact picker is not available on this device.')
  const [contact] = await contacts.select(['name', 'email', 'tel'], { multiple: false })
  return contact ? { name: contact.name?.[0], email: contact.email?.[0], phone: contact.tel?.[0] } : null
}

function unescapeValue(value: string) {
  return value.replace(/\\([nN,;\\])/g, (_, ch: string) => /[nN]/.test(ch) ? '\n' : ch)
}
function components(value: string): string[] {
  return (value.match(/(?:\\.|[^;\\])*(?:;|$)/g) || []).map(v => unescapeValue(v.replace(/;$/, '')).trim())
}

/** vCard 3/4 files from Apple's Contacts app, Android, and other address books. */
export function parseVcards(input: string): ContactDetails[] {
  const records: ContactDetails[] = []
  const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')
  let card: ContactDetails | null = null
  let fallbackName = ''
  for (const line of lines) {
    if (/^BEGIN:VCARD$/i.test(line.trim())) {
      card = { name: '', email: '', phone: '', address: '' }; fallbackName = ''; continue
    }
    if (!card) continue
    if (/^END:VCARD$/i.test(line.trim())) {
      card.name ||= fallbackName
      if (card.name || card.email || card.phone) records.push(card)
      card = null; continue
    }
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const property = line.slice(0, colon).split(';')[0].split('.').pop()?.toUpperCase()
    const raw = line.slice(colon + 1)
    const value = unescapeValue(raw).trim()
    if (property === 'FN') card.name ||= value
    if (property === 'N') {
      const [last, first, middle, prefix, suffix] = components(raw)
      fallbackName = [prefix, first, middle, last, suffix].filter(Boolean).join(' ')
    }
    if (property === 'EMAIL') card.email ||= value.replace(/^mailto:/i, '')
    if (property === 'TEL') card.phone ||= value.replace(/^tel:/i, '')
    if (property === 'ADR') card.address ||= components(raw).filter(Boolean).join(', ')
  }
  return records
}

// Client search handles punctuation in international telephone numbers.
export function matchesContact(contact: Partial<ContactDetails>, query: string): boolean {
  const q=query.trim().toLowerCase()
  if(!q)return true
  if([contact.name,contact.email,contact.phone].some(v=>v?.toLowerCase().includes(q)))return true
  const digits=q.replace(/\D/g,'')
  return digits.length>0 && /^[+\d\s().-]+$/.test(q) && (contact.phone||'').replace(/\D/g,'').includes(digits)
}

// Conservative smart paste: parse labeled lines, email and telephone; let the user verify.
export function parseContactText(text:string):Partial<ContactDetails>{
  if(/^\s*BEGIN:VCARD/i.test(text))return parseVcards(text)[0]||{}
  const out:Partial<ContactDetails>={}
  const lines=text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  for(const line of lines){
    const field=line.match(/^(name|full name|email|e-mail|phone|tel|telephone|mobile|address|billing address)\s*:\s*(.+)$/i)
    if(field){const k=field[1].toLowerCase();const v=field[2].trim();if(k.includes('name'))out.name=v;else if(k.includes('mail'))out.email=v;else if(k.includes('address'))out.address=v;else out.phone=v;continue}
    const email=line.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]
    if(email&&!out.email){out.email=email;continue}
    if(!out.phone&&/^[+\d\s().-]+$/.test(line)&&line.replace(/\D/g,'').length>=7){out.phone=line;continue}
    if(!out.name&&/^[\p{L}\p{M}\s.'-]+$/u.test(line)&&line.length<=120)out.name=line
  }
  return out
}
