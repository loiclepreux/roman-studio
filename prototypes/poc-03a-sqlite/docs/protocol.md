# POC-03A — Protocole expérimental

## 1. Identification

| Propriété            | Valeur                                        |
| -------------------- | --------------------------------------------- |
| Projet               | Roman Studio                                  |
| Prototype            | POC-03A                                       |
| Intitulé             | SQLite, transactions et intégrité des données |
| Version cible        | V0.1                                          |
| Lot                  | L02                                           |
| Version du protocole | 1.0                                           |
| Statut               | Approuvé — préparation expérimentale          |
| Date de création     | 04/12/2026                                    |
| Date de validation   | 04/12/2026                                    |
| Responsable          | Auteur du projet                              |

## 2. Objet du protocole

Démontrer la faisabilité du stockage relationnel local de Roman Studio.

Vérifier SQLite, les transactions, les migrations, les contraintes
relationnelles, les révisions documentaires et la recherche FTS5.

La décision attendue porte sur l'acceptation du pilote principal,
l'expérimentation d'une alternative ou le rejet de la solution.

Aucun résultat expérimental n'est disponible à ce stade.

## 3. Problématique technique

Roman Studio doit préserver les données des projets et des manuscrits
malgré les erreurs applicatives, les violations de contraintes,
les accès concurrents et les interruptions de processus.

Le stockage doit empêcher les incohérences relationnelles interdites,
préserver les révisions historiques et permettre des migrations maîtrisées.

La rapidité ne doit jamais être obtenue au détriment de l'intégrité.

## 4. Références documentaires

| Document                   | Version    | Référence                                      |
| -------------------------- | ---------- | ---------------------------------------------- |
| Cahier des charges         | V5.0       | Annexe A29 et modèle de données applicable     |
| Plan de pilotage           | V0.3       | Sections 3, 4 et 5                             |
| Matrice de pilotage revue  | V0.3       | POC-03A et AC-038 à AC-043                     |
| Décision de pilotage       | D03        | Révisions et manifestes immuables              |
| Décision de pilotage       | D04        | SQLite non chiffré sous conditions             |
| Conventions des prototypes | Applicable | docs/prototypes/conventions.md                 |
| Règles expérimentales      | Applicable | docs/prototypes/validation-rules.md            |
| Modèle de protocole        | Applicable | docs/prototypes/templates/protocol.template.md |
| Protocole POC-02           | 1.0        | Contrat documentaire RS-DOC                    |

## 5. Exigences concernées

### Traçabilité prioritaire

| Référence | Objet                      | Criticité                   | Critères associés       |
| --------- | -------------------------- | --------------------------- | ----------------------- |
| AC-038    | Isolation transitive       | Bloquante pour la réception | CRIT-036, 037, 039, 043 |
| AC-039    | Relations interprojets     | Bloquante pour la réception | CRIT-038, 043           |
| AC-040    | Cycles de révisions        | Bloquante pour la réception | CRIT-058, 059, 065      |
| AC-041    | Contraintes de valeurs     | Bloquante pour la réception | CRIT-035, 043           |
| AC-042    | Immutabilité de la parenté | Bloquante pour la réception | CRIT-039, 043           |
| AC-043    | Schémas JSON               | Bloquante pour la réception | CRIT-044 à 050          |
| D03       | Révisions immuables        | Obligatoire                 | CRIT-051 à 065          |
| D04       | Protection des données     | Obligatoire                 | CRIT-089 à 096          |

Les références AC désignent des anomalies documentaires à éprouver
et non de nouveaux identifiants d'exigences.

La correspondance exhaustive avec les identifiants REQ de la matrice
revue et leur criticité officielle reste à compléter avant les essais.

## 6. Hypothèses expérimentales

| Identifiant | Hypothèse                                                                    | Vérification |
| ----------- | ---------------------------------------------------------------------------- | ------------ |
| H-001       | Initialisation et connexions : la solution satisfait les objectifs définis.  | CAMP-001     |
| H-002       | Transactions et interruptions : la solution satisfait les objectifs définis. | CAMP-002     |
| H-003       | Migrations : la solution satisfait les objectifs définis.                    | CAMP-003     |
| H-004       | Intégrité relationnelle : la solution satisfait les objectifs définis.       | CAMP-004     |
| H-005       | Validation JSON : la solution satisfait les objectifs définis.               | CAMP-005     |
| H-006       | Révisions documentaires : la solution satisfait les objectifs définis.       | CAMP-006     |
| H-007       | Accès concurrents : la solution satisfait les objectifs définis.             | CAMP-007     |
| H-008       | Recherche FTS5 : la solution satisfait les objectifs définis.                | CAMP-008     |
| H-009       | Performances : la solution satisfait les objectifs définis.                  | CAMP-009     |
| H-010       | Sécurité et confidentialité : la solution satisfait les objectifs définis.   | CAMP-010     |
| H-011       | Qualité et reproductibilité : la solution satisfait les objectifs définis.   | CAMP-011     |
| H-012       | Diagnostics complémentaires : la solution satisfait les objectifs définis.   | CAMP-012     |

## 7. Périmètre inclus

| Identifiant | Fonctionnalité                                 | Obligatoire |
| ----------- | ---------------------------------------------- | ----------- |
| DB-001      | Création d’une base SQLite                     | Oui         |
| DB-002      | Ouverture et fermeture des connexions          | Oui         |
| DB-003      | Activation et vérification des clés étrangères | Oui         |
| DB-004      | Configuration du journal WAL                   | Oui         |
| DB-005      | Requêtes paramétrées                           | Oui         |
| DB-006      | Gestion contrôlée des erreurs SQLite           | Oui         |
| DB-007      | Vérification de l’intégrité de la base         | Oui         |
| DB-008      | Gestion des accès concurrents                  | Oui         |
| DB-009      | Transactions atomiques                         | Oui         |
| DB-010      | Validation des transactions COMMIT             | Oui         |
| DB-011      | Annulation des transactions ROLLBACK           | Oui         |
| DB-012      | Gestion des interruptions                      | Oui         |
| DB-013      | Migrations versionnées                         | Oui         |
| DB-014      | Historique des migrations                      | Oui         |
| DB-015      | Détection des migrations incompatibles         | Oui         |
| DB-016      | Récupération après migration interrompue       | Oui         |
| DB-017      | Clés primaires                                 | Oui         |
| DB-018      | Clés étrangères                                | Oui         |
| DB-019      | Contraintes d’unicité                          | Oui         |
| DB-020      | Contraintes de valeurs                         | Oui         |
| DB-021      | Isolation directe des projets                  | Oui         |
| DB-022      | Isolation transitive des projets               | Oui         |
| DB-023      | Contrôle des relations interprojets            | Oui         |
| DB-024      | Immutabilité des liens de parenté concernés    | Oui         |
| DB-025      | Suppressions contrôlées                        | Oui         |
| DB-026      | Registre des entités et tables spécialisées    | Oui         |
| DB-027      | Validation des structures JSON                 | Oui         |
| DB-028      | Identifiants stables des blocs                 | Oui         |
| DB-029      | Versions immuables des blocs                   | Oui         |
| DB-030      | Empreintes du contenu                          | Oui         |
| DB-031      | Révisions immuables des manuscrits             | Oui         |
| DB-032      | Manifestes ordonnés                            | Oui         |
| DB-033      | Réutilisation des versions inchangées          | Oui         |
| DB-034      | Détection des cycles de révisions              | Oui         |
| DB-035      | Vérification des références documentaires      | Oui         |
| DB-036      | Écriture transactionnelle des révisions        | Oui         |
| DB-037      | Protection des versions encore référencées     | Oui         |
| DB-038      | Indexation des données                         | Oui         |
| DB-039      | Recherche textuelle FTS5                       | Oui         |
| DB-040      | Cohérence transactionnelle de l’index FTS      | Oui         |
| DB-041      | Mesure des temps de lecture                    | Oui         |
| DB-042      | Mesure des temps d’écriture                    | Oui         |
| DB-043      | Mesure de la taille de la base                 | Non         |
| DB-044      | Analyse des plans d’exécution SQL              | Non         |
| DB-045      | Mesure de la croissance du journal WAL         | Non         |
| DB-046      | Comparaison des configurations SQLite          | Non         |

