# Réalignement du lot L02 sur le référentiel documentaire

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Date      | 2026-12-07                                                   |
| Branche   | `realign/l02-prototypes`                                     |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Statut    | Décisions de l'auteur rendues le 2026-12-07                  |

## 2. Objet

Ce document consigne la revue du dépôt par rapport aux trois documents
de référence, les écarts relevés et leur traitement. Conformément au plan
de pilotage (§ 1, D02), aucun document de référence n'est modifié : les
écarts sont corrigés dans le code ou soumis à arbitrage.

## 3. Synthèse

Le lot L01 est conforme. Le lot L02 avait dérivé : les deux prototypes
engagés ne démontraient pas leurs seuils de sortie, et l'éditeur
développait des fonctions de V0.5. Le réalignement recentre les deux
prototypes sur leurs critères et produit des preuves préliminaires.

## 4. Registre des écarts

| ID      | Référence                               | Écart constaté                                                          | Traitement                                                            | Statut                      |
| ------- | --------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------- |
| ECT-001 | Matrice POC 03A ; AC-038 à AC-043       | Ni projets, ni scènes, ni blocs, ni révisions, ni registre d'entités    | Refonte complète du schéma (S1 → S4)                                  | Corrigé                     |
| ECT-002 | D03 « prototype avant autosave »        | Autosave construit sur un modèle qui écrasait le contenu                | Révisions et manifestes d'abord ; autosave reconstruit dessus         | Corrigé                     |
| ECT-003 | REQ-FUN-027.02 (P0)                     | Aucun identifiant de bloc dans l'éditeur                                | Extension `BlockId` + tests de stabilité                              | Corrigé                     |
| ECT-004 | REQ-FUN-014.04 (P0)                     | Deux sauvegardes concurrentes s'écrasaient                              | `expectedRevisionId` → `CONFLICT`                                     | Corrigé                     |
| ECT-005 | Seuil POC-02 (A29, matrice)             | Aucun test : 100 annuler/rétablir, accents, 20 000 mots                 | `tests/editor.test.ts`                                                | Corrigé (IME manuel ouvert) |
| ECT-006 | Chap. 30 ; POC-06 en V0.5               | Pagination visuelle développée dans POC-02                              | Conservée, gelée ; à reprendre dans POC-06                            | Décidé (ARB-02)             |
| ECT-007 | A29 « lint, tests obligatoires »        | `pnpm check` en échec (8 erreurs de lint, 9 fichiers de tests)          | Tests migrés sur Vitest, lint corrigé                                 | Corrigé                     |
| ECT-008 | A22 « CI lint, typecheck, test, build » | Aucune intégration continue                                             | `.github/workflows/check.yml` (Windows + Linux)                       | Corrigé                     |
| ECT-009 | REQ-FUN-009.04 (P0)                     | Exclusion des fichiers sensibles non contrôlée automatiquement          | `scripts/check-sensitive-files.mjs` dans `pnpm check`                 | Corrigé                     |
| ECT-010 | REQ-FUN-013.04 (P0)                     | CSP de production autorisant `ws://127.0.0.1:*`                         | Directive réservée au serveur de développement                        | Corrigé                     |
| ECT-011 | REQ-FUN-013.01 (P0)                     | Aucune validation Zod                                                   | Schémas Zod RS-DOC et opérations (POC-03A)                            | Partiel (IPC en L03)        |
| ECT-012 | Typecheck des prototypes                | `pnpm typecheck` ignorait les prototypes                                | `typecheck:prototypes` ajouté                                         | Corrigé                     |
| ECT-013 | Statistiques (V0.2, prototype)          | Paragraphes toujours égaux à 1 ; ponctuation comptée comme mots         | Correction et tests                                                   | Corrigé                     |
| ECT-014 | Licence UNLICENSED                      | `poc-02-editor` déclarait ISC                                           | Métadonnées alignées                                                  | Corrigé                     |
| ECT-015 | A21 ; plan § 7                          | Mesures réalisées hors PC Windows de référence                          | `check` et `bench` rejoués sur le PC Windows de référence : conformes | Corrigé                     |
| ECT-016 | A23 Royal Midnight                      | Couleurs du prototype différentes de la palette (`#141820` / `#101622`) | À traiter au lot L05                                                  | Ouvert                      |
| ECT-017 | A22 arborescence                        | `apps/`, `packages/`, `modules/` absents                                | Normal en L02 ; à créer en L03                                        | Sans objet                  |
| ECT-018 | Message du commit `3b7fe3b`             | « complete … SQLite persistence » alors que l'éditeur n'est pas relié   | Rapports de résultats explicites                                      | Corrigé                     |

## 5. Constats de conception issus des essais

1. **Manifestes complets non viables.** Recopier le manifeste de tous les
   blocs à chaque révision coûtait plus de 1 Go projeté pour CORPUS-014 et
   dépassait le seuil CRIT-085. Les manifestes de scène partagés
   ramènent CORPUS-014 à 274,6 Mio et l'enregistrement d'un bloc à 47 ms
   (médiane). Proposition à consigner en V5.1 : contrat de révisions avec
   partage structurel par scène.
2. **Disque plein.** SQLite annule toute la transaction sur `SQLITE_FULL`.
   Le gestionnaire de transactions doit le détecter pour renvoyer
   `IO_ERROR` et ne jamais afficher un faux « enregistré » (CA-027.04).
3. **Mise en forme directe.** Les styles de caractère et de paragraphe
   libres de l'éditeur ne sont pas canoniques en RS-DOC v1 ; ils sont
   signalés comme pertes. Un système de styles sémantiques
   (REQ-FUN-056.01) devra les remplacer.

