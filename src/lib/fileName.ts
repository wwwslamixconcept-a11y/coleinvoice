/**
 * Build a cross-platform export filename from the invoice recipient (Bill To).
 * Keep the recipient's readable name, but remove characters forbidden by
 * Windows/macOS filesystems and fall back to the document number if blank.
 */
export function buildInvoiceFileBaseName(
  recipientName: string | null | undefined,
  documentNumber: string | null | undefined,
): string {
  let name = String(recipientName || '')
    .normalize('NFKC')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
    .slice(0, 100)
    .trim()

  if (!name) {
    const number = String(documentNumber || '')
      .normalize('NFKC')
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[.-]+|[.-]+$/g, '')
      .slice(0, 80)
    name = number ? `Invoice-${number}` : 'Invoice'
  }

  // Windows reserves these device names, even when followed by an extension.
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(name)) {
    name = `_${name}`
  }

  return name
}
