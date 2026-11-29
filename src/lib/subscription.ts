import { supabase } from './supabase'

export interface SubscriptionInfo {
  status: string
  expires_at: string | null
  is_premium: boolean
}

export async function getSubscriptionStatus(): Promise<SubscriptionInfo> {
  const { data, error } = await supabase.rpc('get_subscription_status')
  if (error) {
    console.error('Error getting subscription status:', error)
    return { status: 'free', expires_at: null, is_premium: false }
  }
  return data as SubscriptionInfo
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
  receiptUrl: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('payment_requests').insert({
    amount,
    payment_reference: paymentReference,
    receipt_url: receiptUrl,
    status: 'pending',
  })
  if (error) return { error: error.message }
  return { error: null }
}
