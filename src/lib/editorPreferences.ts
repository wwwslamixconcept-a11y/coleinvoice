import type { DocumentData } from './types'
import { TEMPLATES, type TemplateId } from './templates'

const printOnly = new Set(['blank', 'manual', 'corporate-write-in'])
export function eligibleRememberedTemplate(id: unknown, premium: boolean): TemplateId | undefined {
  const template = TEMPLATES.find(t => t.id === id)
  return template && !printOnly.has(template.id) && (premium || !template.premium) ? template.id : undefined
}
function storageKey(userId: string) { return `coleinvoice:invoice-template:v1:${userId}` }
export function rememberedTemplate(userId: string, premium: boolean): TemplateId | undefined {
  try { return eligibleRememberedTemplate(localStorage.getItem(storageKey(userId)), premium) } catch { return undefined }
}
export function rememberTemplate(userId: string, id: unknown, premium: boolean): void {
  const selected = eligibleRememberedTemplate(id, premium)
  if (!selected) return
  try { localStorage.setItem(storageKey(userId), selected) } catch { /* Storage may be disabled; saving still succeeds. */ }
}

export const TERMS_PRESETS = [
  { label: 'Payment due', text: 'Payment is due on or before the due date stated on this invoice.' },
  { label: 'Deposit required', text: 'An agreed deposit is required before work begins. The remaining balance is payable as agreed.' },
  { label: 'Changes to scope', text: 'Changes to the agreed scope may require a revised quotation and timeline.' },
  { label: 'Delivery and collection', text: 'Delivery or collection arrangements are subject to the agreed schedule.' },
] as const

export function addTerm(existing: string, clause: string): string {
  if (!clause.trim() || existing.split('\n').some(line => line.trim() === clause.trim())) return existing
  return [existing.trimEnd(), clause.trim()].filter(Boolean).join('\n')
}
export function invoiceNotes(doc: Pick<DocumentData, 'type' | 'notes' | 'customization'>): string {
  const clause = doc.type === 'invoice' ? doc.customization?.demurrageText?.trim() : ''
  return [doc.notes || '', clause ? `Demurrage: ${clause}` : ''].filter(Boolean).join('\n\n')
}
