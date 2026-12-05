import type { DocumentData, LineItem } from './types'

export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const nonnegative = (n: number) => Number.isFinite(n) ? Math.max(0,n) : 0

export function calculateSubtotal(items: LineItem[]): number {
  return round(items.reduce((sum, item) => sum + round(nonnegative(item.quantity) * nonnegative(item.unitPrice)), 0))
}

export function calculateDiscount(subtotal: number, discountType: 'percentage' | 'fixed', discountValue: number): number {
  if (discountType === 'percentage') {
    return round(subtotal * (Math.min(100, nonnegative(discountValue)) / 100))
  }
  return round(Math.min(nonnegative(discountValue), subtotal))
}

export function calculateTax(subtotal: number, discount: number, taxRate: number): number {
  return round(Math.max(0, subtotal - discount) * (Math.min(100, nonnegative(taxRate)) / 100))
}

export function calculateTotal(doc: Pick<DocumentData, 'items' | 'discount_type' | 'discount_value' | 'tax_rate' | 'shipping'>): {
  subtotal: number
  discount: number
  tax: number
  total: number
} {
  const subtotal = calculateSubtotal(doc.items)
  const discount = calculateDiscount(subtotal, doc.discount_type, doc.discount_value)
  const tax = calculateTax(subtotal, discount, doc.tax_rate)
  const total = round(subtotal - discount + tax + nonnegative(doc.shipping ?? 0))
  return { subtotal, discount, tax, total }
}


export type InvoicePaymentState = 'unpaid' | 'partially_paid' | 'paid'

export function getInvoicePaymentState(total: number, amountPaid: number): InvoicePaymentState {
  const safeTotal = round(nonnegative(total))
  const safePaid = round(nonnegative(amountPaid))
  if (safeTotal > 0 && safePaid >= safeTotal) return 'paid'
  if (safePaid > 0) return 'partially_paid'
  return 'unpaid'
}

export function calculateBalanceDue(total: number, amountPaid: number): number {
  return round(Math.max(0, nonnegative(total) - nonnegative(amountPaid)))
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
  const random = crypto.randomUUID().slice(0, 8).toUpperCase()
  return `${prefix}-${year}-${random}`
}

export function createEmptyDocument(type: 'invoice' | 'receipt' | 'estimate'): Omit<DocumentData, 'id' | 'user_id' | 'created_at' | 'updated_at'> {
  return {
    type,
    doc_number: generateDocNumber(type),
    issue_date: new Date().toISOString().split('T')[0],
    due_date: null,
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
    items: [],
    template_id: 'classic',
    shipping: 0,
    payment_method: '',
    paid_stamp: true,
    customization: {
      fontSize: 'normal',
      showDocumentDetails: true,
      showPaymentMethod: true,
      showNotes: true,
      showPaidStamp: true,
      showSignature: true,
      signatureUrl: null,
    },
    discount_type: 'percentage',
    discount_value: 0,
    tax_rate: 0,
    notes: '',
    status: 'draft',
  }
}

export const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES', 'ZAR', 'CAD', 'AUD']