## 6. Décisions de l'auteur (2026-12-07)

| ID     | Question                                           | Décision                                                                               |
| ------ | -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| ARB-01 | Modèle de révisions à manifestes de scène partagés | **Validé.** À consolider dans le contrat de révisions du cahier des charges V5.1       |
| ARB-02 | Pagination visuelle de POC-02                      | **Conservée**, gelée jusqu'à POC-06 (V0.5) ; aucune évolution avant                    |
| ARB-03 | Paragraphe transformé en citation ou en liste      | **Garde son identifiant** ; implémenté et testé (citation, listes, annulation, retour) |
| ARB-04 | Schéma RS-DOC commun                               | **Oui** : `packages/shared` créé dès le début du lot L03                               |
| ARB-05 | Saisie IME asiatique (CRIT-012)                    | **Hors besoin** : CRIT-012 limité aux touches mortes et à la typographie françaises    |

Ces décisions sont reportées dans la feuille « Décisions » de la matrice
de pilotage (D07 à D11), conformément au plan de pilotage (§ 1 : aucun
document ne modifie silencieusement un autre).

## 6 bis. Arbitrages de POC-01A (validés par l'auteur le 2026-12-08 : D13 à D15)

| ID     | Question                               | Proposition                                                                  |
| ------ | -------------------------------------- | ---------------------------------------------------------------------------- |
| ARB-06 | Rôle de Mammoth                        | Analyse OOXML directe principale ; Mammoth en conversion comparative         |
| ARB-07 | Tableaux, images, notes hors RS-DOC v1 | Annexe du paquet d'importation (N2) ; RS-DOC v2 dans `packages/shared` (L03) |
| ARB-08 | Correctif de POC-02                    | Exposant, indice et retrait sémantique acceptés par l'éditeur (additif)      |

Justifications : `prototypes/poc-01a-docx-import/docs/results.md`, § 2.

## 6 ter. Arbitrages de POC-01B (validés par l'auteur le 2026-12-08 : D16 à D19)

| ID     | Question                    | Proposition                                                                            |
| ------ | --------------------------- | -------------------------------------------------------------------------------------- |
| ARB-09 | Moteur de génération        | Bibliothèque `docx` 9.16.2 derrière un adaptateur ; validation par un code distinct    |
| ARB-10 | Illustrations               | PNG, JPEG, GIF, BMP ; SVG avec repli ; WebP, TIFF, EMF, WMF déclarés non exportés      |
| ARB-11 | Persistance de l'annexe D14 | Migration S7 `annexes` (révision → annexe) en L03, avec le RS-DOC v2                   |
| ARB-12 | Reproductibilité            | Logique en L02 ; post-traitement déterministe en L03 si l'empreinte binaire est exigée |

Justifications : `prototypes/poc-01b-docx-export/docs/results.md`, § 2.

## 6 quater. Décisions de réception de POC-14A (validées par l'auteur le 2026-12-09 : D20 à D22)

| ID  | Objet                 | Décision                                                                                                  |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------- |
| D20 | Moteur d'exportation  | HTML/CSS paginé → Chromium isolé (Electron) → pdf-lib ; Noto Serif incorporée, police de secours déclarée |
| D21 | Validation des PDF    | Validateur indépendant (pdf.js, pdf-lib), règles T1 à T8 et G1, exécuté avant toute publication           |
| D22 | Limitations acceptées | Notes, liens, tableaux imbriqués, émojis composés non copiables sous Windows ; PERF-001 sous surveillance |

Justifications : `prototypes/poc-14a-pdf-export/docs/results.md`, § 5 et 6.

## 6 quinquies. Décisions de réception de POC-13 partiel (validées par l'auteur le 2026-12-10 : D23 à D25)

| ID  | Objet                     | Décision                                                                                                          |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| D23 | Installateur Windows      | Electron Builder, NSIS par utilisateur, sans droits administrateur ; la désinstallation ne supprime aucune donnée |
| D24 | Emplacement des données   | Toujours hors du dossier d'installation : projets dans Documents, réglages dans %APPDATA%                         |
| D25 | Reports au POC-13 complet | Signature, mise à jour et retour arrière, Windows propre en machine virtuelle ; ANO-13-03 à qualifier             |

Justifications : `prototypes/poc-13-install/docs/results.md`, § 6 à 8.

## 7. Prochaines étapes

1. ~~Exécuter `pnpm run check` et `bench` sur le PC Windows~~ : fait le 2026-12-07, conforme.
2. ~~Essais manuels de POC-02~~ : 8/8 conformes ; sécurité du collage automatisée (12/12). Mesures CRIT-025 à 027 conformes après correction de A02-06 (saisie : médiane 3,4 ms au lieu de 130 ms).
3. ~~Compléter CAMP-007~~ : 60/60 et 10 processus parallèles conformes.
4. ~~Arbitrages ARB-01 à ARB-05~~ : rendus le 2026-12-07. POC-02 et POC-03A réceptionnés le 2026-12-07 ; décisions D07 à D11 reportées dans la matrice.
5. ~~POC-05, POC-01A et POC-01B~~ : réceptionnés le 2026-12-08 (D12 à D19).
6. ~~POC-14A (PDF simple)~~ : réceptionné le 2026-12-09 (D20 à D22).
7. ~~POC-13 partiel (installation Windows)~~ : réceptionné le 2026-12-10 (D23 à D25).
8. Clôturer le lot L02 et préparer le lot L03.
