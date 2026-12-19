# Lot L10 — Audit des règles du projet (étape L10.01)

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L10 — Réception de la version V0.1                                        |
| Étape     | L10.01 — Audit des exigences de règles du projet                          |
| Date      | 2026-12-19                                                                |
| Branche   | `l10-audit` (depuis `main`, `0db400f`)                                    |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-19) |
| Données   | Fictives uniquement                                                       |

## 2. Périmètre

Après la réception du lot L09, 24 exigences V0.1 restent ouvertes dans
la matrice. Cette étape traite les 16 qui portent sur les règles du
projet et s'appliquent depuis le lot L01 : outillage (008.01 à 008.04,
009.01 à 009.04), méthode (079.01 à 079.04, 080.01) et règles
transversales (003.02, 004.04, 006.03). Les 3 exigences de tests
(075.01, 075.02, 075.04) relèvent de L10.02 ; les 5 de réception finale
(003.01, 003.04, 080.02 à 080.04), de L10.03 à L10.05.

Statuts proposés à l'auteur ; la matrice n'est mise à jour qu'à la
réception.

## 3. Ce que l'étape ajoute au dépôt

| Ajout                                       | Exigence       | Objet                                                                                                         |
| ------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------- |
| `scripts/licenses.mjs`                      | 008.02         | Inventaire des licences livrées ; `--check` refuse un inventaire périmé ou une licence non autorisée          |
| `docs/project/licences.md`                  | 008.02         | Inventaire généré : 172 dépendances, nom, version, licence                                                    |
| `package.json` (modifié)                    | 008.02         | Scripts `licenses` et `check:licenses` ; `check:licenses` ajouté à `pnpm run check`                           |
| `docs/adr/0002-sqlite-driver.md`            | 008.04         | Pilote `node:sqlite` au lieu de `better-sqlite3` prévu : alternatives, impact d'une incompatibilité           |
| `tests/technical/rules.test.ts`             | 009.02, 009.04 | Import interdit refusé par le lint ; fichier sensible suivi refusé, témoins acceptés                          |
| `docs/project/l09-closure.md` (§ 8 modifié) | —              | Rectification : vrais manuscrits interdits tant que les protections du plan (§ 3) ne sont pas vérifiées (D57) |

Mutations : retirer `electron` des imports interdits du noyau, ou
`node:sqlite` de ceux de l'écriture, ou les motifs Word, SQLite et
`manuscripts/` du contrôle des fichiers sensibles, ou son code de
sortie : un essai échoue à chaque fois. Changer une version ou retirer
une ligne de l'inventaire, ou retirer une licence de la liste
autorisée : `check:licenses` échoue.

## 4. Traçabilité des 16 exigences

