import { jsPDF } from 'jspdf'
import { buildInvoiceFileBaseName } from './fileName'
import type { DocumentData } from './types'

async function inlineImage(src: string): Promise<string> {
  if (src.startsWith('data:')) return src
  const response = await fetch(src, { mode: 'cors', credentials: 'omit' })
  if (!response.ok) throw new Error('An invoice image could not be loaded for export. Please reload and try again.')
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('An invoice image could not be read.'))
    reader.readAsDataURL(blob)
  })
}

/** Render the same paper shown to the customer using the Canvas2D renderer.
 * Do not use foreignObject SVG screenshots: WebKit can omit embedded images or paint blank output.
 */
export async function captureInvoicePreview(container: HTMLElement | null, watermark: boolean): Promise<HTMLCanvasElement> {
  const paper = container?.querySelector<HTMLElement>('.invoice-paper')
  if (!paper) throw new Error('Invoice preview is not ready. Please try again.')
  await document.fonts?.ready
  const images = Array.from(paper.querySelectorAll('img'))
  const sources = await Promise.all(images.map(async img => {
    if (!img.getClientRects().length) return null
    try {
      await img.decode()
      if (!img.naturalWidth) throw new Error('Image unavailable')
      return await inlineImage(img.currentSrc || img.src)
    } catch {
      throw new Error('An invoice image could not be loaded. Reopen the invoice or replace the missing logo/image before exporting.')
    }
  }))
  const bounds = paper.getBoundingClientRect()
  const width = Math.ceil(bounds.width), height = Math.ceil(bounds.height)
  if (!width || !height) throw new Error('Invoice preview is not visible.')
  const watermarkHeight = watermark ? 26 : 0
  // Stay within conservative WebKit canvas memory/dimension limits.
  const scale = Math.min(3, 2048 / width, 4096 / (height + watermarkHeight),
    Math.sqrt(8000000 / (width * (height + watermarkHeight))))
  let assetError = false
  const { default: html2canvas } = await import('html2canvas-pro')
  const canvas = await html2canvas(paper, {
    foreignObjectRendering: false,
    scale,
    backgroundColor: '#fff',
    width, height,
    windowWidth: window.innerWidth,
    windowHeight: window.innerHeight,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    useCORS: true,
    allowTaint: false,
    imageTimeout: 15000,
    logging: false,
    onError: () => { assetError = true },
    onclone: async (_, clone) => {
      clone.style.setProperty('box-shadow', 'none', 'important')
      const copies = Array.from(clone.querySelectorAll('img'))
      await Promise.all(copies.map(async (img, index) => {
        const src = sources[index]
        if (!src) return
        img.removeAttribute('srcset')
        img.removeAttribute('sizes')
        img.removeAttribute('crossorigin')
        img.loading = 'eager'
        img.src = src
        await img.decode()
      }))
    },
  })
  if (assetError || !canvas.width || !canvas.height) throw new Error('Invoice rendering could not load every image. Please try again.')
  if (!watermark) return canvas
  const output = document.createElement('canvas')
  output.width = canvas.width
  output.height = canvas.height + Math.max(1, Math.round(watermarkHeight * scale))
  const ctx = output.getContext('2d')
  if (!ctx) throw new Error('Image export is not supported by this browser.')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, output.width, output.height)
  ctx.drawImage(canvas, 0, 0)
  ctx.fillStyle = '#64748b'; ctx.font = `${Math.max(9, 10 * scale)}px Arial`; ctx.textAlign = 'center'
  ctx.fillText('Made with Coleinvoice.site', output.width / 2, canvas.height + 17 * scale)
  // Release the first backing store on memory-constrained mobile devices.
  canvas.width = 0; canvas.height = 0
  return output
}

export async function previewImageFile(container: HTMLElement | null, doc: DocumentData, watermark: boolean): Promise<File> {
  const canvas = await captureInvoicePreview(container, watermark)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not create invoice image.')), 'image/png'))
  canvas.width = 0; canvas.height = 0
  return new File([blob], `${buildInvoiceFileBaseName(doc.to_name, doc.doc_number)}.png`, { type: 'image/png' })
}

export async function previewPdfFile(container: HTMLElement | null, doc: DocumentData, watermark: boolean): Promise<File> {
  const canvas = await captureInvoicePreview(container, watermark)
  const width = 210, height = width * canvas.height / canvas.width
  // Match the preview aspect ratio instead of rebuilding or stretching the document.
  if (height > 5000) throw new Error('This invoice is too long for a single PDF page. Please split it into shorter invoices.')
  const pdf = new jsPDF({ orientation: height >= width ? 'portrait' : 'landscape', unit: 'mm', format: [width, height], compress: true })
  pdf.addImage(canvas, 'PNG', 0, 0, width, height, undefined, 'FAST')
  canvas.width = 0; canvas.height = 0
  return new File([pdf.output('blob')], `${buildInvoiceFileBaseName(doc.to_name, doc.doc_number)}.pdf`, { type: 'application/pdf' })
}
