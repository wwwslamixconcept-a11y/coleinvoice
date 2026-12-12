import { jsPDF } from 'jspdf'
import { buildInvoiceFileBaseName } from './fileName'
import type { DocumentData } from './types'

const XHTML = 'http://www.w3.org/1999/xhtml'
const SVG = 'http://www.w3.org/2000/svg'

function styleText(style: CSSStyleDeclaration, localIds: Set<string>): string {
  // Keep SVG filter / clip-path references local to the captured document.
  return Array.from(style).map(key => {
    const value = style.getPropertyValue(key).replace(/url\(["']?([^"')]+)["']?\)/g, (match, url: string) => {
      const hash = url.lastIndexOf('#')
      return hash >= 0 && localIds.has(url.slice(hash + 1)) ? `url("${url.slice(hash)}")` : match
    })
    return `${key}:${value};`
  }).join('')
}

async function inlineImage(src: string): Promise<string> {
  if (src.startsWith('data:')) return src
  const response = await fetch(src, { mode: 'cors' })
  if (!response.ok) throw new Error('An invoice image could not be loaded for export. Please reload and try again.')
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('An invoice image could not be read.'))
    reader.readAsDataURL(blob)
  })
}

/** Capture the actual rendered invoice, including computed styling and decorative pseudo-elements. */
export async function captureInvoicePreview(container: HTMLElement | null, watermark: boolean): Promise<HTMLCanvasElement> {
  const paper = container?.querySelector<HTMLElement>('.invoice-paper')
  if (!paper) throw new Error('Invoice preview is not ready. Please try again.')
  await document.fonts?.ready
  const images = Array.from(paper.querySelectorAll('img')).filter(img => img.getClientRects().length > 0)
  await Promise.all(images.map(async img => {
    try { await img.decode() } catch { throw new Error('An invoice image has not loaded. Please reload before exporting.') }
  }))
  const bounds = paper.getBoundingClientRect()
  const width = Math.ceil(bounds.width), height = Math.ceil(bounds.height)
  if (!width || !height) throw new Error('Invoice preview is not visible.')
  const clone = paper.cloneNode(true) as HTMLElement
  const originals = [paper, ...Array.from(paper.querySelectorAll('*'))]
  const copies = [clone, ...Array.from(clone.querySelectorAll('*'))]
  const localIds = new Set(originals.map(node => node.id).filter(Boolean))
  const rules: string[] = []
  const assets: Promise<void>[] = []
  originals.forEach((original, index) => {
    const copy = copies[index]
    const computed = getComputedStyle(original)
    copy.setAttribute('style', styleText(computed, localIds))
    copy.removeAttribute('class')
    copy.setAttribute('data-capture-node', String(index))
    if (original.namespaceURI === XHTML) {
      for (const pseudo of ['::before', '::after']) {
        const style = getComputedStyle(original, pseudo)
        if (style.content !== 'none' && style.content !== 'normal') rules.push(`[data-capture-node="${index}"]${pseudo}{${styleText(style, localIds)}}`)
      }
    }
    if (original instanceof HTMLImageElement) {
      copy.removeAttribute('srcset'); copy.removeAttribute('sizes'); copy.removeAttribute('loading'); copy.removeAttribute('crossorigin')
      if (images.includes(original)) assets.push(inlineImage(original.currentSrc || original.src).then(src => { copy.setAttribute('src', src) }))
      else copy.removeAttribute('src')
    }
  })
  await Promise.all(assets)
  clone.style.setProperty('margin', '0', 'important')
  clone.style.setProperty('box-shadow', 'none', 'important')
  // The actual paper uses CSS zoom for certain printable forms. Its measured bounds already include that zoom.
  const wrapper = document.createElementNS(XHTML, 'div')
  wrapper.setAttribute('style', `width:${width}px;height:${height}px;overflow:hidden;background:#fff;`)
  const style = document.createElementNS(XHTML, 'style')
  style.textContent = rules.join('\n')
  wrapper.append(style, clone)
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('width', String(width)); svg.setAttribute('height', String(height)); svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  const foreign = document.createElementNS(SVG, 'foreignObject')
  foreign.setAttribute('width', '100%'); foreign.setAttribute('height', '100%'); foreign.append(wrapper); svg.append(foreign)
  const source = new XMLSerializer().serializeToString(svg)
  const image = new Image()
  // Inline SVG data URI avoids external subresources and keeps the canvas origin-clean.
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
  try { await image.decode() } catch { throw new Error('This browser could not capture the invoice preview. Try Chrome or another supported browser.') }
  const scale = Math.min(3, 2400 / width, 12000 / height, Math.sqrt(20000000 / (width * height)))
  const canvas = document.createElement('canvas')
  const watermarkHeight = watermark ? 26 : 0
  canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round((height + watermarkHeight) * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image export is not supported by this browser.')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, Math.round(height * scale))
  if (watermark) {
    ctx.fillStyle = '#64748b'; ctx.font = `${Math.max(9, 10 * scale)}px Arial`; ctx.textAlign = 'center'
    ctx.fillText('Made with Coleinvoice.site', canvas.width / 2, (height + 17) * scale)
  }
  return canvas
}

export async function previewImageFile(container: HTMLElement | null, doc: DocumentData, watermark: boolean): Promise<File> {
  const canvas = await captureInvoicePreview(container, watermark)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not create invoice image.')), 'image/png'))
  return new File([blob], `${buildInvoiceFileBaseName(doc.to_name, doc.doc_number)}.png`, { type: 'image/png' })
}

export async function previewPdfFile(container: HTMLElement | null, doc: DocumentData, watermark: boolean): Promise<File> {
  const canvas = await captureInvoicePreview(container, watermark)
  const width = 210, height = width * canvas.height / canvas.width
  // Match the preview aspect ratio instead of rebuilding or stretching the document.
  if (height > 5000) throw new Error('This invoice is too long for a single PDF page. Please split it into shorter invoices.')
  const pdf = new jsPDF({ orientation: height >= width ? 'portrait' : 'landscape', unit: 'mm', format: [width, height], compress: true })
  pdf.addImage(canvas, 'PNG', 0, 0, width, height, undefined, 'FAST')
  return new File([pdf.output('blob')], `${buildInvoiceFileBaseName(doc.to_name, doc.doc_number)}.pdf`, { type: 'application/pdf' })
}