| Exigence       | Libellé                          | Critère d'acceptation (résumé)                                            | Preuves                                                                                                                                                                                                                                                                                                             | Statut proposé                |
| -------------- | -------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| REQ-FUN-008.01 | Versions verrouillées            | Installation avec lockfile gelé : versions identiques                     | `pnpm install --frozen-lockfile --offline` : rien à changer (2026-12-19) ; `packageManager` et `devEngines` imposent pnpm 11.11.0, `engines` Node 22 ; intégration continue (`.github/workflows/check.yml`) en lockfile gelé, Windows et Linux                                                                      | Validé                        |
| REQ-FUN-008.02 | Inventaire licences              | Inventaire avec nom, version et licence                                   | `docs/project/licences.md` (172 dépendances) ; `check:licenses` dans `pnpm run check` ; mutations § 3                                                                                                                                                                                                               | Validé                        |
| REQ-FUN-008.03 | Prototypes natifs                | Module SQLite chiffré compilé sur Windows : base ouverte, ou jalon bloqué | Dans le périmètre V0.1 : SQLite intégré, sans compilation, ouvert par l'application empaquetée et installée sous Windows (`check:packaged`, `check:installer`) ; le module chiffré relève de POC-03B en V0.3 (plan § 3, ADR-0002 § 5)                                                                               | Validé dans le périmètre V0.1 |
| REQ-FUN-008.04 | Alternative documentée           | Incompatibilité native : ADR décrit alternative et impact                 | ADR-0002 § 3 et § 5 : `better-sqlite3` ou variante chiffrée ; impact limité à `packages/database`, `packages/backup` et au module système                                                                                                                                                                           | Validé                        |
| REQ-FUN-009.01 | Workspaces pnpm                  | Paquets locaux résolus                                                    | `pnpm-workspace.yaml` ; 18 projets du workspace résolus par l'installation gelée ; dépendances `workspace:*` de l'application                                                                                                                                                                                       | Validé                        |
| REQ-FUN-009.02 | Frontières imports               | Import d'infrastructure depuis le domaine : contrôle en échec             | `eslint.config.mjs` (10 règles `roman-studio/boundaries-*` : noyau et base, écriture, schéma partagé, interface, import, sauvegarde, export et son worker, éditeur, fenêtre) ; `tests/technical/rules.test.ts` › le noyau qui importe Electron, l'écriture qui importe la base : contrôle en échec ; témoin accepté | Validé                        |
| REQ-FUN-009.03 | Scripts lint/test/build          | Codes de retour vérifiables                                               | `pnpm run check` (fichiers sensibles, licences, format, lint, types, tests) et scripts `e2e`, `pack:*`, `check:*` de l'application ; exécutés et consignés sous Windows à chaque étape de L03 à L09                                                                                                                 | Validé                        |
| REQ-FUN-009.04 | Exclusion secrets et manuscrits  | Fichier sensible suivi : contrôle Git en échec                            | `scripts/check-sensitive-files.mjs` dans `pnpm run check` (ECT-009) ; `tests/technical/rules.test.ts` › manuscrit Word, dossier des manuscrits, base, sauvegarde et secret suivis : refusés ; témoin accepté                                                                                                        | Validé                        |
| REQ-FUN-079.01 | 20 phases                        | 20 phases uniques                                                         | Cahier V5.0, annexe A28 : phases 1 à 20, distinctes ; plan de pilotage § 1 : phases réparties par version, lots L01 à L10 pour la V0.1                                                                                                                                                                              | Validé                        |
| REQ-FUN-079.02 | Jalons et dépendances            | Jalon dépendant non validé : statut bloqué                                | Matrice, feuille « Lots » : prérequis de chaque lot ; chaque lot ouvert seulement après la réception du précédent (D-décisions de réception) ; vrais manuscrits bloqués tant que leurs conditions manquent (D57) ; preuve documentaire, sans blocage automatique dans la matrice                                    | Validé (preuve documentaire)  |
| REQ-FUN-079.03 | Prototypes anticipés             | Prototype Word planifié avant import réel : résultat exigé                | POC-01A et POC-01B réceptionnés en L02 (`docs/project/l02-closure.md`, D13 à D19) avant l'import Word de L07 et l'export de L09                                                                                                                                                                                     | Validé                        |
| REQ-FUN-079.04 | Git et audits                    | Clôture de phase : commit, audit et preuves référencés                    | `docs/project/l02-closure.md` à `l09-closure.md` : commits de chaque étape, constats, décisions ; dossiers de preuves `l03-acceptance.md` à `l09-acceptance.md`                                                                                                                                                     | Validé                        |
| REQ-FUN-080.01 | Matrice traçabilité              | Exigence 031.04 : règle, test et phase retrouvés                          | Matrice : REQ-FUN-031.04 (feuille « Exigences », V0.6) et TEST-031.04 (feuille « Tests ») ; phase par le chapitre 31 et l'annexe A28 (phase 6)                                                                                                                                                                      | Validé                        |
| REQ-FUN-003.02 | Suggestions séparées             | Correction générée : texte inchangé avant acceptation                     | Dans le périmètre V0.1 : aucune IA ni correction automatique ; seule proposition de changement : le remplacement prévisualisé (`e2e/replace.e2e.ts` › aperçu, rien de coché ; « Annuler » : texte et historique intacts ; seules les occurrences cochées changent)                                                  | Validé dans le périmètre V0.1 |
| REQ-FUN-004.04 | Exclusion collaboration et vente | Menus et trafic : aucun achat ni partage obligatoire                      | `e2e/library.e2e.ts` › création sans compte ni réseau ; `check:network` › aucune connexion externe ; `core/tests/egress.test.ts` › toute sortie refusée en local strict ; aucun menu d'achat, de compte ou de partage                                                                                               | Validé                        |
| REQ-FUN-006.03 | Conservation du canon            | Fait IA contradictoire : canon inchangé                                   | Dans le périmètre V0.1 : aucune IA ; toute modification passe par une commande de l'auteur (bus de commandes, L03) ; aucune source externe possible (`core/tests/egress.test.ts`, `check:network`)                                                                                                                  | Validé dans le périmètre V0.1 |

