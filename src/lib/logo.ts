const MAX_LOGO_BYTES = 8 * 1024 * 1024

/** Store a bounded, transparent PNG snapshot in the existing text logo columns. */
export async function prepareBusinessLogo(file: Blob): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || !file.size || file.size > MAX_LOGO_BYTES) {
    throw new Error('Choose a PNG, JPEG or WebP logo under 8 MB.')
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Invalid logo image.')
    const canvas = document.createElement('canvas')
    let scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Logo processing is not available.')
    for (let i = 0; i < 5; i++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL('image/png')
      if (data.startsWith('data:image/png;base64,') && data.length <= 900000) return data
      scale *= 0.75
    }
    throw new Error('This logo is too large. Choose a smaller image.')
  } finally { URL.revokeObjectURL(url) }
}

/** Upgrade existing stored remote logos when a document is next saved. */
export async function snapshotLogo(src: string | null): Promise<string | null> {
  if (!src || /^data:image\/(png|jpeg|webp);base64,/i.test(src)) return src
  try {
    const response = await fetch(src, { mode: 'cors', credentials: 'omit' })
    if (!response.ok) throw new Error('Unavailable')
    return await prepareBusinessLogo(await response.blob())
  } catch {
    throw new Error('Your saved logo could not be loaded. Please upload it again in Bill From before saving.')
  }
}
