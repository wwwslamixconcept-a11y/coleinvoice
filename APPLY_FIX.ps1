$ErrorActionPreference = "Stop"

$replacements = @(
  @{
    Path = "src/components/InvoicePreviewBase.tsx"
    Old = "type StandardTemplateLayout = Exclude<TemplateLayout, 'blank'>"
    New = "type StandardTemplateLayout = Exclude<TemplateLayout, 'manual'>"
  },
  @{
    Path = "src/components/InvoicePreviewBase.tsx"
    Old = "if (selected.layout === 'blank') return null"
    New = "if (selected.layout === 'manual') return null"
  },
  @{
    Path = "src/lib/image.ts"
    Old = "templateFor(doc.template_id).id === 'blank'"
    New = "templateFor(doc.template_id).id === 'manual'"
  },
  @{
    Path = "src/lib/pdf.ts"
    Old = "template.id === 'blank'"
    New = "template.id === 'manual'"
  }
)

$root = (Get-Location).Path
$changed = @{}

foreach ($item in $replacements) {
  $fullPath = Join-Path $root $item.Path
  if (!(Test-Path $fullPath)) {
    throw "Missing expected file: $($item.Path)"
  }

  $content = [System.IO.File]::ReadAllText($fullPath)
  if ($content.Contains($item.New)) {
    Write-Host "Already fixed: $($item.Path)"
    continue
  }
  if (!$content.Contains($item.Old)) {
    throw "Expected old text was not found in $($item.Path). No safe automatic replacement can be made."
  }

  if (!$changed.ContainsKey($fullPath)) {
    $backup = "$fullPath.before-manual-template-fix"
    if (!(Test-Path $backup)) {
      Copy-Item $fullPath $backup
    }
    $changed[$fullPath] = $content
  }

  $content = $content.Replace($item.Old, $item.New)
  [System.IO.File]::WriteAllText($fullPath, $content, [System.Text.UTF8Encoding]::new($false))
  Write-Host "Updated: $($item.Path)"
}

Write-Host ""
Write-Host "Manual template ID is 'manual' in src/lib/templates.ts."
Write-Host "The renderer and both export paths now use that same ID."
Write-Host "Backups use the suffix .before-manual-template-fix"