Bilan proposé : **16 exigences validées**, dont 3 dans le périmètre de
la V0.1 (008.03, 003.02, 006.03), avec leur limite écrite.

## 5. Constats de l'audit

| Réf.   | Constat                                                                                                                                        | Suite proposée                                                                                                                                                       |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L10-C1 | La réception de L09 (§ 8 de `l09-closure.md`, D56) autorisait les vrais manuscrits sans vérifier les protections du plan (§ 3).                | Rectifié (D57). Le poste de l'auteur (Windows 11 Famille) n'a ni BitLocker ni chiffrement de l'appareil : vrais manuscrits interdits ; condition préalable à L10.04. |
| L10-C2 | Aucun inventaire des licences n'existait (008.02).                                                                                             | Créé, contrôlé par `pnpm run check`.                                                                                                                                 |
| L10-C3 | Le passage de `better-sqlite3` (prévu par le protocole POC-03A) à `node:sqlite` n'était consigné dans aucun ADR (008.04).                      | ADR-0002.                                                                                                                                                            |
| L10-C4 | Les contrôles des frontières et des fichiers sensibles fonctionnaient, mais aucun essai ne prouvait qu'ils refusent.                           | `tests/technical/rules.test.ts`.                                                                                                                                     |
| L10-C5 | La feuille « Anomalies » de la matrice (67 entrées, dont PP-001 « Protection SQLite non chiffré ») n'a pas été tenue à jour depuis le lot L01. | À classer avant la décision finale (L10.05, REQ-FUN-080.03).                                                                                                         |

## 6. Condition préalable à l'utilisation réelle (L10.04)

Plan de pilotage, § 3 : SQLite non chiffré n'est autorisé que si
BitLocker, ou une protection équivalente validée, est actif sur tous les
volumes concernés, avec des permissions restrictives, des sauvegardes
externes protégées et des fichiers temporaires dans un espace protégé.
Sinon, données fictives uniquement.

Constat du 2026-12-19 : Windows 11 Famille ; C: et H: (disques internes)
sans BitLocker ; « Chiffrement de l'appareil » absent des paramètres.
Solutions à arbitrer par l'auteur avant L10.04 : passage à Windows 11
Pro (BitLocker), ou volume chiffré dédié (VeraCrypt) pour
`Documents\Roman Studio` et les sauvegardes, à valider comme protection
équivalente. Le second dossier de sauvegarde (clé USB, NAS) doit être
chiffré dans les deux cas (D43 : sauvegardes non chiffrées en V0.1).

## 7. Décision proposée

**D57** — Rectification de D56 (2026-12-19) : les vrais manuscrits
restent interdits tant que les protections du plan de pilotage (§ 3) ne
sont pas vérifiées sur le poste de l'auteur ; constat du jour : non
remplies. D56 reste inchangée dans la matrice, rectifiée par D57.
