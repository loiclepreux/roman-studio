# POC-03A — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                                                   |
| -------------------- | ------------------------------------------------------------------------ |
| Projet               | Roman Studio                                                             |
| Prototype            | POC-03A                                                                  |
| Intitulé             | Intégrité SQLite, révisions immuables et FTS5                            |
| Version cible        | V0.1                                                                     |
| Lot                  | L02                                                                      |
| Version du rapport   | 1.0                                                                      |
| Version du protocole | 1.0                                                                      |
| Statut               | Essais conformes, modèle validé (ARB-01) — réception formelle en attente |
| Date                 | 2026-12-07                                                               |
| Branche              | `realign/l02-prototypes`                                                 |

Le prototype n'est **pas** déclaré réussi : le protocole exige une
exécution sur le PC Windows de référence et une validation par l'auteur
(plan de pilotage, § 5). Les résultats ci-dessous sont des preuves
préliminaires obtenues dans un environnement Linux.

## 2. Références

| Document               | Version | Référence                            |
| ---------------------- | ------- | ------------------------------------ |
| Cahier des charges     | V5.0    | Chap. 14, 15, 27, A05, A13, A21, A29 |
| Plan de pilotage       | V0.3    | § 3 (POC-03A), § 4 (révisions), § 5  |
| Matrice de pilotage    | V0.3    | POC 03A, AC-038 à AC-043, D03, D04   |
| Protocole expérimental | 1.0     | `docs/protocol.md`                   |

## 3. Changement de conception

La version précédente du prototype stockait le contenu de chaque chapitre
dans une seule colonne (`chapters.content`, `chapters.rich_content`) et
l'écrasait à chaque sauvegarde. Elle ne couvrait ni les projets, ni les
scènes, ni les blocs, ni les révisions, ni le registre des entités : aucun
des six cas bloquants AC-038 à AC-043 n'était testable. L'autosave avait
été construit avant le modèle de révisions, contrairement à la décision D03.

Le prototype a été refondu :

