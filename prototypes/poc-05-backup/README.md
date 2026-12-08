# POC-05 — Sauvegarde et restauration `.rsbackup`

Prototype du lot L02, sur **données exclusivement fictives**.

Il vérifie qu'un espace de travail Roman Studio (base SQLite du POC-03A,
ressources, métadonnées, révisions, snapshots) peut être sauvegardé dans
une archive vérifiable, restauré sans jamais exposer un état hybride, et
récupéré après une interruption à n'importe quelle étape.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Format `.rsbackup` (version 1)

```text
roman-studio-AAAAMMJJ-HHMMSS-<id>.rsbackup      archive ZIP (deflate)
├─ manifest.json                                manifeste strict (Zod)
├─ checksums.json                               SHA-256 de chaque fichier et du manifeste
├─ database/roman-studio.sqlite                 copie cohérente (API backup, mode DELETE)
├─ assets/{images,covers,maps,documents}/…      ressources référencées par la table assets
└─ metadata/{project.json,settings.json}
roman-studio-…rsbackup.sha256                   empreinte de l'archive entière (rotation)
roman-studio-…rsbackup.keep                     facultatif : archive protégée de la rotation
```

## Garanties

| Étape        | Mécanisme                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capture      | `node:sqlite` `backup()` en une étape (pas de redémarrage sur écriture concurrente) ; verrou de capture : suppression de ressource refusée (`LOCKED`)     |
| Écriture     | `.partial` → vérification complète de l'archive écrite → empreinte → renommage atomique ; rotation seulement après publication                            |
| Lecture      | Inventaire complet avant toute extraction : noms, chemins, liens, chiffrement, méthodes, tailles, ratio, collisions ; CRC et SHA-256 recalculés           |
| Contrôle     | `integrity_check`, `foreign_key_check`, migrations reconnues, contrôles d'intégrité du POC-03A, références ressources ↔ fichiers dans les deux sens       |
| Restauration | Extraction dans une zone isolée → vérification → espace actif déplacé en reprise → bascule → contrôle rapide → validation ; retour arrière avant commit   |
| Reprise      | Journal d'opération persistant ; `recoverOperations` termine ou annule chaque opération selon sa phase et l'état réel des fichiers                        |
| Rotation     | GFS 7 quotidiennes / 4 hebdomadaires / 6 mensuelles ; seules les archives valides (empreinte conforme) sont candidates ; `.keep` et la dernière protégées |

## Commandes

Depuis la racine du dépôt :

```bash
pnpm run check                                         # tests compris
pnpm --filter @roman-studio/poc-05-backup dev          # démonstration
pnpm --filter @roman-studio/poc-05-backup bench:small  # mesures rapides
pnpm --filter @roman-studio/poc-05-backup bench        # CAMP-012, volumes complets (≈ 15 Go temporaires)
pnpm --filter @roman-studio/poc-05-backup bench --profiles=minimal,standard,illustrated
```

`POC05_REPETITIONS=3 pnpm exec vitest run prototypes/poc-05-backup` réduit
les campagnes d'interruption (10 par défaut, conforme au protocole).

## Structure

```text
src/backupService.ts      sauvegarde (étapes, progression, annulation, rotation)
src/restoreService.ts     restauration isolée, bascule, retour arrière
src/recovery.ts           reprise après interruption (journal + état du disque)
src/retention.ts          inventaire et rotation GFS
src/archive/              écriture ZIP, lecture contrôlée, validation complète
src/security/             politique des chemins d'archive et des destinations
src/manifest.ts           schémas Zod du manifeste et des empreintes
src/fileSystem.ts         système de fichiers réel et injection de pannes
src/faults.ts             points d'interruption déterministes
src/workspace/            espace de travail (migration S5 : assets, snapshots)
fixtures/generators/      corpus fictifs déterministes (CORPUS-001 à 007, 017)
scripts/benchmark.ts      mesures CAMP-012
tests/                    campagnes du protocole (voir docs/results.md)
```

Les fichiers générés (`fixtures/evidence/`, archives, bases) sont exclus
de Git.
