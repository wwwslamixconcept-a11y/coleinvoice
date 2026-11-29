import { jsPDF } from 'jspdf'
import type { DocumentData } from './types'
import { calculateTotal, formatCurrency } from './calculations'

export function generatePDF(doc: DocumentData, needsWatermark: boolean, websiteUrl: string): jsPDF {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = 210
  const pageHeight = 297
  const margin = 15
  const contentWidth = pageWidth - margin * 2
  const right = pageWidth - margin
  let y = margin
  const titleMap = { invoice: 'INVOICE', receipt: 'RECEIPT', estimate: 'ESTIMATE' }
  const { subtotal, discount, tax, total } = calculateTotal(doc)

  if (doc.logo_url) { try { pdf.addImage(doc.logo_url, 'PNG', margin, y, 30, 30, undefined, 'FAST') } catch { /* Invalid image data is ignored. */ } }
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(24); pdf.setTextColor(37, 99, 235); pdf.text(titleMap[doc.type], right, y + 8, { align: 'right' })
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.setTextColor(100, 116, 139); pdf.text(`#${doc.doc_number}`, right, y + 14, { align: 'right' }); pdf.text(`Date: ${formatDate(doc.issue_date)}`, right, y + 19, { align: 'right' }); if (doc.due_date) pdf.text(`Due: ${formatDate(doc.due_date)}`, right, y + 24, { align: 'right' })
  y += 40

  const columnWidth = (contentWidth - 12) / 2
  const billToX = margin + columnWidth + 12
  pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.setTextColor(15, 23, 42); pdf.text('FROM:', margin, y)
  drawContact(pdf, [doc.from_name, doc.from_email, doc.from_phone, doc.from_address], margin, y + 5, columnWidth)
  const billToLabel = doc.type === 'receipt' ? 'RECEIVED FROM:' : doc.type === 'estimate' ? 'ESTIMATE FOR:' : 'BILL TO:'
  pdf.setFont('helvetica', 'bold'); pdf.setTextColor(15, 23, 42); pdf.text(billToLabel, billToX, y); drawContact(pdf, [doc.to_name, doc.to_email, doc.to_phone, doc.to_address], billToX, y + 5, columnWidth)
  y += 39

  pdf.setFillColor(37, 99, 235); pdf.rect(margin, y, contentWidth, 8, 'F'); pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.setTextColor(255, 255, 255)
  const qtyX = margin + contentWidth - 65; const priceX = margin + contentWidth - 35; pdf.text('DESCRIPTION', margin + 3, y + 5.5); pdf.text('QTY', qtyX, y + 5.5, { align: 'right' }); pdf.text('PRICE', priceX, y + 5.5, { align: 'right' }); pdf.text('AMOUNT', right - 3, y + 5.5, { align: 'right' }); y += 8
  pdf.setFont('helvetica', 'normal'); pdf.setTextColor(15, 23, 42)
  const descriptionWidth = contentWidth - 75
  doc.items.forEach((item) => { if (y > pageHeight - 60) { pdf.addPage(); y = margin } const lines = pdf.splitTextToSize(item.description || '-', descriptionWidth); pdf.text(lines, margin + 3, y + 5); pdf.text(String(item.quantity), qtyX, y + 5, { align: 'right' }); pdf.text(formatCurrency(item.unitPrice, doc.currency), priceX, y + 5, { align: 'right' }); pdf.text(formatCurrency(item.quantity * item.unitPrice, doc.currency), right - 3, y + 5, { align: 'right' }); y += Math.max(7, lines.length * 5); pdf.setDrawColor(226, 232, 240); pdf.line(margin, y, right, y); y += 2 })
  y += 5
  const totalsX = right - 70; pdf.setFontSize(9); pdf.setTextColor(71, 85, 105); pdf.text('Subtotal:', totalsX, y); pdf.text(formatCurrency(subtotal, doc.currency), right - 3, y, { align: 'right' }); y += 6
  if (discount > 0) { pdf.text(doc.discount_type === 'percentage' ? `Discount (${doc.discount_value}%):` : 'Discount:', totalsX, y); pdf.text(`-${formatCurrency(discount, doc.currency)}`, right - 3, y, { align: 'right' }); y += 6 }
  if (doc.tax_rate > 0) { pdf.text(`Tax (${doc.tax_rate}%):`, totalsX, y); pdf.text(formatCurrency(tax, doc.currency), right - 3, y, { align: 'right' }); y += 6 }
  pdf.setDrawColor(37, 99, 235); pdf.setLineWidth(0.5); pdf.line(totalsX, y, right, y); y += 6; pdf.setFont('helvetica', 'bold'); pdf.setFontSize(12); pdf.setTextColor(37, 99, 235); const totalLabel = doc.type === 'receipt' ? 'TOTAL PAID:' : doc.type === 'estimate' ? 'ESTIMATED TOTAL:' : 'TOTAL DUE:'; pdf.text(totalLabel, totalsX, y); pdf.text(formatCurrency(total, doc.currency), right - 3, y, { align: 'right' }); y += 15
  if (doc.notes) { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(15, 23, 42); pdf.text('Notes:', margin, y); pdf.setFont('helvetica', 'normal'); pdf.setTextColor(71, 85, 105); pdf.text(pdf.splitTextToSize(doc.notes, contentWidth), margin, y + 5) }
  if (needsWatermark) { pdf.setTextColor(37, 99, 235); pdf.setFontSize(10); pdf.setFont('helvetica', 'bold'); pdf.text('Created with Swift Invoice', pageWidth / 2, pageHeight - 15, { align: 'center' }); pdf.setFontSize(8); pdf.setFont('helvetica', 'normal'); pdf.textWithLink(websiteUrl, pageWidth / 2, pageHeight - 10, { url: websiteUrl, align: 'center' }) }
  return pdf
}
function drawContact(pdf: jsPDF, values: Array<string | null | undefined>, x: number, startY: number, width: number) { let y = startY; pdf.setFont('helvetica', 'normal'); pdf.setTextColor(71, 85, 105); values.filter(Boolean).forEach((value) => { const lines = pdf.splitTextToSize(value as string, width); pdf.text(lines, x, y); y += Math.max(5, lines.length * 4.5) }) }
function formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }
