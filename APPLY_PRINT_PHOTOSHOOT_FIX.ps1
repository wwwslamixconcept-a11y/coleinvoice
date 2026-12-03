$ErrorActionPreference = "Stop"

function Replace-Once {
  param(
    [string]$Text,
    [string]$Pattern,
    [string]$Replacement,
    [string]$Label
  )
  $regex = [System.Text.RegularExpressions.Regex]::new($Pattern)
  $count = $regex.Matches($Text).Count
  if ($count -ne 1) {
    throw "Could not safely patch '$Label'. Expected one match, found $count. No partial patch should be used."
  }
  $replacementValue = $Replacement
  $scriptBlock = { param($match) return $replacementValue }.GetNewClosure()
  $evaluator = [System.Text.RegularExpressions.MatchEvaluator]$scriptBlock
  return $regex.Replace($Text, $evaluator, 1)
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pdfPath = Join-Path $root "src/lib/pdf.ts"
$imagePath = Join-Path $root "src/lib/image.ts"
$editorPath = Join-Path $root "src/pages/DocumentEditor.tsx"

foreach ($path in @($pdfPath, $imagePath, $editorPath)) {
  if (-not (Test-Path $path)) {
    throw "Missing expected ColeInvoice file: $path. Extract this ZIP into the project root."
  }
}

$backup = Join-Path $root "_print_photoshoot_backup"
New-Item -ItemType Directory -Force -Path $backup | Out-Null
Copy-Item $pdfPath (Join-Path $backup "pdf.ts.before")
Copy-Item $imagePath (Join-Path $backup "image.ts.before")
Copy-Item $editorPath (Join-Path $backup "DocumentEditor.tsx.before")

$utf8 = New-Object System.Text.UTF8Encoding($false)

# ---------------- PDF EXPORT ----------------
$pdf = [System.IO.File]::ReadAllText($pdfPath)

$pdfHeaderPattern = "(?s)    if \(template\.id === 'print-studio'\) \{.*?\r?\n    \}\r?\n    switch \(layout\)"
$pdfHeaderReplacement = @'
    if (template.id === 'photoshoot') {
      setFill([31, 32, 36])
      pdf.rect(0, 0, PAGE_W, 65, 'F')
      setDraw([54, 53, 51])
      pdf.setLineWidth(1.1)
      pdf.roundedRect(143, 13, 48, 31, 4, 4, 'S')
      pdf.roundedRect(157, 7, 18, 7, 2, 2, 'S')
      pdf.circle(167, 29, 12, 'S')
      pdf.circle(167, 29, 7, 'S')
      pdf.rect(180, 19, 6, 6, 'S')
      setFill(accent)
      pdf.rect(0, 63, PAGE_W, 2, 'F')
      setText([220, 197, 166])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(6.5)
      pdf.text('PHOTOGRAPHY STUDIO  /  SESSION INVOICE', MARGIN, 17)
      const businessBottom = drawBusiness(MARGIN, 23, 94, true)
      setText([255, 255, 255])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(22)
      pdf.text('PHOTOSHOOT', RIGHT, 29, { align: 'right' })
      drawMeta(RIGHT - 54, 35, true, 54)
      return Math.max(70, businessBottom + 8)
    }
    if (template.id === 'print-studio') {
      setFill([32, 32, 30])
      pdf.rect(0, 0, PAGE_W, 65, 'F')
      setDraw([53, 53, 50])
      pdf.setLineWidth(1.1)
      pdf.roundedRect(137, 13, 53, 31, 3, 3, 'S')
      pdf.rect(145, 4, 37, 11, 'S')
      pdf.line(145, 23, 182, 23)
      pdf.line(145, 28, 176, 28)
      pdf.line(145, 33, 176, 33)
      pdf.rect(146, 39, 35, 8, 'S')
      setFill(accent)
      pdf.rect(0, 63, PAGE_W, 2, 'F')
      setText([216, 194, 157])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(6.5)
      pdf.text('THE PRINT HOUSE  /  PRODUCTION ORDER', MARGIN, 17)
      const businessBottom = drawBusiness(MARGIN, 23, 94, true)
      setText([255, 255, 255])
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(22)
      pdf.text('PRINT INVOICE', RIGHT, 29, { align: 'right' })
      drawMeta(RIGHT - 54, 35, true, 54)
      return Math.max(70, businessBottom + 8)
    }
    switch (layout)
'@
$pdf = Replace-Once $pdf $pdfHeaderPattern $pdfHeaderReplacement "PDF print/photography mastheads"

$pdf = Replace-Once $pdf "(?s)  function drawPrintReference\(top: number\): number \{.*?\r?\n  \}\r?\n\r?\n(?=  const tableX)" "" "remove old separate print reference panel"

$billPattern = "const billLabel = template\.id === 'print-studio' \? 'PRINT JOB FOR' : doc\.type === 'receipt'"
$billReplacement = "const billLabel = template.id === 'print-studio' ? 'PRINT JOB FOR' : template.id === 'photoshoot' ? 'SESSION FOR' : doc.type === 'receipt'"
$pdf = Replace-Once $pdf $billPattern $billReplacement "PDF client panel label"

$totalsPattern = "const panelHeight = \(rows\.length \+ 1\) \* 6 \+ 8\r?\n    if \(top \+ panelHeight > PAGE_H - 35\) \{"
$totalsReplacement = @'
const panelHeight = (rows.length + 1) * 6 + 8
    const referencePanelHeight = template.id === 'print-studio' && printReferenceDataUrl ? 44 : 0
    const layoutHeight = Math.max(panelHeight, referencePanelHeight)
    if (top + layoutHeight > PAGE_H - 35) {
'@
$pdf = Replace-Once $pdf $totalsPattern $totalsReplacement "PDF totals row height"

$panelWidthPattern = "const panelX = RIGHT - 78\r?\n    const panelW = 78\r?\n"
$panelWidthReplacement = @'
const panelX = RIGHT - 78
    const panelW = 78
    if (referencePanelHeight > 0 && printReferenceDataUrl) {
      const referencePanelW = CONTENT_W - panelW - 6
      setFill([250, 248, 243])
      pdf.roundedRect(MARGIN, top, referencePanelW, referencePanelHeight, 2, 2, 'F')
      setDraw([224, 215, 199])
      pdf.roundedRect(MARGIN, top, referencePanelW, referencePanelHeight, 2, 2, 'S')
      setText(accent)
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(6.5)
      pdf.text('PROJECT MOCKUP', MARGIN + 4, top + 6)
      const format = doc.print_format || 'portrait'
      const dimensions = format === 'round'
        ? { width: 28, height: 28 }
        : format === 'oval'
          ? { width: 43, height: 26 }
          : format === 'portrait'
            ? { width: 23, height: 31 }
            : { width: 43, height: 27 }
      pdf.addImage(
        printReferenceDataUrl,
        'PNG',
        MARGIN + (referencePanelW - dimensions.width) / 2,
        top + 10,
        dimensions.width,
        dimensions.height,
        undefined,
        'FAST'
      )
    }
'@
$pdf = Replace-Once $pdf $panelWidthPattern $panelWidthReplacement "PDF mockup beside balance due"

$pdf = Replace-Once $pdf "return currentY \+ 13\r?\n  \}\r?\n\r?\n  function drawSignature" "return Math.max(currentY + 13, top + layoutHeight + 3)\r\n  }\r\n\r\n  function drawSignature" "PDF totals return height"
$pdf = Replace-Once $pdf "  if \(template\.id === 'print-studio'\) y = drawPrintReference\(y\)\r?\n" "" "remove old PDF mockup placement"
[System.IO.File]::WriteAllText($pdfPath, $pdf, $utf8)

# ---------------- PNG EXPORT ----------------
$image = [System.IO.File]::ReadAllText($imagePath)

$helperAnchor = "async function loadLogo\(url: string\): Promise<HTMLImageElement \| null> \{"
$helpers = @'
function drawPrinterMark(ctx: CanvasContext, x: number, y: number, scale: number, color: string, alpha = 0.12): void {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = 6 * scale
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  roundRect(ctx, x + 34 * scale, y + 56 * scale, 250 * scale, 118 * scale, 15 * scale)
  ctx.stroke()
  roundRect(ctx, x + 76 * scale, y + 7 * scale, 166 * scale, 60 * scale, 8 * scale)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + 88 * scale, y + 105 * scale)
  ctx.lineTo(x + 228 * scale, y + 105 * scale)
  ctx.moveTo(x + 100 * scale, y + 127 * scale)
  ctx.lineTo(x + 222 * scale, y + 127 * scale)
  ctx.moveTo(x + 70 * scale, y + 174 * scale)
  ctx.lineTo(x + 70 * scale, y + 204 * scale)
  ctx.lineTo(x + 248 * scale, y + 204 * scale)
  ctx.lineTo(x + 248 * scale, y + 174 * scale)
  ctx.stroke()
  ctx.restore()
}

function drawCameraMark(ctx: CanvasContext, x: number, y: number, scale: number, color: string, alpha = 0.14): void {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = 7 * scale
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  roundRect(ctx, x + 24 * scale, y + 58 * scale, 270 * scale, 160 * scale, 18 * scale)
  ctx.stroke()
  roundRect(ctx, x + 88 * scale, y + 20 * scale, 110 * scale, 42 * scale, 10 * scale)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + 160 * scale, y + 138 * scale, 59 * scale, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + 160 * scale, y + 138 * scale, 39 * scale, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + 160 * scale, y + 138 * scale, 12 * scale, 0, Math.PI * 2)
  ctx.stroke()
  roundRect(ctx, x + 230 * scale, y + 82 * scale, 30 * scale, 24 * scale, 5 * scale)
  ctx.stroke()
  ctx.restore()
}

