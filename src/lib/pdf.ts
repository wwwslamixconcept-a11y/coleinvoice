import { brandLogoPng } from './brand'
import { templateFor } from './templates'
import { jsPDF } from 'jspdf'
import type { DocumentData, PrintFormat } from './types'
import { calculateTotal } from './calculations'

type RGB = [number, number, number]
const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 15
const CONTENT_W = PAGE_W - MARGIN * 2
const RIGHT = PAGE_W - MARGIN

function rgb(hex: string): RGB {
  const value = hex.replace('#', '')
  return [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16)) as RGB
}

function formatDate(date: string): string {
  if (!date) return ''
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function documentTitle(doc: DocumentData): string {
  return doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE'
}

function invoiceFontScale(doc: DocumentData): number {
  const size = doc.customization?.fontSize
  return size === 'small' ? 0.9 : size === 'large' ? 1.12 : 1
}

async function loadImageDataUrl(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    if (!url.startsWith('data:')) image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth || image.width
        canvas.height = image.naturalHeight || image.height
        const context = canvas.getContext('2d')
        if (!context) return resolve(null)
        context.drawImage(image, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
}

async function loadPrintReferenceData(url: string, format: PrintFormat): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const dimensions = format === 'round'
          ? { width: 720, height: 720 }
          : format === 'oval'
            ? { width: 900, height: 540 }
            : format === 'portrait'
              ? { width: 600, height: 800 }
              : { width: 900, height: 560 }
        const canvas = document.createElement('canvas')
        canvas.width = dimensions.width
        canvas.height = dimensions.height
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Could not prepare the print reference image.')
        context.save()
        context.beginPath()
        if (format === 'round') {
          context.arc(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) / 2, 0, Math.PI * 2)
        } else if (format === 'oval') {
          context.ellipse(canvas.width / 2, canvas.height / 2, canvas.width / 2, canvas.height / 2, 0, 0, Math.PI * 2)
        } else {
          context.rect(0, 0, canvas.width, canvas.height)
        }
        context.clip()
        const ratio = Math.min(canvas.width / image.width, canvas.height / image.height)
        const drawWidth = image.width * ratio
        const drawHeight = image.height * ratio
        context.drawImage(image, (canvas.width - drawWidth) / 2, (canvas.height - drawHeight) / 2, drawWidth, drawHeight)
        context.restore()
        resolve(canvas.toDataURL('image/png'))
      } catch (error) {
        reject(error)
      }
    }
    image.onerror = () => reject(new Error('The print reference image could not be loaded. Please re-upload it and try again.'))
    image.src = url
  })
}

async function loadPrintWorksMachineData(): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 1200
        canvas.height = 560
        const context = canvas.getContext('2d')
        if (!context) return resolve(null)
        context.globalAlpha = 0.24
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = '/print-works-machine.svg'
  })
}


