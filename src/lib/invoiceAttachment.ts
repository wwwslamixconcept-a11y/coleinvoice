/** Keep attachments in the document's existing customization JSON, not a public storage bucket. */
export async function prepareInvoiceAttachment(file: File): Promise<string> {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) throw new Error('Choose a PNG, JPEG or WebP image under 8 MB.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = url; await img.decode()
    const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Image processing is not available.')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    let data = canvas.toDataURL('image/jpeg', 0.84)
    if (data.length > 900000) data = canvas.toDataURL('image/jpeg', 0.65)
    if (data.length > 1200000) throw new Error('This image is too large after processing. Choose a smaller image.')
    return data
  } finally { URL.revokeObjectURL(url) }
}
