# POC-05 — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                   |
| -------------------- | ---------------------------------------- |
| Projet               | Roman Studio                             |
| Prototype            | POC-05                                   |
| Intitulé             | Sauvegarde et restauration des données   |
| Version cible        | V0.1                                     |
| Lot                  | L02                                      |
| Version du rapport   | 1.0                                      |
| Version du protocole | 1.0                                      |
| Statut               | En attente d'exécution sur le PC Windows |
| Date                 | 2026-12-08                               |
| Branche              | `poc-05-backup`                          |

Le prototype n'est **pas** déclaré réussi : le protocole exige une
exécution sur le PC Windows de référence et une réception par l'auteur
(plan de pilotage, § 5). Les résultats ci-dessous sont des preuves
préliminaires obtenues dans un environnement Linux (2 cœurs, 8 Gio,
Node 22.23.5).

## 2. Références

| Document               | Version | Référence                         |
| ---------------------- | ------- | --------------------------------- |
| Cahier des charges     | V5.0    | Annexe A29, chap. 27              |
| Plan de pilotage       | V0.3    | § 3 (POC-05), § 5                 |
| Matrice de pilotage    | V0.3    | POC 05                            |
| Protocole expérimental | 1.0     | `docs/protocol.md`                |
| Base de données        | —       | POC-03A (migrations S1 à S4) + S5 |

## 3. Réalisation

| Élément        | Réalisation                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| Espace         | `database/`, `assets/{images,covers,maps,documents}`, `metadata/` ; migration S5 : tables `assets`, `snapshots` |
| Format         | ZIP deflate, `manifest.json` strict (Zod), `checksums.json` (SHA-256 par fichier, manifeste compris)            |
| Capture SQLite | API `backup()` de `node:sqlite` en une seule étape, copie basculée en mode `DELETE` (autonome, sans WAL)        |
| Cohérence      | Verrou de capture : suppression de ressource refusée pendant la sauvegarde ; fichier écrit avant sa ligne       |
| Publication    | `.partial`, relecture et validation complètes, empreinte `.sha256`, renommage atomique, `fsync` du répertoire   |
| Lecture        | yauzl, inventaire complet avant extraction ; limites d'entrées, de tailles, de ratio, de profondeur             |
| Restauration   | Zone isolée → validation → espace actif en reprise → bascule → contrôle rapide → validation ; retour arrière    |
| Reprise        | Journal persistant (`runtime/operations`), décision selon la phase **et** l'état réel du disque                 |
| Rotation       | GFS 7/4/6, archives valides seulement, `.keep`, archive tout juste publiée toujours protégée                    |
| Erreurs        | Codes typés : `NO_SPACE`, `PERMISSION`, `LOCKED`, `IO_ERROR`, `CANCELLED`, `INTEGRITY`, `UNSAFE_ARCHIVE`, etc.  |
| Oracle         | Empreinte indépendante de l'espace (tables, fichiers) ; constructeur ZIP brut pour les archives malveillantes   |

## 4. Campagnes

| Campagne | Objet                         | Corpus             | Essais                                       | Résultat   |
| -------- | ----------------------------- | ------------------ | -------------------------------------------- | ---------- |
| CAMP-001 | Création                      | 001 à 008          | Contenu, manifeste, identifiants, horodatage | Conforme   |
| CAMP-002 | Intégrité                     | 009, 010           | ARC-001 à 020, MAN-001 à 020 (43 essais)     | Conforme   |
| CAMP-003 | Destinations                  | 014                | Absente, fichier, lecture seule, interdite   | Conforme   |
| CAMP-004 | Restauration                  | 016                | REST-001 à 010, identité par oracle          | Conforme ¹ |
| CAMP-005 | Rotation                      | 015                | 60 valides + 31 non valides, oracle GFS      | Conforme   |
| CAMP-006 | Interruptions de sauvegarde   | 012                | 10 points × 10 (`process.exit`)              | 100/100    |
| CAMP-007 | Interruptions de restauration | 013                | 12 points × 10                               | 120/120    |
| CAMP-008 | Erreurs de stockage           | 014                | 14 pannes × 10, nettoyage, rotation          | Conforme   |
| CAMP-009 | Concurrence SQLite            | 008                | 6 scénarios × 10                             | 60/60      |
| CAMP-010 | Sécurité des archives         | 011                | SEC-001 à 025 (39 essais)                    | Conforme   |
| CAMP-011 | Confidentialité               | tous               | Aucun fichier `-wal`, `-shm`, verrou, secret | Conforme   |
| CAMP-012 | Performances                  | 002, 003, 004, 017 | Voir § 5                                     | Conforme   |
| CAMP-013 | Qualité technique             | prototype          | TypeScript, ESLint, Prettier, 147 tests      | Conforme ² |

¹ Les profils saga, multiprojets et historique sont restaurés à volume
réduit dans les tests ; les volumes complets sont mesurés par le banc
pour les corpus 002, 003, 004 et 017.
² CRIT-172 (Electron/Windows) non évalué : voir § 7.