Total : 46 fonctionnalités, dont 42 obligatoires et 4 complémentaires.

Les diagnostics complémentaires détaillés dans les critères
ne constituent pas de nouvelles fonctionnalités de production.

## 8. Périmètre exclu

Sont exclus du présent prototype :

- Chiffrement SQLCipher et migration vers une base chiffrée.
- Gestion des clés de chiffrement.
- Sauvegardes complètes et rotation des archives.
- Interface graphique complète de gestion des données.
- Fusion avancée des révisions.
- Recherche sémantique.
- Synchronisation distante et stockage cloud.
- Collecte automatique destructive des anciennes versions.
- Développement complet des modules narratifs.

Ces exclusions ne constituent pas un abandon des exigences concernées.

## 9. Prérequis documentaires

- Périmètre : approuvé.
- Technologies candidates : approuvées.
- Corpus expérimentaux : approuvés.
- Critères et campagnes : approuvés.
- Traçabilité exhaustive des exigences : en attente.
- Consolidation du schéma SQL : en attente.
- Consolidation du contrat RS-DOC : en attente.
- Définition de la canonicalisation et des empreintes : en attente.
- Définition des cas positifs et négatifs exécutables : en attente.
- Approbation documentaire du présent protocole : approuvée.
- Approbation du protocole exécutable : en attente.

## 10. Prérequis techniques

| Prérequis              | Version ou condition                    | Statut        |
| ---------------------- | --------------------------------------- | ------------- |
| Node.js                | 22.23.5 constatée au L01                | À reconfirmer |
| pnpm                   | 11.11.0 constatée au L01                | À reconfirmer |
| TypeScript             | 6.0.3 constatée au L01                  | À reconfirmer |
| Vitest                 | 5.1.2 constatée au L01                  | À reconfirmer |
| better-sqlite3         | Version exacte à sélectionner           | En attente    |
| Zod                    | Version exacte à sélectionner           | En attente    |
| Electron               | Version exacte à sélectionner           | En attente    |
| SQLite embarqué        | Version et options de compilation       | En attente    |
| FTS5 et fonctions JSON | Disponibilité effective                 | En attente    |
| Dépendances            | Licences et vulnérabilités vérifiées    | En attente    |
| Compatibilité native   | Node.js et Electron sous Windows        | En attente    |
| Corpus                 | Générés et contrôlés localement         | En attente    |
| Stockage               | Espace suffisant et répertoire isolé    | En attente    |
| Réseau                 | Aucun transfert de contenu expérimental | En attente    |
| Instrumentation        | Procédures et mesures reproductibles    | En attente    |

## 11. Dépendances entre prototypes

Aucun autre prototype réceptionné n'est indispensable pour commencer
les essais élémentaires SQLite.

| Prototype | Dépendance ou interface                              | Statut                                     |
| --------- | ---------------------------------------------------- | ------------------------------------------ |
| POC-02    | Contrat RS-DOC et identité des blocs                 | À consolider pour les essais documentaires |
| POC-05    | Utilisera les garanties de cohérence SQLite          | Dépendance aval                            |
| POC-03B   | Migration future vers SQLCipher                      | Dépendance aval                            |
| POC-13    | Compatibilité du pilote avec la distribution Windows | Dépendance aval                            |

Les contrats documentaires nécessaires doivent être stabilisés
avant les essais de révisions qui en dépendent.

## 12. Environnement matériel

Le matériel de référence sera relevé avant expérimentation.

| Caractéristique            | Valeur    |
| -------------------------- | --------- |
| Processeur                 | À relever |
| Nombre de cœurs et threads | À relever |
| Mémoire vive               | À relever |
| Type de stockage           | À relever |
| Espace disque disponible   | À relever |
| Système de fichiers        | À relever |
| Configuration énergétique  | À relever |

Les résultats de performance ne seront interprétés qu'en relation
avec l'environnement effectivement mesuré.

## 13. Environnement logiciel

Environnement prévu : Windows x64, terminal UCRT64, Node.js,
TypeScript, pnpm et Visual Studio Code.

Relever les versions exactes de Windows, Node.js, Electron,
SQLite, du pilote et des outils de test.

Enregistrer la branche Git, le commit, l'état de travail
et l'empreinte du fichier de verrouillage des dépendances.

Les versions historiques du L01 ne constituent pas une preuve
de l'environnement effectivement utilisé pour le POC.

## 14. Technologies évaluées

| Technologie         | Utilisation                          |
| ------------------- | ------------------------------------ |
| better-sqlite3      | Pilote principal candidat            |
| SQLite              | Moteur relationnel local             |
| SQL natif paramétré | Requêtes et contraintes              |
| TypeScript          | Services et adaptateur               |
| Zod                 | Validation des structures JSON       |
| Vitest              | Tests automatisés                    |
| Worker Threads      | Isolation des opérations de stockage |
| Child Process       | Simulation des interruptions         |
| Node.js Crypto      | Empreintes SHA256                    |
| Node.js File System | Gestion locale des fichiers          |
| Electron            | Compatibilité bureau                 |
| FTS5                | Recherche textuelle                  |
| WAL                 | Journalisation                       |
| Git                 | Versionnement des migrations         |

Aucun ORM ne sera utilisé dans le prototype.

L'adaptateur doit limiter la dépendance au pilote.
Les opérations longues ne doivent pas bloquer le renderer Electron.

La compatibilité avec Electron sera vérifiée avant toute décision
d'intégration en production.

## 15. Alternatives techniques

| Solution       | Rôle                 | Condition                                       |
| -------------- | -------------------- | ----------------------------------------------- |
| better-sqlite3 | Principale           | À expérimenter en premier                       |
| node:sqlite    | Première alternative | À évaluer si nécessaire                         |
| sqlite3        | Seconde alternative  | À évaluer si les autres solutions sont bloquées |

## 16. Variables expérimentales

### Variables expérimentales

- Pilote SQLite et version du moteur.
- Volume et structure des données.
- Nombre de connexions.
- Type et taille des transactions.
- État du journal WAL.
- Configuration de durabilité.
- Version du schéma.
- Taille des manifestes.
- État des caches.
- Type d'interruption.
- Configuration FTS5.

### Configuration SQLite candidate

| Paramètre                 | Valeur attendue    |
| ------------------------- | ------------------ |
| foreign_keys              | ON                 |
| journal_mode              | WAL                |
| synchronous               | FULL               |
| busy_timeout              | 5000 ms            |
| trusted_schema            | OFF                |
| temp_store                | MEMORY             |
| Tables STRICT             | Lorsque applicable |
| Encodage                  | UTF-8              |
| Chargement des extensions | Désactivé          |
| Requêtes paramétrées      | Obligatoires       |

Vérifier les paramètres selon leur portée effective.

Le mode WAL concerne les bases sur fichier compatibles.
Les bases en mémoire ne seront pas utilisées pour démontrer
la durabilité WAL.

## 17. Corpus expérimental

### Inventaire

