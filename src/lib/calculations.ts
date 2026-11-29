import type { DocumentData, LineItem } from './types'

export function calculateSubtotal(items: LineItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
}

export function calculateDiscount(subtotal: number, discountType: 'percentage' | 'fixed', discountValue: number): number {
  if (discountType === 'percentage') {
    return subtotal * (discountValue / 100)
  }
  return Math.min(discountValue, subtotal)
}

export function calculateTax(subtotal: number, discount: number, taxRate: number): number {
  return (subtotal - discount) * (taxRate / 100)
}

export function calculateTotal(doc: Pick<DocumentData, 'items' | 'discount_type' | 'discount_value' | 'tax_rate'>): {
  subtotal: number
  discount: number
  tax: number
  total: number
} {
  const subtotal = calculateSubtotal(doc.items)
  const discount = calculateDiscount(subtotal, doc.discount_type, doc.discount_value)
  const tax = calculateTax(subtotal, discount, doc.tax_rate)
  const total = subtotal - discount + tax
  return { subtotal, discount, tax, total }
}

export function formatCurrency(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    NGN: '₦',
    USD: '$',
    GBP: '£',
    EUR: '€',
    GHS: '₵',
    KES: 'KSh',
    ZAR: 'R',
    CAD: 'C$',
    AUD: 'A$',
  }
  const symbol = symbols[currency] || currency + ' '
  return symbol + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function generateDocNumber(type: string): string {
  const prefix = type === 'invoice' ? 'INV' : type === 'receipt' ? 'RCP' : 'EST'
  const date = new Date()
  const year = date.getFullYear()
  const random = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}-${year}-${random}`
}

export function createEmptyDocument(type: 'invoice' | 'receipt' | 'estimate'): Omit<DocumentData, 'id' | 'user_id' | 'created_at' | 'updated_at'> {
  return {
    type,
    doc_number: generateDocNumber(type),
    issue_date: new Date().toISOString().split('T')[0],
    due_date: type === 'invoice' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : null,
    currency: 'NGN',
    from_name: '',
    from_email: '',
    from_phone: '',
    from_address: '',
    logo_url: null,
    to_name: '',
    to_email: '',
    to_phone: '',
    to_address: '',
    items: [{ id: crypto.randomUUID(), description: '', quantity: 1, unitPrice: 0 }],
    discount_type: 'percentage',
    discount_value: 0,
    tax_rate: 0,
    notes: '',
    status: 'draft',
  }
}

export const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES', 'ZAR', 'CAD', 'AUD']
