export type FeedbackKind = 'feature' | 'error'
export type FeedbackStatus = 'pending' | 'in_progress' | 'completed' | 'declined'

export const feedbackLabels: Record<FeedbackKind, string> = { feature: 'Feature request', error: 'Error report' }
export const feedbackStatuses: Record<FeedbackStatus, string> = {
  pending: 'Pending', in_progress: 'In Progress', completed: 'Completed', declined: 'Declined',
}
export const feedbackMailStatuses: Record<string, string> = {
  pending: 'Queued', sending: 'Processing', accepted: 'Accepted by email provider',
  skipped: 'Not sent', failed: 'Failed', unknown: 'Check provider logs',
}

export type FeedbackSummary = {
  id: string; kind: FeedbackKind; title: string; status: FeedbackStatus
  email: string | null; full_name: string | null; created_at: string; updated_at: string
}
export type FeedbackDetail = FeedbackSummary & {
  description: string; affected_page: string | null; screenshot: string | null
  emails: { audience: 'owner' | 'user'; kind: string; message: string; status: string; created_at: string; last_error: string | null }[]
}

// Re-encode screenshots to a small raster-only JPEG; never attach original file or metadata.
export async function prepareFeedbackScreenshot(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && !(file.type === '' && /\.(jpe?g|png|webp)$/i.test(file.name))) {
    throw new Error('Choose a PNG, JPEG or WebP screenshot.')
  }
  if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Could not read this image. Try a PNG screenshot.'))
      img.src = url
    })
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Invalid screenshot.')
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image processing unavailable.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.85, 0.65, 0.45]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.length <= 1200000 && isFeedbackScreenshot(data)) return data
    }
    throw new Error('Screenshot is too large. Please crop it and try again.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function isFeedbackScreenshot(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 1200000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value)
}