async function generateCorporateWriteInPDF(doc: DocumentData, needsWatermark: boolean, websiteUrl: string): Promise<jsPDF> {
  const signatureDataUrl = doc.customization?.showSignature !== false && doc.customization?.signatureUrl
    ? await loadImageDataUrl(doc.customization.signatureUrl)
    : null
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const navy: RGB = [16, 46, 103]
  const gold: RGB = [244, 182, 45]
  const ink: RGB = [23, 35, 61]
  const muted: RGB = [89, 101, 121]
  const line: RGB = [25, 55, 104]
  const left = 15
  const right = 195
  const pageTitle = documentTitle(doc)
  const setFill = (color: RGB) => pdf.setFillColor(color[0], color[1], color[2])
  const setText = (color: RGB) => pdf.setTextColor(color[0], color[1], color[2])
  const setLine = (color: RGB = line) => pdf.setDrawColor(color[0], color[1], color[2])
  const writeField = (label: string, x: number, y: number, width: number) => {
    setText(ink)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.5 * invoiceFontScale(doc))
    pdf.text(label, x, y)
    setLine()
    pdf.setLineWidth(0.25)
    const labelWidth = pdf.getTextWidth(label) + 2
    pdf.line(x + labelWidth, y + 0.6, x + width, y + 0.6)
  }
  const pill = (label: string, x: number, y: number, width: number) => {
    setFill(navy)
    pdf.roundedRect(x, y, width, 8.5, 1.2, 1.2, 'F')
    setText([255, 255, 255])
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(9 * invoiceFontScale(doc))
    pdf.text(label, x + 3, y + 5.8)
  }

  // Restrained navy-and-gold corner motif inspired by the supplied letterhead.
  setFill(navy)
  pdf.triangle(155, 0, 210, 0, 210, 48, 'F')
  setFill(gold)
  pdf.triangle(163, 0, 210, 0, 210, 7, 'F')

  // Business identity comes from the account's saved Bill From profile.
  if (doc.logo_url) {
    try { pdf.addImage(doc.logo_url, 'PNG', left, 13, 22, 22, undefined, 'FAST') } catch { /* Keep the company name visible if the logo cannot be embedded. */ }
  } else {
    setFill([239, 243, 250])
    pdf.circle(left + 11, 24, 10, 'F')
    setText(navy)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10 * invoiceFontScale(doc))
    pdf.text((doc.from_name || 'CI').trim().slice(0, 2).toUpperCase(), left + 11, 27, { align: 'center' })
  }
  setLine(navy)
  pdf.setLineWidth(1.1)
  pdf.line(43, 11, 43, 39)
  setText(navy)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(15 * invoiceFontScale(doc))
  const businessNameLines = pdf.splitTextToSize((doc.from_name || 'YOUR BUSINESS NAME').toUpperCase(), 96)
  pdf.text(businessNameLines.slice(0, 2), 50, 19)
  setText(ink)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8 * invoiceFontScale(doc))
  let businessY = 19 + Math.min(2, businessNameLines.length) * 6
  for (const detail of [doc.from_address, doc.from_phone, doc.from_email].filter(Boolean)) {
    const lines = pdf.splitTextToSize(detail as string, 96)
    pdf.text(lines.slice(0, 1), 50, businessY)
    businessY += 4.2
  }

  // Centred INVOICE title and rules.
  setFill(navy)
  pdf.setLineWidth(1.7)
  pdf.line(left, 52, 86, 52)
  pdf.line(124, 52, right, 52)
  pdf.roundedRect(85, 45, 40, 14, 2.5, 2.5, 'F')
  setText([255, 255, 255])
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(19 * invoiceFontScale(doc))
  pdf.text(pageTitle, 105, 54.5, { align: 'center' })

  // Bill From and handwritten Bill To blocks.
  pill('Bill From:', left, 66, 36)
  setText(navy)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10 * invoiceFontScale(doc))
  const billFromName = pdf.splitTextToSize((doc.from_name || 'Your business').toUpperCase(), 100)
  pdf.text(billFromName.slice(0, 2), left, 82)
  setText(ink)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8.5 * invoiceFontScale(doc))
  let fromY = 88
  for (const detail of [doc.from_address, doc.from_phone, doc.from_email].filter(Boolean)) {
    const lines = pdf.splitTextToSize(detail as string, 103)
    pdf.text(lines.slice(0, 2), left, fromY)
    fromY += Math.max(4.2, Math.min(2, lines.length) * 4.2)
  }

  pill('Bill To:', 128, 66, 35)
  setLine()
  pdf.setLineWidth(0.25)
  pdf.line(128, 82.6, 195, 82.6)
  writeField('Address:', 128, 91, 67)
  writeField('Number:', 128, 100, 67)
  writeField('Date:', 128, 109, 67)

  // Internal document number is retained in the app, but the printed number stays blank.
  if (doc.customization?.showDocumentDetails !== false) {
    setFill([233, 238, 247])
    pdf.roundedRect(left, 115, 180, 10, 1.5, 1.5, 'F')
    writeField('Invoice No:', left + 4, 121.5, 166)
  }

  // Large pale monogram watermark behind the blank writing rows.
  setText([237, 241, 247])
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(58 * invoiceFontScale(doc))
  pdf.text((doc.from_name || 'CI').trim().slice(0, 2).toUpperCase(), 105, 181, { align: 'center' })

  const tableX = left
  const tableY = 131
  const tableW = 180
  const headerH = 11
  const rowH = 14.2
  const columns = [15, 30, 111, 132, 163, 195]
  setFill(navy)
  pdf.rect(tableX, tableY, tableW, headerH, 'F')
  setText([255, 255, 255])
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(8 * invoiceFontScale(doc))
  pdf.text('S/N', 22.5, tableY + 7.1, { align: 'center' })
  pdf.text('Description', 70.5, tableY + 7.1, { align: 'center' })
  pdf.text('Qty', 121.5, tableY + 7.1, { align: 'center' })
  pdf.text('Unit Price', 147.5, tableY + 7.1, { align: 'center' })
  pdf.text('Amount', 179, tableY + 7.1, { align: 'center' })
  setLine(navy)
  pdf.setLineWidth(0.35)
  pdf.rect(tableX, tableY, tableW, headerH + rowH * 5, 'S')
  columns.slice(1, -1).forEach(x => pdf.line(x, tableY, x, tableY + headerH + rowH * 5))
  for (let index = 1; index <= 5; index += 1) {
    const y = tableY + headerH + rowH * index
    pdf.line(tableX, y, right, y)
  }

  // Empty amount summary: every value is deliberately left for handwriting.
  const summaryX = 111
  const summaryY = 213.5
  const labelW = 62
  const valueW = 22
  const rowHeight = 9.5
  const summaryRows = ['Subtotal', 'VAT (if applicable)', 'Total']
  summaryRows.forEach((label, index) => {
    const y = summaryY + index * rowHeight
    setFill(index === 2 ? gold : navy)
    pdf.rect(summaryX, y, labelW, rowHeight, 'F')
    setLine(navy)
    pdf.rect(summaryX, y, labelW + valueW, rowHeight, 'S')
    pdf.line(summaryX + labelW, y, summaryX + labelW, y + rowHeight)
    setText(index === 2 ? ink : [255, 255, 255])
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8 * invoiceFontScale(doc))
    pdf.text(label, summaryX + 3, y + 6.2)
  })

  if (doc.customization?.showNotes !== false) {
    pill('Terms & Conditions:', left, 247, 55)
    setText(ink)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.5 * invoiceFontScale(doc))
    pdf.text('1. This invoice is valid for the stated period only.', left + 1, 262)
    pdf.text('2. Payment is due on or before the agreed date.', left + 1, 268)
    pdf.text('3. Thank you for your business.', left + 1, 274)
  }

  if (doc.customization?.showSignature !== false) {
    setLine(navy)
    pdf.setLineWidth(0.35)
    pdf.line(19, 284, 91, 284)
    if (signatureDataUrl) {
      try { pdf.addImage(signatureDataUrl, 'PNG', 20, 273, 70, 10, undefined, 'FAST') } catch { /* Keep the signature line if the image cannot be embedded. */ }
    }
    setText(navy)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.5 * invoiceFontScale(doc))
    pdf.text('Authorised Signatory', 55, 289, { align: 'center' })
  }
  pdf.setFont('times', 'italic')
  pdf.setFontSize(11 * invoiceFontScale(doc))
  pdf.text('Thank you for your business.', right, 286, { align: 'right' })

  // Bottom navy sweep with a gold edge.
  setLine(gold)
  pdf.setLineWidth(1.7)
  pdf.line(0, 293, PAGE_W, 293)
  setFill(navy)
  pdf.rect(0, 294, 210, 3, 'F')
  setFill(gold)
  pdf.rect(0, 293, 210, 1, 'F')

  if (needsWatermark) {
    setText([160, 160, 160])
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(5.5 * invoiceFontScale(doc))
    pdf.text(`Created with ColeInvoice · ${websiteUrl}`, 105, 291.5, { align: 'center' })
  }
  return pdf
}