## 5. Mesures (CAMP-012, Linux, volumes du protocole)

| Critère  | Corpus     | Opération    | Essais | Médiane  | Maximum  | Seuil | Résultat |
| -------- | ---------- | ------------ | ------ | -------- | -------- | ----- | -------- |
| CRIT-147 | minimal    | sauvegarde   | 10     | 0,09 s   | 0,12 s   | 5 s   | Conforme |
| CRIT-148 | minimal    | restauration | 10     | 0,03 s   | 0,04 s   | 5 s   | Conforme |
| CRIT-149 | standard   | sauvegarde   | 5      | 2,34 s   | 2,56 s   | 15 s  | Conforme |
| CRIT-151 | standard   | vérification | 5      | 0,41 s   | 0,45 s   | 10 s  | Conforme |
| CRIT-150 | standard   | restauration | 5      | 0,60 s   | 0,64 s   | 15 s  | Conforme |
| CRIT-152 | illustré   | sauvegarde   | 3      | 17,26 s  | 18,16 s  | 60 s  | Conforme |
| CRIT-154 | illustré   | vérification | 3      | 1,79 s   | 1,86 s   | 30 s  | Conforme |
| CRIT-153 | illustré   | restauration | 3      | 3,60 s   | 3,69 s   | 60 s  | Conforme |
| CRIT-155 | volumineux | sauvegarde   | 1      | 213,98 s | 213,98 s | 600 s | Conforme |
| CRIT-157 | volumineux | vérification | 1      | 33,33 s  | 33,33 s  | 300 s | Conforme |
| CRIT-156 | volumineux | restauration | 1      | 43,10 s  | 43,10 s  | 600 s | Conforme |

CRIT-158 — taille des archives :

| Corpus     | Source      | Archive     | Rapport |
| ---------- | ----------- | ----------- | ------- |
| minimal    | 1,3 Mio     | 0,7 Mio     | 56 %    |
| standard   | 56,0 Mio    | 38,1 Mio    | 68 %    |
| illustré   | 490,2 Mio   | 362,1 Mio   | 74 %    |
| volumineux | 5 014,0 Mio | 3 657,2 Mio | 73 %    |

Le corpus volumineux (5 000 ressources, 5 Go) est généré en 261 s ; sa
sauvegarde est dominée par la compression deflate (≈ 23 Mio/s sur
2 cœurs). Les ressources générées sont aux trois quarts incompressibles (bruit
déterministe), pour approcher des images réelles.

CRIT-159 à 161 (progression monotone, 100 % seulement à la fin,
annulation hors phase critique) sont vérifiés par les tests.

## 6. Anomalies détectées et corrigées

| ID     | Gravité | Constat                                                                                                            | Correction                                                         |
| ------ | ------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| A05-01 | G1      | Écritures fréquentes pendant la sauvegarde : la copie SQLite (100 pages par étape) redémarrait sans fin (CRIT-109) | Copie en une seule étape sous une même transaction de lecture      |
| A05-02 | G1      | Deux sauvegardes dans la même seconde : la rotation pouvait supprimer celle qui venait d'être publiée (CRIT-060)   | Archive publiée explicitement protégée ; essai dédié               |
| A05-03 | G2      | Erreur de lecture d'une ressource ou annulation : l'écriture ZIP restait bloquée                                   | Attente interrompue au premier échec                               |
| A05-04 | G2      | Erreur système non typée lors de la création de la zone de restauration                                            | Toute erreur convertie en code typé à la frontière des services    |
| A05-05 | G2      | Nettoyage ou rotation en échec après publication : sauvegarde déclarée en échec alors qu'elle était valide         | `cleanupPending` et `rotationError` signalés, sauvegarde conservée |

## 7. Limites et points ouverts

1. **PC Windows de référence.** Toutes les campagnes doivent être
   rejouées sous Windows (verrous de fichiers, renommages, chemins
   réservés, `fsync` de répertoire sans effet sous Windows).
2. **CRIT-172 Electron.** Le prototype tourne sous Node 22 ; son
   intégration dans le processus principal Electron reste à vérifier.
3. **Worker Threads (TECH-012).** Non implémentés : la compression
   s'exécute en flux dans le processus. À évaluer si la sauvegarde
   bloque l'interface dans l'application.
4. **USB et NAS réels (CRIT-173 à 176).** Non testés (essais
   complémentaires, NAS suspendu par le protocole).
5. **Chiffrement.** Hors périmètre : les archives chiffrées sont
   rejetées (CRIT-135).
6. **Arrêt brutal du système.** Les interruptions sont simulées par
   arrêt du processus ; une coupure d'alimentation n'est pas testée.

## 8. Décision proposée

Faisabilité du format `.rsbackup` démontrée sous Linux. Réception
soumise à l'exécution des tests et du banc sur le PC Windows de
référence, puis à la validation de l'auteur.