| Élément              | Réalisation                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| Projets              | Table `projects`, corbeille non destructive                                                      |
| Registre des entités | `entities (id, project_id, kind)` ; tables spécialisées liées par clé composite                  |
| Isolation transitive | Chaque enfant référence `(parent_id, project_id)` ou `(parent_id, manuscript_id)`                |
| Parenté immuable     | Déclencheurs `RS_IMMUTABLE_PARENT`                                                               |
| Blocs                | Identifiant stable `blocks.id`, distinct de l'empreinte du contenu                               |
| Versions de blocs    | `block_versions` immuables, contenu RS-DOC canonique, SHA-256, réutilisation `(bloc, empreinte)` |
| Révisions            | `revisions` immuables, parente obligatoire, séquence croissante : aucun cycle représentable      |
| Manifestes           | Chapitres et scènes par révision ; blocs par **manifeste de scène partagé**                      |
| Contrôle de révision | `expectedRevisionId` → `CONFLICT` sans écrasement (REQ-FUN-014.04)                               |
| Idempotence          | `command_id` unique : une commande rejouée ne crée qu'une révision                               |
| Ancres               | Clés étrangères vers (révision, scène, manifeste, bloc, version)                                 |
| Recherche            | FTS5 sur l'état publié, insensible aux accents, réindexation ciblée dans la transaction          |
| Validation JSON      | Schéma Zod RS-DOC v1 strict + contrôles SQL `json_valid`/`json_extract`                          |
| Migrations           | S1 structure → S2 contraintes → S3 révisions → S4 FTS5, empreintes SHA-256                       |
| Autosave             | Reconstruit au-dessus des révisions (lot d'opérations → une révision)                            |

### Partage structurel des manifestes

La première implémentation recopiait le manifeste complet (tous les blocs)
à chaque révision. Les mesures ont montré qu'elle n'était pas viable :
31,6 Mio pour 2 000 blocs et 41 révisions, enregistrement d'un bloc à
74 ms sur 1 000 blocs (extrapolé au-delà de 350 ms sur 5 000 blocs), et
plus de 1 Go projeté pour CORPUS-014.

Les blocs sont désormais listés dans des **manifestes de scène immuables
et partagés** (`scene_manifests`, `scene_manifest_blocks`). Une révision
ne crée un manifeste que pour les scènes modifiées. Sur CORPUS-014,
100 620 lignes de manifeste remplacent environ 2,6 millions.

## 4. Environnement

| Élément    | Valeur                                        |
| ---------- | --------------------------------------------- |
| Système    | Linux x64 (environnement d'exécution distant) |
| Processeur | Intel Xeon 2,10 GHz, 2 cœurs logiques         |
| Mémoire    | 8 Go                                          |
| Node.js    | 22.23.5                                       |
| SQLite     | 3.54.1 (`node:sqlite`)                        |
| Zod        | 4.6.7                                         |

Réexécution sur le **PC Windows de l'auteur** le 2026-12-07 :
`pnpm run check` (227/227 tests, dont les arrêts brutaux CRIT-014 et
CRIT-015) et `bench` (§ 8). Les caractéristiques matérielles sont
enregistrées dans le fichier de preuve local
`fixtures/evidence/benchmark-2026-12-07T20-33-16.477Z.json` ; elles restent
Le 2026-12-07, l'auteur a confirmé que ce PC est la machine de référence
(A21) : les mesures du § 8.1 sont les mesures officielles de POC-03A.

## 5. Commandes

```bash
pnpm run check                                        # format, lint, types, tests
pnpm --filter @roman-studio/poc-03a-sqlite dev        # démonstration
pnpm --filter @roman-studio/poc-03a-sqlite bench      # CAMP-009 (≈ 4 min)
```

Les preuves de performance sont écrites dans `fixtures/evidence/`
(exclu de Git).

## 6. Synthèse des campagnes

| Campagne | Objet                       | Fichier de test        | Résultat                                   |
| -------- | --------------------------- | ---------------------- | ------------------------------------------ |
| CAMP-001 | Initialisation, connexions  | `storage.test.ts`      | Conforme                                   |
| CAMP-002 | Transactions, interruptions | `storage.test.ts`      | Conforme                                   |
| CAMP-003 | Migrations S1 → S4          | `storage.test.ts`      | Conforme                                   |
| CAMP-004 | Intégrité relationnelle     | `relational.test.ts`   | 24/24 variantes rejetées                   |
| CAMP-005 | Validation JSON             | `json.test.ts`         | 40/40 résultats attendus                   |
| CAMP-006 | Révisions documentaires     | `revisions.test.ts`    | 16/16 variantes ; 101/101 états            |
| CAMP-007 | Accès concurrents           | `concurrency.test.ts`  | 60/60 ; 10 processus parallèles sans perte |
| CAMP-008 | Recherche FTS5              | `search.test.ts`       | 50/50 recherches                           |
| CAMP-009 | Performances                | `scripts/benchmark.ts` | 8/8 sous les seuils                        |
| CAMP-010 | Sécurité, confidentialité   | divers                 | Conforme                                   |
| CAMP-011 | Qualité, reproductibilité   | `pnpm run check`       | Conforme                                   |

Chaque variante relationnelle et de révision vérifie aussi que
l'empreinte logique complète de la base est inchangée après le rejet
(aucune écriture partielle).

## 7. Cas bloquants AC-038 à AC-043

| Critère | Objet                      | Preuves                                                  | Résultat |
| ------- | -------------------------- | -------------------------------------------------------- | -------- |
| AC-038  | Isolation transitive       | INV-012 à INV-015, CRIT-080                              | Conforme |
| AC-039  | Relations interprojets     | INV-016, REV-011                                         | Conforme |
| AC-040  | Cycles de révisions        | REV-001 à REV-007, détection par le contrôle d'intégrité | Conforme |
| AC-041  | Contraintes de valeurs     | INV-005 à INV-011                                        | Conforme |
| AC-042  | Immutabilité de la parenté | INV-017 à INV-020                                        | Conforme |
| AC-043  | Schémas JSON               | JSON-INV-001 à 020, 20 cas valides                       | Conforme |

Interprétation retenue pour INV-019 et INV-020 : l'organisation des
chapitres, scènes et blocs appartient aux révisions (D03). Déplacer une
scène ou un bloc crée une nouvelle révision ; la parenté enregistrée dans
une révision publiée est immuable. L'appartenance d'un élément à son
manuscrit et à son projet ne change jamais.

## 7 bis. Accès concurrents (CAMP-007)

Six configurations, dix répétitions chacune, sur une base fichier en WAL :
une lecture ; deux lectures simultanées ; lecture pendant une écriture ;
deux écrivains (LOCKED puis CONFLICT puis reprise) ; 5 puis 10 connexions
écrivant à partir de la même révision. **60/60 résultats attendus**
(CRIT-066 à 072) : aucune lecture d'état partiel, aucune écriture perdue,
intégrité vérifiée après chaque répétition.

Essai complémentaire : 10 processus Node.js indépendants publient
chacun 20 révisions en parallèle sur le même manuscrit ; les conflits sont
repris par relecture de la révision courante. Résultat : 201 révisions,
dernière écriture de chaque processus présente, intégrité conforme.

## 8. Performances (CAMP-009, CORPUS-014)

### 8.1 PC Windows de référence (2026-12-07) — mesures officielles

Même corpus et même graine ; 274,5 Mio ; génération en 340 s ; contrôle
d'intégrité complet en 10,3 s, sans anomalie. 10 mesures à chaud.

| Critère  | Scénario                                         | Seuil   | Médiane  | Maximum  | Résultat |
| -------- | ------------------------------------------------ | ------- | -------- | -------- | -------- |
| CRIT-081 | Ouverture d'une base volumineuse                 | 1000 ms | 2,0 ms   | 4,1 ms   | Conforme |
| CRIT-082 | Lecture d'un chapitre de 20 000 mots             | 500 ms  | 7,9 ms   | 10,7 ms  | Conforme |
| CRIT-083 | Lecture d'une scène de référence                 | 100 ms  | 0,3 ms   | 0,7 ms   | Conforme |
| CRIT-084 | Lecture d'une fiche personnage                   | 250 ms  | < 0,1 ms | 0,1 ms   | Conforme |
| CRIT-085 | Enregistrement d'un bloc (manuscrit 5 000 blocs) | 100 ms  | 38,8 ms  | 68,6 ms  | Conforme |
| CRIT-086 | Révision de référence (20 blocs)                 | 500 ms  | 74,1 ms  | 120,7 ms | Conforme |
| CRIT-087 | Recherche FTS5 sur base volumineuse              | 500 ms  | 3,4 ms   | 38,5 ms  | Conforme |
| CRIT-088 | Lecture d'une révision historique (5 000 blocs)  | 500 ms  | 74,4 ms  | 85,8 ms  | Conforme |

### 8.2 Environnement Linux de développement (2026-12-07)

Corpus généré : graine 20261207, 5 projets, 11 manuscrits, 50 000 blocs,
2 000 000 de mots, 521 révisions, 1 000 personnages ; 274,6 Mio ;
génération en 238 s ; contrôle d'intégrité complet en 8,3 s, sans anomalie.
10 mesures à chaud par scénario.

| Critère  | Scénario                                         | Seuil   | Médiane  | Maximum  | Résultat |
| -------- | ------------------------------------------------ | ------- | -------- | -------- | -------- |
| CRIT-081 | Ouverture d'une base volumineuse                 | 1000 ms | 0,9 ms   | 2,1 ms   | Conforme |
| CRIT-082 | Lecture d'un chapitre de 20 000 mots             | 500 ms  | 9,2 ms   | 12,8 ms  | Conforme |
| CRIT-083 | Lecture d'une scène de référence                 | 100 ms  | 0,6 ms   | 0,9 ms   | Conforme |
| CRIT-084 | Lecture d'une fiche personnage                   | 250 ms  | < 0,1 ms | 0,1 ms   | Conforme |
| CRIT-085 | Enregistrement d'un bloc (manuscrit 5 000 blocs) | 100 ms  | 46,9 ms  | 60,5 ms  | Conforme |
| CRIT-086 | Révision de référence (20 blocs)                 | 500 ms  | 85,2 ms  | 101,7 ms | Conforme |
| CRIT-087 | Recherche FTS5 sur base volumineuse              | 500 ms  | 6,0 ms   | 57,1 ms  | Conforme |
| CRIT-088 | Lecture d'une révision historique (5 000 blocs)  | 500 ms  | 78,9 ms  | 115,5 ms | Conforme |

Point d'attention : CRIT-085 reste proportionnel au nombre de scènes du
manuscrit (une ligne `revision_scenes` par scène et par révision). Pour un
manuscrit de 10 000 scènes (A21), un partage au niveau des chapitres sera
probablement nécessaire. À mesurer avec POC-12.

## 9. Écarts par rapport au protocole

| Écart                                                                          | Impact                     | Suite proposée                                                                                                                          |
| ------------------------------------------------------------------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Premières mesures sous Linux ; reprises sur le PC Windows de référence (§ 8.1) | Levé                       | —                                                                                                                                       |
| REV-013 : une empreinte bien formée mais fausse n'est pas refusée par SQL      | Détection à la lecture     | Acceptable : SQL ne peut pas calculer SHA-256 sans fonction applicative ; la lecture refuse le bloc, le contrôle d'intégrité le signale |
| Un bloc présent dans deux scènes d'une même révision n'est pas refusé par SQL  | Garanti par le service     | Contrôle d'intégrité `MANIFEST_DUPLICATE_BLOCK`                                                                                         |
| CAMP-012 (facultatif) non exécuté, hormis la taille de base                    | Aucun (facultatif)         | —                                                                                                                                       |
| Résultats attendus FTS dérivés des règles du générateur, pas d'un fichier figé | Reproductible, non archivé | Archiver `fixtures/expected/` sur le PC                                                                                                 |

## 10. Anomalies

| ID      | Gravité | Description                                                                                                                              | Statut                                 |
| ------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| A03A-01 | Majeure | Disque plein : SQLite annulait la transaction et `transaction()` levait une erreur trompeuse (`no such savepoint`) au lieu de `IO_ERROR` | Corrigé                                |
| A03A-02 | Majeure | Manifestes complets à chaque révision : taille et temps d'écriture non viables                                                           | Corrigé (manifestes de scène partagés) |
| A03A-03 | Mineure | `PRAGMA busy_timeout` retourne une colonne `timeout` : contrôle de configuration faussé                                                  | Corrigé                                |

## 11. Limitations

- Pas de chiffrement : conforme à la décision D04 (SQLite non chiffré
  sous conditions) ; SQLCipher relève de POC-03B (V0.3).
- Pas d'actifs binaires (REQ-FUN-015) : hors périmètre de ce prototype.
- Pas d'outbox d'événements (REQ-FUN-012) : la réindexation FTS est faite
  dans la transaction, comme le prévoit le plan de pilotage (§ 2).
- Suppression définitive : aucune ; la corbeille est non destructive et
  les révisions sont immuables. Une procédure de purge contrôlée reste à
  concevoir (rétention REQ-FUN-069.04).

## 12. Conclusion expérimentale

Les hypothèses du protocole sont confirmées dans l'environnement de
test : SQLite (`node:sqlite`) applique l'isolation transitive des
projets, l'immutabilité des révisions et la validation des contrats sans
code applicatif de confiance, et le modèle D03 tient les seuils de
performance à l'échelle de CORPUS-014 grâce au partage des manifestes.

Le modèle a été validé par l'auteur le 2026-12-07 (ARB-01). Les mesures
officielles sur le PC de référence et la campagne concurrente complète
(CAMP-007) sont conformes. Décision proposée : **retenir le modèle**,
sous réserve de la réception formelle par l'auteur.

## 13. Historique

| Version | Date       | Modification        |
| ------- | ---------- | ------------------- |
| 1.0     | 2026-12-07 | Création du rapport |
