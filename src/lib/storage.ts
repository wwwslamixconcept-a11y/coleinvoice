import { supabase } from './supabase'

export async function uploadLogo(file: File, userId: string): Promise<{ url: string | null; error: string | null }> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/${crypto.randomUUID()}.${fileExt}`
  const { error } = await supabase.storage.from('logos').upload(fileName, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) return { url: null, error: error.message }

  const { data } = supabase.storage.from('logos').getPublicUrl(fileName)
  return { url: data.publicUrl, error: null }
}

export async function uploadReceipt(file: File, userId: string): Promise<{ url: string | null; error: string | null }> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/${crypto.randomUUID()}.${fileExt}`
  const { error } = await supabase.storage.from('receipts').upload(fileName, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) return { url: null, error: error.message }

  const { data, error: urlError } = await supabase.storage.from('receipts').createSignedUrl(fileName, 3600 * 24 * 30)
  if (urlError) return { url: null, error: urlError.message }

  return { url: data.signedUrl, error: null }
}