async function generateBlankInvoicePDF(doc: DocumentData, needsWatermark: boolean, websiteUrl: string): Promise<jsPDF> {
  const signatureDataUrl = doc.customization?.showSignature !== false && doc.customization?.signatureUrl
    ? await loadImageDataUrl(doc.customization.signatureUrl)
    : null
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const left = 15
  const right = 195
  const ink: RGB = [32, 32, 32]
  const muted: RGB = [85, 85, 85]
  const rule: RGB = [119, 119, 119]
  const setInk = (color: RGB) => pdf.setTextColor(color[0], color[1], color[2])
  const setRule = (color: RGB = rule) => pdf.setDrawColor(color[0], color[1], color[2])
  const writeLine = (label: string, x: number, y: number, width: number, labelWidth: number) => {
    setInk(muted)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    pdf.text(label, x, y)
    setRule()
    pdf.setLineWidth(0.22)
    pdf.line(x + labelWidth, y + 0.5, x + width, y + 0.5)
  }

  setInk(ink)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(23 * invoiceFontScale(doc))
  pdf.text(doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE', left, 25)

  if (doc.customization?.showDocumentDetails !== false) {
    pdf.setFontSize(7 * invoiceFontScale(doc))
    pdf.text('INVOICE NO.', 128, 16)
    pdf.text('DATE', 128, 24)
    pdf.text('DUE DATE', 128, 32)
    setRule()
    pdf.setLineWidth(0.22)
    pdf.line(151, 16.5, right, 16.5)
    pdf.line(140, 24.5, right, 24.5)
    pdf.line(146, 32.5, right, 32.5)
  }
  pdf.setLineWidth(0.55)
  pdf.line(left, 38, right, 38)

  const drawPartyBox = (x: number, heading: string) => {
    const y = 47
    const w = 87
    const h = 42
    setRule()
    pdf.setLineWidth(0.25)
    pdf.rect(x, y, w, h, 'S')
    setInk(ink)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8 * invoiceFontScale(doc))
    pdf.text(heading, x + 3, y + 6)
    pdf.setLineWidth(0.22)
    pdf.line(x + 3, y + 9, x + w - 3, y + 9)
    writeLine('Name', x + 3, y + 16, w - 6, 15)
    writeLine('Address', x + 3, y + 23, w - 6, 18)
    writeLine('Phone', x + 3, y + 30, w - 6, 15)
    writeLine('Email', x + 3, y + 37, w - 6, 14)
  }
  drawPartyBox(15, 'BILL FROM')
  drawPartyBox(108, 'BILL TO')

  const tableX = 15
  const tableY = 100
  const columns = [15, 105, 127, 161, 195]
  const headerH = 10
  const rowH = 11
  setInk(ink)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(7 * invoiceFontScale(doc))
  setRule(ink)
  pdf.setLineWidth(0.5)
  pdf.line(tableX, tableY, 195, tableY)
  pdf.line(tableX, tableY + headerH, 195, tableY + headerH)
  pdf.text('ITEM / DESCRIPTION', columns[0] + 2, tableY + 6.8)
  pdf.text('QTY', (columns[1] + columns[2]) / 2, tableY + 6.8, { align: 'center' })
  pdf.text('UNIT PRICE', (columns[2] + columns[3]) / 2, tableY + 6.8, { align: 'center' })
  pdf.text('AMOUNT', (columns[3] + columns[4]) / 2, tableY + 6.8, { align: 'center' })
  setRule()
  pdf.setLineWidth(0.2)
  for (let i = 1; i <= 7; i += 1) {
    const y = tableY + headerH + i * rowH
    pdf.line(tableX, y, 195, y)
  }
  columns.slice(1, -1).forEach(x => pdf.line(x, tableY, x, tableY + headerH + 7 * rowH))
  pdf.setLineWidth(0.25)
  pdf.line(tableX, tableY, tableX, tableY + headerH + 7 * rowH)
  pdf.line(195, tableY, 195, tableY + headerH + 7 * rowH)

  const lowerY = 198
  if (doc.customization?.showPaymentMethod !== false) {
    setInk(ink)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8 * invoiceFontScale(doc))
    pdf.text('PAYMENT DETAILS', 15, lowerY + 5)
    writeLine('Bank', 15, lowerY + 14, 78, 13)
    writeLine('Account Name', 15, lowerY + 23, 78, 25)
    writeLine('Account No.', 15, lowerY + 32, 78, 24)
  }

  const summaryX = 112
  const summaryW = 83
  ;['Subtotal', 'Discount', 'Tax', 'Shipping'].forEach((label, index) => {
    writeLine(label, summaryX, lowerY + 6 + index * 8, summaryW, 25)
  })
  setRule(ink)
  pdf.setLineWidth(0.45)
  pdf.line(summaryX, lowerY + 39, summaryX + summaryW, lowerY + 39)
  writeLine('TOTAL', summaryX, lowerY + 47, summaryW, 18)

  if (doc.customization?.showNotes !== false) {
    setInk(ink)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8 * invoiceFontScale(doc))
    pdf.text('NOTES', 15, 255)
    setRule()
    pdf.setLineWidth(0.2)
    pdf.line(15, 260, 195, 260)
    pdf.line(15, 267, 195, 267)
  }
  if (doc.customization?.showSignature !== false) {
    setRule(ink)
    pdf.setLineWidth(0.3)
    pdf.line(111, 282, 195, 282)
    if (signatureDataUrl) {
      try { pdf.addImage(signatureDataUrl, 'PNG', 112, 269, 80, 12, undefined, 'FAST') } catch { /* Keep the signature line if the image cannot be embedded. */ }
    }
    setInk(muted)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(6.5 * invoiceFontScale(doc))
    pdf.text('AUTHORIZED SIGNATURE', 111, 287)
  }
  setRule(ink)
  pdf.setLineWidth(0.3)
  pdf.line(15, 282, 83, 282)
  setInk(muted)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(6.5 * invoiceFontScale(doc))
  pdf.text('DATE', 15, 287)

  if (needsWatermark) {
    setInk([160, 160, 160])
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(5.5 * invoiceFontScale(doc))
    pdf.text('Created with ColeInvoice', 105, 292, { align: 'center' })
    pdf.textWithLink(websiteUrl, 105, 295, { url: websiteUrl, align: 'center' })
  }
  return pdf
}

