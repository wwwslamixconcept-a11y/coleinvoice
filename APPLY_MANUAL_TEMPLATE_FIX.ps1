$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$changes = @(
    @{
        Path = "src\components\InvoicePreviewBase.tsx"
        Old  = "type StandardTemplateLayout = Exclude<TemplateLayout, 'blank'>"
        New  = "type StandardTemplateLayout = Exclude<TemplateLayout, 'manual'>"
    },
    @{
        Path = "src\components\InvoicePreviewBase.tsx"
        Old  = "if (selected.layout === 'blank') return null"
        New  = "if (selected.layout === 'manual') return null"
    },
    @{
        Path = "src\lib\image.ts"
        Old  = "if (templateFor(doc.template_id).id === 'blank') return generateBlankInvoiceImage(doc, includeWatermark)"
        New  = "if (templateFor(doc.template_id).id === 'manual') return generateBlankInvoiceImage(doc, includeWatermark)"
    },
    @{
        Path = "src\lib\pdf.ts"
        Old  = "if (template.id === 'blank') return generateBlankInvoicePDF(doc, needsWatermark, websiteUrl)"
        New  = "if (template.id === 'manual') return generateBlankInvoicePDF(doc, needsWatermark, websiteUrl)"
    }
)

# Check all files and all target strings before changing anything.
$grouped = $changes | Group-Object Path
foreach ($group in $grouped) {
    $fullPath = Join-Path $root $group.Name
    if (-not (Test-Path -LiteralPath $fullPath)) {
        throw "Missing required project file: $($group.Name). Extract this ZIP into the ColeInvoice project root."
    }
    $content = [System.IO.File]::ReadAllText($fullPath)
    foreach ($change in $group.Group) {
        $count = ([regex]::Matches($content, [regex]::Escape($change.Old))).Count
        if ($count -ne 1) {
            throw "Expected exactly one occurrence of '$($change.Old)' in $($group.Name), found $count. No files have been changed."
        }
    }
}

# Apply each file's replacements in memory, then write a backup and the fixed file.
foreach ($group in $grouped) {
    $fullPath = Join-Path $root $group.Name
    $content = [System.IO.File]::ReadAllText($fullPath)
    foreach ($change in $group.Group) {
        $content = $content.Replace($change.Old, $change.New)
    }

    $backupPath = "$fullPath.before-manual-template-fix.bak"
    if (-not (Test-Path -LiteralPath $backupPath)) {
        Copy-Item -LiteralPath $fullPath -Destination $backupPath
    }

    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($fullPath, $content, $utf8NoBom)
}

Write-Host ""
Write-Host "ColeInvoice manual-template build fix applied." -ForegroundColor Green
Write-Host "Updated:"
Write-Host " - src/components/InvoicePreviewBase.tsx"
Write-Host " - src/lib/image.ts"
Write-Host " - src/lib/pdf.ts"
Write-Host ""
Write-Host "Backups ending in .before-manual-template-fix.bak were created."
Write-Host "Now review the three modified files, then commit and push to GitHub main."
