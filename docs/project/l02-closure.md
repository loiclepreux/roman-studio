# Clôture du lot L02 — Prototypes techniques

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L02 — Prototypes techniques                                  |
| Version   | V0.1                                                         |
| Date      | 2026-12-12                                                   |
| Branche   | `l02-closure`                                                |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Statut    | Réceptionné par l'auteur le 2026-12-12                       |

## 2. Critère de réception du lot

Plan de pilotage V0.3, § 10 : « Sept entrées POC V0.1 : rapports sur
données fictives ; modèle de révisions éprouvé ». L02 est un lot de
prototypes, pas un lot de livraison fonctionnelle : aucune exigence n'y
est validée intégralement (matrice, « Lignes » : 0).

## 3. Contrôles réalisés

| POC            | Objet                      | Réception  | Décisions | Rapport                                          |
| -------------- | -------------------------- | ---------- | --------- | ------------------------------------------------ |
| POC-02         | Éditeur / RS-DOC           | 2026-12-07 | D07 à D11 | `prototypes/poc-02-editor/docs/results.md`       |
| POC-03A        | Intégrité SQLite           | 2026-12-07 | D07 à D11 | `prototypes/poc-03a-sqlite/docs/results.md`      |
| POC-05         | Sauvegarde et restauration | 2026-12-08 | D12       | `prototypes/poc-05-backup/docs/results.md`       |
| POC-01A        | Importation Word           | 2026-12-08 | D13 à D15 | `prototypes/poc-01a-docx-import/docs/results.md` |
| POC-01B        | Exportation Word           | 2026-12-08 | D16 à D19 | `prototypes/poc-01b-docx-export/docs/results.md` |
| POC-14A        | Exportation PDF simple     | 2026-12-09 | D20 à D22 | `prototypes/poc-14a-pdf-export/docs/results.md`  |
| POC-13 partiel | Installation Windows       | 2026-12-10 | D23 à D25 | `prototypes/poc-13-install/docs/results.md`      |

Toutes les campagnes ont été exécutées sur données fictives et rejouées
sur le PC Windows de référence (A21). Dernier contrôle complet :
`pnpm run check` conforme sous Windows le 2026-12-09 (1 146 essais), puis
sous Linux le 2026-12-10 avec POC-13 partiel ajouté (1 144 essais).

Modèle de révisions : manifestes de scène partagés, éprouvé par POC-03A
(CORPUS-014 ramené à 274,6 Mio, enregistrement d'un bloc en 47 ms en
médiane) et validé par l'auteur (ARB-01, D07).

## 4. Résultats observés

| Critère                                         | Résultat                             |
| ----------------------------------------------- | ------------------------------------ |
| Sept entrées POC V0.1 réceptionnées             | 7/7                                  |
| Rapports sur données fictives                   | 7/7                                  |
| Modèle de révisions éprouvé                     | Oui                                  |
| Matrice à jour (feuilles Prototypes, Décisions) | Oui (revue du 2026-12-10, D07 à D25) |

## 5. Points reportés aux lots suivants

| Origine               | Point                                                                                | Lot cible                        |
| --------------------- | ------------------------------------------------------------------------------------ | -------------------------------- |
| ARB-04 (D10), ECT-017 | Arborescence `apps/`, `packages/`, `modules/` ; schéma RS-DOC dans `packages/shared` | L03                              |
| ARB-07 (D14)          | RS-DOC v2 (tableaux, images, notes) dans `packages/shared`                           | L03                              |
| ARB-11 (D18)          | Migration S7 `annexes` (révision → annexe)                                           | L03                              |
| ARB-12 (D19)          | Post-traitement DOCX déterministe, si l'empreinte binaire est exigée                 | L03                              |
| ECT-011               | Validation Zod de l'IPC                                                              | L03                              |
| Constat 2 (§ 5)       | Disque plein : `SQLITE_FULL` → `IO_ERROR`, jamais de faux « enregistré »             | L04                              |
| ECT-016               | Palette Royal Midnight                                                               | L05                              |
| Constat 3 (§ 5)       | Styles sémantiques à la place de la mise en forme directe (REQ-FUN-056.01)           | L06                              |
| D22                   | PERF-001 sous surveillance (1,94 s pour 2 s)                                         | L09                              |
| D25                   | Signature, mise à jour et retour arrière, Windows propre ; ANO-13-03 à qualifier     | POC-13 complet (V1.0)            |
| ARB-01 (D07)          | Contrat de révisions à consolider dans le cahier des charges V5.1                    | Hors lot (document de référence) |

Les références « Constat » renvoient à `docs/project/l02-realignment.md`.

## 6. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte. Restent ouvertes, sans effet sur la
réception du lot : ANO-13-02 à ANO-13-05 (POC-13 partiel), ECT-005
(essai IME manuel, limité par ARB-05 aux touches mortes françaises),
ECT-016 (palette). Les prototypes restent des preuves de faisabilité :
aucun code de `prototypes/` n'est livré tel quel ; il est repris dans
le socle à partir de L03.

## 7. Décision de réception

Lot L02 réceptionné par l'auteur le 2026-12-12 (D26), sans réserve bloquante.
Les points du § 5 sont reportés aux lots indiqués.

## 8. Prochaine étape

Lot L03 — Socle applicatif et noyau (plan de pilotage, § 10 : « Fenêtre
Electron, IPC sécurisé et noyau minimal testés »), en commençant par
`packages/shared` (ARB-04).
