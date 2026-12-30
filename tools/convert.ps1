# Μετατρέπει όλα τα pptx του files\slides σε PDF (χρειάζεται PowerPoint).
# Χρήση: powershell -ExecutionPolicy Bypass -File tools\convert.ps1
param([string]$Only = "plh11-*")   # π.χ. -Only "plh11-00-*" για μία μόνο παρουσίαση
$dir = Join-Path (Split-Path -Parent $PSScriptRoot) "files\slides"
$pp = New-Object -ComObject PowerPoint.Application
$had = $pp.Presentations.Count
# Μετατρέπει μόνο όσα άλλαξαν: παραλείπει ένα pptx όταν το PDF του είναι νεότερο.
Get-ChildItem $dir -Filter "*.pptx" | Where-Object { $_.BaseName -like $Only } | ForEach-Object {
  $pdf = [IO.Path]::ChangeExtension($_.FullName, ".pdf")
  if ((Test-Path $pdf) -and (Get-Item $pdf).LastWriteTime -gt $_.LastWriteTime) { return }
  $p = $pp.Presentations.Open($_.FullName, $true, $false, $false)
  $p.SaveAs([IO.Path]::ChangeExtension($_.FullName, ".pdf"), 32)
  $p.Close()
  Write-Output ("OK  " + $_.BaseName)
}
if ($had -eq 0) { $pp.Quit() }
