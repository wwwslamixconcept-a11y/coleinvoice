import type { DocumentData } from './types'
import { calculateTotal, formatCurrency } from './calculations'
import { templateFor } from './templates'

const WIDTH = 1200
const MARGIN = 76
const RED = '#B42318'

type CanvasContext = CanvasRenderingContext2D

function wrapText(ctx: CanvasContext, text: string, maxWidth: number): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = candidate
  }
  if (line) lines.push(line)
  return lines
}

function drawWrapped(ctx: CanvasContext, text: string, x: number, y: number, maxWidth: number, lineHeight: number): number {
  const lines = wrapText(ctx, text, maxWidth)
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight))
  return lines.length * lineHeight
}

function roundRect(ctx: CanvasContext, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

async function loadLogo(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    if (!url.startsWith('data:')) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = url
  })
}

function drawStamp(ctx: CanvasContext, status: string, x: number, y: number): void {
  if (status !== 'paid' && status !== 'partially_paid') return
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.105)
  ctx.strokeStyle = RED
  ctx.fillStyle = RED
  ctx.globalAlpha = 0.84
  ctx.lineWidth = 7
  if (status === 'paid') {
    ctx.beginPath()
    for (let i = 0; i < 72; i += 1) {
      const angle = (i / 72) * Math.PI * 2 - Math.PI / 2
      const radius = i % 2 === 0 ? 88 : 80
      const px = Math.cos(angle) * radius
      const py = Math.sin(angle) * radius
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = RED
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, 0, 74, 0, Math.PI * 2)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = RED
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(0, 0, 63, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = RED
    ctx.font = '800 13px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('THANK YOU', 0, -49)
    ctx.fillText('THANK YOU', 0, 51)
    ctx.font = '900 43px Arial, sans-serif'
    ctx.fillText('PAID', 0, 1)
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2
      ctx.beginPath()
      ctx.arc(Math.cos(angle) * 59, Math.sin(angle) * 59, 2, 0, Math.PI * 2)
      ctx.fillStyle = RED
      ctx.fill()
    }
  } else {
    const width = 330
    const height = 92
    ctx.strokeRect(-width / 2, -height / 2, width, height)
    ctx.lineWidth = 3
    ctx.strokeRect(-width / 2 + 10, -height / 2 + 9, width - 20, height - 18)
    ctx.font = '900 30px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('PART PAYMENT', 0, 1)
    for (let i = 0; i < 36; i += 1) {
      const edge = i % 4
      const t = (Math.floor(i / 4) + 1) / 10
      const px = edge < 2 ? -width / 2 + width * t : (edge === 2 ? -width / 2 : width / 2)
      const py = edge >= 2 ? -height / 2 + height * t : (edge === 0 ? -height / 2 : height / 2)
      ctx.beginPath()
      ctx.arc(px, py, i % 3 === 0 ? 2.1 : 1.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}


async function generateBlankInvoiceImage(doc: DocumentData, includeWatermark: boolean): Promise<File> {
  const width = 2480
  const height = 3508
  const scale = width / 210
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image export is not supported by this browser.')

  const px = (mm: number) => mm * scale
  const ink = '#202020'
  const muted = '#555555'
  const rule = '#777777'
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const line = (x1: number, y1: number, x2: number, y2: number, weight = 0.25) => {
    ctx.beginPath()
    ctx.lineWidth = px(weight)
    ctx.moveTo(px(x1), px(y1))
    ctx.lineTo(px(x2), px(y2))
    ctx.stroke()
  }
  const text = (value: string, x: number, y: number, size = 8, bold = false, color = ink, align: CanvasTextAlign = 'left') => {
    ctx.fillStyle = color
    ctx.font = `${bold ? '700' : '400'} ${px(size)}px Arial, sans-serif`
    ctx.textAlign = align
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(value, px(x), px(y))
  }
  const writeIn = (label: string, x: number, y: number, widthMm: number, labelWidth: number) => {
    text(label, x, y, 7, false, muted)
    line(x + labelWidth, y + 1.2, x + widthMm, y + 1.2, 0.22)
  }

  text(doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE', 15, 25, 23, true)
  text('Invoice No.', 128, 16, 7, true, muted)
  line(151, 16.5, 195, 16.5)
  text('Date', 128, 24, 7, true, muted)
  line(140, 24.5, 195, 24.5)
  text('Due Date', 128, 32, 7, true, muted)
  line(146, 32.5, 195, 32.5)
  line(15, 38, 195, 38, 0.55)

  const boxY = 47
  const boxH = 42
  const boxW = 87
  const drawPartyBox = (x: number, heading: string) => {
    ctx.strokeStyle = rule
    ctx.lineWidth = px(0.25)
    ctx.strokeRect(px(x), px(boxY), px(boxW), px(boxH))
    text(heading, x + 3, boxY + 6, 8, true)
    line(x + 3, boxY + 9, x + boxW - 3, boxY + 9, 0.22)
    writeIn('Name', x + 3, boxY + 16, boxW - 6, 15)
    writeIn('Address', x + 3, boxY + 23, boxW - 6, 18)
    writeIn('Phone', x + 3, boxY + 30, boxW - 6, 15)
    writeIn('Email', x + 3, boxY + 37, boxW - 6, 14)
  }
  drawPartyBox(15, 'BILL FROM')
  drawPartyBox(108, 'BILL TO')

  const tableX = 15
  const tableY = 100
  const tableW = 180
  const columns = [15, 105, 127, 161, 195]
  const headerH = 10
  const rowH = 11
  line(tableX, tableY, tableX + tableW, tableY, 0.5)
  line(tableX, tableY + headerH, tableX + tableW, tableY + headerH, 0.5)
  text('ITEM / DESCRIPTION', columns[0] + 2, tableY + 6.8, 7, true)
  text('QTY', (columns[1] + columns[2]) / 2, tableY + 6.8, 7, true, ink, 'center')
  text('UNIT PRICE', (columns[2] + columns[3]) / 2, tableY + 6.8, 7, true, ink, 'center')
  text('AMOUNT', (columns[3] + columns[4]) / 2, tableY + 6.8, 7, true, ink, 'center')
  for (let i = 1; i <= 7; i += 1) {
    const y = tableY + headerH + i * rowH
    line(tableX, y, tableX + tableW, y, 0.2)
  }
  columns.slice(1, -1).forEach(x => line(x, tableY, x, tableY + headerH + 7 * rowH, 0.2))
  line(tableX, tableY, tableX, tableY + headerH + 7 * rowH, 0.25)
  line(tableX + tableW, tableY, tableX + tableW, tableY + headerH + 7 * rowH, 0.25)

  const lowerY = 198
  text('PAYMENT DETAILS', 15, lowerY + 5, 8, true)
  writeIn('Bank', 15, lowerY + 14, 78, 13)
  writeIn('Account Name', 15, lowerY + 23, 78, 25)
  writeIn('Account No.', 15, lowerY + 32, 78, 24)

  const summaryX = 112
  const summaryW = 83
  ;['Subtotal', 'Discount', 'Tax', 'Shipping'].forEach((label, index) => {
    writeIn(label, summaryX, lowerY + 6 + index * 8, summaryW, 25)
  })
  line(summaryX, lowerY + 39, summaryX + summaryW, lowerY + 39, 0.45)
  writeIn('TOTAL', summaryX, lowerY + 47, summaryW, 18)

  text('NOTES', 15, 255, 8, true)
  line(15, 260, 195, 260, 0.2)
  line(15, 267, 195, 267, 0.2)
  line(15, 282, 83, 282, 0.3)
  text('DATE', 15, 287, 6.5, true, muted)
  line(111, 282, 195, 282, 0.3)
  text('AUTHORIZED SIGNATURE', 111, 287, 6.5, true, muted)

  if (includeWatermark) text('Created with ColeInvoice', 105, 294, 5.5, false, '#A0A0A0', 'center')

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('Could not create the blank invoice image. Please try again.')), 'image/png')
  })
  const safeName = doc.doc_number.replace(/[^a-z0-9-_]/gi, '_') || 'blank-invoice'
  return new File([blob], `${safeName}.png`, { type: 'image/png' })
}

