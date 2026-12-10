# POC-13 partiel — Rapport de résultats

## 1. Identification

| Propriété          | Valeur                                                     |
| ------------------ | ---------------------------------------------------------- |
| Projet             | Roman Studio                                               |
| Prototype          | POC-13 partiel                                             |
| Intitulé           | Installation, désinstallation et réinstallation sans perte |
| Version cible      | V0.1                                                       |
| Lot                | L02                                                        |
| Version du rapport | 1.0                                                        |
| Statut             | Réceptionné par l'auteur le 2026-12-10 (D23 à D25)         |
| Date               | 2026-12-10                                                 |
| Branche            | `poc-13-install`                                           |

## 2. Références

| Document            | Version | Référence                                                     |
| ------------------- | ------- | ------------------------------------------------------------- |
| Cahier des charges  | V5.0    | Chap. 76 (REQ-FUN-076, RM-076, CA-076, CA-076.01), annexe A29 |
| Plan de pilotage    | V0.3    | § 5 (13 partiel, V0.1), § 6 point 5                           |
| Matrice de pilotage | V0.3    | Prototypes : 13 partiel                                       |
| Conventions         | —       | `docs/prototypes/conventions.md` § 6 (périmètre partiel)      |

Seuil de sortie (plan de pilotage § 5) : « Installation, désinstallation,
réinstallation sans perte ».

## 3. Périmètre partiel

| Inclus                                                   | Exclu (motif)                                                  |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| Installation par utilisateur, sans droits administrateur | Mise à jour et retour arrière (POC-13 complet, A29, V1.0)      |
| Lancement après installation                             | Signature de l'installateur (RM-076 « à étudier », REQ-077.02) |
| Désinstallation : programme, raccourci et clé retirés    | Version portable (REQ-FUN-076.02)                              |
| Conservation des données hors du dossier d'installation  | Assistant de premier lancement (REQ-FUN-076.03)                |
| Réinstallation : données retrouvées, sans réécriture     | Association d'extension (`.rstudio` / `.rsproj` non arbitré)   |
| Cycles répétés (10)                                      | Dépendances optionnelles, Ollama (REQ-FUN-076.04)              |
| Désinstallation avec l'application ouverte               | Windows propre en machine virtuelle (POC-13 complet)           |
| Réinstallation par-dessus une installation existante     |                                                                |

## 4. Environnement

| Élément          | Valeur                                                      |
| ---------------- | ----------------------------------------------------------- |
| Machine          | PC Windows de référence de l'auteur (`pcbureau`)            |
| Système          | Windows 10.0.26300                                          |
| Node / pnpm      | 22.23.5 / 11.11.0                                           |
| Electron         | 45.6.1                                                      |
| Electron Builder | 26.18.0 (via `npx`, version figée), NSIS 3.0.4.1            |
| Installateur     | NSIS `oneClick`, `perMachine: false`, non signé             |
| Données          | Documents sur `H:` (dossier redirigé), `%APPDATA%` sur `C:` |

## 5. Réalisation et essais

| Essai | Code (commit) | Version | Objet                                                                 | Résultat   |
| ----- | ------------- | ------- | --------------------------------------------------------------------- | ---------- |
| 1     | `a95d3ae`     | 0.1.0   | Construction, installation, lancement, désinstallation (manuel)       | Conforme ¹ |
| 2     | `857975e`     | 0.2.0   | Données fictives créées, désinstallation, réinstallation (manuel)     | Conforme   |
| 3     | `c19cbfa`     | 0.3.0   | Script `cycles.ps1` : précondition + 1 cycle, puis série de 10 cycles | 11/11      |
| 3 A   | `c19cbfa`     | 0.3.0   | Désinstallation (Applications installées) avec l'application ouverte  | Conforme   |
| 3 B   | `c19cbfa`     | 0.3.0   | Réinstallation par-dessus une installation existante                  | Conforme   |

¹ Nom technique du dossier d'installation (ANO-13-01, corrigée à l'essai 2).

Chaque cycle automatique : installation silencieuse (`/S`), lancement en
mode rapport (`--rapport=<fichier>`, sans fenêtre), désinstallation
silencieuse (`QuietUninstallString` du registre HKCU), puis contrôle de
l'absence du programme et des empreintes SHA-256 des données.