| Identifiant | Description                      | Volume                                                          | Obligatoire |
| ----------- | -------------------------------- | --------------------------------------------------------------- | ----------- |
| CORPUS-001  | Base vide                        | Initialisation sans données                                     | Oui         |
| CORPUS-002  | Projet minimal                   | 1 projet, 1 manuscrit, 1 chapitre, 1 scène, 3 blocs, 1 révision | Oui         |
| CORPUS-003  | Projet standard                  | 80 000 mots, 2 000 blocs, 20 révisions                          | Oui         |
| CORPUS-004  | Projets multiples                | 3 projets indépendants, 6 manuscrits                            | Oui         |
| CORPUS-005  | Registre des entités             | 100 entités spécialisées                                        | Oui         |
| CORPUS-006  | Données relationnelles invalides | 24 variantes négatives                                          | Oui         |
| CORPUS-007  | Historique des révisions         | 101 révisions et 100 modifications                              | Oui         |
| CORPUS-008  | Révisions invalides              | 16 variantes négatives                                          | Oui         |
| CORPUS-009  | Structures JSON                  | 20 cas valides et 20 cas invalides                              | Oui         |
| CORPUS-010  | Transactions interrompues        | 60 scénarios transactionnels                                    | Oui         |
| CORPUS-011  | Migrations                       | 4 versions expérimentales S1 à S4                               | Oui         |
| CORPUS-012  | Accès concurrents                | 6 configurations, 10 répétitions chacune                        | Oui         |
| CORPUS-013  | Recherche FTS5                   | 1 000 blocs et 50 recherches                                    | Oui         |
| CORPUS-014  | Base volumineuse                 | 50 000 blocs et 2 000 000 de mots                               | Oui         |
| CORPUS-015  | Base de stress                   | 500 000 blocs et 20 000 000 de mots                             | Non         |

### Volumétrie détaillée

| Élément     | 003   | 004 total | 014     | 015      |
| ----------- | ----- | --------- | ------- | -------- |
| Projets     | 1     | 3         | 5       | 20       |
| Manuscrits  | 1     | 6         | 10      | 50       |
| Chapitres   | 20    | 30        | 500     | 5000     |
| Scènes      | 100   | 150       | 2500    | 25000    |
| Blocs       | 2000  | 1500      | 50000   | 500000   |
| Mots        | 80000 | À définir | 2000000 | 20000000 |
| Personnages | 30    | 60        | 1000    | 10000    |
| Lieux       | 20    | À définir | 500     | 5000     |
| Événements  | 100   | À définir | 5000    | 50000    |
| Relations   | 50    | À définir | 10000   | 100000   |
| Révisions   | 20    | 30        | 500     | 5000     |

### Corpus minimal

Un projet, un manuscrit, un chapitre, une scène, trois blocs,
une révision initiale, un manifeste et trois versions de blocs.

### Registre des entités

30 personnages, 20 lieux, 30 événements et 20 objets.

### Historique des révisions

Un manuscrit, cinq chapitres, vingt scènes et cent blocs initiaux.

| Modification                           | Quantité |
| -------------------------------------- | -------- |
| Contenu                                | 30       |
| Mise en forme                          | 20       |
| Création de blocs                      | 15       |
| Retrait de blocs du manifeste actif    | 15       |
| Déplacement de blocs                   | 10       |
| Réorganisation des chapitres ou scènes | 10       |

Cent modifications produisent cent révisions supplémentaires,
soit 101 révisions avec l'état initial.

### Corpus JSON

20 cas valides et 20 cas invalides.

### Corpus transactionnel

| Scénario                           | Répétitions |
| ---------------------------------- | ----------- |
| Transaction normale                | 10          |
| ROLLBACK volontaire                | 10          |
| Violation de contrainte            | 10          |
| Interruption avant COMMIT          | 10          |
| Interruption après COMMIT confirmé | 10          |
| Erreur d’écriture simulée          | 10          |

### Corpus de migrations

S1 : structure initiale.
S2 : évolution des contraintes.
S3 : introduction des révisions.
S4 : introduction de FTS5.

### Corpus concurrent

Six configurations, dix répétitions chacune :

- Une connexion en lecture.
- Deux lectures simultanées.
- Lecture pendant écriture avec deux connexions.
- Écritures concurrentes avec deux connexions.
- Charge intermédiaire avec cinq connexions.
- Charge élevée avec dix connexions.

### Corpus FTS5

| Recherche          | Quantité |
| ------------------ | -------- |
| Mot simple         | 10       |
| Plusieurs mots     | 10       |
| Expression exacte  | 5        |
| Préfixe            | 5        |
| Accents            | 5        |
| Sans résultat      | 5        |
| Après insertion    | 3        |
| Après modification | 3        |
| Après suppression  | 2        |
| Après ROLLBACK     | 2        |

Les volumes de versions de blocs et de manifestes restent
à préciser avant la génération des bases volumineuses.

## 18. Génération des données

Les corpus seront générés localement par des scripts TypeScript.

Utiliser une graine fixe, des identifiants reproductibles,
un ordre déterministe et un encodage UTF-8.

Pour chaque corpus, enregistrer :

- Identifiant et version.
- Graine et paramètres du générateur.
- Quantités attendues.
- Empreintes des fichiers.
- Empreinte logique des données.
- Résultats attendus établis indépendamment du code testé.

Les répertoires expérimentaux prévus sont :

- fixtures/generators/
- fixtures/generated/
- fixtures/expected/
- fixtures/evidence/

Les trois derniers doivent être exclus de Git avant génération.

Les générateurs peuvent être versionnés uniquement s'ils ne contiennent
pas de contenu expérimental dont la transmission est interdite.

Aucun corpus réel, même anonymisé, ne sera utilisé.
Aucun contenu expérimental, même fictif, ne sera transmis à l'extérieur.

## 19. Intégrité des données

L'intégrité sera vérifiée à plusieurs niveaux :

- Contrôles SQLite integrity_check et foreign_key_check.
- Contraintes de valeurs et d'unicité.
- Appartenance directe et transitive aux projets.
- Correspondance entre registre et tables spécialisées.
- Validité des documents JSON.
- Cohérence des versions de blocs.
- Cohérence des révisions et manifestes.
- Vérification des ancres documentaires.
- Cohérence de l'index FTS5.

### Révisions et décision D03

L'identifiant stable d'un bloc est distinct de son empreinte de contenu.

Les versions de blocs conservent un contenu canonique immuable.

Chaque révision de manuscrit possède un manifeste ordonné
permettant de retrouver les chapitres, scènes et versions de blocs.

Les versions inchangées sont réutilisées.

Une ancre doit référencer un bloc, une version et une révision
compatibles, avec présence vérifiée dans le manifeste concerné.

Les écritures de révisions sont transactionnelles.

Aucune collecte automatique destructive ne sera effectuée.

### Comparaison des états

Comparer les données logiques, les relations, les contraintes
et les empreintes canoniques.

Deux bases SQLite logiquement identiques peuvent avoir des
empreintes binaires différentes.

La méthode de canonicalisation devra être définie avant validation.

## 20. Préparation de l'expérimentation

Avant toute campagne de validation :

1. Vérifier le référentiel documentaire.
2. Consolider la traçabilité des exigences.
3. Consolider le schéma SQL et les règles de parenté.
4. Consolider le contrat RS-DOC.
5. Relever le matériel.
6. Relever les versions logicielles.
7. Vérifier les licences et vulnérabilités.
8. Installer les dépendances exactes autorisées.
9. Vérifier les capacités SQLite.
10. Vérifier la compatibilité Electron.
11. Préparer les répertoires isolés.
12. Vérifier les exclusions Git.
13. Définir les paramètres de génération.
14. Générer les corpus localement.
15. Vérifier les résultats attendus indépendants.
16. Définir les points d'interruption.
17. Définir les tolérances de concurrence.
18. Finaliser les procédures de mesure.
19. Finaliser les commandes et les essais exécutables.
20. Obtenir l'autorisation expérimentale de l'auteur.

Les essais exploratoires ne constituent pas des preuves de réception.

## 21. Critères de validation

