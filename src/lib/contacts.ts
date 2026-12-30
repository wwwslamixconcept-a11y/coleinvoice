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