export async function generatePDF(doc: DocumentData, needsWatermark: boolean, websiteUrl: string): Promise<jsPDF> {
  const template = templateFor(doc.template_id)
  if (template.id === 'corporate-write-in') return await generateCorporateWriteInPDF(doc, needsWatermark, websiteUrl)
  if (template.id === 'blank') return await generateBlankInvoicePDF(doc, needsWatermark, websiteUrl)
  const signatureDataUrl = doc.customization?.showSignature !== false && doc.customization?.signatureUrl ? await loadImageDataUrl(doc.customization.signatureUrl) : null
  const printWorksMachineDataUrl = template.id === 'print-works' ? await loadPrintWorksMachineData() : null
  const printReferenceDataUrl = ['print-studio', 'print-works'].includes(template.id) && doc.print_reference_image_url
    ? await loadPrintReferenceData(doc.print_reference_image_url, doc.print_format || 'portrait')
    : null
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const layout = template.layout
  const accent = rgb(template.color)
  const navy: RGB = [23,  52, 73]
  const ink: RGB = [25, 35, 52]
  const muted: RGB = [100, 116, 139]
  const pale: RGB = [243, 246, 250]
  const money = (amount: number) => `${doc.currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const { subtotal, discount, tax, total } = calculateTotal(doc)
  let y = MARGIN

  const setFill = (color: RGB) => pdf.setFillColor(color[0], color[1], color[2])
  const setText = (color: RGB) => pdf.setTextColor(color[0], color[1], color[2])
  const setDraw = (color: RGB) => pdf.setDrawColor(color[0], color[1], color[2])

  function drawBusiness(x: number, top: number, width: number, inverse = false): number {
    const textColor: RGB = inverse ? [255, 255, 255] : ink
    const detailColor: RGB = inverse ? [225, 233, 241] : muted
    let textX = x
    if (doc.logo_url) {
      try {
        pdf.addImage(doc.logo_url, 'PNG', x, top, 22, 18, undefined, 'FAST')
        textX = x + 27
      } catch {
        // Ignore unsupported or malformed logo data and keep the text identity.
      }
    } else {
      setFill(inverse ? [255, 255, 255] : accent)
      pdf.roundedRect(x, top, 17, 17, 2, 2, 'F')
      setText(inverse ? accent : [255, 255, 255])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(8 * invoiceFontScale(doc))
      pdf.text((doc.from_name || 'CI').slice(0, 2).toUpperCase(), x + 8.5, top + 10.5, { align: 'center' })
      textX = x + 22
    }

    setText(textColor)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10 * invoiceFontScale(doc))
    pdf.text(doc.from_name || 'Your business', textX, top + 5, { maxWidth: Math.max(20, width - (textX - x)) })

    setText(detailColor)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.2 * invoiceFontScale(doc))
    let detailY = top + 10
    ;[doc.from_address, doc.from_email, doc.from_phone].filter(Boolean).forEach((line) => {
      const lines = pdf.splitTextToSize(line as string, Math.max(20, width - (textX - x)))
      pdf.text(lines, textX, detailY)
      detailY += Math.max(3.8, lines.length * 3.5)
    })
    return Math.max(top + 18, detailY)
  }

  function drawMeta(x: number, top: number, inverse = false, width = 55): number {
    if (doc.customization?.showDocumentDetails === false) return top
    const color: RGB = inverse ? [240, 245, 250] : muted
    setText(color)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.5 * invoiceFontScale(doc))
    const rows = [
      ['NUMBER', doc.doc_number],
      ['DATE', formatDate(doc.issue_date)],
      ['DUE DATE', doc.due_date ? formatDate(doc.due_date) : 'On receipt'],
    ]
    let currentY = top + 4
    rows.forEach(([label, value]) => {
      pdf.setFont('helvetica', 'bold')
      pdf.text(label, x, currentY)
      pdf.setFont('helvetica', 'normal')
      pdf.text(String(value || '—'), x + width, currentY, { align: 'right', maxWidth: width })
      currentY += 5.5
    })
    return currentY
  }

  function drawHeader(): number {
    const title = documentTitle(doc)
    if (template.id === 'print-studio') {
      setFill([17, 24, 39])
      pdf.rect(0, 0, PAGE_W, 62, 'F')
      const stripColors: RGB[] = [[0, 173, 239], [236, 0, 140], [255, 242, 0], [255, 255, 255]]
      stripColors.forEach((color, index) => { setFill(color); pdf.rect(MARGIN + index * 12, 9, 12, 2.2, 'F') })
      setText([103, 232, 249])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(6.5 * invoiceFontScale(doc))
      pdf.text('PRINT STUDIO  /  PRODUCTION DESK', MARGIN, 17)
      const businessBottom = drawBusiness(MARGIN, 23, 92, true)
      setText([255, 255, 255])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(22 * invoiceFontScale(doc))
      pdf.text(title, RIGHT, 29, { align: 'right' })
      drawMeta(RIGHT - 54, 35, true, 54)
      return Math.max(68, businessBottom + 8)
    }
    if (template.id === 'print-works') {
      setFill([11, 31, 61])
      pdf.rect(0, 0, PAGE_W, 66, 'F')
      const colourBars: RGB[] = [[76, 196, 232], [131, 169, 211], [187, 208, 231], [255, 255, 255]]
      colourBars.forEach((color, index) => {
        setFill(color)
        pdf.rect(index * (PAGE_W / 4), 0, PAGE_W / 4, 2.8, 'F')
      })
      if (printWorksMachineDataUrl) {
        try {
          pdf.addImage(printWorksMachineDataUrl, 'PNG', 100, 8, 100, 46, undefined, 'FAST')
        } catch {
          // Keep the invoice readable if a browser cannot rasterize the decorative machine overlay.
        }
      }

      setText([217, 232, 250])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(6.5 * invoiceFontScale(doc))
      pdf.text('PRINT PRODUCTION  /  LARGE FORMAT  /  FINISHING', MARGIN, 17)
      const businessBottom = drawBusiness(MARGIN, 23, 92, true)
      setText([255, 255, 255])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(22 * invoiceFontScale(doc))
      pdf.text(title, RIGHT, 29, { align: 'right' })
      drawMeta(RIGHT - 54, 35, true, 54)
      setFill([76, 196, 232])
      pdf.rect(0, 63, PAGE_W, 3, 'F')
      return Math.max(71, businessBottom + 8)
    }
    switch (layout) {
      case 'ocean': {
        setText(accent)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(25 * invoiceFontScale(doc))
        pdf.text(title, MARGIN, 27)
        setText(muted)
        pdf.setFontSize(8 * invoiceFontScale(doc))
        pdf.text(`#${doc.doc_number}`, MARGIN, 34)
        const businessBottom = drawBusiness(112, 15, 83)
        setFill(accent)
        pdf.rect(MARGIN, 44, CONTENT_W, 3, 'F')
        return Math.max(58, businessBottom + 9)
      }
      case 'modern': {
        setFill([245, 249, 247])
        pdf.roundedRect(MARGIN, 13, CONTENT_W, 42, 3, 3, 'F')
        setFill(accent)
        pdf.rect(MARGIN, 13, 4, 42, 'F')
        const businessBottom = drawBusiness(MARGIN + 9, 19, 92)
        setText(accent)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(22 * invoiceFontScale(doc))
        pdf.text(title, RIGHT, 29, { align: 'right' })
        drawMeta(RIGHT - 55, 33, false, 55)
        return Math.max(64, businessBottom + 8)
      }
      case 'aurora': {
        setFill(accent)
        pdf.rect(0, 0, 6, PAGE_H, 'F')
        setDraw(accent)
        pdf.setLineWidth(4)
        pdf.line(145, 0, 195, 34)
        const businessBottom = drawBusiness(MARGIN + 3, 17, 95)
        setText(accent)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(24 * invoiceFontScale(doc))
        pdf.text(title, RIGHT, 26, { align: 'right' })
        drawMeta(RIGHT - 58, 32, false, 58)
        setFill(accent)
        pdf.roundedRect(MARGIN + 3, 48, CONTENT_W - 3, 2, 1, 1, 'F')
        return Math.max(65, businessBottom + 12)
      }
      case 'prism': {
        setFill(accent)
        pdf.rect(0, 0, PAGE_W, 63, 'F')
        setDraw([255, 255, 255])
        pdf.setLineWidth(13)
        pdf.line(132, -8, 194, 65)
        pdf.setDrawColor(255, 255, 255)
        pdf.setLineWidth(1)
        pdf.line(151, 0, 205, 61)
        setText([255, 255, 255])
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(25 * invoiceFontScale(doc))
        pdf.text(title, MARGIN, 23)
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(8 * invoiceFontScale(doc))
        pdf.text(`#${doc.doc_number}`, MARGIN, 30)
        drawBusiness(MARGIN, 37, 105, true)
        drawMeta(RIGHT - 57, 17, true, 57)
        return 74
      }
      case 'midnight': {
        setFill(navy)
        pdf.rect(0, 0, PAGE_W, 70, 'F')
        setFill(accent)
        pdf.rect(0, 67, PAGE_W, 3, 'F')
        setDraw([72, 102, 124])
        pdf.setLineWidth(20)
        pdf.line(147, -7, 210, 68)
        setText([220, 230, 239])
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(7 * invoiceFontScale(doc))
        pdf.text('COLEINVOICE  /  PROFESSIONAL', MARGIN, 15)
        setText([255, 255, 255])
        pdf.setFontSize(25 * invoiceFontScale(doc))
        pdf.text(title, MARGIN, 29)
        drawBusiness(MARGIN, 37, 105, true)
        drawMeta(RIGHT - 57, 18, true, 57)
        return 81
      }
      case 'blueprint': {
        setDraw([230, 235, 244])
        pdf.setLineWidth(0.25)
        for (let gx = 10; gx < PAGE_W; gx += 12) pdf.line(gx, 0, gx, 59)
        for (let gy = 5; gy < 60; gy += 12) pdf.line(0, gy, PAGE_W, gy)
        setText(accent)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(7 * invoiceFontScale(doc))
        pdf.text(`DOCUMENT / ${doc.type.toUpperCase()}`, MARGIN, 16)
        setText(ink)
        pdf.setFontSize(24 * invoiceFontScale(doc))
        pdf.text(title, MARGIN, 29)
        setText(muted)
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(8 * invoiceFontScale(doc))
        pdf.text(`Reference ${doc.doc_number}`, MARGIN, 36)
        const businessBottom = drawBusiness(112, 15, 83)
        setDraw(accent)
        pdf.setLineWidth(1.2)
        pdf.line(MARGIN, 48, RIGHT, 48)
        return Math.max(63, businessBottom + 8)
      }
      case 'corporate': {
        setFill(accent)
        pdf.rect(MARGIN, 12, CONTENT_W, 2.5, 'F')
        const businessBottom = drawBusiness(MARGIN, 20, 102)
        setText(accent)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(24 * invoiceFontScale(doc))
        pdf.text(title, RIGHT, 29, { align: 'right' })
        setText(muted)
        pdf.setFontSize(8 * invoiceFontScale(doc))
        pdf.text(`#${doc.doc_number}`, RIGHT, 36, { align: 'right' })
        drawMeta(RIGHT - 57, 40, false, 57)
        return Math.max(69, businessBottom + 10)
      }
      default: {
        const businessBottom = drawBusiness(MARGIN, 16, 95)
        setText(accent)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(24 * invoiceFontScale(doc))
        pdf.text(title, RIGHT, 25, { align: 'right' })
        drawMeta(RIGHT - 58, 31, false, 58)
        return Math.max(61, businessBottom + 10)
      }
    }
  }

  function drawInfoBlocks(top: number): number {
    const leftX = MARGIN
    const rightX = MARGIN + 96
    const colW = 84
    const soft = ['modern', 'midnight', 'corporate'].includes(layout)
    const blockHeight = 31
    if (soft) {
      setFill(layout === 'midnight' ? [242, 245, 248] : pale)
      pdf.roundedRect(leftX, top, colW, blockHeight, 2, 2, 'F')
      pdf.roundedRect(rightX, top, colW, blockHeight, 2, 2, 'F')
    } else {
      setDraw([222, 228, 237])
      pdf.setLineWidth(0.25)
      pdf.line(leftX, top, RIGHT, top)
      pdf.line(leftX, top + blockHeight, RIGHT, top + blockHeight)
    }

    const billLabel = ['print-studio', 'print-works'].includes(template.id) ? 'PRINT JOB FOR' : doc.type === 'receipt' ? 'RECEIVED FROM' : doc.type === 'estimate' ? 'ESTIMATE FOR' : 'BILL TO'
    setText(accent)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    pdf.text(billLabel, leftX + 3, top + 7)
    if (doc.customization?.showDocumentDetails !== false) pdf.text('DOCUMENT DETAILS', rightX + 3, top + 7)

    setText(ink)
    pdf.setFontSize(9 * invoiceFontScale(doc))
    pdf.text(doc.to_name || 'Client name', leftX + 3, top + 14, { maxWidth: colW - 6 })
    setText(muted)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    const clientLines = [doc.to_email, doc.to_phone, doc.to_address].filter(Boolean)
    let clientY = top + 19
    clientLines.forEach((line) => {
      const lines = pdf.splitTextToSize(line as string, colW - 6)
      pdf.text(lines.slice(0, 2), leftX + 3, clientY)
      clientY += Math.max(3.6, Math.min(2, lines.length) * 3.4)
    })

    if (doc.customization?.showDocumentDetails !== false) {
      const metaRows = [
        ['Number', doc.doc_number],
        ['Date', formatDate(doc.issue_date)],
        ['Due', doc.due_date ? formatDate(doc.due_date) : 'On receipt'],
      ]
      let metaY = top + 14
      metaRows.forEach(([label, value]) => {
        setText(muted)
        pdf.text(label, rightX + 3, metaY)
        setText(ink)
        pdf.setFont('helvetica', 'bold')
        pdf.text(String(value || '—'), RIGHT - 3, metaY, { align: 'right', maxWidth: colW - 10 })
        pdf.setFont('helvetica', 'normal')
        metaY += 5
      })
    }
    return top + blockHeight + 8
  }

  function drawPrintReference(top: number): number {
    if (!printReferenceDataUrl) return top
    const format = doc.print_format || 'portrait'
    const dimensions = format === 'round'
      ? { width: 34, height: 34 }
      : format === 'oval'
        ? { width: 52, height: 31 }
        : format === 'portrait'
          ? { width: 34, height: 45 }
          : { width: 52, height: 32 }
    const panelHeight = dimensions.height + 19
    if (top + panelHeight > PAGE_H - 28) { pdf.addPage(); top = MARGIN }
    setFill([246, 249, 251])
    pdf.roundedRect(MARGIN, top, CONTENT_W, panelHeight, 2, 2, 'F')
    setText(accent)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    pdf.text('ARTWORK REFERENCE', MARGIN + 4, top + 6)
    setText(muted)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(6.5 * invoiceFontScale(doc))
    pdf.text(`FORMAT: ${format.toUpperCase()}`, RIGHT - 4, top + 6, { align: 'right' })
    const imageX = MARGIN + 4
    const imageY = top + 10
    pdf.addImage(printReferenceDataUrl, 'PNG', imageX, imageY, dimensions.width, dimensions.height, undefined, 'FAST')
    setText(ink)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8 * invoiceFontScale(doc))
    pdf.text('Customer project reference', imageX + dimensions.width + 8, imageY + 8)
    setText(muted)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    pdf.text(pdf.splitTextToSize('Artwork supplied for print production. Use this reference when preparing the job.', CONTENT_W - dimensions.width - 24), imageX + dimensions.width + 8, imageY + 14)
    return top + panelHeight + 7
  }

  const tableX = MARGIN
  const tableW = CONTENT_W
  const itemNameW = 48
  const descW = 36
  const qtyW = 18
  const priceW = 35
  const amountW = tableW - itemNameW - descW - qtyW - priceW
  const descriptionX = tableX + itemNameW + 3
  const qtyRight = tableX + itemNameW + descW + qtyW - 3
  const priceRight = tableX + itemNameW + descW + qtyW + priceW - 3
  const amountRight = tableX + tableW - 3

  function drawTableHeader(top: number): number {
    const darkHeader = layout === 'prism' || layout === 'midnight'
    const minimalHeader = layout === 'blueprint'
    const fill: RGB = darkHeader ? [17, 24, 39] : minimalHeader ? [238, 242, 248] : accent
    setFill(fill)
    pdf.rect(tableX, top, tableW, 9, 'F')
    setText(minimalHeader ? ink : [255, 255, 255])
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.2 * invoiceFontScale(doc))
    pdf.text('ITEM', tableX + 3, top + 5.8)
    pdf.text('DESCRIPTION', descriptionX, top + 5.8)
    pdf.text('QTY', qtyRight, top + 5.8, { align: 'right' })
    pdf.text('UNIT PRICE', priceRight, top + 5.8, { align: 'right' })
    pdf.text('AMOUNT', amountRight, top + 5.8, { align: 'right' })
    return top + 9
  }

  function continuationPage(): number {
    pdf.addPage()
    setText(accent)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8 * invoiceFontScale(doc))
    pdf.text(`${documentTitle(doc)}  /  CONTINUED`, MARGIN, 14)
    setDraw([220, 226, 235])
    pdf.line(MARGIN, 18, RIGHT, 18)
    return drawTableHeader(24)
  }

  function drawItems(top: number): number {
    let currentY = drawTableHeader(top)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.6 * invoiceFontScale(doc))
    doc.items.forEach((item, index) => {
      const itemName = item.name?.trim() || item.description || '—'
      const itemDescription = item.name?.trim() ? item.description || '' : ''
      const nameLines = pdf.splitTextToSize(itemName, itemNameW - 7)
      const descriptionLines = itemDescription ? pdf.splitTextToSize(itemDescription, descW - 7) : []
      const rowHeight = Math.max(9, nameLines.length * 4.2 + 3, descriptionLines.length * 3.8 + 3)
      if (currentY + rowHeight > PAGE_H - 43) {
        currentY = continuationPage()
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(7.6 * invoiceFontScale(doc))
      }
      if (['modern', 'ocean', 'aurora', 'corporate'].includes(layout) && index % 2 === 0) {
        setFill([247, 249, 252])
        pdf.rect(tableX, currentY, tableW, rowHeight, 'F')
      }
      setText(ink)
      pdf.setFont('helvetica', 'bold')
      pdf.text(nameLines, tableX + 3, currentY + 5)
      if (descriptionLines.length) {
        pdf.setTextColor(100, 116, 139)
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(6.6 * invoiceFontScale(doc))
        pdf.text(descriptionLines, descriptionX, currentY + 5)
      }
      pdf.setTextColor(ink[0], ink[1], ink[2])
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7.6 * invoiceFontScale(doc))
      pdf.text(String(item.quantity), qtyRight, currentY + 5, { align: 'right' })
      pdf.text(money(item.unitPrice), priceRight, currentY + 5, { align: 'right' })
      pdf.setFont('helvetica', 'bold')
      pdf.text(money(item.quantity * item.unitPrice), amountRight, currentY + 5, { align: 'right' })
      pdf.setFont('helvetica', 'normal')
      setDraw([225, 230, 237])
      pdf.setLineWidth(0.2)
      pdf.line(tableX, currentY + rowHeight, RIGHT, currentY + rowHeight)
      currentY += rowHeight
    })
    return currentY + 7
  }

  function drawTotals(top: number): number {
    const rows: [string, number][] = [['Subtotal', subtotal]]
    if (discount > 0) rows.push([doc.discount_type === 'percentage' ? `Discount (${doc.discount_value}%)` : 'Discount', -discount])
    if (tax > 0) rows.push([`Tax (${doc.tax_rate}%)`, tax])
    if ((doc.shipping ?? 0) > 0) rows.push(['Shipping', doc.shipping ?? 0])
    const amountPaid = doc.type === 'invoice' ? Math.max(0, Number(doc.amount_paid ?? (doc.status === 'paid' ? total : 0))) : 0
    if (doc.type === 'invoice' && amountPaid > 0) rows.push(['Amount paid', amountPaid])
    else if (doc.type !== 'invoice' && doc.status === 'paid') rows.push(['Paid', total])
    const panelHeight = (rows.length + 1) * 6 + 8
    const hasPrintWorksMockup = template.id === 'print-works' && Boolean(printReferenceDataUrl)
    const mockupHeight = 42
    if (top + Math.max(panelHeight, hasPrintWorksMockup ? mockupHeight : 0) > PAGE_H - 35) {
      pdf.addPage()
      top = MARGIN
    }

    if (hasPrintWorksMockup && printReferenceDataUrl) {
      const mockupX = MARGIN
      const mockupW = 92
      setFill([238, 244, 251])
      pdf.roundedRect(mockupX, top, mockupW, mockupHeight, 2, 2, 'F')
      setDraw([202, 217, 236])
      pdf.roundedRect(mockupX, top, mockupW, mockupHeight, 2, 2, 'S')
      setText([23, 61, 106])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(6 * invoiceFontScale(doc))
      pdf.text('PROJECT MOCKUP', mockupX + 4, top + 6)
      const format = doc.print_format || 'portrait'
      const dimensions = format === 'round'
        ? { width: 23, height: 23 }
        : format === 'oval'
          ? { width: 31, height: 18 }
          : format === 'portrait'
            ? { width: 18, height: 24 }
            : { width: 31, height: 19 }
      pdf.addImage(printReferenceDataUrl, 'PNG', mockupX + 4, top + 11, dimensions.width, dimensions.height, undefined, 'FAST')
      setText(ink)
      pdf.setFontSize(6.2 * invoiceFontScale(doc))
      pdf.text('CUSTOMER', mockupX + 42, top + 22)
      pdf.text('REFERENCE', mockupX + 42, top + 27)
      setText(muted)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(5.6 * invoiceFontScale(doc))
      pdf.text(format.toUpperCase(), mockupX + 42, top + 33)
    }

    const panelX = RIGHT - 78
    const panelW = 78
    if (layout === 'midnight' || layout === 'prism') {
      setFill(layout === 'midnight' ? navy : [245, 246, 248])
      pdf.roundedRect(panelX, top, panelW, panelHeight, 2, 2, 'F')
    } else if (layout === 'blueprint') {
      setDraw(accent)
      pdf.roundedRect(panelX, top, panelW, panelHeight, 2, 2, 'S')
    } else if (layout === 'aurora') {
      setDraw(accent)
      pdf.setLineWidth(1)
      pdf.line(panelX, top, panelX, top + panelHeight)
    }
    let currentY = top + 7
    rows.forEach(([label, value]) => {
      setText(muted)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7.2 * invoiceFontScale(doc))
      pdf.text(label, panelX + 4, currentY)
      setText(ink)
      pdf.text(money(value), panelX + panelW - 4, currentY, { align: 'right' })
      currentY += 6
    })
    const balance = doc.type === 'invoice' ? Math.max(0, total - amountPaid) : total
    const totalFill: RGB = template.id === 'print-works' ? [11, 31, 61] : layout === 'midnight' ? accent : layout === 'prism' ? [17, 24, 39] : accent
    setFill(totalFill)
    pdf.roundedRect(panelX + 2, currentY - 1, panelW - 4, 9, 1.5, 1.5, 'F')
    setText([255, 255, 255])
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.2 * invoiceFontScale(doc))
    const totalLabel = doc.type === 'invoice' || doc.status === 'paid' ? 'BALANCE DUE' : doc.type === 'estimate' ? 'ESTIMATED TOTAL' : 'TOTAL PAID'
    pdf.text(totalLabel, panelX + 5, currentY + 4.8)
    pdf.text(money(balance), panelX + panelW - 5, currentY + 4.8, { align: 'right' })
    return Math.max(currentY + 13, hasPrintWorksMockup ? top + mockupHeight + 2 : 0)
  }

  function drawSignature(top: number): number {
    if (doc.customization?.showSignature === false) return top
    if (!['aurora', 'midnight', 'corporate'].includes(layout) && !signatureDataUrl) return top
    const panelHeight = 23
    if (top + panelHeight > PAGE_H - 27) {
      pdf.addPage()
      top = MARGIN
    }
    if (layout === 'aurora') {
      setFill([250, 247, 239])
      pdf.roundedRect(MARGIN, top, CONTENT_W, panelHeight, 2, 2, 'F')
      setDraw([220, 205, 169])
      pdf.roundedRect(MARGIN, top, CONTENT_W, panelHeight, 2, 2, 'S')
    } else if (layout === 'midnight') {
      setFill([246, 248, 251])
      pdf.roundedRect(MARGIN, top, CONTENT_W, panelHeight, 2, 2, 'F')
      setDraw([226, 232, 240])
      pdf.roundedRect(MARGIN, top, CONTENT_W, panelHeight, 2, 2, 'S')
    } else {
      setDraw(accent)
      pdf.setLineWidth(0.8)
      pdf.line(MARGIN, top, RIGHT, top)
    }
    setDraw([148, 163, 184])
    pdf.setLineWidth(0.35)
    pdf.line(MARGIN + 4, top + 13, MARGIN + 62, top + 13)
    if (signatureDataUrl) { try { pdf.addImage(signatureDataUrl, 'PNG', MARGIN + 4, top + 1, 58, 11, undefined, 'FAST') } catch { /* Signature remains optional if image embedding fails. */ } }
    setText(accent)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(6.5 * invoiceFontScale(doc))
    pdf.text('AUTHORIZED SIGNATURE', MARGIN + 4, top + 18)
    setText(muted)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    pdf.text('Thank you for your business.', RIGHT - 4, top + 18, { align: 'right' })
    return top + panelHeight + 2
  }

  function drawFooter(top: number): number {
    const hasPayment = doc.customization?.showPaymentMethod !== false && Boolean(doc.payment_method)
    const hasNotes = doc.customization?.showNotes !== false && Boolean(doc.notes)
    if (!hasPayment && !hasNotes) return top
    const leftWidth = 85
    const rightWidth = 85
    const leftLines = hasPayment ? pdf.splitTextToSize(doc.payment_method || '', leftWidth) : []
    const rightLines = hasNotes ? pdf.splitTextToSize(doc.notes || '', rightWidth) : []
    const maxLines = Math.max(leftLines.length, rightLines.length)
    const height = 11 + maxLines * 4
    if (top + height > PAGE_H - 25) {
      pdf.addPage()
      top = MARGIN
    }
    setDraw([224, 229, 237])
    pdf.line(MARGIN, top, RIGHT, top)
    setText(accent)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    if (hasPayment) pdf.text('PAYMENT DETAILS', MARGIN, top + 6)
    if (hasNotes) pdf.text('TERMS / NOTES', MARGIN + 96, top + 6)
    setText(muted)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7 * invoiceFontScale(doc))
    if (hasPayment) pdf.text(leftLines, MARGIN, top + 11)
    if (hasNotes) pdf.text(rightLines, MARGIN + 96, top + 11)
    return top + height
  }

  // Layout-specific masthead and information grid.
  y = drawHeader()
  y = drawInfoBlocks(y)
  if (template.id === 'print-studio') y = drawPrintReference(y)
  y = drawItems(y)
  y = drawTotals(y + 1)

  if (doc.customization?.showPaidStamp !== false && doc.type === 'invoice' && (doc.status === 'paid' || doc.status === 'partially_paid')) {
    if (y + 42 > PAGE_H - 18) { pdf.addPage(); y = MARGIN }
    const stampColor: RGB = [180, 35, 24]
    setDraw(stampColor)
    setFill(stampColor)
    setText(stampColor)
    pdf.setLineWidth(0.8)
    if (doc.status === 'paid') {
      const cx = PAGE_W / 2
      const cy = y + 17
      pdf.circle(cx, cy, 15, 'S')
      pdf.setLineWidth(0.45)
      pdf.circle(cx, cy, 12.7, 'S')
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(10.5 * invoiceFontScale(doc))
      pdf.text('PAID', cx, cy + 2.8, { align: 'center' })
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(4.3 * invoiceFontScale(doc))
      pdf.text('THANK YOU', cx, cy - 8.5, { align: 'center' })
      pdf.text('THANK YOU', cx, cy + 9.5, { align: 'center' })
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2
        pdf.circle(cx + Math.cos(angle) * 16.2, cy + Math.sin(angle) * 16.2, 0.28, 'F')
      }
      y += 39
    } else {
      const stampW = 76
      const stampH = 16
      const stampX = (PAGE_W - stampW) / 2
      pdf.roundedRect(stampX, y, stampW, stampH, 1.4, 1.4, 'S')
      pdf.setLineWidth(0.45)
      pdf.roundedRect(stampX + 1.8, y + 1.5, stampW - 3.6, stampH - 3, 0.8, 0.8, 'S')
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(8.2 * invoiceFontScale(doc))
      pdf.text('PART PAYMENT', PAGE_W / 2, y + 10.2, { align: 'center' })
      for (let i = 0; i < 28; i += 1) {
        const x = stampX + 2 + (i % 14) * 5.5
        const edgeY = i < 14 ? y - 0.6 : y + stampH + 0.6
        pdf.circle(x, edgeY, 0.2, 'F')
      }
      y += 23
    }
  } else if (doc.customization?.showPaidStamp !== false && doc.type !== 'invoice' && doc.status === 'paid' && doc.paid_stamp !== false) {
    if (y + 12 > PAGE_H - 20) { pdf.addPage(); y = MARGIN }
    setDraw([22, 125, 87]); setText([22, 125, 87]); pdf.setLineWidth(1)
    pdf.roundedRect(MARGIN, y, 25, 9, 1.5, 1.5, 'S')
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9 * invoiceFontScale(doc))
    pdf.text('PAID', MARGIN + 12.5, y + 6.2, { align: 'center' })
    y += 14
  }

  y = drawSignature(y + 1)
  drawFooter(y + 1)

  if (needsWatermark) {
    const pageCount = pdf.getNumberOfPages()
    for (let page = 1; page <= pageCount; page += 1) {
      pdf.setPage(page)
      setText([145, 153, 166])
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7 * invoiceFontScale(doc))
      pdf.text('Created with ColeInvoice', PAGE_W / 2, PAGE_H - 8, { align: 'center' })
      pdf.setTextColor(accent[0], accent[1], accent[2])
      pdf.textWithLink(websiteUrl, PAGE_W / 2, PAGE_H - 4, { url: websiteUrl, align: 'center' })
    }
  }

  return pdf
}