| Identifiant | Critère                                       | Seuil                                                   | Campagne | Obligatoire |
| ----------- | --------------------------------------------- | ------------------------------------------------------- | -------- | ----------- |
| CRIT-001    | Création de la base                           | 100 % des créations réussies                            | CAMP-001 | Oui         |
| CRIT-002    | Ouverture et fermeture                        | 100 cycles sans erreur inattendue                       | CAMP-001 | Oui         |
| CRIT-003    | Activation des clés étrangères                | 100 % des connexions                                    | CAMP-001 | Oui         |
| CRIT-004    | Journalisation WAL                            | Mode WAL confirmé                                       | CAMP-001 | Oui         |
| CRIT-005    | Configuration de durabilité                   | FULL confirmé                                           | CAMP-001 | Oui         |
| CRIT-006    | Requêtes paramétrées                          | 100 % des entrées variables concernées                  | CAMP-001 | Oui         |
| CRIT-007    | Gestion des erreurs                           | Aucune erreur silencieuse                               | CAMP-001 | Oui         |
| CRIT-008    | Intégrité SQLite                              | Résultat ok                                             | CAMP-001 | Oui         |
| CRIT-009    | Intégrité référentielle                       | 0 violation                                             | CAMP-001 | Oui         |
| CRIT-010    | Configuration des connexions                  | 100 % conforme                                          | CAMP-001 | Oui         |
| CRIT-011    | Transactions normales                         | 10/10 réussies                                          | CAMP-002 | Oui         |
| CRIT-012    | ROLLBACK volontaire                           | 10/10 états restaurés                                   | CAMP-002 | Oui         |
| CRIT-013    | Violation de contrainte                       | 10/10 transactions annulées                             | CAMP-002 | Oui         |
| CRIT-014    | Interruption avant COMMIT                     | 10/10 états précédents conservés                        | CAMP-002 | Oui         |
| CRIT-015    | Interruption après COMMIT confirmé            | 10/10 nouveaux états conservés                          | CAMP-002 | Oui         |
| CRIT-016    | Erreur d’écriture simulée                     | 10/10 échecs maîtrisés                                  | CAMP-002 | Oui         |
| CRIT-017    | Écritures partielles persistantes             | 0                                                       | CAMP-002 | Oui         |
| CRIT-018    | Perte de données validées                     | 0                                                       | CAMP-002 | Oui         |
| CRIT-019    | Corruption après interruption                 | 0                                                       | CAMP-002 | Oui         |
| CRIT-020    | Réouverture après interruption                | 100 % réussie                                           | CAMP-002 | Oui         |
| CRIT-021    | Installation initiale                         | Schéma S4 opérationnel                                  | CAMP-003 | Oui         |
| CRIT-022    | Migrations successives                        | S1 vers S2 vers S3 vers S4                              | CAMP-003 | Oui         |
| CRIT-023    | Conservation des données                      | 100 % des données attendues                             | CAMP-003 | Oui         |
| CRIT-024    | Historique des migrations                     | 100 % enregistré                                        | CAMP-003 | Oui         |
| CRIT-025    | Empreintes des migrations                     | 100 % vérifiées                                         | CAMP-003 | Oui         |
| CRIT-026    | Migration déjà appliquée                      | Aucune réapplication                                    | CAMP-003 | Oui         |
| CRIT-027    | Migration modifiée                            | Détectée et rejetée                                     | CAMP-003 | Oui         |
| CRIT-028    | Version incompatible                          | Rejet contrôlé                                          | CAMP-003 | Oui         |
| CRIT-029    | Migration interrompue                         | 10/10 récupérations réussies                            | CAMP-003 | Oui         |
| CRIT-030    | Contraintes après migration                   | 100 % conformes                                         | CAMP-003 | Oui         |
| CRIT-031    | Clés primaires                                | 100 % conformes                                         | CAMP-004 | Oui         |
| CRIT-032    | Clés étrangères                               | 100 % conformes                                         | CAMP-004 | Oui         |
| CRIT-033    | Contraintes UNIQUE                            | 100 % des violations rejetées                           | CAMP-004 | Oui         |
| CRIT-034    | Champs obligatoires                           | 100 % des violations rejetées                           | CAMP-004 | Oui         |
| CRIT-035    | Contraintes de valeurs                        | 100 % des valeurs interdites rejetées                   | CAMP-004 | Oui         |
| CRIT-036    | Isolation directe                             | 0 rattachement interdit accepté                         | CAMP-004 | Oui         |
| CRIT-037    | Isolation transitive                          | 0 rattachement interdit accepté                         | CAMP-004 | Oui         |
| CRIT-038    | Relations interprojets                        | 0 relation interdite acceptée                           | CAMP-004 | Oui         |
| CRIT-039    | Modification de parenté                       | 100 % des modifications interdites rejetées             | CAMP-004 | Oui         |
| CRIT-040    | Suppressions protégées                        | 100 % des suppressions interdites rejetées              | CAMP-004 | Oui         |
| CRIT-041    | Registre des entités                          | 0 incohérence persistante                               | CAMP-004 | Oui         |
| CRIT-042    | Tables spécialisées                           | 0 rattachement incompatible                             | CAMP-004 | Oui         |
| CRIT-043    | Variantes relationnelles invalides            | 24/24 rejetées                                          | CAMP-004 | Oui         |
| CRIT-044    | JSON syntaxiquement valide                    | 100 % des cas conformes acceptés                        | CAMP-005 | Oui         |
| CRIT-045    | JSON syntaxiquement invalide                  | 100 % rejeté                                            | CAMP-005 | Oui         |
| CRIT-046    | Schémas applicatifs                           | 100 % des cas testés conformes                          | CAMP-005 | Oui         |
| CRIT-047    | Propriétés obligatoires                       | 100 % des violations rejetées                           | CAMP-005 | Oui         |
| CRIT-048    | Types et valeurs                              | 100 % des violations rejetées                           | CAMP-005 | Oui         |
| CRIT-049    | Versions documentaires incompatibles          | 100 % rejetées                                          | CAMP-005 | Oui         |
| CRIT-050    | Corpus JSON complet                           | 40/40 résultats attendus                                | CAMP-005 | Oui         |
| CRIT-051    | Identifiants stables des blocs                | 100 % conservés lorsque requis                          | CAMP-006 | Oui         |
| CRIT-052    | Versions immuables des blocs                  | 0 modification interdite                                | CAMP-006 | Oui         |
| CRIT-053    | Empreintes des contenus                       | 100 % conformes                                         | CAMP-006 | Oui         |
| CRIT-054    | Révisions immuables                           | 0 modification interdite                                | CAMP-006 | Oui         |
| CRIT-055    | Ordre des manifestes                          | 100 % conservé                                          | CAMP-006 | Oui         |
| CRIT-056    | Réutilisation des versions inchangées         | 100 % des cas prévus                                    | CAMP-006 | Oui         |
| CRIT-057    | Création des nouvelles versions               | 100 % des cas prévus                                    | CAMP-006 | Oui         |
| CRIT-058    | Cycles de révisions                           | 0 cycle accepté                                         | CAMP-006 | Oui         |
| CRIT-059    | Révisions parentes                            | 100 % des références conformes                          | CAMP-006 | Oui         |
| CRIT-060    | Références des manifestes                     | 100 % conformes                                         | CAMP-006 | Oui         |
| CRIT-061    | Ancres documentaires                          | 100 % des références testées valides                    | CAMP-006 | Oui         |
| CRIT-062    | Versions encore référencées                   | 0 suppression interdite                                 | CAMP-006 | Oui         |
| CRIT-063    | Écriture transactionnelle                     | 0 révision partielle persistante                        | CAMP-006 | Oui         |
| CRIT-064    | Historique des révisions                      | 101/101 états attendus                                  | CAMP-006 | Oui         |
| CRIT-065    | Variantes de révisions invalides              | 16/16 rejetées                                          | CAMP-006 | Oui         |
| CRIT-066    | Lectures concurrentes                         | 100 % des résultats attendus                            | CAMP-007 | Oui         |
| CRIT-067    | Lecture pendant écriture                      | Cohérence préservée                                     | CAMP-007 | Oui         |
| CRIT-068    | Écritures concurrentes                        | Aucune perte silencieuse                                | CAMP-007 | Oui         |
| CRIT-069    | Gestion de SQLITE_BUSY                        | 100 % des erreurs maîtrisées                            | CAMP-007 | Oui         |
| CRIT-070    | Délais d’attente                              | Conformes à la configuration et aux tolérances définies | CAMP-007 | Oui         |
| CRIT-071    | Intégrité après concurrence                   | 0 corruption                                            | CAMP-007 | Oui         |
| CRIT-072    | Campagne concurrente                          | 60/60 résultats attendus                                | CAMP-007 | Oui         |
| CRIT-073    | Disponibilité FTS5                            | Confirmée                                               | CAMP-008 | Oui         |
| CRIT-074    | Création des index                            | 100 % réussie                                           | CAMP-008 | Oui         |
| CRIT-075    | Exactitude des recherches                     | 50/50 résultats attendus                                | CAMP-008 | Oui         |
| CRIT-076    | Indexation après insertion                    | 100 % conforme                                          | CAMP-008 | Oui         |
| CRIT-077    | Indexation après modification                 | 100 % conforme                                          | CAMP-008 | Oui         |
| CRIT-078    | Indexation après suppression                  | 100 % conforme                                          | CAMP-008 | Oui         |
| CRIT-079    | Indexation après ROLLBACK                     | État précédent conservé                                 | CAMP-008 | Oui         |
| CRIT-080    | Isolation des résultats                       | 0 résultat interdit d’un autre projet                   | CAMP-008 | Oui         |
| CRIT-081    | Ouverture d’une base volumineuse              | Maximum 1 000 ms                                        | CAMP-009 | Oui         |
| CRIT-082    | Lecture d’un chapitre de 20 000 mots          | Maximum 500 ms                                          | CAMP-009 | Oui         |
| CRIT-083    | Lecture d’une scène de référence              | Maximum 100 ms                                          | CAMP-009 | Oui         |
| CRIT-084    | Lecture d’une fiche personnage                | Maximum 250 ms                                          | CAMP-009 | Oui         |
| CRIT-085    | Enregistrement d’un bloc modifié              | Maximum 100 ms                                          | CAMP-009 | Oui         |
| CRIT-086    | Enregistrement d’une révision de référence    | Maximum 500 ms                                          | CAMP-009 | Oui         |
| CRIT-087    | Recherche FTS5 sur base volumineuse           | Maximum 500 ms                                          | CAMP-009 | Oui         |
| CRIT-088    | Lecture d’une révision historique             | Maximum 500 ms                                          | CAMP-009 | Oui         |
| CRIT-089    | Données exclusivement fictives                | 100 %                                                   | CAMP-010 | Oui         |
| CRIT-090    | Utilisation de manuscrits réels               | 0                                                       | CAMP-010 | Oui         |
| CRIT-091    | Transmission externe de contenu expérimental  | 0                                                       | CAMP-010 | Oui         |
| CRIT-092    | Injection SQL via les entrées testées         | 0 réussite                                              | CAMP-010 | Oui         |
| CRIT-093    | Chargement d’extensions SQLite                | Désactivé                                               | CAMP-010 | Oui         |
| CRIT-094    | Données expérimentales suivies par Git        | 0                                                       | CAMP-010 | Oui         |
| CRIT-095    | Données confidentielles dans les journaux     | 0                                                       | CAMP-010 | Oui         |
| CRIT-096    | Fichiers expérimentaux hors espaces autorisés | 0                                                       | CAMP-010 | Oui         |
| CRIT-097    | Erreurs TypeScript                            | 0                                                       | CAMP-011 | Oui         |
| CRIT-098    | Erreurs ESLint                                | 0                                                       | CAMP-011 | Oui         |
| CRIT-099    | Avertissements ESLint                         | 0                                                       | CAMP-011 | Oui         |
| CRIT-100    | Formatage Prettier                            | 100 % conforme                                          | CAMP-011 | Oui         |
| CRIT-101    | Tests obligatoires                            | 100 % réussis                                           | CAMP-011 | Oui         |
| CRIT-102    | Génération des corpus                         | Reproductible                                           | CAMP-011 | Oui         |
| CRIT-103    | Traçabilité des résultats                     | 100 % des essais obligatoires                           | CAMP-011 | Oui         |
| CRIT-104    | Anomalies G1 ouvertes                         | 0                                                       | CAMP-011 | Oui         |
| CRIT-105    | Anomalies G2 ouvertes                         | 0                                                       | CAMP-011 | Oui         |
| CRIT-106    | Vulnérabilités critiques non traitées         | 0                                                       | CAMP-011 | Oui         |
| CRIT-107    | Taille de la base                             | Mesurer et documenter                                   | CAMP-012 | Non         |
| CRIT-108    | Plans d’exécution SQL                         | Identifier les requêtes coûteuses                       | CAMP-012 | Non         |
| CRIT-109    | Croissance du journal WAL                     | Mesurer et documenter                                   | CAMP-012 | Non         |
| CRIT-110    | Comparaison des configurations SQLite         | Comparer durabilité et performances                     | CAMP-012 | Non         |
| CRIT-111    | Corpus de stress                              | Tester 500 000 blocs si les ressources le permettent    | CAMP-012 | Non         |
| CRIT-112    | Consommation mémoire                          | Mesurer les pics                                        | CAMP-012 | Non         |
| CRIT-113    | Consommation processeur                       | Mesurer les pics                                        | CAMP-012 | Non         |
| CRIT-114    | Temps de génération des corpus                | Mesurer et documenter                                   | CAMP-012 | Non         |