async function loadLogo(url: string): Promise<HTMLImageElement | null> {
'@
$image = Replace-Once $image $helperAnchor $helpers "canvas printer and camera illustrations"

$image = Replace-Once $image "const printStudio = template\.id === 'print-studio'\r?\n  const accent" "const printStudio = template.id === 'print-studio'\r\n  const photoshoot = template.id === 'photoshoot'\r\n  const accent" "photoshoot template flag"

$image = Replace-Once $image "if \(printReference\) estimatedHeight \+= \(doc\.print_format \|\| 'portrait'\) === 'portrait' \? 500 : 410" "if (printReference) estimatedHeight += 300" "compact mockup export height"

$headerPattern = "(?s)  const darkHeader = printStudio \|\| \['midnight', 'prism'\]\.includes\(template\.layout\)\r?\n  if \(darkHeader\) \{.*?\r?\n  \} else \{\r?\n    ctx\.fillStyle = accent\r?\n    ctx\.fillRect\(0, 0, WIDTH, 16\)\r?\n  \}"
$headerReplacement = @'
  const darkHeader = printStudio || photoshoot || ['midnight', 'prism'].includes(template.layout)
  if (darkHeader) {
    ctx.fillStyle = printStudio ? '#20201E' : photoshoot ? '#202126' : template.layout === 'midnight' ? '#142A3A' : accent
    ctx.fillRect(0, 0, WIDTH, 285)
    ctx.fillStyle = accent
    ctx.fillRect(0, 275, WIDTH, 10)
    if (printStudio) {
      drawPrinterMark(ctx, WIDTH - 490, 12, 1.15, '#E8DCC7', 0.12)
      ctx.fillStyle = '#D8C29D'
      ctx.font = '800 18px Arial, sans-serif'
      ctx.fillText('THE PRINT HOUSE  /  PRODUCTION ORDER', MARGIN, 45)
    } else if (photoshoot) {
      drawCameraMark(ctx, WIDTH - 500, 10, 1.08, '#E8D8C4', 0.15)
      ctx.fillStyle = '#DCC5A7'
      ctx.font = '800 18px Arial, sans-serif'
      ctx.fillText('PHOTOGRAPHY STUDIO  /  SESSION INVOICE', MARGIN, 45)
    }
  } else {
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, WIDTH, 16)
  }
