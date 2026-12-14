export type DocumentType = 'invoice' | 'receipt' | 'estimate'

export type SubscriptionStatus = 'free' | 'active' | 'pending' | 'expired' | 'suspended'

export type PaymentStatus = 'pending' | 'approved' | 'rejected'

export type PaidPlanType = 'monthly' | 'yearly'

export type PrintFormat = 'round' | 'oval' | 'portrait' | 'landscape'

export type InvoiceFontSize = 'small' | 'normal' | 'large'

export interface InvoiceCustomization {
  fontSize: InvoiceFontSize
  showDocumentDetails: boolean
  showPaymentMethod: boolean
  showNotes: boolean
  showPaidStamp: boolean
  showSignature: boolean
  attachmentUrl?: string | null
  attachmentSize?: number
  signatureSize?: number
  signatureUrl: string | null
  demurrageText?: string | null
}

export const DEFAULT_INVOICE_CUSTOMIZATION: InvoiceCustomization = {
  fontSize: 'normal',
  showDocumentDetails: true,
  showPaymentMethod: true,
  showNotes: true,
  showPaidStamp: true,
  showSignature: true,
  signatureUrl: null,
  signatureSize: 75,
  attachmentUrl: null,
  attachmentSize: 70,
}

export function resolveInvoiceCustomization(
  value?: Partial<InvoiceCustomization> | null,
): InvoiceCustomization {
  return { ...DEFAULT_INVOICE_CUSTOMIZATION, ...(value || {}) }
}

export interface LineItem {
  id: string
  name?: string
  description: string
  quantity: number
  unitPrice: number
}

export interface DocumentData {
  id: string
  user_id: string
  type: DocumentType
  doc_number: string
  issue_date: string
  due_date: string | null
  currency: string
  from_name: string
  from_email: string
  from_phone: string
  from_address: string
  logo_url: string | null
  to_name: string
  to_email: string
  to_phone: string
  to_address: string
  items: LineItem[]
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  tax_rate: number
  template_id?: string
  shipping?: number
  payment_method?: string
  paid_stamp?: boolean
  amount_paid?: number
  print_reference_image_url?: string | null
  print_format?: PrintFormat
  customization?: Partial<InvoiceCustomization> | null
  notes: string
  status: string
  created_at: string
  updated_at: string
}

export interface InvoicePayment {
  id: string
  document_id: string
  user_id: string
  amount: number
  paid_at: string
  method: string | null
  reference: string | null
  notes: string | null
  created_at: string
}

export interface Customer {
  id: string
  user_id: string
  name: string
  email: string
  phone: string
  address: string
  created_at: string
}

export interface Subscription {
  id: string
  user_id: string
  status: SubscriptionStatus
  plan_type: PaidPlanType
  activated_at: string | null
  expires_at: string | null
  created_at: string
}

export interface PaymentRequest {
  id: string
  user_id: string
  amount: number
  plan_type: string
  payment_reference: string
  receipt_url: string
  status: PaymentStatus
  admin_note: string | null
  created_at: string
  reviewed_at: string | null
  reviewed_by: string | null
}

export interface AdminSettings {
  id: string
  subscription_price: number
  currency: string
  bank_name: string
  account_number: string
  account_name: string
  free_pdf_limit: number
  website_url: string
}

export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  is_admin: boolean
  pdf_downloads_this_month: number
  last_reset_date: string
  business_name: string | null
  business_email: string | null
  business_phone: string | null
  business_address: string | null
  business_logo_url: string | null
  created_at: string
}