Preuves (non versionnées, `fixtures/evidence/`) :
`cycles-20261210-111350.json` (précondition + 1 cycle),
`cycles-20261210-111937.json` (10 cycles).

## 6. Critères et résultats

| Critère | Description                                                                        | Résultat         |
| ------- | ---------------------------------------------------------------------------------- | ---------------- |
| C13-01  | Installation dans le profil (`%LOCALAPPDATA%\Programs\roman-studio-poc13`)         | Conforme ²       |
| C13-02  | L'application se lance après installation                                          | Conforme         |
| C13-03  | Désinstallation : programme, raccourci du menu Démarrer et clé de registre retirés | Conforme ³       |
| C13-04  | Données conservées après désinstallation, empreintes identiques                    | Conforme (14/14) |
| C13-05  | Réinstallation : données retrouvées et non réécrites                               | Conforme (14/14) |
| C13-06  | Répétition : 10 cycles consécutifs sans perte                                      | 10/10            |
| C13-07  | Application ouverte pendant la désinstallation : fermée, données intactes          | Conforme         |
| C13-08  | Réinstallation par-dessus une installation existante                               | Conforme         |
| C13-09  | Qualité : Prettier, ESLint, contrôle des fichiers sensibles                        | Conforme         |

² Aucune invite d'élévation pendant les cycles silencieux ; une invite
administrateur a été signalée à l'essai 1 sans que son moment soit
identifié (ANO-13-03).
³ Raccourci vérifié aux essais 1 et 2 ; clé et dossier vérifiés à chaque
cycle par le script.

Mesures (série de 10 cycles, durées incluant l'attente de fin, pas de
250 ms) :

| Opération       | Minimum | Médiane | Maximum |
| --------------- | ------- | ------- | ------- |
| Installation    | 6,41 s  | 6,65 s  | 12,43 s |
| Désinstallation | 3,77 s  | 3,84 s  | 4,25 s  |

Le premier cycle de l'essai 3 (à froid) a pris 24,95 s d'installation et
10,5 s de désinstallation.

## 7. Anomalies et limitations

| Id        | Description                                                                                                                                                                            | Gravité     | Statut                                                   |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------- |
| ANO-13-01 | Dossier d'installation et titre au nom technique `@roman-studiopoc-13-install`                                                                                                         | Mineure     | Corrigée (essai 2 : `productName`, `extraMetadata.name`) |
| ANO-13-02 | SmartScreen à l'installation : installateur non signé                                                                                                                                  | Mineure     | Ouverte, attendue (signature hors périmètre)             |
| ANO-13-03 | Invite administrateur signalée à l'essai 1, moment non identifié ; l'installateur déclare `RequestExecutionLevel user`                                                                 | À qualifier | Ouverte : à observer lors d'une installation manuelle    |
| ANO-13-04 | `pnpm install` (11.11) se bloque à la résolution si Electron Builder 26.18.0 est déclaré en dépendance ; contournement `npx` à version figée, dépendances transitives non verrouillées | Mineure     | Ouverte (reproductibilité)                               |
| ANO-13-05 | `pnpm run dist` n'est pas reproduit en intégration continue ; la dernière étape NSIS exige Windows (ou Wine)                                                                           | Mineure     | Ouverte (limitation)                                     |

Limitations : un seul poste (pas de Windows propre ni de machine
virtuelle), installateur non signé, icône par défaut, menu Electron par
défaut, emplacement des projets fixé (le choix par l'assistant initial
relève de REQ-FUN-076.03).

## 8. Décisions de réception (validées par l'auteur le 2026-12-10)

| Id  | Décision                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D23 | Retenir Electron Builder avec installateur NSIS par utilisateur (`oneClick`, `perMachine: false`), sans droits administrateur, `deleteAppDataOnUninstall: false` : la désinstallation ne supprime aucune donnée. |
| D24 | Données toujours hors du dossier d'installation : projets dans Documents (emplacement à choisir par l'assistant initial plus tard), réglages dans `%APPDATA%\Roman Studio`.                                      |
| D25 | Reporter au POC-13 complet (V1.0) : signature (ANO-13-02), mise à jour et retour arrière, Windows propre en machine virtuelle ; qualifier ANO-13-03 à la prochaine installation manuelle.                        |

Décisions reportées dans la matrice de pilotage le 2026-12-10.