'@
$image = Replace-Once $image $headerPattern $headerReplacement "PNG print and photoshoot mastheads"

$titlePattern = "ctx\.fillText\(printStudio \? \(doc\.type === 'receipt' \? 'PRINT RECEIPT' : doc\.type === 'estimate' \? 'PRINT QUOTATION' : 'PRINT INVOICE'\) : doc\.type === 'receipt' \? 'RECEIPT' : doc\.type === 'estimate' \? 'ESTIMATE' : 'INVOICE', WIDTH - MARGIN, 90\)"
$titleReplacement = "ctx.fillText(printStudio ? (doc.type === 'receipt' ? 'PRINT RECEIPT' : doc.type === 'estimate' ? 'PRINT QUOTATION' : 'PRINT INVOICE') : photoshoot ? 'PHOTOSHOOT' : doc.type === 'receipt' ? 'RECEIPT' : doc.type === 'estimate' ? 'ESTIMATE' : 'INVOICE', WIDTH - MARGIN, 90)"
$image = Replace-Once $image $titlePattern $titleReplacement "PNG template title"

$billPattern = "ctx\.fillText\(doc\.type === 'receipt' \? 'RECEIVED FROM' : 'BILL TO', MARGIN \+ 24, y \+ 37\)"
$billReplacement = "ctx.fillText(printStudio ? 'PRINT JOB FOR' : photoshoot ? 'SESSION FOR' : doc.type === 'receipt' ? 'RECEIVED FROM' : 'BILL TO', MARGIN + 24, y + 37)"
$image = Replace-Once $image $billPattern $billReplacement "PNG client panel label"

