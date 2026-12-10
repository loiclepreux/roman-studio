# POC-13 partiel — Installation, désinstallation et réinstallation sans perte

Prototype du lot L02 (version cible V0.1), sur **données exclusivement fictives**.

Il vérifie qu'une application Electron empaquetée avec Electron Builder
(installateur NSIS) peut être installée sous Windows sans droits
administrateur, désinstallée puis réinstallée sans perdre les données
de l'utilisateur, conservées hors du dossier d'installation.

- Résultats : [`docs/results.md`](docs/results.md)

## Périmètre partiel

Inclus : installation par utilisateur, lancement, désinstallation,
réinstallation, conservation des données, cycles répétés, désinstallation
avec l'application ouverte, réinstallation par-dessus une installation
existante.

Exclus (POC-13 complet, V1.0, ou autres exigences) : mise à jour et
retour arrière, signature de l'installateur, version portable, assistant
de premier lancement, association d'extension de fichier, dépendances
optionnelles (Ollama), essai sur Windows propre en machine virtuelle.

## Données fictives écrites par l'application

| Donnée           | Emplacement                                           | SHA-256 attendu      |
| ---------------- | ----------------------------------------------------- | -------------------- |
| Projet fictif    | `Documents\Roman Studio POC-13\projet-fictif-01.json` | `c9516ed3…464801ffd` |
| Réglages fictifs | `%APPDATA%\Roman Studio POC-13\reglages-fictifs.json` | `ad511833…adb43c9eb` |

Un fichier existant n'est jamais réécrit : l'application le relit et
compare son empreinte au contenu d'origine.

## Commandes

Depuis `prototypes/poc-13-install` :

```bash
pnpm run start   # lancer l'application sans l'installer
pnpm run dist    # construire release/Roman Studio POC-13 Setup <version>.exe
```

Electron Builder 26.18.0 est appelé par `npx` avec sa version figée :
déclaré comme dépendance, il bloque `pnpm install` (pnpm 11.11, voir
ANO-13-04).

Cycles automatiques, depuis la racine du dépôt (Windows PowerShell 5.1) :

```bash
MSYS2_ARG_CONV_EXCL='*' powershell.exe -NoProfile -ExecutionPolicy Bypass \
  -File prototypes/poc-13-install/scripts/cycles.ps1 \
  -Installateur "prototypes/poc-13-install/release/Roman Studio POC-13 Setup 0.3.0.exe" -Cycles 10
```

Preuve écrite dans `fixtures/evidence/cycles-<horodatage>.json`
(dossier ignoré par Git), comme le dossier `release/`.

## Structure

```text
src/main.cjs          application d'essai (fenêtre ou mode --rapport=<fichier>)
scripts/cycles.ps1    cycles installation / vérification / désinstallation / vérification
package.json          configuration Electron Builder (NSIS par utilisateur, données conservées)
docs/results.md       rapport de résultats
```
