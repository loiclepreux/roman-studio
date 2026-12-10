# POC-13 partiel - essai 3 : cycles automatiques installation /
# verification / desinstallation / verification, sur donnees fictives.
#
# Chaque cycle :
#   1. installe en silence (installateur NSIS /S, par utilisateur) ;
#   2. lance l'application en mode rapport (--rapport=...) : elle cree ou
#      retrouve le projet et les reglages fictifs et compare leurs empreintes ;
#   3. desinstalle en silence (QuietUninstallString du registre HKCU) ;
#   4. verifie que le programme est parti et que les donnees fictives sont
#      toujours la, avec les empreintes d'origine.
#
# Si l'application est deja installee au depart, elle est d'abord
# desinstallee (precondition), sans toucher aux donnees.
#
# Preuve : fixtures/evidence/cycles-<horodatage>.json (dossier ignore par Git).
#
# Usage (Windows PowerShell 5.1) :
#   powershell.exe -ExecutionPolicy Bypass -File scripts/cycles.ps1 -Installateur <setup.exe> [-Cycles 1]
param(
  [Parameter(Mandatory = $true)][string]$Installateur,
  [int]$Cycles = 1,
  [int]$DelaiSecondes = 120
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2

$CleDesinstallation = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\e412b271-7ec0-520d-85c4-ae4e45f14bf8'
$DossierInstallation = Join-Path $env:LOCALAPPDATA 'Programs\roman-studio-poc13'
$Executable = Join-Path $DossierInstallation 'Roman Studio POC-13.exe'
$Projet = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Roman Studio POC-13\projet-fictif-01.json'
$Reglages = Join-Path $env:APPDATA 'Roman Studio POC-13\reglages-fictifs.json'
$Attendu = @{
  projet   = 'c9516ed346e91aa27cb0825123a869bcb18b8892900b493fd0df6ab464801ffd'
  reglages = 'ad511833f7b6f51bdb2ceb37ae56ee26487d47130c0967d1139aff0adb43c9eb'
}
$DossierPreuves = Join-Path $PSScriptRoot '..\fixtures\evidence'

function Get-Empreinte([string]$Fichier) {
  if (Test-Path -LiteralPath $Fichier) {
    return (Get-FileHash -LiteralPath $Fichier -Algorithm SHA256).Hash.ToLowerInvariant()
  }
  return 'absent'
}

function Wait-Condition([scriptblock]$Condition) {
  $limite = (Get-Date).AddSeconds($DelaiSecondes)
  while ((Get-Date) -lt $limite) {
    if (& $Condition) { return $true }
    Start-Sleep -Milliseconds 250
  }
  return [bool](& $Condition)
}

function Test-Installe {
  return (Test-Path -LiteralPath $CleDesinstallation) -or (Test-Path -LiteralPath $DossierInstallation)
}

function Invoke-Processus([string]$Fichier, [string]$Arguments) {
  $p = Start-Process -FilePath $Fichier -ArgumentList $Arguments -PassThru
  # Lire Handle tout de suite : sans cela, ExitCode peut rester vide.
  $null = $p.Handle
  if (-not $p.WaitForExit($DelaiSecondes * 1000)) {
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    return 'delai depasse'
  }
  return $p.ExitCode
}

function Invoke-Desinstallation {
  $chrono = [Diagnostics.Stopwatch]::StartNew()
  $commande = $null
  $proprietes = Get-ItemProperty -LiteralPath $CleDesinstallation -ErrorAction SilentlyContinue
  if ($proprietes -and $proprietes.PSObject.Properties['QuietUninstallString']) {
    $commande = $proprietes.QuietUninstallString
  }
  if (-not $commande) {
    return @{ code = 'QuietUninstallString absente'; retire = $false; secondes = 0 }
  }
  if ($commande -notmatch '^"([^"]+)"\s*(.*)$') {
    return @{ code = "commande illisible : $commande"; retire = $false; secondes = 0 }
  }
  $code = Invoke-Processus $Matches[1] $Matches[2]
  # Le desinstalleur NSIS se recopie dans %TEMP% et rend la main tout de
  # suite : on attend donc la disparition effective du programme.
  $retire = Wait-Condition { -not (Test-Installe) }
  return @{ code = $code; retire = $retire; secondes = [math]::Round($chrono.Elapsed.TotalSeconds, 2) }
}

if (-not (Test-Path -LiteralPath $Installateur)) {
  throw "Installateur introuvable : $Installateur"
}
$Installateur = (Resolve-Path -LiteralPath $Installateur).Path
New-Item -ItemType Directory -Force -Path $DossierPreuves | Out-Null

$preuve = [ordered]@{
  essai        = 'POC-13 partiel - essai 3 (cycles automatiques)'
  debut        = (Get-Date).ToString('o')
  machine      = $env:COMPUTERNAME
  windows      = [Environment]::OSVersion.VersionString
  installateur = Split-Path -Leaf $Installateur
  sha256Installateur = (Get-FileHash -LiteralPath $Installateur -Algorithm SHA256).Hash.ToLowerInvariant()
  donneesAuDepart = @{ projet = (Get-Empreinte $Projet); reglages = (Get-Empreinte $Reglages) }
  precondition = $null
  cycles       = @()
}

if (Test-Installe) {
  Write-Host 'Precondition : application deja installee, desinstallation silencieuse...'
  $preuve.precondition = Invoke-Desinstallation
  if (-not $preuve.precondition.retire) {
    throw "Precondition : desinstallation impossible ($($preuve.precondition.code))"
  }
}

$lignes = @()
for ($i = 1; $i -le $Cycles; $i++) {
  Write-Host "Cycle $i / $Cycles..."
  $cycle = [ordered]@{ numero = $i; anomalies = @() }

  # 1. Installation silencieuse.
  $chrono = [Diagnostics.Stopwatch]::StartNew()
  $cycle.installationCode = Invoke-Processus $Installateur '/S'
  $cycle.installe = Wait-Condition { (Test-Path -LiteralPath $Executable) -and (Test-Path -LiteralPath $CleDesinstallation) }
  $cycle.installationSecondes = [math]::Round($chrono.Elapsed.TotalSeconds, 2)
  if ($cycle.installationCode -ne 0) { $cycle.anomalies += "code d'installation $($cycle.installationCode)" }
  if (-not $cycle.installe) { $cycle.anomalies += 'programme absent apres installation' }

  # 2. Lancement en mode rapport.
  $rapport = Join-Path $env:TEMP "poc13-rapport-cycle-$i.json"
  Remove-Item -LiteralPath $rapport -Force -ErrorAction SilentlyContinue
  $cycle.lancementCode = 'non lance'
  $cycle.etats = ''
  if ($cycle.installe) {
    $cycle.lancementCode = Invoke-Processus $Executable "--rapport=`"$rapport`""
    if (Test-Path -LiteralPath $rapport) {
      $resultat = Get-Content -Raw -Encoding UTF8 -LiteralPath $rapport | ConvertFrom-Json
      $cycle.rapport = $resultat
      if (-not $resultat.ok) { $cycle.anomalies += 'rapport non conforme' }
      $etatsCycle = @()
      $fichiers = @()
      if ($resultat.PSObject.Properties['fichiers']) { $fichiers = @($resultat.fichiers) }
      if ($resultat.PSObject.Properties['erreur']) { $cycle.anomalies += "erreur de l'application : $($resultat.erreur)" }
      foreach ($f in $fichiers) {
        $etatsCycle += "$($f.nom)=$($f.etat)"
        if ($f.sha256 -ne $Attendu[$f.nom]) { $cycle.anomalies += "empreinte $($f.nom) differente" }
        $creationPermise = ($i -eq 1) -and ($preuve.donneesAuDepart[$f.nom] -eq 'absent')
        if ($f.etat -ne 'retrouvé' -and -not $creationPermise) { $cycle.anomalies += "$($f.nom) recree au lieu d'etre retrouve" }
      }
      $cycle.etats = $etatsCycle -join ' '
    } else {
      $cycle.anomalies += 'aucun rapport ecrit'
    }
    if ($cycle.lancementCode -ne 0) { $cycle.anomalies += "code de lancement $($cycle.lancementCode)" }
  }

  # 3. Desinstallation silencieuse.
  $cycle.desinstallation = Invoke-Desinstallation
  if (-not $cycle.desinstallation.retire) { $cycle.anomalies += "programme toujours present ($($cycle.desinstallation.code))" }

  # 4. Donnees apres desinstallation.
  $cycle.donneesApres = @{ projet = (Get-Empreinte $Projet); reglages = (Get-Empreinte $Reglages) }
  foreach ($nom in @('projet', 'reglages')) {
    if ($cycle.donneesApres[$nom] -ne $Attendu[$nom]) { $cycle.anomalies += "$nom perdu ou modifie apres desinstallation" }
  }

  $cycle.conforme = ($cycle.anomalies.Count -eq 0)
  $preuve.cycles += $cycle
  $lignes += [pscustomobject]@{
    Cycle          = $i
    Install_s      = $cycle.installationSecondes
    Etats          = $cycle.etats
    Desinstall_s   = $cycle.desinstallation.secondes
    Donnees_apres  = $(if ($cycle.donneesApres.projet -eq $Attendu.projet -and $cycle.donneesApres.reglages -eq $Attendu.reglages) { 'intactes' } else { 'PERDUES' })
    Resultat       = $(if ($cycle.conforme) { 'conforme' } else { 'NON CONFORME : ' + ($cycle.anomalies -join ' ; ') })
  }
}

$preuve.fin = (Get-Date).ToString('o')
$conformes = @($preuve.cycles | Where-Object { $_.conforme }).Count
$preuve.bilan = "$conformes / $Cycles cycles conformes"
$fichierPreuve = Join-Path $DossierPreuves ("cycles-{0}.json" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
$json = $preuve | ConvertTo-Json -Depth 8
[IO.File]::WriteAllText($fichierPreuve, $json, (New-Object Text.UTF8Encoding($false)))

$lignes | Format-Table -AutoSize | Out-String -Width 220 | Write-Host
Write-Host "Bilan : $($preuve.bilan)"
Write-Host "Preuve : $fichierPreuve"
if ($conformes -ne $Cycles) { exit 1 }
exit 0