Total : 114 critères, dont 106 obligatoires et 8 complémentaires.

## 22. Inventaire des essais

### Campagnes

| Identifiant | Domaine                       | Nombre de critères | Obligatoire |
| ----------- | ----------------------------- | ------------------ | ----------- |
| CAMP-001    | Initialisation et connexions  | 10                 | Oui         |
| CAMP-002    | Transactions et interruptions | 10                 | Oui         |
| CAMP-003    | Migrations                    | 10                 | Oui         |
| CAMP-004    | Intégrité relationnelle       | 13                 | Oui         |
| CAMP-005    | Validation JSON               | 7                  | Oui         |
| CAMP-006    | Révisions documentaires       | 15                 | Oui         |
| CAMP-007    | Accès concurrents             | 7                  | Oui         |
| CAMP-008    | Recherche FTS5                | 8                  | Oui         |
| CAMP-009    | Performances                  | 8                  | Oui         |
| CAMP-010    | Sécurité et confidentialité   | 8                  | Oui         |
| CAMP-011    | Qualité et reproductibilité   | 10                 | Oui         |
| CAMP-012    | Diagnostics complémentaires   | 8                  | Non         |

### Essais principaux

| Identifiant | Critère  | Objet                                         | Corpus                    | Méthode                                                                             | Obligatoire |
| ----------- | -------- | --------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------- | ----------- |
| TEST-001    | CRIT-001 | Création de la base                           | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-002    | CRIT-002 | Ouverture et fermeture                        | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-003    | CRIT-003 | Activation des clés étrangères                | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-004    | CRIT-004 | Journalisation WAL                            | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-005    | CRIT-005 | Configuration de durabilité                   | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-006    | CRIT-006 | Requêtes paramétrées                          | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-007    | CRIT-007 | Gestion des erreurs                           | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-008    | CRIT-008 | Intégrité SQLite                              | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-009    | CRIT-009 | Intégrité référentielle                       | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-010    | CRIT-010 | Configuration des connexions                  | 001, 002, 003             | Créer, ouvrir et fermer les bases ; contrôler les paramètres et les PRAGMA.         | Oui         |
| TEST-011    | CRIT-011 | Transactions normales                         | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-012    | CRIT-012 | ROLLBACK volontaire                           | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-013    | CRIT-013 | Violation de contrainte                       | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-014    | CRIT-014 | Interruption avant COMMIT                     | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-015    | CRIT-015 | Interruption après COMMIT confirmé            | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-016    | CRIT-016 | Erreur d’écriture simulée                     | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-017    | CRIT-017 | Écritures partielles persistantes             | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-018    | CRIT-018 | Perte de données validées                     | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-019    | CRIT-019 | Corruption après interruption                 | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-020    | CRIT-020 | Réouverture après interruption                | 002, 003, 010             | Exécuter les transactions sur copies isolées et comparer les états logiques.        | Oui         |
| TEST-021    | CRIT-021 | Installation initiale                         | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-022    | CRIT-022 | Migrations successives                        | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-023    | CRIT-023 | Conservation des données                      | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-024    | CRIT-024 | Historique des migrations                     | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-025    | CRIT-025 | Empreintes des migrations                     | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-026    | CRIT-026 | Migration déjà appliquée                      | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-027    | CRIT-027 | Migration modifiée                            | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-028    | CRIT-028 | Version incompatible                          | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-029    | CRIT-029 | Migration interrompue                         | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-030    | CRIT-030 | Contraintes après migration                   | 001, 003, 011             | Appliquer les migrations, injecter les erreurs prévues et vérifier la récupération. | Oui         |
| TEST-031    | CRIT-031 | Clés primaires                                | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-032    | CRIT-032 | Clés étrangères                               | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-033    | CRIT-033 | Contraintes UNIQUE                            | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-034    | CRIT-034 | Champs obligatoires                           | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-035    | CRIT-035 | Contraintes de valeurs                        | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-036    | CRIT-036 | Isolation directe                             | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-037    | CRIT-037 | Isolation transitive                          | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-038    | CRIT-038 | Relations interprojets                        | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-039    | CRIT-039 | Modification de parenté                       | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-040    | CRIT-040 | Suppressions protégées                        | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-041    | CRIT-041 | Registre des entités                          | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-042    | CRIT-042 | Tables spécialisées                           | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-043    | CRIT-043 | Variantes relationnelles invalides            | 002, 004, 005, 006        | Tester les insertions, modifications et suppressions SQL et applicatives.           | Oui         |
| TEST-044    | CRIT-044 | JSON syntaxiquement valide                    | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-045    | CRIT-045 | JSON syntaxiquement invalide                  | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-046    | CRIT-046 | Schémas applicatifs                           | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-047    | CRIT-047 | Propriétés obligatoires                       | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-048    | CRIT-048 | Types et valeurs                              | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-049    | CRIT-049 | Versions documentaires incompatibles          | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-050    | CRIT-050 | Corpus JSON complet                           | 009                       | Vérifier séparément les contraintes SQL et les schémas applicatifs.                 | Oui         |
| TEST-051    | CRIT-051 | Identifiants stables des blocs                | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-052    | CRIT-052 | Versions immuables des blocs                  | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-053    | CRIT-053 | Empreintes des contenus                       | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-054    | CRIT-054 | Révisions immuables                           | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-055    | CRIT-055 | Ordre des manifestes                          | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-056    | CRIT-056 | Réutilisation des versions inchangées         | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-057    | CRIT-057 | Création des nouvelles versions               | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-058    | CRIT-058 | Cycles de révisions                           | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-059    | CRIT-059 | Révisions parentes                            | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-060    | CRIT-060 | Références des manifestes                     | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-061    | CRIT-061 | Ancres documentaires                          | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-062    | CRIT-062 | Versions encore référencées                   | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-063    | CRIT-063 | Écriture transactionnelle                     | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-064    | CRIT-064 | Historique des révisions                      | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-065    | CRIT-065 | Variantes de révisions invalides              | 007, 008                  | Comparer les révisions, versions, manifestes, ancres et empreintes.                 | Oui         |
| TEST-066    | CRIT-066 | Lectures concurrentes                         | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-067    | CRIT-067 | Lecture pendant écriture                      | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-068    | CRIT-068 | Écritures concurrentes                        | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-069    | CRIT-069 | Gestion de SQLITE_BUSY                        | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-070    | CRIT-070 | Délais d’attente                              | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-071    | CRIT-071 | Intégrité après concurrence                   | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-072    | CRIT-072 | Campagne concurrente                          | 012                       | Coordonner les connexions et vérifier les résultats et verrouillages.               | Oui         |
| TEST-073    | CRIT-073 | Disponibilité FTS5                            | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-074    | CRIT-074 | Création des index                            | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-075    | CRIT-075 | Exactitude des recherches                     | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-076    | CRIT-076 | Indexation après insertion                    | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-077    | CRIT-077 | Indexation après modification                 | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-078    | CRIT-078 | Indexation après suppression                  | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-079    | CRIT-079 | Indexation après ROLLBACK                     | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-080    | CRIT-080 | Isolation des résultats                       | 004, 013, 014             | Comparer les résultats avec les résultats attendus indépendants.                    | Oui         |
| TEST-081    | CRIT-081 | Ouverture d’une base volumineuse              | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-082    | CRIT-082 | Lecture d’un chapitre de 20 000 mots          | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-083    | CRIT-083 | Lecture d’une scène de référence              | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-084    | CRIT-084 | Lecture d’une fiche personnage                | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-085    | CRIT-085 | Enregistrement d’un bloc modifié              | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-086    | CRIT-086 | Enregistrement d’une révision de référence    | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-087    | CRIT-087 | Recherche FTS5 sur base volumineuse           | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-088    | CRIT-088 | Lecture d’une révision historique             | 003, 007, 014             | Mesurer les opérations complètes avec une horloge monotone.                         | Oui         |
| TEST-089    | CRIT-089 | Données exclusivement fictives                | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-090    | CRIT-090 | Utilisation de manuscrits réels               | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-091    | CRIT-091 | Transmission externe de contenu expérimental  | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-092    | CRIT-092 | Injection SQL via les entrées testées         | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-093    | CRIT-093 | Chargement d’extensions SQLite                | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-094    | CRIT-094 | Données expérimentales suivies par Git        | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-095    | CRIT-095 | Données confidentielles dans les journaux     | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-096    | CRIT-096 | Fichiers expérimentaux hors espaces autorisés | Tous les corpus concernés | Inspecter les entrées, les accès réseau, les fichiers et les journaux.              | Oui         |
| TEST-097    | CRIT-097 | Erreurs TypeScript                            | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-098    | CRIT-098 | Erreurs ESLint                                | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-099    | CRIT-099 | Avertissements ESLint                         | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-100    | CRIT-100 | Formatage Prettier                            | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-101    | CRIT-101 | Tests obligatoires                            | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-102    | CRIT-102 | Génération des corpus                         | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-103    | CRIT-103 | Traçabilité des résultats                     | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-104    | CRIT-104 | Anomalies G1 ouvertes                         | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-105    | CRIT-105 | Anomalies G2 ouvertes                         | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-106    | CRIT-106 | Vulnérabilités critiques non traitées         | Tous les corpus concernés | Exécuter les contrôles qualité et vérifier les preuves documentaires.               | Oui         |
| TEST-107    | CRIT-107 | Taille de la base                             | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-108    | CRIT-108 | Plans d’exécution SQL                         | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-109    | CRIT-109 | Croissance du journal WAL                     | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-110    | CRIT-110 | Comparaison des configurations SQLite         | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-111    | CRIT-111 | Corpus de stress                              | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-112    | CRIT-112 | Consommation mémoire                          | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-113    | CRIT-113 | Consommation processeur                       | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |
| TEST-114    | CRIT-114 | Temps de génération des corpus                | 014, 015                  | Mesurer les ressources et analyser les comportements sous charge.                   | Non         |

