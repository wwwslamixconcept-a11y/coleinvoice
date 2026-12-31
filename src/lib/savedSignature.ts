import { supabase } from './supabase'

// Signatures are per account. Old local-device signatures remain available for explicit reuse.
export function validSignature(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 4_000_000 && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
}
export async function loadSavedSignature(userId: string): Promise<string | null> {
  const result = await supabase.from('user_saved_signatures').select('image_data').eq('user_id', userId).maybeSingle()
  if (result.error) throw result.error
  if (validSignature(result.data?.image_data)) return result.data.image_data
  try { const legacy = localStorage.getItem(`coleinvoice-signature:${userId}`); return validSignature(legacy) ? legacy : null } catch { return null }
}
export async function saveAccountSignature(userId: string, image: string) {
  if (!validSignature(image)) throw new Error('The signature image is too large or invalid.')
  const { error } = await supabase.from('user_saved_signatures').upsert({user_id:userId,image_data:image,updated_at:new Date().toISOString()}, {onConflict:'user_id'})
  if (error) throw error
  try { localStorage.removeItem(`coleinvoice-signature:${userId}`) } catch { /* optional legacy data */ }
}
export async function forgetAccountSignature(userId: string) {
  const {error}=await supabase.from('user_saved_signatures').delete().eq('user_id',userId)
  if(error) throw error
  try { localStorage.removeItem(`coleinvoice-signature:${userId}`) } catch { /* optional legacy data */ }
}
