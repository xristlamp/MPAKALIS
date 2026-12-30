# Μετατρέπει όλα τα pptx του files\slides σε PDF (χρειάζεται PowerPoint).
# Χρήση: powershell -ExecutionPolicy Bypass -File tools\convert.ps1
param([string]$Only = "plh11-*")   # π.χ. -Only "plh11-00-*" για μία μόνο παρουσίαση
$dir = Join-Path (Split-Path -Parent $PSScriptRoot) "files\slides"
$pp = New-Object -ComObject PowerPoint.Application
$had = $pp.Presentations.Count
Get-ChildItem $dir -Filter "$Only.pptx" | ForEach-Object {
  $p = $pp.Presentations.Open($_.FullName, $true, $false, $false)
  $p.SaveAs([IO.Path]::ChangeExtension($_.FullName, ".pdf"), 32)
  $p.Close()
  Write-Output ("OK  " + $_.BaseName)
}
if ($had -eq 0) { $pp.Quit() }
