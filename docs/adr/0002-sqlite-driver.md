# ADR-0002 — Pilote SQLite : module intégré `node:sqlite`

## Métadonnées

| Propriété             | Valeur                                            |
| --------------------- | ------------------------------------------------- |
| Identifiant           | ADR-0002                                          |
| Statut                | Acceptée                                          |
| Implémentation        | Réalisée (V0.1)                                   |
| Date de création      | 2026-12-19                                        |
| Date de décision      | 2026-12-07 (POC-03A), consignée le 2026-12-19     |
| Dernière modification | 2026-12-19                                        |
| Version cible         | V0.1 et V0.2 ; à réévaluer avant V0.3 (SQLCipher) |
| Lot concerné          | L02 (POC-03A), L03 à L09 ; consigné en L10.01     |
| Périmètre             | Persistance (`packages/database`, `backup`)       |
| Exigences             | REQ-FUN-008.03, REQ-FUN-008.04                    |
| Responsable           | Responsable du projet                             |

## 1. Contexte

L'ADR-0001 (§ 7.2 et § 8.5) retient SQLite comme moteur de persistance
et laisse le choix du pilote aux prototypes. Le protocole de POC-03A
(§ 15) prévoyait :

| Pilote           | Rôle prévu           |
| ---------------- | -------------------- |
| `better-sqlite3` | Pilote principal     |
| `node:sqlite`    | Première alternative |
| `sqlite3`        | Seconde alternative  |

POC-03A a été réalisé avec `node:sqlite` (SQLite 3.54.1), et ce pilote
a été repris par le socle (L03.03) puis par tous les lots suivants. Ce
changement par rapport au protocole n'avait pas été consigné dans un
ADR : constat de l'audit L10.01 (REQ-FUN-008.04).

## 2. Décision

Roman Studio V0.1 utilise le module `node:sqlite` fourni par Node.js et
par Electron, sans module natif à compiler.

Conditions d'application :

- base non chiffrée, autorisée seulement sous les protections du plan
  de pilotage (§ 3) : chiffrement du disque, permissions, sauvegardes
  externes protégées ; sinon données fictives uniquement ;
- aucune dépendance native dans l'application : seul le téléchargement
  d'Electron est autorisé à l'installation (`pnpm-workspace.yaml`).

## 3. Alternatives

| Critère                    | `node:sqlite` (retenu)                                                                    | `better-sqlite3`                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Compilation                | Aucune : intégré à Node.js et à Electron                                                  | Module natif à recompiler pour chaque version d'Electron (outils C++ Windows) |
| Installation reproductible | Lockfile gelé suffit                                                                      | Binaires précompilés ou chaîne de compilation à maintenir                     |
| Maturité de l'API          | Marquée « expérimentale » par Node.js (avertissement)                                     | Stable, très utilisée                                                         |
| Version de SQLite          | Celle embarquée par Node.js et Electron                                                   | Choisie avec le paquet                                                        |
| Chiffrement (SQLCipher)    | Impossible                                                                                | Possible avec une variante chiffrée (module natif)                            |
| Fonctions utilisées        | Transactions, clés étrangères, FTS5, JSON, sauvegarde                                     | Équivalentes                                                                  |
| Preuves                    | POC-03A et L03 à L09 : contrôle complet, application empaquetée et installée sous Windows | Non expérimenté                                                               |

`sqlite3` (asynchrone, natif) n'a pas été retenu : même contrainte de
compilation et modèle asynchrone moins adapté aux transactions courtes.

## 4. Justification

- Pas de compilation native : l'installation et l'empaquetage sous
  Windows restent reproductibles (REQ-FUN-008.01) et la surface
  d'attaque des scripts d'installation reste minimale.
- Les seuils de POC-03A (contraintes, transactions, migrations,
  concurrence, performances) sont atteints avec ce pilote.
- L'application empaquetée et installée ouvre sa base sous Windows
  (`check:packaged`, `check:installer` : « écran du socle : schéma 14 »).

## 5. Conséquences et impact d'une incompatibilité

- **Avertissement « expérimental »** : masqué dans les essais, sans
  effet sur le fonctionnement. Un changement d'API de `node:sqlite` à
  une mise à jour d'Electron serait détecté par le contrôle complet,
  qui exerce la base dans le processus Electron réel.
- **Version de SQLite liée à Electron** : une mise à jour d'Electron
  peut changer la version de SQLite ; les migrations et le contrôle
  d'intégrité au démarrage (L04) protègent la base.
- **Incompatibilité native simulée** (REQ-FUN-008.04) : si `node:sqlite`
  devenait inutilisable, l'alternative est `better-sqlite3` (ou sa
  variante chiffrée). L'impact est limité au paquet
  `packages/database`, à `packages/backup` (relecture et restauration
  des bases) et au module système de l'application, seuls à importer
  `node:sqlite` ; les autres paquets passent par leurs fonctions. Il
  faudrait ajouter la recompilation native à l'empaquetage et
  autoriser son script d'installation.
- **Chiffrement en V0.3** : `node:sqlite` ne permet pas SQLCipher. Le
  prototype POC-03B (V0.3) devra compiler un module chiffré sur le PC
  Windows de référence, ouvrir la base ou bloquer le jalon
  (REQ-FUN-008.03), et tester la migration et le retour arrière sur
  une copie (plan de pilotage § 3). Cet ADR sera alors remplacé ou
  complété.

## 6. Validation

Décision prise pendant POC-03A (2026-12-07), confirmée par la
réception des lots L03 à L09 ; consignée et validée par l'auteur à
l'étape L10.01.
