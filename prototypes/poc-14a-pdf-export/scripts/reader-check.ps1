# EXP-PDF-127 : ouverture et rendu de chaque page des PDF produits par un
# lecteur externe independant de Chromium et de pdf.js : le moteur PDF de
# Windows (Windows.Data.Pdf). Lit fixtures/generated/sorties/manifeste.json,
# compare le nombre de pages, rend chaque page en image et ecrit
# fixtures/evidence/lecteur-externe.json (comptages seulement).
#
# Usage (Windows PowerShell 5.1) :
#   powershell.exe -ExecutionPolicy Bypass -File scripts/reader-check.ps1
param([string]$Root = (Join-Path $PSScriptRoot '..'))

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]

$methods = [System.WindowsRuntimeSystemExtensions].GetMethods()
$asTaskOperation = $methods | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
$asTaskAction = $methods | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'
} | Select-Object -First 1

function Await-Operation($operation, [Type]$type) {
  $task = $asTaskOperation.MakeGenericMethod($type).Invoke($null, @($operation))
  [void]$task.Wait(-1)
  return $task.Result
}

function Await-Action($action) {
  $task = $asTaskAction.Invoke($null, @($action))
  [void]$task.Wait(-1)
}

$folder = (Resolve-Path (Join-Path $Root 'fixtures\generated\sorties')).Path
$manifest = Get-Content -Raw -Encoding UTF8 (Join-Path $folder 'manifeste.json') | ConvertFrom-Json
$results = @()
$failures = 0

foreach ($entry in $manifest) {
  $path = Join-Path $folder ([string]$entry.file)
  $status = 'ok'
  $rendered = 0
  $pages = 0
  try {
    $file = Await-Operation ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
    $pdf = Await-Operation ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
    $pages = [int]$pdf.PageCount
    for ($index = 0; $index -lt $pages; $index++) {
      $page = $pdf.GetPage([uint32]$index)
      $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
      Await-Action ($page.RenderToStreamAsync($stream))
      if ($stream.Size -gt 0) { $rendered++ }
      $stream.Dispose()
      $page.Dispose()
    }
    if ($pages -ne [int]$entry.pages) { $status = 'nombre de pages different' }
    elseif ($rendered -ne $pages) { $status = 'pages non rendues' }
  } catch {
    $status = 'ouverture impossible : ' + $_.Exception.GetType().Name
  }
  if ($status -ne 'ok') { $failures++ }
  $results += [pscustomobject]@{ id = [string]$entry.id; pagesAttendues = [int]$entry.pages; pagesLues = $pages; pagesRendues = $rendered; statut = $status }
  Write-Output ('{0}  {1,5} pages attendues  {2,5} lues  {3,5} rendues  {4}' -f $entry.id, $entry.pages, $pages, $rendered, $status)
}

$evidence = Join-Path $Root 'fixtures\evidence'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$report = [pscustomobject]@{ lecteur = 'Windows.Data.Pdf'; systeme = [Environment]::OSVersion.VersionString; resultats = $results }
$report | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 (Join-Path $evidence 'lecteur-externe.json')
if ($failures -eq 0) { Write-Output "Resultat : $($manifest.Count) PDF ouverts et entierement rendus." } else { Write-Output "Resultat : $failures PDF en echec." }
exit $failures