Chaque essai principal peut comprendre plusieurs cas et répétitions.

Les procédures exécutables individuelles, les données d'entrée
et les résultats attendus détaillés restent à finaliser.

## 23. Essais positifs

Les essais positifs vérifieront notamment :

- Initialisation et réouverture de bases valides.
- Création de projets et de manuscrits cohérents.
- Insertions et modifications autorisées.
- Correspondance des entités spécialisées.
- Validation des transactions normales.
- Application successive des migrations.
- Acceptation des vingt documents JSON valides.
- Conservation des identifiants stables.
- Création et consultation des 101 révisions.
- Réutilisation des versions inchangées.
- Exactitude des recherches FTS5.
- Lectures concurrentes cohérentes.

Les opérations légitimes de déplacement ou de réorganisation
ne doivent pas être rejetées par des contraintes excessives.

Pour chaque essai, comparer l'état obtenu avec un résultat
attendu indépendant du code testé.

## 24. Essais négatifs

### Variantes relationnelles

| Identifiant | Anomalie volontaire                            | Résultat attendu |
| ----------- | ---------------------------------------------- | ---------------- |
| INV-001     | Clé primaire dupliquée                         | Rejet contrôlé   |
| INV-002     | Clé étrangère inexistante                      | Rejet contrôlé   |
| INV-003     | Champ obligatoire absent                       | Rejet contrôlé   |
| INV-004     | Violation d’une contrainte UNIQUE              | Rejet contrôlé   |
| INV-005     | Identifiant invalide                           | Rejet contrôlé   |
| INV-006     | Type d’entité inconnu                          | Rejet contrôlé   |
| INV-007     | Statut inconnu                                 | Rejet contrôlé   |
| INV-008     | Valeur numérique négative interdite            | Rejet contrôlé   |
| INV-009     | Pourcentage supérieur à 100                    | Rejet contrôlé   |
| INV-010     | Pourcentage inférieur à 0                      | Rejet contrôlé   |
| INV-011     | Valeur booléenne invalide                      | Rejet contrôlé   |
| INV-012     | Manuscrit rattaché à un projet incompatible    | Rejet contrôlé   |
| INV-013     | Chapitre rattaché à un autre projet            | Rejet contrôlé   |
| INV-014     | Scène rattachée à un autre projet              | Rejet contrôlé   |
| INV-015     | Bloc rattaché à un autre projet                | Rejet contrôlé   |
| INV-016     | Relation interprojets interdite                | Rejet contrôlé   |
| INV-017     | Modification interdite du projet parent        | Rejet contrôlé   |
| INV-018     | Modification interdite du manuscrit parent     | Rejet contrôlé   |
| INV-019     | Modification interdite du chapitre parent      | Rejet contrôlé   |
| INV-020     | Modification interdite de la scène parente     | Rejet contrôlé   |
| INV-021     | Entité spécialisée sans registre correspondant | Rejet contrôlé   |
| INV-022     | Type spécialisé incompatible                   | Rejet contrôlé   |
| INV-023     | Suppression d’un parent encore protégé         | Rejet contrôlé   |
| INV-024     | Suppression d’une entité encore référencée     | Rejet contrôlé   |