export async function generateInvoiceImage(doc: DocumentData, includeWatermark = true): Promise<File> {
  if (templateFor(doc.template_id).id === 'manual') return generateBlankInvoiceImage(doc, includeWatermark)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image export is not supported by this browser.')

  const template = templateFor(doc.template_id)
  const printStudio = template.id === 'print-studio'
  const printWorks = template.id === 'print-works'
  const supportsPrintReference = printStudio || printWorks
  const accent = template.color || '#204ED8'
  const printReference = supportsPrintReference && doc.print_reference_image_url ? await loadLogo(doc.print_reference_image_url) : null
  const printWorksMachine = printWorks ? await loadLogo('/print-works-machine.svg') : null
  if (supportsPrintReference && doc.print_reference_image_url && !printReference) throw new Error('The print reference image could not be loaded. Please re-upload it and try again.')
  const total = calculateTotal(doc).total
  const amountPaid = doc.type === 'invoice'
    ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? total : 0)))
    : 0
  const balance = Math.max(0, total - amountPaid)
  const items = doc.items.length ? doc.items : [{ id: 'empty', name: '', description: 'Invoice items will appear here', quantity: 1, unitPrice: 0 }]

  // Estimate a tall, single-image canvas. A conservative cap avoids iOS canvas memory failures.
  let estimatedHeight = 1420
  if (printReference) estimatedHeight += (doc.print_format || 'portrait') === 'portrait' ? 500 : 410
  if (doc.type === 'invoice' && (doc.status === 'paid' || doc.status === 'partially_paid')) {
    estimatedHeight += doc.status === 'paid' ? 210 : 145
  }
  for (const item of items) {
    const itemName = item.name?.trim() || item.description || 'Item'
    const itemDescription = item.name?.trim() ? item.description || '' : ''
    ctx.font = '700 28px Arial, sans-serif'
    const nameHeight = wrapText(ctx, itemName, 220).length * 36
    ctx.font = '24px Arial, sans-serif'
    const descriptionHeight = itemDescription ? wrapText(ctx, itemDescription, 360).length * 32 : 0
    estimatedHeight += Math.max(62, nameHeight, descriptionHeight) + 24
  }
  estimatedHeight += Math.max(0, wrapText(ctx, doc.notes || '', 470).length - 1) * 34
  estimatedHeight += Math.max(0, wrapText(ctx, doc.payment_method || '', 470).length - 1) * 34
  const scale = Math.min(1, 13200 / estimatedHeight)
  const width = Math.round(WIDTH * scale)
  const height = Math.round(estimatedHeight * scale)
  canvas.width = width
  canvas.height = height
  ctx.scale(scale, scale)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, WIDTH, estimatedHeight)

  // Accent masthead adapts to the existing template family.
  const darkHeader = printStudio || printWorks || ['midnight', 'prism'].includes(template.layout)
  if (darkHeader) {
    ctx.fillStyle = printStudio ? '#111827' : printWorks ? '#0B1F3D' : template.layout === 'midnight' ? '#142A3A' : accent
    ctx.fillRect(0, 0, WIDTH, 285)
    ctx.fillStyle = printWorks ? '#4CC4E8' : accent
    ctx.fillRect(0, 275, WIDTH, 10)
    if (printWorks && printWorksMachine) {
      ctx.save()
      ctx.globalAlpha = 0.24
      ctx.drawImage(printWorksMachine, 590, 25, 520, 237)
      ctx.restore()
    }
    if (printStudio) {
      const bars = ['#00ADEF', '#EC008C', '#FFF200', '#FFFFFF']
      bars.forEach((color, index) => { ctx.fillStyle = color; ctx.fillRect(MARGIN + index * 82, 28, 72, 9) })
      ctx.fillStyle = '#67E8F9'
      ctx.font = '800 18px Arial, sans-serif'
      ctx.fillText('PRINT STUDIO  /  PRODUCTION DESK', MARGIN, 45)
    } else if (printWorks) {
      const bars = ['#4CC4E8', '#83A9D3', '#BBD0E7', '#FFFFFF']
      bars.forEach((color, index) => { ctx.fillStyle = color; ctx.fillRect(MARGIN + index * 62, 28, 52, 8) })
      ctx.fillStyle = '#D9E8FA'
      ctx.font = '800 18px Arial, sans-serif'
      ctx.fillText('PRINT PRODUCTION  /  LARGE FORMAT  /  FINISHING', MARGIN, 52)
    }
  } else {
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, WIDTH, 16)
  }

  const logo = doc.logo_url ? await loadLogo(doc.logo_url) : null
  let businessX = MARGIN
  if (logo) {
    const ratio = Math.min(150 / logo.width, 100 / logo.height)
    const logoW = logo.width * ratio
    const logoH = logo.height * ratio
    ctx.drawImage(logo, MARGIN, 56, logoW, logoH)
    businessX += logoW + 22
  } else {
    ctx.fillStyle = darkHeader ? 'rgba(255,255,255,.18)' : `${accent}18`
    roundRect(ctx, MARGIN, 58, 76, 76, 16)
    ctx.fill()
    ctx.fillStyle = darkHeader ? '#FFFFFF' : accent
    ctx.font = '900 28px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText((doc.from_name || 'CI').slice(0, 2).toUpperCase(), MARGIN + 38, 96)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    businessX += 98
  }

  const headerText = darkHeader ? '#FFFFFF' : '#172033'
  const headerMuted = darkHeader ? 'rgba(255,255,255,.72)' : '#64748B'
  ctx.fillStyle = headerText
  ctx.font = '700 32px Arial, sans-serif'
  ctx.fillText(doc.from_name || 'Your business', businessX, 82)
  ctx.fillStyle = headerMuted
  ctx.font = '22px Arial, sans-serif'
  let businessY = 120
  for (const line of [doc.from_address, doc.from_email, doc.from_phone].filter(Boolean)) {
    businessY += drawWrapped(ctx, line, businessX, businessY, 490, 28)
  }

  ctx.textAlign = 'right'
  ctx.fillStyle = darkHeader ? '#FFFFFF' : accent
  ctx.font = '900 54px Arial, sans-serif'
  ctx.fillText(doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE', WIDTH - MARGIN, 90)
  ctx.fillStyle = headerMuted
  ctx.font = '22px Arial, sans-serif'
  ctx.fillText(`NO. ${doc.doc_number}`, WIDTH - MARGIN, 135)
  ctx.fillText(`DATE ${doc.issue_date}`, WIDTH - MARGIN, 171)
  ctx.fillText(`DUE ${doc.due_date || 'On receipt'}`, WIDTH - MARGIN, 207)
  ctx.textAlign = 'left'

  let y = darkHeader ? 330 : Math.max(255, businessY + 48)
  const colGap = 28
  const colW = (WIDTH - MARGIN * 2 - colGap) / 2
  const infoH = 170
  ctx.fillStyle = printWorks ? '#EEF4FB' : '#F6F8FC'
  roundRect(ctx, MARGIN, y, colW, infoH, 16)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, MARGIN + colW + colGap, y, colW, infoH, 16)
  ctx.fill()
  if (template.id === 'housing') {
    ctx.save()
    ctx.globalAlpha = 0.12
    ctx.strokeStyle = accent
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(WIDTH - 270, y + 125)
    ctx.lineTo(WIDTH - 180, y + 55)
    ctx.lineTo(WIDTH - 90, y + 125)
    ctx.lineTo(WIDTH - 90, y + 155)
    ctx.lineTo(WIDTH - 270, y + 155)
    ctx.closePath()
    ctx.stroke()
    ctx.strokeRect(WIDTH - 205, y + 118, 48, 37)
    ctx.restore()
  }
  ctx.fillStyle = accent
  ctx.font = '800 19px Arial, sans-serif'
  ctx.fillText(doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO', MARGIN + 24, y + 37)
  ctx.fillText('DOCUMENT DETAILS', MARGIN + colW + colGap + 24, y + 37)
  ctx.fillStyle = '#172033'
  ctx.font = '700 27px Arial, sans-serif'
  ctx.fillText(doc.to_name || 'Client name', MARGIN + 24, y + 80)
  ctx.fillStyle = '#64748B'
  ctx.font = '20px Arial, sans-serif'
  let clientY = y + 112
  for (const line of [doc.to_email, doc.to_phone, doc.to_address].filter(Boolean)) {
    clientY += drawWrapped(ctx, line, MARGIN + 24, clientY, colW - 48, 25)
  }
  ctx.fillStyle = '#475569'
  ctx.font = '20px Arial, sans-serif'
  const metaX = MARGIN + colW + colGap + 24
  ctx.fillText(`Number: ${doc.doc_number}`, metaX, y + 80)
  ctx.fillText(`Issue date: ${doc.issue_date}`, metaX, y + 112)
  ctx.fillText(`Due date: ${doc.due_date || 'On receipt'}`, metaX, y + 144)
  y += infoH + 48

  if (printStudio && printReference) {
    const format = doc.print_format || 'portrait'
    const refSize = format === 'round'
      ? { width: 260, height: 260 }
      : format === 'oval'
        ? { width: 360, height: 220 }
        : format === 'portrait'
          ? { width: 240, height: 320 }
          : { width: 360, height: 225 }
    const panelHeight = refSize.height + 118
    ctx.fillStyle = '#F1F7F7'
    roundRect(ctx, MARGIN, y, WIDTH - MARGIN * 2, panelHeight, 18)
    ctx.fill()
    ctx.fillStyle = '#0E8A91'
    ctx.font = '900 20px Arial, sans-serif'
    ctx.fillText('ARTWORK REFERENCE', MARGIN + 26, y + 38)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#334155'
    ctx.font = '800 18px Arial, sans-serif'
    ctx.fillText(`FORMAT: ${format.toUpperCase()}`, WIDTH - MARGIN - 26, y + 38)
    ctx.textAlign = 'left'
    const refX = MARGIN + 30
    const refY = y + 64
    ctx.save()
    ctx.beginPath()
    if (format === 'round') ctx.arc(refX + refSize.width / 2, refY + refSize.height / 2, refSize.width / 2, 0, Math.PI * 2)
    else if (format === 'oval') ctx.ellipse(refX + refSize.width / 2, refY + refSize.height / 2, refSize.width / 2, refSize.height / 2, 0, 0, Math.PI * 2)
    else roundRect(ctx, refX, refY, refSize.width, refSize.height, 14)
    ctx.clip()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(refX, refY, refSize.width, refSize.height)
    const refScale = Math.min(refSize.width / printReference.width, refSize.height / printReference.height)
    const refDrawW = printReference.width * refScale
    const refDrawH = printReference.height * refScale
    ctx.drawImage(printReference, refX + (refSize.width - refDrawW) / 2, refY + (refSize.height - refDrawH) / 2, refDrawW, refDrawH)
    ctx.restore()
    ctx.fillStyle = '#172033'
    ctx.font = '800 25px Arial, sans-serif'
    ctx.fillText('Customer project reference', refX + refSize.width + 34, refY + 58)
    ctx.fillStyle = '#64748B'
    ctx.font = '22px Arial, sans-serif'
    drawWrapped(ctx, 'Artwork supplied for print production. Use this reference when preparing the job.', refX + refSize.width + 34, refY + 100, WIDTH - MARGIN - (refX + refSize.width + 60), 30)
    ctx.strokeStyle = '#CBD5E1'
    ctx.lineWidth = 2
    ctx.beginPath()
    if (format === 'round') ctx.arc(refX + refSize.width / 2, refY + refSize.height / 2, refSize.width / 2, 0, Math.PI * 2)
    else if (format === 'oval') ctx.ellipse(refX + refSize.width / 2, refY + refSize.height / 2, refSize.width / 2, refSize.height / 2, 0, 0, Math.PI * 2)
    else roundRect(ctx, refX, refY, refSize.width, refSize.height, 14)
    ctx.stroke()
    y += panelHeight + 38
  }

  const tableX = MARGIN
  const tableW = WIDTH - MARGIN * 2
  const itemNameW = 270
  const descW = 370
  const descriptionX = tableX + itemNameW + 24
  const qtyX = tableX + 700
  const priceX = tableX + 860
  const amountX = tableX + tableW - 24
  ctx.fillStyle = accent
  roundRect(ctx, tableX, y, tableW, 62, 10)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 19px Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('ITEM', tableX + 24, y + 39)
  ctx.fillText('DESCRIPTION', descriptionX, y + 39)
  ctx.textAlign = 'right'
  ctx.fillText('QTY', qtyX, y + 39)
  ctx.fillText('UNIT PRICE', priceX, y + 39)
  ctx.fillText('AMOUNT', amountX, y + 39)
  y += 62

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]
    ctx.fillStyle = index % 2 === 0 ? '#F7F9FC' : '#FFFFFF'
    ctx.fillRect(tableX, y, tableW, 86)
    const itemName = item.name?.trim() || item.description || '—'
    const itemDescription = item.name?.trim() ? item.description || '' : ''
    ctx.fillStyle = '#1E293B'
    ctx.font = '700 24px Arial, sans-serif'
    ctx.textAlign = 'left'
    const nameHeight = drawWrapped(ctx, itemName, tableX + 24, y + 35, itemNameW - 40, 30)
    ctx.fillStyle = '#64748B'
    ctx.font = '21px Arial, sans-serif'
    const descHeight = itemDescription ? drawWrapped(ctx, itemDescription, descriptionX, y + 35, descW, 28) : 0
    ctx.textAlign = 'right'
    ctx.fillText(String(item.quantity), qtyX, y + 39)
    ctx.fillText(formatCurrency(item.unitPrice, doc.currency), priceX, y + 39)
    ctx.font = '700 23px Arial, sans-serif'
    ctx.fillText(formatCurrency(item.quantity * item.unitPrice, doc.currency), amountX, y + 39)
    y += Math.max(86, nameHeight + 32, descHeight + 32)
    ctx.strokeStyle = '#E2E8F0'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(tableX, y); ctx.lineTo(tableX + tableW, y); ctx.stroke()
  }

  y += 42
  const summaryW = 460
  const summaryX = WIDTH - MARGIN - summaryW
  const summaryRows: Array<[string, number]> = [['Subtotal', calculateTotal(doc).subtotal]]
  const totals = calculateTotal(doc)
  if (totals.discount > 0) summaryRows.push(['Discount', -totals.discount])
  if (totals.tax > 0) summaryRows.push(['Tax', totals.tax])
  if ((doc.shipping || 0) > 0) summaryRows.push(['Shipping', doc.shipping || 0])
  if (doc.type === 'invoice' && amountPaid > 0) summaryRows.push(['Amount paid', amountPaid])

  const mockupTop = y
  if (printWorks && printReference) {
    const mockupX = MARGIN
    const mockupW = WIDTH - MARGIN * 2 - summaryW - 24
    const mockupH = 220
    ctx.fillStyle = '#EEF4FB'
    roundRect(ctx, mockupX, mockupTop, mockupW, mockupH, 18)
    ctx.fill()
    ctx.strokeStyle = '#CAD9EC'
    ctx.lineWidth = 2
    roundRect(ctx, mockupX, mockupTop, mockupW, mockupH, 18)
    ctx.stroke()
    ctx.fillStyle = '#173D6A'
    ctx.font = '900 19px Arial, sans-serif'
    ctx.fillText('PROJECT MOCKUP', mockupX + 22, mockupTop + 34)

    const format = doc.print_format || 'portrait'
    const refSize = format === 'round'
      ? { width: 142, height: 142 }
      : format === 'oval'
        ? { width: 190, height: 114 }
        : format === 'portrait'
          ? { width: 108, height: 144 }
          : { width: 190, height: 119 }
    const refX = mockupX + 22
    const refY = mockupTop + 54
    ctx.save()
    ctx.beginPath()
    if (format === 'round') ctx.arc(refX + refSize.width / 2, refY + refSize.height / 2, refSize.width / 2, 0, Math.PI * 2)
    else if (format === 'oval') ctx.ellipse(refX + refSize.width / 2, refY + refSize.height / 2, refSize.width / 2, refSize.height / 2, 0, 0, Math.PI * 2)
    else roundRect(ctx, refX, refY, refSize.width, refSize.height, 12)
    ctx.clip()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(refX, refY, refSize.width, refSize.height)
    const refScale = Math.min(refSize.width / printReference.width, refSize.height / printReference.height)
    const refDrawW = printReference.width * refScale
    const refDrawH = printReference.height * refScale
    ctx.drawImage(printReference, refX + (refSize.width - refDrawW) / 2, refY + (refSize.height - refDrawH) / 2, refDrawW, refDrawH)
    ctx.restore()
    ctx.fillStyle = '#1E2E55'
    ctx.font = '800 22px Arial, sans-serif'
    ctx.fillText('CUSTOMER', mockupX + 245, mockupTop + 105)
    ctx.fillText('REFERENCE', mockupX + 245, mockupTop + 136)
    ctx.fillStyle = '#64748B'
    ctx.font = '20px Arial, sans-serif'
    ctx.fillText(`FORMAT: ${format.toUpperCase()}`, mockupX + 245, mockupTop + 176)
  }

  summaryRows.forEach(([label, amount]) => {
    ctx.fillStyle = '#64748B'
    ctx.font = '22px Arial, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(label, summaryX, y)
    ctx.fillStyle = '#172033'
    ctx.font = '700 22px Arial, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(formatCurrency(amount, doc.currency), WIDTH - MARGIN, y)
    y += 42
  })
  ctx.fillStyle = printWorks ? '#0B1F3D' : darkHeader ? '#142A3A' : accent
  roundRect(ctx, summaryX, y, summaryW, 86, 12)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 21px Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(doc.type === 'invoice' ? 'BALANCE DUE' : doc.type === 'receipt' ? 'TOTAL PAID' : 'ESTIMATED TOTAL', summaryX + 22, y + 53)
  ctx.font = '900 26px Arial, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(formatCurrency(doc.type === 'invoice' ? balance : total, doc.currency), WIDTH - MARGIN - 22, y + 53)
  ctx.textAlign = 'left'
  y += 142
  if (printWorks && printReference) y = Math.max(y, mockupTop + 244)

  if (doc.type === 'invoice' && (doc.status === 'paid' || doc.status === 'partially_paid')) {
    const stampCenterY = y + (doc.status === 'paid' ? 75 : 46)
    drawStamp(ctx, doc.status, WIDTH / 2, stampCenterY)
    y += doc.status === 'paid' ? 180 : 125
  }

  const footerLines = [doc.payment_method ? `Payment details: ${doc.payment_method}` : '', doc.notes ? `Notes: ${doc.notes}` : ''].filter(Boolean)
  if (footerLines.length) {
    ctx.strokeStyle = '#E2E8F0'
    ctx.beginPath(); ctx.moveTo(MARGIN, y); ctx.lineTo(WIDTH - MARGIN, y); ctx.stroke()
    y += 38
    ctx.fillStyle = '#64748B'
    ctx.font = '20px Arial, sans-serif'
    for (const line of footerLines) {
      y += drawWrapped(ctx, line, MARGIN, y, WIDTH - MARGIN * 2, 28) + 14
    }
  }
  if (includeWatermark) {
    ctx.fillStyle = '#94A3B8'
    ctx.font = '18px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Created with ColeInvoice · coleinvoice.site', WIDTH / 2, estimatedHeight - 42)
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not create the invoice image. Please try again.')), 'image/png')
  })
  const safeName = doc.doc_number.replace(/[^a-z0-9-_]/gi, '_') || 'invoice'
  return new File([blob], `${safeName}.png`, { type: 'image/png' })
}

export async function deliverFile(file: File, action: 'share' | 'download'): Promise<'shared' | 'downloaded'> {
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean
    share?: (data: ShareData) => Promise<void>
    standalone?: boolean
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  let canShare = false
  if (typeof nav.share === 'function') {
    try { canShare = !nav.canShare || nav.canShare({ files: [file] }) } catch { canShare = false }
  }

  // iOS uses the system share sheet as its most reliable Save to Files / Save Image route.
  if (canShare && (action === 'share' || isIOS)) {
    await nav.share?.({ files: [file], title: file.name })
    return 'shared'
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.rel = 'noopener'
  if (isIOS) link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'downloaded'
}