# Match the specialised table labels and dark ink table treatment in exports.
$pdf = Replace-Once $pdf "const darkHeader = layout === 'prism' || layout === 'midnight'" "const darkHeader = template.id === 'print-studio' || template.id === 'photoshoot' || layout === 'prism' || layout === 'midnight'" "PDF specialised table colour"
$pdf = Replace-Once $pdf "pdf.text('ITEM', tableX + 3, top + 5.8)" "pdf.text(template.id === 'print-studio' ? 'PRINT ITEM' : template.id === 'photoshoot' ? 'SERVICE' : 'ITEM', tableX + 3, top + 5.8)" "PDF specialised first column"
$pdf = Replace-Once $pdf "pdf.text('DESCRIPTION', descriptionX, top + 5.8)" "pdf.text(template.id === 'print-studio' ? 'SPECIFICATION' : template.id === 'photoshoot' ? 'SESSION / DELIVERABLES' : 'DESCRIPTION', descriptionX, top + 5.8)" "PDF specialised description column"
$pdf = Replace-Once $pdf "const totalFill: RGB = layout === 'midnight' ? accent : layout === 'prism' ? [17, 24, 39] : accent" "const totalFill: RGB = template.id === 'print-studio' || template.id === 'photoshoot' ? [36, 36, 33] : layout === 'midnight' ? accent : layout === 'prism' ? [17, 24, 39] : accent" "PDF dark balance panel"
[System.IO.File]::WriteAllText($pdfPath, $pdf, $utf8)

$image = Replace-Once $image "  ctx.fillStyle = accent\r?\n  roundRect(ctx, tableX, y, tableW, 62, 10)" "  ctx.fillStyle = printStudio || photoshoot ? '#292A2D' : accent\r\n  roundRect(ctx, tableX, y, tableW, 62, 10)" "PNG specialised table colour"
$image = Replace-Once $image "ctx.fillText('ITEM', tableX + 24, y + 39)" "ctx.fillText(printStudio ? 'PRINT ITEM' : photoshoot ? 'SERVICE' : 'ITEM', tableX + 24, y + 39)" "PNG specialised first column"
$image = Replace-Once $image "ctx.fillText('DESCRIPTION', descriptionX, y + 39)" "ctx.fillText(printStudio ? 'SPECIFICATION' : photoshoot ? 'SESSION / DELIVERABLES' : 'DESCRIPTION', descriptionX, y + 39)" "PNG specialised description column"
$image = Replace-Once $image "ctx.fillStyle = darkHeader ? '#142A3A' : accent" "ctx.fillStyle = printStudio || photoshoot ? '#252629' : darkHeader ? '#142A3A' : accent" "PNG dark balance panel"

$oldReferencePattern = "(?s)  if \(printStudio && printReference\) \{.*?\r?\n  \}\r?\n\r?\n  const tableX"
$image = Replace-Once $image $oldReferencePattern "  const tableX" "remove old standalone PNG mockup section"