### Variantes de révisions

| Identifiant | Anomalie volontaire                                      | Résultat attendu |
| ----------- | -------------------------------------------------------- | ---------------- |
| REV-001     | Révision parente inexistante                             | Rejet contrôlé   |
| REV-002     | Révision parente d’un autre manuscrit                    | Rejet contrôlé   |
| REV-003     | Révision parente d’un autre projet                       | Rejet contrôlé   |
| REV-004     | Révision référencée comme son propre parent              | Rejet contrôlé   |
| REV-005     | Cycle entre deux révisions                               | Rejet contrôlé   |
| REV-006     | Cycle entre plusieurs révisions                          | Rejet contrôlé   |
| REV-007     | Modification interdite d’une révision existante          | Rejet contrôlé   |
| REV-008     | Modification d’une version de bloc immuable              | Rejet contrôlé   |
| REV-009     | Version de bloc inexistante                              | Rejet contrôlé   |
| REV-010     | Version appartenant à un bloc incompatible               | Rejet contrôlé   |
| REV-011     | Manifeste contenant une référence interprojets interdite | Rejet contrôlé   |
| REV-012     | Position dupliquée dans le manifeste                     | Rejet contrôlé   |
| REV-013     | Empreinte de contenu incorrecte                          | Rejet contrôlé   |
| REV-014     | Suppression d’une version encore référencée              | Rejet contrôlé   |
| REV-015     | Ancre vers un bloc absent du manifeste                   | Rejet contrôlé   |
| REV-016     | Ancre vers une version incompatible                      | Rejet contrôlé   |

### Variantes JSON

| Identifiant  | Anomalie volontaire                          | Résultat attendu |
| ------------ | -------------------------------------------- | ---------------- |
| JSON-INV-001 | Syntaxe JSON incorrecte                      | Rejet contrôlé   |
| JSON-INV-002 | Document tronqué                             | Rejet contrôlé   |
| JSON-INV-003 | Racine incompatible                          | Rejet contrôlé   |
| JSON-INV-004 | Version documentaire absente                 | Rejet contrôlé   |
| JSON-INV-005 | Version documentaire non supportée           | Rejet contrôlé   |
| JSON-INV-006 | Propriété obligatoire absente                | Rejet contrôlé   |
| JSON-INV-007 | Type de propriété incorrect                  | Rejet contrôlé   |
| JSON-INV-008 | Identifiant absent                           | Rejet contrôlé   |
| JSON-INV-009 | Identifiant invalide                         | Rejet contrôlé   |
| JSON-INV-010 | Type de nœud inconnu                         | Rejet contrôlé   |
| JSON-INV-011 | Type de marque inconnu                       | Rejet contrôlé   |
| JSON-INV-012 | Valeur numérique hors limites                | Rejet contrôlé   |
| JSON-INV-013 | Valeur booléenne incompatible                | Rejet contrôlé   |
| JSON-INV-014 | Attribut obligatoire absent                  | Rejet contrôlé   |
| JSON-INV-015 | Attribut de type incorrect                   | Rejet contrôlé   |
| JSON-INV-016 | Structure imbriquée incompatible             | Rejet contrôlé   |
| JSON-INV-017 | Contenu textuel de type incorrect            | Rejet contrôlé   |
| JSON-INV-018 | Référence documentaire invalide              | Rejet contrôlé   |
| JSON-INV-019 | Propriété interdite par le schéma applicable | Rejet contrôlé   |
| JSON-INV-020 | Violation d’une règle métier documentaire    | Rejet contrôlé   |

Les vingt variantes JSON détaillées constituent une déclinaison
technique candidate des catégories précédemment approuvées.

Elles devront être confirmées avec le schéma définitif.

Les protections SQL seront testées directement.
Les règles applicatives seront testées via les services TypeScript.

Les cas complexes qui ne relèvent pas d'une contrainte SQL
doivent être rejetés avant validation de la transaction applicative.

Les soixante variantes doivent être rejetées sans altération
inattendue de l'état valide précédent.

## 25. Essais aux limites

Les essais aux limites couvriront :

- Base vide.
- Projet minimal.
- Valeurs numériques minimales et maximales autorisées.
- Valeurs immédiatement hors limites.
- Identifiants dupliqués et références inexistantes.
- Chaînes de révisions longues.
- Manifestes volumineux.
- Chapitre de 20 000 mots.
- Base de 50 000 blocs.
- Base de stress de 500 000 blocs si les ressources le permettent.
- Verrouillage concurrent avec dix connexions.

Les limites exactes du schéma seront documentées avant les essais.

Le corpus de stress reste complémentaire.

## 26. Essais de performance

Les huit seuils obligatoires de performance sont définis
par CRIT-081 à CRIT-088.

Chaque scénario doit être exécuté dix fois à froid
et dix fois à chaud lorsque la distinction est applicable.

Utiliser une horloge monotone et relever :

- Durée individuelle.
- Minimum.
- Maximum.
- Moyenne.
- Médiane.
- Nombre d'échecs.
- Configuration matérielle et logicielle.

Le maximum observé doit respecter le seuil retenu.

Définir précisément les conditions de cache.
Une nouvelle connexion ne garantit pas un cache disque vide.

Les mesures d'écriture doivent inclure le COMMIT lorsque
l'opération mesurée implique une validation durable.

Les lectures doivent inclure la récupération effective
des données attendues.

La taille des résultats FTS5, des scènes, des manifestes
et des révisions de référence doit être fixée avant mesure.

Les mesures SQLite ne démontrent pas à elles seules
les performances complètes de l'application Electron.

## 27. Essais de robustesse

### Transactions et interruptions

Créer une copie cohérente de la base expérimentale.

Calculer l'état logique initial et l'état final attendu.

Démarrer un processus indépendant et synchroniser précisément
le déclenchement de l'interruption.

Tester les interruptions avant COMMIT et après COMMIT confirmé.

Rouvrir la base depuis un nouveau processus.

Vérifier l'intégrité SQLite, les clés étrangères,
les données persistantes et les empreintes logiques.

