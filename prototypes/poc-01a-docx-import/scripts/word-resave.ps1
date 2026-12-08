# CORPUS-018, origine « Word » : réenregistre les 5 documents fictifs avec
# Microsoft Word (automatisation locale, aucune macro, aucun réseau).
# Entrée : fixtures/generated/word-input/  Sortie : fixtures/generated/word/
# Usage : powershell.exe -ExecutionPolicy Bypass -File scripts/word-resave.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$inputDir = Join-Path $root 'fixtures\generated\word-input'
$outputDir = Join-Path $root 'fixtures\generated\word'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  Get-ChildItem -Path $inputDir -Filter '*.docx' | ForEach-Object {
    # Chaînes .NET simples : Word refuse les objets PowerShell enveloppés.
    $source = [string]$_.FullName
    $target = [string](Join-Path $outputDir $_.Name)
    $document = $word.Documents.Open($source, $false, $true)
    try {
      $document.SaveAs2($target, 16)
    } finally {
      $document.Close(0)
    }
    Write-Output "Réenregistré par Word : $($_.Name)"
  }
} finally {
  $word.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}