$summaryAnchor = "const summaryW = 460\r?\n  const summaryX = WIDTH - MARGIN - summaryW\r?\n  const summaryRows:"
$summaryReplacement = @'
const summaryW = printStudio && !printReference ? 560 : 460
  const summaryX = WIDTH - MARGIN - summaryW
  const summaryStartY = y
  if (printStudio && printReference) {
    const format = doc.print_format || 'portrait'
    const panelX = MARGIN
    const panelW = summaryX - MARGIN - 28
    const panelH = 260
    ctx.fillStyle = '#FAF8F4'
    roundRect(ctx, panelX, summaryStartY, panelW, panelH, 18)
    ctx.fill()
    ctx.strokeStyle = '#E4DACC'
    ctx.lineWidth = 2
    roundRect(ctx, panelX, summaryStartY, panelW, panelH, 18)
    ctx.stroke()
    ctx.fillStyle = '#987849'
    ctx.font = '900 20px Arial, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('PROJECT MOCKUP', panelX + 24, summaryStartY + 34)
    ctx.fillStyle = '#7C6B54'
    ctx.font = '700 16px Arial, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(`FORMAT · ${format.toUpperCase()}`, panelX + panelW - 24, summaryStartY + 34)
    const imageSize = format === 'round'
      ? { width: 142, height: 142 }
      : format === 'oval'
        ? { width: 208, height: 126 }
        : format === 'portrait'
          ? { width: 112, height: 150 }
          : { width: 208, height: 130 }
    const imageX = panelX + (panelW - imageSize.width) / 2
    const imageY = summaryStartY + 58
    ctx.save()
    ctx.beginPath()
    if (format === 'round') ctx.arc(imageX + imageSize.width / 2, imageY + imageSize.height / 2, imageSize.width / 2, 0, Math.PI * 2)
    else if (format === 'oval') ctx.ellipse(imageX + imageSize.width / 2, imageY + imageSize.height / 2, imageSize.width / 2, imageSize.height / 2, 0, 0, Math.PI * 2)
    else roundRect(ctx, imageX, imageY, imageSize.width, imageSize.height, 12)
    ctx.clip()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(imageX, imageY, imageSize.width, imageSize.height)
    const imageScale = Math.min(imageSize.width / printReference.width, imageSize.height / printReference.height)
    const imageDrawW = printReference.width * imageScale
    const imageDrawH = printReference.height * imageScale
    ctx.drawImage(printReference, imageX + (imageSize.width - imageDrawW) / 2, imageY + (imageSize.height - imageDrawH) / 2, imageDrawW, imageDrawH)
    ctx.restore()
    ctx.strokeStyle = '#D8D0C3'
    ctx.lineWidth = 2
    ctx.beginPath()
    if (format === 'round') ctx.arc(imageX + imageSize.width / 2, imageY + imageSize.height / 2, imageSize.width / 2, 0, Math.PI * 2)
    else if (format === 'oval') ctx.ellipse(imageX + imageSize.width / 2, imageY + imageSize.height / 2, imageSize.width / 2, imageSize.height / 2, 0, 0, Math.PI * 2)
    else roundRect(ctx, imageX, imageY, imageSize.width, imageSize.height, 12)
    ctx.stroke()
  }
  const summaryRows:
'@
$image = Replace-Once $image $summaryAnchor $summaryReplacement "PNG mockup beside balance due"

[System.IO.File]::WriteAllText($imagePath, $image, $utf8)

# ---------------- EDITOR COPY ----------------
$editor = [System.IO.File]::ReadAllText($editorPath)
$editor = $editor.Replace("Print project reference", "Print project mockup")
$editor = $editor.Replace("Upload the customer's reference artwork. It will appear on the invoice preview, PDF and PNG shared with the customer.", "Upload an optional customer-approved mockup. It appears beside the balance due on the invoice preview, PDF and PNG.")
$editor = $editor.Replace("Reference shape / orientation", "Mockup shape / orientation")
$editor = $editor.Replace("Upload reference image", "Upload mockup image (optional)")
[System.IO.File]::WriteAllText($editorPath, $editor, $utf8)

Write-Host ""
Write-Host "ColeInvoice Print Studio + Photoshoot files patched successfully." -ForegroundColor Green
Write-Host "Backups are in _print_photoshoot_backup."
Write-Host "No npm, terminal build, SQL migration or GitHub push was run."
