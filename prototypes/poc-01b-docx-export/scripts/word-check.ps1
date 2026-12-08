# Vérification Microsoft Word (POC-01B, § 14.17) : ouvre chacun des
# 20 documents exportés SANS réparation (OpenAndRepair = faux), relève la
# version de Word, le nombre de paragraphes et de caractères, puis
# réenregistre une copie pour la comparaison textuelle automatique.
# Aucune macro, aucun réseau ; documents fictifs uniquement.
# Entrée : fixtures/generated/word-output/
# Sorties : fixtures/generated/word-resaved/ et fixtures/evidence/word-check.json
# Usage : powershell.exe -ExecutionPolicy Bypass -File scripts/word-check.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$inputDir = Join-Path $root 'fixtures\generated\word-output'
$resavedDir = Join-Path $root 'fixtures\generated\word-resaved'
$evidenceDir = Join-Path $root 'fixtures\evidence'
New-Item -ItemType Directory -Force -Path $resavedDir | Out-Null
New-Item -ItemType Directory -Force -Path $evidenceDir | Out-Null
Get-ChildItem -Path $resavedDir -Filter '*.docx' | Remove-Item -Force

$missing = [Type]::Missing
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$results = @()
try {
  $version = [string]$word.Version
  $build = [string]$word.Build
  Get-ChildItem -Path $inputDir -Filter '*.docx' | Sort-Object Name | ForEach-Object {
    $source = [string]$_.FullName
    $target = [string](Join-Path $resavedDir $_.Name)
    $entry = [ordered]@{ name = $_.Name; opened = $false; paragraphs = 0; characters = 0; error = $null }
    try {
      # Open(FileName, ConfirmConversions, ReadOnly, AddToRecentFiles, PasswordDocument,
      #      PasswordTemplate, Revert, WritePasswordDocument, WritePasswordTemplate,
      #      Format, Encoding, Visible, OpenAndRepair, DocumentDirection, NoEncodingDialog)
      $document = $word.Documents.Open($source, $false, $true, $false, $missing, $missing, $false, $missing, $missing, $missing, $missing, $false, $false, $missing, $true)
      try {
        $entry.opened = $true
        $entry.paragraphs = [int]$document.Paragraphs.Count
        $entry.characters = [int]$document.Characters.Count
        $document.SaveAs2($target, 16)
      } finally {
        $document.Close(0)
      }
    } catch {
      $entry.error = [string]$_.Exception.Message
    }
    $results += [pscustomobject]$entry
    if ($entry.opened) {
      Write-Output "Ouvert sans réparation : $($_.Name) ($($entry.paragraphs) paragraphes)"
    } else {
      Write-Output "ÉCHEC d'ouverture : $($_.Name) : $($entry.error)"
    }
  }
} finally {
  $word.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}

$opened = @($results | Where-Object { $_.opened }).Count
$report = [ordered]@{ word = [ordered]@{ version = $version; build = $build }; total = $results.Count; opened = $opened; documents = $results }
$json = $report | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText((Join-Path $evidenceDir 'word-check.json'), $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Word $version (build $build) : $opened / $($results.Count) documents ouverts sans réparation."