### Erreurs de contraintes

Une violation de contrainte ne garantit pas à elle seule
l'annulation de toutes les écritures de la transaction.

Le service transactionnel doit effectuer le ROLLBACK requis
et ne jamais annoncer un succès injustifié.

### Migrations

Tester l'installation initiale, les migrations successives,
les migrations déjà appliquées, les empreintes modifiées,
les versions incompatibles et les interruptions.

La récupération après migration interrompue doit réussir
dix fois sur dix sur des copies expérimentales.

Utiliser une méthode de copie cohérente avec SQLite et WAL.

Ne pas copier uniquement le fichier principal d'une base
en cours d'écriture.

### Concurrence

Coordonner les lecteurs et écrivains.

Vérifier les résultats attendus, les délais d'attente,
les erreurs SQLITE_BUSY et l'absence de perte silencieuse.

SQLite ne doit pas être supposé autoriser plusieurs
écrivains simultanés.

Les erreurs d'écriture seront simulées dans un environnement isolé.

Les interruptions de processus ne constituent pas une preuve
de résistance à toutes les pannes matérielles.

## 28. Essais de sécurité

Les données expérimentales sont exclusivement fictives.

Aucun manuscrit réel ne doit être importé.

Aucune transmission externe de contenu expérimental,
même fictif ou synthétique, n'est autorisée.

L'installation des dépendances est distincte des expérimentations.

Les documents publics et le dépôt Git privé ne peuvent recevoir
que les éléments autorisés par les conventions applicables.

Tester les entrées SQL hostiles par des requêtes paramétrées.

Vérifier que le chargement des extensions SQLite est désactivé.

Vérifier les chemins des fichiers, les journaux et les exclusions Git.

Ne jamais publier les corpus, bases, résultats détaillés contenant
des données expérimentales ou preuves non expurgées.

La réception du POC-03A n'autorise pas l'utilisation
d'un manuscrit réel.

Les protections prévues par la décision D04 et le plan
de pilotage restent obligatoires.

## 29. Procédure d'exécution

Les commandes propres au prototype seront définies
pendant son développement.

Contrôles racine applicables :

- pnpm run format:check
- pnpm run lint
- pnpm run typecheck
- pnpm run test
- pnpm run check

Les contrôles spécifiques devront couvrir :

- Génération des corpus.
- Initialisation des bases.
- Migrations.
- Tests unitaires.
- Tests d'intégration.
- Tests d'interruption.
- Tests concurrents.
- Tests de performance.
- Compatibilité Electron.
- Contrôles d'intégrité.

Les commandes exactes, leur ordre, les paramètres et les codes
de retour attendus seront approuvés avant les essais.

Aucune commande expérimentale n'est déclarée disponible
sur la seule base de ce document.

## 30. Collecte des preuves

Chaque preuve recevra un identifiant PREUVE-NNN.

Enregistrer pour chaque essai :

- Identifiant de l'essai et du critère.
- Version du protocole.
- Version du code.
- Branche et commit Git.
- État de travail.
- Empreinte du fichier de verrouillage.
- Environnement matériel et logiciel.
- Corpus et empreinte logique.
- Commande exécutée.
- Résultat attendu.
- Résultat observé.
- Durée et code de retour.
- Anomalies associées.
- Date et statut.

Les preuves brutes contenant du contenu expérimental
restent dans l'espace local autorisé.

Les documents versionnés ne contiennent que des preuves
et synthèses expurgées conformément aux conventions.

## 31. Conditions d'arrêt

Interrompre les essais concernés en cas de :

- Perte ou corruption inattendue de données.
- Rattachement interprojets interdit accepté.
- Modification d'une révision immuable.
- Cycle de révisions accepté.
- Migration destructive non maîtrisée.
- Transmission externe de contenu expérimental.
- Utilisation accidentelle de données réelles.
- Risque pour les fichiers personnels.
- Espace disque insuffisant.
- Anomalie critique G1.

Documenter la cause de l'arrêt avant toute reprise.

## 32. Gestion des anomalies

Les anomalies seront enregistrées dans docs/anomalies.md.

Utiliser les identifiants POC-03A-ANO-NNN.

Documenter la gravité G1 à G4, la priorité P0 à P3,
les conditions de reproduction, le résultat attendu,
le résultat observé, la correction et le statut.

Conserver les résultats négatifs.

Toute correction doit être suivie des essais de régression.

Aucune anomalie G1 ou G2 ne peut rester ouverte à la réception.

Une anomalie G3 ou G4 ne peut être reportée qu'avec
justification, responsable, échéance et approbation,
sans compromettre un critère obligatoire.

## 33. Modification du protocole

Distinguer l'approbation documentaire de l'autorisation expérimentale.

Les procédures exécutables et les prérequis doivent être
finalisés avant l'autorisation des essais de validation.

Toute modification ultérieure doit être justifiée, datée,
versionnée et approuvée.

Identifier les critères affectés et les essais à recommencer.

Conserver les résultats précédents.

Il est interdit d'abaisser silencieusement un seuil
pour transformer un échec en réussite.

## 34. Conditions de réception

| Condition                      | Résultat exigé                     |
| ------------------------------ | ---------------------------------- |
| Prérequis obligatoires         | Tous satisfaits                    |
| Critères obligatoires          | 106/106                            |
| Variantes invalides            | 60/60 rejetées                     |
| Corpus JSON                    | 40/40 résultats attendus           |
| Transactions                   | 60/60 résultats attendus           |
| Révisions historiques          | 101/101 conformes                  |
| Migrations interrompues        | 10/10 récupérations                |
| Concurrence                    | 60/60 résultats attendus           |
| Recherche FTS5                 | 50/50 résultats attendus           |
| Performances                   | 8/8 seuils respectés               |
| Clés étrangères                | Actives sur chaque connexion       |
| AC-038 à AC-043                | Preuves expérimentales disponibles |
| Anomalies G1/G2 ouvertes       | 0                                  |
| Perte de données non maîtrisée | 0                                  |
| Corruption                     | 0                                  |
| Transmission externe           | 0                                  |
| Décision technique             | Documentée                         |
| Approbation de l’auteur        | Obligatoire                        |

Les six anomalies AC prioritaires restent ouvertes
jusqu'à vérification de leurs preuves.

Un essai non exécuté ne constitue pas un essai réussi.

Les critères complémentaires ne peuvent justifier
l'acceptation d'une corruption ou d'une perte de données.

La réception doit identifier le commit, les corpus,
les preuves et les limitations de la solution.

La réception n'autorise pas automatiquement
l'intégration en production ni l'utilisation de données réelles.

## 35. Historique du protocole

| Version | Date       | Modification                                                             | Validation |
| ------- | ---------- | ------------------------------------------------------------------------ | ---------- |
| 1.0     | 04/12/2026 | Consolidation du périmètre, des technologies, des corpus et des critères | Approuvé   |

Les compléments techniques seront identifiés
dans une révision ultérieure du protocole.

## 36. Approbation avant expérimentation

| Contrôle                              | Statut                |
| ------------------------------------- | --------------------- |
| Périmètre défini                      | Approuvé              |
| Technologies candidates               | Approuvées            |
| Exigences identifiées                 | Partiellement vérifié |
| Schéma SQL consolidé                  | En attente            |
| Contrat RS-DOC consolidé              | En attente            |
| Prérequis vérifiés                    | En attente            |
| Corpus définis                        | Approuvés             |
| Corpus générés                        | Non réalisé           |
| Critères mesurables                   | Approuvés             |
| Campagnes définies                    | Approuvées            |
| Essais principaux identifiés          | Défini                |
| Procédures exécutables finalisées     | En attente            |
| Conditions d’arrêt définies           | Défini                |
| Protocole documentaire approuvé       | Oui                   |
| Autorisation des essais de validation | Non                   |

Date d'approbation documentaire : 04/12/2026.

Responsable de l'approbation : auteur du projet.

Date d'autorisation expérimentale : en attente.

Aucun résultat expérimental n'est disponible
à la date de création du présent protocole.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
