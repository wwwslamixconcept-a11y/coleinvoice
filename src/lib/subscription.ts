import { supabase } from './supabase'

export interface SubscriptionInfo {
  status: string
  plan_type: 'monthly' | 'yearly' | null
  expires_at: string | null
  is_premium: boolean
}

export async function getSubscriptionStatus(): Promise<SubscriptionInfo> {
  const { data, error } = await supabase.rpc('get_subscription_status')
  if (error) {
    console.error('Error getting subscription status:', error)
    return { status: 'free', plan_type: null, expires_at: null, is_premium: false }
  }
  const subscription = data as SubscriptionInfo | null
  if (!subscription || (subscription.plan_type !== 'monthly' && subscription.plan_type !== 'yearly')) return { status: 'free', plan_type: null, expires_at: null, is_premium: false }
  return subscription
}

export interface PdfDownloadStatus {
  allowed: boolean
  used: number
  limit: number
  remaining: number
  is_premium: boolean
}

export async function getPdfDownloadStatus(): Promise<PdfDownloadStatus> {
  const { data, error } = await supabase.rpc('get_pdf_download_status')
  if (error) throw error
  return data as PdfDownloadStatus
}

export async function recordPdfDownload(): Promise<{
  allowed: boolean
  needs_watermark: boolean
  remaining: number
  is_premium: boolean
} | null> {
  const { data, error } = await supabase.rpc('record_pdf_download')
  if (error) {
    console.error('Error recording PDF download:', error)
    return null
  }
  return data as { allowed: boolean; needs_watermark: boolean; remaining: number; is_premium: boolean }
}

export async function submitPaymentRequest(
  amount: number,
  paymentReference: string,
  receiptUrl: string,
  planType: 'monthly' | 'yearly' = 'monthly'
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('payment_requests').insert({
    amount,
    plan_type: planType,
    payment_reference: paymentReference,
    receipt_url: receiptUrl,
    status: 'pending',
  })
  if (error) return { error: error.message }
  return { error: null }
}
