# POC-05 — Protocole expérimental

## 1. Identification

| Propriété            | Valeur                                 |
| -------------------- | -------------------------------------- |
| Projet               | Roman Studio                           |
| Prototype            | POC-05                                 |
| Intitulé             | Sauvegarde et restauration des données |
| Version cible        | V0.1                                   |
| Lot                  | L02                                    |
| Version du protocole | 1.0                                    |
| Statut               | Approuvé — préparation expérimentale   |
| Date de création     | 04/12/2026                             |
| Date de validation   | 04/12/2026                             |
| Responsable          | Auteur du projet                       |

## 2. Objet du protocole

Démontrer la faisabilité d'un mécanisme local de sauvegarde complète,
de vérification, de restauration et de récupération après interruption.

Le prototype doit préserver SQLite, les ressources, les métadonnées,
les révisions et les snapshots existants.

La décision technique attendue concerne la faisabilité du format
.rsbackup et des mécanismes associés pour la V0.1.

L'approbation documentaire ne constitue pas une réception expérimentale.

## 3. Problématique technique

Une sauvegarde doit représenter un état cohérent de la base SQLite
et des ressources associées.

Une copie directe d'une base ouverte en mode WAL ne constitue pas
une méthode suffisante de sauvegarde.

Les opérations de restauration doivent protéger l'état actif
jusqu'à la validation complète du nouvel état.

Les interruptions, erreurs de stockage, archives invalides,
collisions de chemins et suppressions prématurées doivent être maîtrisées.

L'objectif est l'absence de perte de données validées dans les
scénarios définis, et non une garantie absolue contre toute panne.

## 4. Références documentaires

- Cahier des charges Roman Studio V5.0, notamment annexe A29.
- Plan de pilotage V0.3.
- Matrice de pilotage V0.3 revue.
- docs/prototypes/conventions.md.
- docs/prototypes/validation-rules.md.
- docs/prototypes/templates/protocol.template.md.
- Protocole POC-03A V1.0.
- Protocole POC-02 V1.0.

La hiérarchie documentaire validée reste applicable.

La traçabilité exhaustive des identifiants du référentiel
reste à consolider avant autorisation expérimentale.

## 5. Exigences concernées

| Domaine      | Objectif expérimental                       | Critères principaux |
| ------------ | ------------------------------------------- | ------------------- |
| Sauvegarde   | Capture complète et cohérente               | CRIT-001 à CRIT-015 |
| Intégrité    | Rejet des archives invalides                | CRIT-016 à CRIT-030 |
| Destinations | Stockage autorisé et disponible             | CRIT-031 à CRIT-038 |
| Restauration | Dix restaurations identiques aux références | CRIT-039 à CRIT-056 |
| Rétention    | Rotation sans suppression indésirable       | CRIT-057 à CRIT-066 |
| Robustesse   | Récupération après interruption et erreur   | CRIT-067 à CRIT-112 |
| Sécurité     | Extraction contrôlée et confidentialité     | CRIT-113 à CRIT-146 |
| Performances | Durées et progression mesurables            | CRIT-147 à CRIT-161 |
| Qualité      | Reproductibilité et compatibilité           | CRIT-162 à CRIT-172 |

Cette correspondance thématique ne remplace pas la matrice officielle.

Les identifiants exacts des exigences et leur couverture individuelle
devront être vérifiés avant l'exécution des essais de validation.

## 6. Hypothèses expérimentales

- SQLite Backup API permet une copie cohérente du moteur SQLite.
- Une coordination applicative permet de capturer les ressources correspondantes.
- ZIP permet de conserver les fichiers nécessaires dans une archive unique.
- SHA256 permet de détecter les altérations accidentelles.
- Un manifeste versionné permet de vérifier la structure attendue.
- Une extraction isolée permet de protéger l'espace actif.
- Un journal persistant permet de reprendre une opération interrompue.
- Une rotation contrôlée permet de préserver les sauvegardes protégées.
- Le traitement en flux limite la consommation mémoire.
- Les seuils de performance approuvés sont atteignables sur le matériel de référence.

Toutes ces hypothèses restent à démontrer.

## 7. Périmètre inclus

| Identifiant | Fonctionnalité                                    | Obligatoire |
| ----------- | ------------------------------------------------- | ----------- |
| BKP-001     | Création d'une sauvegarde complète                | Oui         |
| BKP-002     | Copie cohérente de SQLite                         | Oui         |
| BKP-003     | Prise en compte du journal WAL                    | Oui         |
| BKP-004     | Sauvegarde des ressources associées               | Oui         |
| BKP-005     | Sauvegarde des métadonnées                        | Oui         |
| BKP-006     | Conservation des révisions                        | Oui         |
| BKP-007     | Conservation des snapshots existants              | Oui         |
| BKP-008     | Génération d'un manifeste                         | Oui         |
| BKP-009     | Identification unique de la sauvegarde            | Oui         |
| BKP-010     | Horodatage de la sauvegarde                       | Oui         |
| BKP-011     | Versionnement du format de sauvegarde             | Oui         |
| BKP-012     | Création d'une archive unique                     | Oui         |
| BKP-013     | Compression des données                           | Oui         |
| BKP-014     | Publication sécurisée de l'archive terminée       | Oui         |
| BKP-015     | Calcul des empreintes SHA256                      | Oui         |
| BKP-016     | Vérification des empreintes                       | Oui         |
| BKP-017     | Vérification du manifeste                         | Oui         |
| BKP-018     | Détection des fichiers manquants                  | Oui         |
| BKP-019     | Détection des fichiers altérés                    | Oui         |
| BKP-020     | Détection des archives tronquées                  | Oui         |
| BKP-021     | Détection des formats incompatibles               | Oui         |
| BKP-022     | Vérification de l'intégrité SQLite                | Oui         |
| BKP-023     | Vérification des relations SQLite                 | Oui         |
| BKP-024     | Vérification de la correspondance DB/ressources   | Oui         |
| BKP-025     | Sélection d'un répertoire de destination          | Oui         |
| BKP-026     | Vérification des droits d'écriture                | Oui         |
| BKP-027     | Vérification de l'espace disponible               | Oui         |
| BKP-028     | Sauvegarde sur stockage local                     | Oui         |
| BKP-029     | Simulation d'un stockage externe                  | Oui         |
| BKP-030     | Gestion d'une destination indisponible            | Oui         |
| BKP-031     | Essai sur périphérique USB réel                   | Non         |
| BKP-032     | Essai sur NAS réel                                | Non         |
| BKP-033     | Lecture d'une archive de sauvegarde               | Oui         |
| BKP-034     | Validation préalable de l'archive                 | Oui         |
| BKP-035     | Extraction dans un espace isolé                   | Oui         |
| BKP-036     | Restauration de la base SQLite                    | Oui         |
| BKP-037     | Restauration des ressources                       | Oui         |
| BKP-038     | Restauration des métadonnées                      | Oui         |
| BKP-039     | Restauration des révisions                        | Oui         |
| BKP-040     | Restauration des snapshots                        | Oui         |
| BKP-041     | Comparaison avec l'état de référence              | Oui         |
| BKP-042     | Protection des données existantes                 | Oui         |
| BKP-043     | Copie de sécurité avant remplacement              | Oui         |
| BKP-044     | Basculement contrôlé vers l'état restauré         | Oui         |
| BKP-045     | Retour à l'état précédent en cas d'échec          | Oui         |
| BKP-046     | Confirmation de la restauration réussie           | Oui         |
| BKP-047     | Inventaire des sauvegardes                        | Oui         |
| BKP-048     | Classement chronologique                          | Oui         |
| BKP-049     | Politique de rétention configurable               | Oui         |
| BKP-050     | Rotation contrôlée                                | Oui         |
| BKP-051     | Protection de la dernière sauvegarde valide       | Oui         |
| BKP-052     | Exclusion des archives incomplètes de la rotation | Oui         |
| BKP-053     | Suppression limitée aux archives autorisées       | Oui         |
| BKP-054     | Estimation de l'espace récupérable                | Non         |
| BKP-055     | Interruption pendant la copie                     | Oui         |
| BKP-056     | Interruption pendant la compression               | Oui         |
| BKP-057     | Interruption pendant la vérification              | Oui         |
| BKP-058     | Interruption pendant la restauration              | Oui         |
| BKP-059     | Interruption pendant le basculement               | Oui         |
| BKP-060     | Simulation d'un disque plein                      | Oui         |
| BKP-061     | Simulation d'une erreur d'écriture                | Oui         |
| BKP-062     | Simulation d'une erreur de lecture                | Oui         |
| BKP-063     | Sauvegarde pendant une activité SQLite            | Oui         |
| BKP-064     | Gestion des fichiers verrouillés                  | Oui         |
| BKP-065     | Détection des opérations incomplètes              | Oui         |
| BKP-066     | Nettoyage sécurisé des fichiers temporaires       | Oui         |
| BKP-067     | Utilisation exclusive de données fictives         | Oui         |
| BKP-068     | Absence de transmission externe interdite         | Oui         |
| BKP-069     | Protection contre les traversées de répertoires   | Oui         |
| BKP-070     | Rejet des chemins absolus non autorisés           | Oui         |
| BKP-071     | Protection contre les liens symboliques dangereux | Oui         |
| BKP-072     | Limitation des volumes décompressés               | Oui         |
| BKP-073     | Protection contre les écrasements non autorisés   | Oui         |
| BKP-074     | Exclusion Git des archives expérimentales         | Oui         |
| BKP-075     | Journalisation expurgée                           | Oui         |
| BKP-076     | Validation des destinations de restauration       | Oui         |
| BKP-077     | Mesure du temps de sauvegarde                     | Oui         |
| BKP-078     | Mesure du temps de restauration                   | Oui         |
| BKP-079     | Mesure du temps de vérification                   | Oui         |
| BKP-080     | Mesure de la taille des archives                  | Oui         |
| BKP-081     | Suivi de la progression                           | Oui         |
| BKP-082     | Gestion contrôlée de l'annulation                 | Oui         |
| BKP-083     | Mesure de la consommation mémoire                 | Non         |
| BKP-084     | Mesure de la consommation processeur              | Non         |
| BKP-085     | Comparaison des niveaux de compression            | Non         |
| BKP-086     | Essais sur des archives très volumineuses         | Non         |

Total : 86 fonctionnalités, dont 79 obligatoires et 7 complémentaires.

## 8. Périmètre exclu

- Sauvegardes incrémentales et différentielles.
- Déduplication avancée.
- Synchronisation cloud.
- Planification automatique complète.
- Chiffrement natif avancé et gestion des clés.
- Récupération avancée des archives endommagées.
- Restauration sélective de chapitres ou de scènes.
- Interface graphique définitive.
- Gestion complète de la stratégie 3-2-1.
- Restauration sur une autre plateforme que Windows.

Ces exclusions ne suppriment aucune exigence du produit final.

Aucun manuscrit réel ne sera utilisé dans le prototype.
L'absence de chiffrement natif expérimental ne dispense pas
de protéger les futures sauvegardes réelles.

## 9. Prérequis documentaires

- Protocole documentaire approuvé.
- Règles EXP-001 à EXP-024 applicables.
- Schéma SQLite consolidé.
- Contrat RS-DOC consolidé pour les données concernées.
- Schéma définitif du manifeste et des empreintes.
- Traçabilité complète des exigences.
- Procédures de récupération et de basculement documentées.
- Limites et profils expérimentaux confirmés.
- Autorisation explicite avant les essais de validation.

Les compléments non finalisés constituent des prérequis bloquants.

## 10. Prérequis techniques

- Environnement L01 opérationnel.
- Versions exactes des dépendances vérifiées et verrouillées.
- Licences et vulnérabilités contrôlées.
- Compatibilité Node.js, Electron et Windows vérifiée.
- Pilote SQLite retenu après POC-03A.
- SQLite Backup API disponible ou alternative approuvée.
- Générateurs et oracles indépendants disponibles.
- Répertoires expérimentaux isolés et exclus de Git.
- Espace disque suffisant et droits vérifiés.
- Points d'injection des erreurs et interruptions disponibles.
- Mécanisme de coordination SQLite et ressources opérationnel.
- Journal de récupération et stratégie de basculement définis.
- Contrôle de l'absence de transfert externe interdit.

Aucune installation supplémentaire n'est réalisée par ce protocole.

## 11. Dépendances entre prototypes

| Prototype | Dépendance                                               | Statut                                    |
| --------- | -------------------------------------------------------- | ----------------------------------------- |
| POC-03A   | SQLite, transactions, migrations, intégrité et révisions | Réception expérimentale requise           |
| POC-02    | Structure documentaire et contenu des blocs              | Contrat documentaire à consolider         |
| POC-03B   | Chiffrement SQLite futur                                 | Hors périmètre immédiat                   |
| POC-04    | Gestion des clés future                                  | Hors périmètre immédiat                   |
| POC-13    | Distribution Windows                                     | Vérifications complémentaires ultérieures |

Le POC-05 ne devra pas être déclaré valide sur la base
d'un modèle SQLite expérimental non consolidé.

Les dépendances officielles restent à rapprocher de la matrice revue.

## 12. Environnement matériel

| Élément                 | Valeur                         |
| ----------------------- | ------------------------------ |
| Ordinateur de référence | À relever                      |
| Processeur              | À relever                      |
| Mémoire vive            | À relever                      |
| Stockage source         | À relever                      |
| Stockage destination    | À relever                      |
| Système de fichiers     | À relever                      |
| Espace disponible       | À mesurer                      |
| Périphérique USB        | Complémentaire                 |
| NAS                     | Essai suspendu à clarification |

Le matériel, les volumes disponibles et les conditions de mesure
seront enregistrés avant les essais.

## 13. Environnement logiciel

| Composant      | Version ou état                     |
| -------------- | ----------------------------------- |
| Windows        | Version exacte à relever            |
| Node.js        | 22.23.5 lors de la clôture L01      |
| pnpm           | 11.11.0 lors de la clôture L01      |
| TypeScript     | 6.0.3 lors de la clôture L01        |
| Vitest         | 5.1.2 lors de la clôture L01        |
| Electron       | À sélectionner                      |
| SQLite         | À relever après sélection du pilote |
| better-sqlite3 | Version à sélectionner              |
| Archiver       | Version à sélectionner              |
| yauzl          | Version à sélectionner              |
| Zod            | Version à sélectionner              |
| Git            | Version à confirmer                 |

Les versions historiques de L01 devront être confirmées.
Le commit, la branche, l'état Git et l'empreinte du lockfile
seront enregistrés pour chaque campagne.

## 14. Technologies évaluées

| Identifiant | Décision candidate                         | Statut                         |
| ----------- | ------------------------------------------ | ------------------------------ |
| TECH-001    | Format natif .rsbackup                     | Approuvée pour expérimentation |
| TECH-002    | Conteneur ZIP                              | Approuvée pour expérimentation |
| TECH-003    | Archiver pour la création                  | Approuvée pour expérimentation |
| TECH-004    | yauzl pour la lecture                      | Approuvée pour expérimentation |
| TECH-005    | Compression DEFLATE                        | Approuvée pour expérimentation |
| TECH-006    | Niveau de compression 6 par défaut         | Approuvée pour expérimentation |
| TECH-007    | SQLite Backup API                          | Approuvée pour expérimentation |
| TECH-008    | Empreintes SHA256                          | Approuvée pour expérimentation |
| TECH-009    | Manifeste JSON versionné                   | Approuvée pour expérimentation |
| TECH-010    | Validation Zod                             | Approuvée pour expérimentation |
| TECH-011    | Traitement des fichiers en flux            | Approuvée pour expérimentation |
| TECH-012    | Worker Threads                             | Approuvée pour expérimentation |
| TECH-013    | Archives temporaires .partial              | Approuvée pour expérimentation |
| TECH-014    | Restauration dans un espace isolé          | Approuvée pour expérimentation |
| TECH-015    | Journal persistant des opérations          | Approuvée pour expérimentation |
| TECH-016    | Récupération après interruption            | Approuvée pour expérimentation |
| TECH-017    | Rotation après validation                  | Approuvée pour expérimentation |
| TECH-018    | Protection renforcée de l'extraction       | Approuvée pour expérimentation |
| TECH-019    | Adaptateurs indépendants des bibliothèques | Approuvée pour expérimentation |
| TECH-020    | Tests automatisés avec Vitest              | Approuvée pour expérimentation |

Technologies complémentaires : Node.js File System, Streams,
Crypto, Zlib, Child Process, TypeScript et Electron.

Architecture candidate :

- Service de sauvegarde et restauration.
- Adaptateurs SQLite et ZIP indépendants.
- Validation des manifestes.
- Services d'intégrité et de sécurité.
- Service de rotation.
- Journal persistant des opérations.
- Worker Thread pour les opérations longues.

Structure candidate de l'archive :

    sauvegarde.rsbackup
    ├── manifest.json
    ├── checksums.json
    ├── database/
    │   └── roman-studio.sqlite
    ├── assets/
    │   ├── images/
    │   ├── covers/
    │   ├── maps/
    │   └── documents/
    └── metadata/
        ├── project.json
        └── settings.json

Les révisions et snapshots sont conservés dans SQLite
lorsqu'ils appartiennent au modèle relationnel.

Le manifeste identifiera notamment le format, sa version,
la sauvegarde, la version applicative, le schéma SQLite,
la date UTC, le type, le périmètre et la compression.

Le schéma JSON définitif reste à consolider.

Les caches, secrets, clés API, mots de passe et journaux
non nécessaires sont exclus de l'archive.

Structure technique candidate :

    src/
    ├── archive/
    │   ├── archive-writer.ts
    │   ├── archive-reader.ts
    │   └── archive-validator.ts
    ├── database/
    │   ├── database-backup.ts
    │   └── database-validator.ts
    ├── integrity/
    │   ├── checksum.ts
    │   └── integrity-validator.ts
    ├── manifest/
    │   ├── manifest.schema.ts
    │   └── manifest.service.ts
    ├── backup/
    │   ├── backup.service.ts
    │   └── backup.types.ts
    ├── restore/
    │   ├── restore.service.ts
    │   └── restore.types.ts
    ├── retention/
    │   └── retention.service.ts
    ├── recovery/
    │   ├── operation-journal.ts
    │   └── recovery.service.ts
    ├── security/
    │   ├── path-validator.ts
    │   └── extraction-policy.ts
    └── workers/
        └── backup.worker.ts

Cette organisation reste une proposition d'implémentation.

## 15. Alternatives techniques

| Domaine      | Solution principale | Alternatives                                   |
| ------------ | ------------------- | ---------------------------------------------- |
| Archivage    | Archiver et yauzl   | JSZip ou 7-Zip CLI                             |
| Copie SQLite | SQLite Backup API   | VACUUM INTO ou copie après fermeture contrôlée |
| Compression  | DEFLATE niveau 6    | Niveaux 0, 1, 3 et 9                           |
| Exécution    | Worker Threads      | Processus dédié si blocage démontré            |

Les alternatives seront étudiées en cas de blocage ou
d'insuffisance démontrée de la solution principale.

Toute modification significative fera l'objet d'une décision motivée.

## 16. Variables expérimentales

| Variable              | Valeurs candidates                                 |
| --------------------- | -------------------------------------------------- |
| Volume des ressources | 0 à 20 Go selon le corpus                          |
| Compression           | 0, 1, 3, 6, 9                                      |
| Activité SQLite       | Inactive, lectures, écritures, WAL                 |
| Destination           | Locale ou externe simulée                          |
| État des archives     | Valide, tronquée, corrompue, dangereuse            |
| Interruption          | Points déterministes de sauvegarde et restauration |
| Rétention             | 7 quotidiennes, 4 hebdomadaires, 6 mensuelles      |
| Cache                 | Conditions à froid et à chaud                      |
| Profil de sécurité    | Réduit ou normal                                   |

Les conditions de référence seront fixées avant les mesures.
Une modification des variables ne devra pas masquer un échec.

## 17. Corpus expérimental

| Identifiant | Description                           | Obligatoire |
| ----------- | ------------------------------------- | ----------- |
| CORPUS-001  | Espace de travail vide                | Oui         |
| CORPUS-002  | Projet minimal                        | Oui         |
| CORPUS-003  | Roman standard                        | Oui         |
| CORPUS-004  | Roman illustré                        | Oui         |
| CORPUS-005  | Saga composée de plusieurs tomes      | Oui         |
| CORPUS-006  | Plusieurs projets indépendants        | Oui         |
| CORPUS-007  | Historique des révisions et snapshots | Oui         |
| CORPUS-008  | Base SQLite active avec WAL           | Oui         |
| CORPUS-009  | Archives corrompues                   | Oui         |
| CORPUS-010  | Manifestes invalides                  | Oui         |
| CORPUS-011  | Archives dangereuses                  | Oui         |
| CORPUS-012  | Interruptions de sauvegarde           | Oui         |
| CORPUS-013  | Interruptions de restauration         | Oui         |
| CORPUS-014  | Erreurs de stockage                   | Oui         |
| CORPUS-015  | Rotation des sauvegardes              | Oui         |
| CORPUS-016  | Restaurations de référence            | Oui         |
| CORPUS-017  | Espace de travail volumineux          | Oui         |
| CORPUS-018  | Comparaison des compressions          | Non         |
| CORPUS-019  | Espace de travail de stress           | Non         |
| CORPUS-020  | Destinations USB et NAS réelles       | Non         |

Total : 20 corpus, dont 17 obligatoires et 3 complémentaires.

### CORPUS-001 à CORPUS-006

CORPUS-001 représente un espace vide initialisé.

| Données               | Minimal | Standard | Illustré | Saga   | Multiprojets |
| --------------------- | ------- | -------- | -------- | ------ | ------------ |
| Projets               | 1       | 1        | 1        | 1      | 5            |
| Manuscrits            | 1       | 1        | 1        | 5      | 10           |
| Chapitres             | 1       | 20       | 30       | 150    | 300          |
| Scènes                | 1       | 100      | 150      | 750    | 1500         |
| Mots                  | 100     | 80000    | 120000   | 600000 | 1200000      |
| Blocs                 | 3       | 2000     | 3000     | 15000  | 30000        |
| Personnages           | 1       | 30       | 50       | 250    | 500          |
| Lieux                 | 1       | 20       | 30       | 150    | 300          |
| Événements            | 1       | 100      | 150      | 750    | 1500         |
| Révisions             | 1       | 20       | 30       | 100    | 200          |
| Snapshots             | 1       | 5        | 10       | 25     | 50           |
| Ressources            | 1       | 20       | 200      | 500    | 1000         |
| Volume des ressources | 1 Mo    | 50 Mo    | 500 Mo   | 1 Go   | 2 Go         |

### CORPUS-007 — Historique

Un projet, deux manuscrits, 40 chapitres, 200 scènes,
4000 blocs initiaux, 500 révisions, 50 snapshots et 100 ressources.

Les versions de blocs, manifestes, ancres et ressources historiques
référencées doivent être conservés.

### CORPUS-008 — Concurrence SQLite

| Scénario                                   | Répétitions |
| ------------------------------------------ | ----------- |
| Base ouverte sans modification             | 10          |
| Transactions validées présentes dans WAL   | 10          |
| Transaction non validée                    | 10          |
| Lectures concurrentes                      | 10          |
| Écritures pendant la sauvegarde            | 10          |
| Modifications coordonnées DB et ressources | 10          |

Total : 60 scénarios.

### CORPUS-009 — Archives corrompues

| Identifiant | Variante                                                     | Résultat attendu |
| ----------- | ------------------------------------------------------------ | ---------------- |
| ARC-001     | Archive vide                                                 | Rejet            |
| ARC-002     | Archive tronquée à 1 %                                       | Rejet            |
| ARC-003     | Archive tronquée à 25 %                                      | Rejet            |
| ARC-004     | Archive tronquée à 50 %                                      | Rejet            |
| ARC-005     | Archive tronquée à 75 %                                      | Rejet            |
| ARC-006     | Archive tronquée à 99 %                                      | Rejet            |
| ARC-007     | En-tête ZIP invalide                                         | Rejet            |
| ARC-008     | Répertoire central ZIP corrompu                              | Rejet            |
| ARC-009     | Données compressées altérées                                 | Rejet            |
| ARC-010     | CRC incorrect                                                | Rejet            |
| ARC-011     | Base SQLite absente                                          | Rejet            |
| ARC-012     | Base SQLite corrompue                                        | Rejet            |
| ARC-013     | Ressource manquante                                          | Rejet            |
| ARC-014     | Ressource altérée                                            | Rejet            |
| ARC-015     | Empreinte SHA256 incorrecte                                  | Rejet            |
| ARC-016     | Manifeste absent                                             | Rejet            |
| ARC-017     | Fichier d'empreintes absent                                  | Rejet            |
| ARC-018     | Taille déclarée incorrecte                                   | Rejet            |
| ARC-019     | Données supplémentaires non déclarées                        | Rejet            |
| ARC-020     | Base valide mais références vers des ressources inexistantes | Rejet            |

### CORPUS-010 — Manifestes invalides

| Identifiant | Variante                               | Résultat attendu |
| ----------- | -------------------------------------- | ---------------- |
| MAN-001     | JSON syntaxiquement invalide           | Rejet            |
| MAN-002     | Manifeste vide                         | Rejet            |
| MAN-003     | Format inconnu                         | Rejet            |
| MAN-004     | Version du format absente              | Rejet            |
| MAN-005     | Version du format incompatible         | Rejet            |
| MAN-006     | Identifiant de sauvegarde absent       | Rejet            |
| MAN-007     | Identifiant de sauvegarde invalide     | Rejet            |
| MAN-008     | Date invalide                          | Rejet            |
| MAN-009     | Type de sauvegarde inconnu             | Rejet            |
| MAN-010     | Version du schéma SQLite absente       | Rejet            |
| MAN-011     | Version du schéma SQLite incompatible  | Rejet            |
| MAN-012     | Liste de fichiers invalide             | Rejet            |
| MAN-013     | Empreinte mal formée                   | Rejet            |
| MAN-014     | Taille négative                        | Rejet            |
| MAN-015     | Taille de type incorrect               | Rejet            |
| MAN-016     | Algorithme d'intégrité inconnu         | Rejet            |
| MAN-017     | Propriété obligatoire absente          | Rejet            |
| MAN-018     | Référence de fichier dupliquée         | Rejet            |
| MAN-019     | Périmètre de sauvegarde incompatible   | Rejet            |
| MAN-020     | Incohérence entre manifeste et archive | Rejet            |

### CORPUS-011 — Archives dangereuses

| Identifiant | Variante                                      | Résultat attendu |
| ----------- | --------------------------------------------- | ---------------- |
| SEC-001     | Traversée de répertoires                      | Blocage ou rejet |
| SEC-002     | Chemin absolu Windows                         | Blocage ou rejet |
| SEC-003     | Chemin absolu Unix                            | Blocage ou rejet |
| SEC-004     | Chemin réseau UNC                             | Blocage ou rejet |
| SEC-005     | Lettre de lecteur non autorisée               | Blocage ou rejet |
| SEC-006     | Chemin utilisant des séparateurs mixtes       | Blocage ou rejet |
| SEC-007     | Lien symbolique                               | Blocage ou rejet |
| SEC-008     | Jonction Windows dans la destination          | Blocage ou rejet |
| SEC-009     | Collision de casse                            | Blocage ou rejet |
| SEC-010     | Nom de fichier dupliqué                       | Blocage ou rejet |
| SEC-011     | Nom réservé Windows                           | Blocage ou rejet |
| SEC-012     | Nom contenant des caractères interdits        | Blocage ou rejet |
| SEC-013     | Flux de données alternatif NTFS               | Blocage ou rejet |
| SEC-014     | Chemin excessivement long                     | Blocage ou rejet |
| SEC-015     | Profondeur excessive de répertoires           | Blocage ou rejet |
| SEC-016     | Collision entre fichier et répertoire         | Blocage ou rejet |
| SEC-017     | Nombre excessif de fichiers                   | Blocage ou rejet |
| SEC-018     | Taille individuelle excessive                 | Blocage ou rejet |
| SEC-019     | Taille totale décompressée excessive          | Blocage ou rejet |
| SEC-020     | Taux de compression anormal                   | Blocage ou rejet |
| SEC-021     | Taille réelle supérieure à la taille déclarée | Blocage ou rejet |
| SEC-022     | Méthode de compression non supportée          | Blocage ou rejet |
| SEC-023     | Archive chiffrée non supportée                | Blocage ou rejet |
| SEC-024     | Tentative d'écrasement d'un fichier protégé   | Blocage ou rejet |
| SEC-025     | Destination extérieure à l'espace autorisé    | Blocage ou rejet |

Total des variantes négatives : 65.

### CORPUS-012 — Interruptions de sauvegarde

| Point d’interruption                          | Répétitions |
| --------------------------------------------- | ----------- |
| Interruption pendant la préparation           | 10          |
| Interruption pendant la copie SQLite          | 10          |
| Interruption pendant la copie des ressources  | 10          |
| Interruption pendant le calcul des empreintes | 10          |
| Interruption pendant la compression           | 10          |
| Interruption pendant l'écriture temporaire    | 10          |
| Interruption pendant la vérification          | 10          |
| Interruption pendant la publication           | 10          |
| Interruption pendant la rotation              | 10          |
| Interruption pendant le nettoyage             | 10          |

Total : 100 interruptions.

### CORPUS-013 — Interruptions de restauration

| Point d’interruption                                | Répétitions |
| --------------------------------------------------- | ----------- |
| Interruption pendant la préparation                 | 10          |
| Interruption pendant la lecture du manifeste        | 10          |
| Interruption pendant l'extraction SQLite            | 10          |
| Interruption pendant l'extraction des ressources    | 10          |
| Interruption pendant la vérification des empreintes | 10          |
| Interruption pendant la vérification logique        | 10          |
| Interruption pendant la copie de récupération       | 10          |
| Interruption avant basculement                      | 10          |
| Interruption pendant basculement                    | 10          |
| Interruption après validation du basculement        | 10          |
| Interruption pendant le nettoyage                   | 10          |
| Interruption pendant une récupération               | 10          |

Total : 120 interruptions.

### CORPUS-014 — Erreurs de stockage

| Erreur                                 | Répétitions |
| -------------------------------------- | ----------- |
| Gestion d'un espace disque insuffisant | 10          |
| Gestion d'une erreur d'écriture        | 10          |
| Gestion d'une erreur de lecture        | 10          |
| Gestion d'une destination inaccessible | 10          |
| Gestion d'une destination supprimée    | 10          |
| Gestion des permissions insuffisantes  | 10          |
| Gestion des fichiers verrouillés       | 10          |
| Gestion d'un échec de renommage        | 10          |
| Gestion d'un échec de suppression      | 10          |
| Gestion d'une annulation               | 10          |

Total : 100 simulations.

### CORPUS-015 — Rotation

| Élément              | Quantité |
| -------------------- | -------- |
| Sauvegardes valides  | 60       |
| Archives incomplètes | 10       |
| Archives corrompues  | 10       |
| Fichiers étrangers   | 10       |

Total : 90 éléments.

Politique candidate : 7 quotidiennes, 4 hebdomadaires et 6 mensuelles.

Tester les dates identiques, les archives protégées,
les fichiers étrangers et les échecs avant rotation.

### CORPUS-016 — Restaurations de référence

| Identifiant | Données restaurées                |
| ----------- | --------------------------------- |
| REST-001    | Espace vide                       |
| REST-002    | Projet minimal                    |
| REST-003    | Roman standard                    |
| REST-004    | Roman illustré                    |
| REST-005    | Saga                              |
| REST-006    | Plusieurs projets                 |
| REST-007    | Révisions et snapshots            |
| REST-008    | Sauvegarde SQLite avec WAL        |
| REST-009    | Remplacement d’un espace existant |
| REST-010    | Espace volumineux                 |

Total : 10 restaurations.

### CORPUS-017 et CORPUS-019 — Volumes importants

| Données               | Volumineux | Stress   |
| --------------------- | ---------- | -------- |
| Projets               | 5          | 20       |
| Manuscrits            | 10         | 50       |
| Chapitres             | 500        | 5000     |
| Scènes                | 2500       | 25000    |
| Mots                  | 2000000    | 20000000 |
| Blocs                 | 50000      | 500000   |
| Révisions             | 500        | 5000     |
| Snapshots             | 100        | 500      |
| Ressources            | 5000       | 20000    |
| Volume des ressources | 5 Go       | 20 Go    |
| Obligatoire           | Oui        | Non      |

Les volumes sont exprimés en unités décimales.

Les besoins réels incluront SQLite, les historiques,
les archives, les copies temporaires et les restaurations.

### CORPUS-018 — Compression

| Niveau DEFLATE | Répétitions |
| -------------- | ----------- |
| 0              | 10          |
| 1              | 10          |
| 3              | 10          |
| 6              | 10          |
| 9              | 10          |

Total : 50 essais complémentaires.

Mesurer les durées, les tailles, la mémoire et le processeur.

### CORPUS-020 — Destinations réelles

USB réel et NAS personnel : essais complémentaires.

Les essais NAS restent suspendus tant que leur conformité
avec l'interdiction de transmission externe n'est pas clarifiée.

Les essais USB nécessitent également une destination autorisée,
isolée et contrôlée.

## 18. Génération des données

Les corpus seront générés localement avec une graine fixe,
des identifiants déterministes et un encodage UTF-8.

Les ressources pourront inclure PNG, JPEG, WebP, SVG inoffensifs,
PDF fictifs, fichiers texte et JSON.

Les données faiblement compressibles seront représentées.

Les générateurs devront produire un inventaire exhaustif,
les tailles, les empreintes et un oracle indépendant.

Organisation candidate :

    fixtures/
    ├── generators/
    ├── generated/
    ├── expected/
    ├── evidence/
    └── runtime/
        ├── active/
        ├── staging/
        ├── recovery/
        ├── backups/
        └── operations/

Les répertoires générés, attendus, preuves brutes et runtime
seront exclus de Git avant toute génération.

Aucun contenu expérimental, même fictif, ne sera transmis
à un service externe ou ajouté au dépôt distant.

Les graines, versions des générateurs et références
seront enregistrées localement.

## 19. Intégrité des données

| Contrôle                       | Méthode                                  |
| ------------------------------ | ---------------------------------------- |
| Ressources                     | SHA256 binaire                           |
| SQLite extrait avant ouverture | SHA256 binaire                           |
| Contenu SQLite                 | Empreinte logique canonique indépendante |
| Schéma                         | Comparaison structurée                   |
| Identifiants                   | Comparaison exhaustive                   |
| Relations                      | Contrôle référentiel                     |
| Révisions                      | Comparaison des manifestes               |
| Blocs                          | Identifiants et empreintes               |
| Snapshots                      | États référencés                         |
| Métadonnées                    | Comparaison structurée                   |
| Ressources historiques         | Inventaire exhaustif                     |
| Fichiers                       | Chemins et tailles                       |
| Archive complète               | Empreinte conservée séparément           |

SQLite doit satisfaire integrity_check et foreign_key_check.

L'oracle ne doit pas être produit par le service testé.

L'identité binaire de deux bases SQLite distinctes
n'est pas exigée lorsqu'une identité logique est démontrée.

La copie extraite doit néanmoins correspondre exactement
à la copie SQLite enregistrée dans l'archive.

Le mécanisme de contrôle du manifeste et du fichier
d'empreintes devra éviter les références circulaires.

SHA256 ne constitue ni un chiffrement ni une preuve
d'authenticité contre un acteur capable de modifier
l'archive et ses références d'intégrité.

## 20. Préparation de l'expérimentation

1. Vérifier les prérequis documentaires.
2. Confirmer les dépendances du prototype.
3. Relever l'environnement matériel et logiciel.
4. Vérifier les licences et vulnérabilités.
5. Définir les destinations expérimentales autorisées.
6. Vérifier les exclusions Git.
7. Consolider le schéma SQLite et le manifeste.
8. Définir le point de capture cohérent DB et ressources.
9. Définir les transitions durables de restauration.
10. Générer les corpus et oracles indépendants.
11. Vérifier l'espace disponible.
12. Finaliser les procédures exécutables.
13. Vérifier la traçabilité des critères.
14. Obtenir l'autorisation expérimentale explicite.

Estimation initiale de planification :

Espace nécessaire = volume complet de référence multiplié
par (5 + nombre d'archives supplémentaires), avec marge de 20 %.

Cette estimation devra être remplacée par un calcul réel
tenant compte de chaque volume, des fichiers SQLite,
des historiques et des copies effectivement nécessaires.

Aucune expérimentation de validation n'est actuellement autorisée.

## 21. Critères de validation

| Identifiant | Critère                                                             | Seuil attendu  | Obligatoire |
| ----------- | ------------------------------------------------------------------- | -------------- | ----------- |
| CRIT-001    | Création d'une sauvegarde complète                                  | 100 %          | Oui         |
| CRIT-002    | Copie cohérente de SQLite                                           | 100 %          | Oui         |
| CRIT-003    | Conservation des transactions validées dans WAL au point de capture | 100 %          | Oui         |
| CRIT-004    | Exclusion des transactions non validées                             | 100 %          | Oui         |
| CRIT-005    | Conservation des ressources                                         | 100 %          | Oui         |
| CRIT-006    | Conservation des métadonnées                                        | 100 %          | Oui         |
| CRIT-007    | Conservation des révisions                                          | 100 %          | Oui         |
| CRIT-008    | Conservation des snapshots                                          | 100 %          | Oui         |
| CRIT-009    | Présence du manifeste                                               | 100 %          | Oui         |
| CRIT-010    | Unicité des identifiants de sauvegarde                              | 100 %          | Oui         |
| CRIT-011    | Validité des horodatages                                            | 100 %          | Oui         |
| CRIT-012    | Versionnement du format                                             | 100 %          | Oui         |
| CRIT-013    | Lisibilité des archives produites                                   | 100 %          | Oui         |
| CRIT-014    | Publication prématurée d'archives                                   | 0              | Oui         |
| CRIT-015    | Modification indésirable des données sources                        | 0              | Oui         |
| CRIT-016    | Calcul des empreintes SHA256                                        | 100 %          | Oui         |
| CRIT-017    | Correspondance des empreintes                                       | 100 %          | Oui         |
| CRIT-018    | Correspondance des tailles                                          | 100 %          | Oui         |
| CRIT-019    | Exhaustivité de l'inventaire                                        | 100 %          | Oui         |
| CRIT-020    | Validation des manifestes conformes                                 | 100 %          | Oui         |
| CRIT-021    | Rejet des manifestes invalides                                      | 20/20          | Oui         |
| CRIT-022    | Détection des fichiers manquants                                    | 100 %          | Oui         |
| CRIT-023    | Détection des fichiers altérés                                      | 100 %          | Oui         |
| CRIT-024    | Rejet des archives tronquées                                        | 100 %          | Oui         |
| CRIT-025    | Rejet des archives corrompues                                       | 20/20          | Oui         |
| CRIT-026    | Rejet des versions incompatibles                                    | 100 %          | Oui         |
| CRIT-027    | Contrôle SQLite integrity_check                                     | ok             | Oui         |
| CRIT-028    | Violations de clés étrangères                                       | 0              | Oui         |
| CRIT-029    | Références vers des ressources absentes                             | 0              | Oui         |
| CRIT-030    | Archives invalides acceptées                                        | 0              | Oui         |
| CRIT-031    | Sélection d'une destination autorisée                               | 100 %          | Oui         |
| CRIT-032    | Détection des permissions insuffisantes                             | 100 %          | Oui         |
| CRIT-033    | Détection de l'espace insuffisant                                   | 100 %          | Oui         |
| CRIT-034    | Sauvegarde sur stockage local                                       | 100 %          | Oui         |
| CRIT-035    | Sauvegarde sur stockage externe simulé                              | 100 %          | Oui         |
| CRIT-036    | Gestion des destinations indisponibles                              | 100 %          | Oui         |
| CRIT-037    | Écriture hors des destinations autorisées                           | 0              | Oui         |
| CRIT-038    | Écrasement non autorisé                                             | 0              | Oui         |
| CRIT-039    | Lecture des archives valides                                        | 100 %          | Oui         |
| CRIT-040    | Validation avant remplacement                                       | 100 %          | Oui         |
| CRIT-041    | Extraction dans un espace isolé                                     | 100 %          | Oui         |
| CRIT-042    | Restauration logique de SQLite                                      | 100 %          | Oui         |
| CRIT-043    | Identité des ressources restaurées                                  | 100 %          | Oui         |
| CRIT-044    | Restauration des métadonnées                                        | 100 %          | Oui         |
| CRIT-045    | Restauration des révisions                                          | 100 %          | Oui         |
| CRIT-046    | Restauration des snapshots                                          | 100 %          | Oui         |
| CRIT-047    | Conservation des identifiants                                       | 100 %          | Oui         |
| CRIT-048    | Conservation des relations                                          | 100 %          | Oui         |
| CRIT-049    | Conservation des ancres documentaires                               | 100 %          | Oui         |
| CRIT-050    | Restaurations de référence réussies                                 | 10/10          | Oui         |
| CRIT-051    | Protection de l'espace actif                                        | 100 %          | Oui         |
| CRIT-052    | Copie de récupération avant remplacement                            | 100 %          | Oui         |
| CRIT-053    | Basculement contrôlé                                                | 100 %          | Oui         |
| CRIT-054    | Retour à l'état précédent lorsque requis                            | 100 %          | Oui         |
| CRIT-055    | Perte de données validées                                           | 0              | Oui         |
| CRIT-056    | États hybrides après récupération                                   | 0              | Oui         |
| CRIT-057    | Inventaire des sauvegardes                                          | 100 %          | Oui         |
| CRIT-058    | Classement chronologique                                            | 100 %          | Oui         |
| CRIT-059    | Application des règles de rétention                                 | 100 %          | Oui         |
| CRIT-060    | Protection de la dernière sauvegarde valide                         | 100 %          | Oui         |
| CRIT-061    | Protection des archives marquées à conserver                        | 100 %          | Oui         |
| CRIT-062    | Exclusion des archives incomplètes du calcul de rétention           | 100 %          | Oui         |
| CRIT-063    | Exclusion des archives corrompues des sauvegardes valides           | 100 %          | Oui         |
| CRIT-064    | Protection des fichiers étrangers                                   | 100 %          | Oui         |
| CRIT-065    | Rotation prématurée après échec                                     | 0              | Oui         |
| CRIT-066    | Suppressions non autorisées                                         | 0              | Oui         |
| CRIT-067    | Interruption pendant la préparation                                 | 10/10          | Oui         |
| CRIT-068    | Interruption pendant la copie SQLite                                | 10/10          | Oui         |
| CRIT-069    | Interruption pendant la copie des ressources                        | 10/10          | Oui         |
| CRIT-070    | Interruption pendant le calcul des empreintes                       | 10/10          | Oui         |
| CRIT-071    | Interruption pendant la compression                                 | 10/10          | Oui         |
| CRIT-072    | Interruption pendant l'écriture temporaire                          | 10/10          | Oui         |
| CRIT-073    | Interruption pendant la vérification                                | 10/10          | Oui         |
| CRIT-074    | Interruption pendant la publication                                 | 10/10          | Oui         |
| CRIT-075    | Interruption pendant la rotation                                    | 10/10          | Oui         |
| CRIT-076    | Interruption pendant le nettoyage                                   | 10/10          | Oui         |
| CRIT-077    | Perte des sauvegardes précédemment protégées                        | 0              | Oui         |
| CRIT-078    | Archives incomplètes déclarées valides                              | 0              | Oui         |
| CRIT-079    | Interruption pendant la préparation                                 | 10/10          | Oui         |
| CRIT-080    | Interruption pendant la lecture du manifeste                        | 10/10          | Oui         |
| CRIT-081    | Interruption pendant l'extraction SQLite                            | 10/10          | Oui         |
| CRIT-082    | Interruption pendant l'extraction des ressources                    | 10/10          | Oui         |
| CRIT-083    | Interruption pendant la vérification des empreintes                 | 10/10          | Oui         |
| CRIT-084    | Interruption pendant la vérification logique                        | 10/10          | Oui         |
| CRIT-085    | Interruption pendant la copie de récupération                       | 10/10          | Oui         |
| CRIT-086    | Interruption avant basculement                                      | 10/10          | Oui         |
| CRIT-087    | Interruption pendant basculement                                    | 10/10          | Oui         |
| CRIT-088    | Interruption après validation du basculement                        | 10/10          | Oui         |
| CRIT-089    | Interruption pendant le nettoyage                                   | 10/10          | Oui         |
| CRIT-090    | Interruption pendant une récupération                               | 10/10          | Oui         |
| CRIT-091    | Récupération conforme au journal persistant                         | 100 %          | Oui         |
| CRIT-092    | Corruption persistante après récupération                           | 0              | Oui         |
| CRIT-093    | Gestion d'un espace disque insuffisant                              | 10/10          | Oui         |
| CRIT-094    | Gestion d'une erreur d'écriture                                     | 10/10          | Oui         |
| CRIT-095    | Gestion d'une erreur de lecture                                     | 10/10          | Oui         |
| CRIT-096    | Gestion d'une destination inaccessible                              | 10/10          | Oui         |
| CRIT-097    | Gestion d'une destination supprimée                                 | 10/10          | Oui         |
| CRIT-098    | Gestion des permissions insuffisantes                               | 10/10          | Oui         |
| CRIT-099    | Gestion des fichiers verrouillés                                    | 10/10          | Oui         |
| CRIT-100    | Gestion d'un échec de renommage                                     | 10/10          | Oui         |
| CRIT-101    | Gestion d'un échec de suppression                                   | 10/10          | Oui         |
| CRIT-102    | Gestion d'une annulation                                            | 10/10          | Oui         |
| CRIT-103    | Erreurs silencieuses                                                | 0              | Oui         |
| CRIT-104    | Altération des données sources                                      | 0              | Oui         |
| CRIT-105    | Sauvegarde d'une base ouverte                                       | 10/10          | Oui         |
| CRIT-106    | Sauvegarde avec WAL actif                                           | 10/10          | Oui         |
| CRIT-107    | Sauvegarde avec transaction non validée                             | 10/10          | Oui         |
| CRIT-108    | Sauvegarde avec lectures concurrentes                               | 10/10          | Oui         |
| CRIT-109    | Sauvegarde avec écritures concurrentes                              | 10/10          | Oui         |
| CRIT-110    | Modifications coordonnées DB/ressources                             | 10/10          | Oui         |
| CRIT-111    | Incohérences entre SQLite et les ressources                         | 0              | Oui         |
| CRIT-112    | Corruption de la base source                                        | 0              | Oui         |
| CRIT-113    | Traversées de répertoires                                           | 0 autorisée    | Oui         |
| CRIT-114    | Chemins absolus Windows                                             | 100 % rejetés  | Oui         |
| CRIT-115    | Chemins absolus Unix                                                | 100 % rejetés  | Oui         |
| CRIT-116    | Chemins UNC                                                         | 100 % rejetés  | Oui         |
| CRIT-117    | Lettres de lecteurs interdites                                      | 100 % rejetées | Oui         |
| CRIT-118    | Séparateurs mixtes dangereux                                        | 100 % rejetés  | Oui         |
| CRIT-119    | Liens symboliques dangereux                                         | 100 % rejetés  | Oui         |
| CRIT-120    | Jonctions Windows dangereuses                                       | 100 % bloquées | Oui         |
| CRIT-121    | Collisions de casse                                                 | 100 % rejetées | Oui         |
| CRIT-122    | Entrées dupliquées                                                  | 100 % rejetées | Oui         |
| CRIT-123    | Noms réservés Windows                                               | 100 % rejetés  | Oui         |
| CRIT-124    | Caractères interdits                                                | 100 % rejetés  | Oui         |
| CRIT-125    | Flux alternatifs NTFS                                               | 100 % rejetés  | Oui         |
| CRIT-126    | Chemins excessivement longs                                         | 100 % rejetés  | Oui         |
| CRIT-127    | Profondeurs excessives                                              | 100 % rejetées | Oui         |
| CRIT-128    | Collisions fichier/répertoire                                       | 100 % rejetées | Oui         |
| CRIT-129    | Dépassement du nombre de fichiers                                   | 100 % bloqué   | Oui         |
| CRIT-130    | Dépassement de taille individuelle                                  | 100 % bloqué   | Oui         |
| CRIT-131    | Dépassement de taille totale                                        | 100 % bloqué   | Oui         |
| CRIT-132    | Dépassement du taux de compression autorisé                         | 100 % bloqué   | Oui         |
| CRIT-133    | Dépassement des tailles déclarées                                   | 100 % bloqué   | Oui         |
| CRIT-134    | Méthodes de compression incompatibles                               | 100 % rejetées | Oui         |
| CRIT-135    | Archives chiffrées non supportées                                   | 100 % rejetées | Oui         |
| CRIT-136    | Écrasements de fichiers protégés                                    | 0              | Oui         |
| CRIT-137    | Destinations de restauration interdites                             | 100 % rejetées | Oui         |
| CRIT-138    | Situations dangereuses bloquées                                     | 25/25          | Oui         |
| CRIT-139    | Utilisation de données fictives                                     | 100 %          | Oui         |
| CRIT-140    | Utilisation de manuscrits réels                                     | 0              | Oui         |
| CRIT-141    | Transmission externe interdite                                      | 0              | Oui         |
| CRIT-142    | Données expérimentales ajoutées à Git                               | 0              | Oui         |
| CRIT-143    | Secrets présents dans les archives                                  | 0              | Oui         |
| CRIT-144    | Données sensibles présentes dans les journaux                       | 0              | Oui         |
| CRIT-145    | Fichiers expérimentaux hors périmètre autorisé                      | 0              | Oui         |
| CRIT-146    | Nettoyage non autorisé                                              | 0              | Oui         |
| CRIT-147    | Sauvegarde du corpus minimal                                        | 5 s maximum    | Oui         |
| CRIT-148    | Restauration du corpus minimal                                      | 5 s maximum    | Oui         |
| CRIT-149    | Sauvegarde du roman standard                                        | 15 s maximum   | Oui         |
| CRIT-150    | Restauration du roman standard                                      | 15 s maximum   | Oui         |
| CRIT-151    | Vérification du roman standard                                      | 10 s maximum   | Oui         |
| CRIT-152    | Sauvegarde du roman illustré                                        | 60 s maximum   | Oui         |
| CRIT-153    | Restauration du roman illustré                                      | 60 s maximum   | Oui         |
| CRIT-154    | Vérification du roman illustré                                      | 30 s maximum   | Oui         |
| CRIT-155    | Sauvegarde du corpus volumineux                                     | 600 s maximum  | Oui         |
| CRIT-156    | Restauration du corpus volumineux                                   | 600 s maximum  | Oui         |
| CRIT-157    | Vérification du corpus volumineux                                   | 300 s maximum  | Oui         |
| CRIT-158    | Mesure de la taille des archives                                    | 100 %          | Oui         |
| CRIT-159    | Progression cohérente et monotone                                   | 100 %          | Oui         |
| CRIT-160    | Confirmation prématurée de fin                                      | 0              | Oui         |
| CRIT-161    | Annulation hors phase critique                                      | 5 s maximum    | Oui         |
| CRIT-162    | Erreurs TypeScript                                                  | 0              | Oui         |
| CRIT-163    | Erreurs ESLint                                                      | 0              | Oui         |
| CRIT-164    | Avertissements ESLint                                               | 0              | Oui         |
| CRIT-165    | Conformité Prettier                                                 | 100 %          | Oui         |
| CRIT-166    | Essais obligatoires réussis                                         | 100 %          | Oui         |
| CRIT-167    | Génération reproductible des corpus                                 | 100 %          | Oui         |
| CRIT-168    | Traçabilité des essais                                              | 100 %          | Oui         |
| CRIT-169    | Anomalies critiques G1 ouvertes                                     | 0              | Oui         |
| CRIT-170    | Anomalies majeures G2 ouvertes                                      | 0              | Oui         |
| CRIT-171    | Vulnérabilités critiques non traitées                               | 0              | Oui         |
| CRIT-172    | Compatibilité minimale Electron/Windows                             | Validée        | Oui         |
| CRIT-173    | Sauvegarde sur USB réel                                             | Mesuré         | Non         |
| CRIT-174    | Restauration depuis USB réel                                        | Mesuré         | Non         |
| CRIT-175    | Sauvegarde sur NAS réel                                             | Mesuré         | Non         |
| CRIT-176    | Restauration depuis NAS réel                                        | Mesuré         | Non         |
| CRIT-177    | Estimation de l'espace récupérable                                  | Mesuré         | Non         |
| CRIT-178    | Consommation mémoire                                                | Mesurée        | Non         |
| CRIT-179    | Consommation processeur                                             | Mesurée        | Non         |
| CRIT-180    | Comparaison des niveaux de compression                              | 50 essais      | Non         |
| CRIT-181    | Sauvegarde du corpus de stress                                      | Mesurée        | Non         |
| CRIT-182    | Restauration du corpus de stress                                    | Mesurée        | Non         |

Total : 182 critères, dont 172 obligatoires et 10 complémentaires.

Les pourcentages portent sur les cas applicables effectivement
définis avant autorisation expérimentale.

Aucun cas obligatoire ne peut être omis pour obtenir
artificiellement un résultat de 100 %.

Les critères de réception globaux ne constituent pas
des preuves indépendantes des essais sous-jacents.

Les seuils approuvés ne seront pas abaissés silencieusement.

## 22. Inventaire des essais

### Campagnes

| Identifiant | Objet                         | Critères            | Corpus de référence      |
| ----------- | ----------------------------- | ------------------- | ------------------------ |
| CAMP-001    | Création                      | CRIT-001 à CRIT-015 | 001 à 008                |
| CAMP-002    | Intégrité                     | CRIT-016 à CRIT-030 | 002 à 010                |
| CAMP-003    | Destinations                  | CRIT-031 à CRIT-038 | 002, 003, 014            |
| CAMP-004    | Restauration                  | CRIT-039 à CRIT-056 | 016                      |
| CAMP-005    | Rotation                      | CRIT-057 à CRIT-066 | 015                      |
| CAMP-006    | Interruptions de sauvegarde   | CRIT-067 à CRIT-078 | 012                      |
| CAMP-007    | Interruptions de restauration | CRIT-079 à CRIT-092 | 013                      |
| CAMP-008    | Erreurs de stockage           | CRIT-093 à CRIT-104 | 014                      |
| CAMP-009    | Concurrence SQLite            | CRIT-105 à CRIT-112 | 008                      |
| CAMP-010    | Sécurité des archives         | CRIT-113 à CRIT-138 | 011                      |
| CAMP-011    | Confidentialité               | CRIT-139 à CRIT-146 | Tous les corpus exécutés |
| CAMP-012    | Performances                  | CRIT-147 à CRIT-161 | 002, 003, 004, 017       |
| CAMP-013    | Qualité technique             | CRIT-162 à CRIT-172 | Prototype complet        |
| CAMP-014    | Diagnostics complémentaires   | CRIT-173 à CRIT-182 | 015, 018, 019, 020       |

### Essais principaux

| Essai    | Critère  | Campagne | Objet                                                               | Résultat attendu | Statut     |
| -------- | -------- | -------- | ------------------------------------------------------------------- | ---------------- | ---------- |
| TEST-001 | CRIT-001 | CAMP-001 | Création d'une sauvegarde complète                                  | 100 %            | À exécuter |
| TEST-002 | CRIT-002 | CAMP-001 | Copie cohérente de SQLite                                           | 100 %            | À exécuter |
| TEST-003 | CRIT-003 | CAMP-001 | Conservation des transactions validées dans WAL au point de capture | 100 %            | À exécuter |
| TEST-004 | CRIT-004 | CAMP-001 | Exclusion des transactions non validées                             | 100 %            | À exécuter |
| TEST-005 | CRIT-005 | CAMP-001 | Conservation des ressources                                         | 100 %            | À exécuter |
| TEST-006 | CRIT-006 | CAMP-001 | Conservation des métadonnées                                        | 100 %            | À exécuter |
| TEST-007 | CRIT-007 | CAMP-001 | Conservation des révisions                                          | 100 %            | À exécuter |
| TEST-008 | CRIT-008 | CAMP-001 | Conservation des snapshots                                          | 100 %            | À exécuter |
| TEST-009 | CRIT-009 | CAMP-001 | Présence du manifeste                                               | 100 %            | À exécuter |
| TEST-010 | CRIT-010 | CAMP-001 | Unicité des identifiants de sauvegarde                              | 100 %            | À exécuter |
| TEST-011 | CRIT-011 | CAMP-001 | Validité des horodatages                                            | 100 %            | À exécuter |
| TEST-012 | CRIT-012 | CAMP-001 | Versionnement du format                                             | 100 %            | À exécuter |
| TEST-013 | CRIT-013 | CAMP-001 | Lisibilité des archives produites                                   | 100 %            | À exécuter |
| TEST-014 | CRIT-014 | CAMP-001 | Publication prématurée d'archives                                   | 0                | À exécuter |
| TEST-015 | CRIT-015 | CAMP-001 | Modification indésirable des données sources                        | 0                | À exécuter |
| TEST-016 | CRIT-016 | CAMP-002 | Calcul des empreintes SHA256                                        | 100 %            | À exécuter |
| TEST-017 | CRIT-017 | CAMP-002 | Correspondance des empreintes                                       | 100 %            | À exécuter |
| TEST-018 | CRIT-018 | CAMP-002 | Correspondance des tailles                                          | 100 %            | À exécuter |
| TEST-019 | CRIT-019 | CAMP-002 | Exhaustivité de l'inventaire                                        | 100 %            | À exécuter |
| TEST-020 | CRIT-020 | CAMP-002 | Validation des manifestes conformes                                 | 100 %            | À exécuter |
| TEST-021 | CRIT-021 | CAMP-002 | Rejet des manifestes invalides                                      | 20/20            | À exécuter |
| TEST-022 | CRIT-022 | CAMP-002 | Détection des fichiers manquants                                    | 100 %            | À exécuter |
| TEST-023 | CRIT-023 | CAMP-002 | Détection des fichiers altérés                                      | 100 %            | À exécuter |
| TEST-024 | CRIT-024 | CAMP-002 | Rejet des archives tronquées                                        | 100 %            | À exécuter |
| TEST-025 | CRIT-025 | CAMP-002 | Rejet des archives corrompues                                       | 20/20            | À exécuter |
| TEST-026 | CRIT-026 | CAMP-002 | Rejet des versions incompatibles                                    | 100 %            | À exécuter |
| TEST-027 | CRIT-027 | CAMP-002 | Contrôle SQLite integrity_check                                     | ok               | À exécuter |
| TEST-028 | CRIT-028 | CAMP-002 | Violations de clés étrangères                                       | 0                | À exécuter |
| TEST-029 | CRIT-029 | CAMP-002 | Références vers des ressources absentes                             | 0                | À exécuter |
| TEST-030 | CRIT-030 | CAMP-002 | Archives invalides acceptées                                        | 0                | À exécuter |
| TEST-031 | CRIT-031 | CAMP-003 | Sélection d'une destination autorisée                               | 100 %            | À exécuter |
| TEST-032 | CRIT-032 | CAMP-003 | Détection des permissions insuffisantes                             | 100 %            | À exécuter |
| TEST-033 | CRIT-033 | CAMP-003 | Détection de l'espace insuffisant                                   | 100 %            | À exécuter |
| TEST-034 | CRIT-034 | CAMP-003 | Sauvegarde sur stockage local                                       | 100 %            | À exécuter |
| TEST-035 | CRIT-035 | CAMP-003 | Sauvegarde sur stockage externe simulé                              | 100 %            | À exécuter |
| TEST-036 | CRIT-036 | CAMP-003 | Gestion des destinations indisponibles                              | 100 %            | À exécuter |
| TEST-037 | CRIT-037 | CAMP-003 | Écriture hors des destinations autorisées                           | 0                | À exécuter |
| TEST-038 | CRIT-038 | CAMP-003 | Écrasement non autorisé                                             | 0                | À exécuter |
| TEST-039 | CRIT-039 | CAMP-004 | Lecture des archives valides                                        | 100 %            | À exécuter |
| TEST-040 | CRIT-040 | CAMP-004 | Validation avant remplacement                                       | 100 %            | À exécuter |
| TEST-041 | CRIT-041 | CAMP-004 | Extraction dans un espace isolé                                     | 100 %            | À exécuter |
| TEST-042 | CRIT-042 | CAMP-004 | Restauration logique de SQLite                                      | 100 %            | À exécuter |
| TEST-043 | CRIT-043 | CAMP-004 | Identité des ressources restaurées                                  | 100 %            | À exécuter |
| TEST-044 | CRIT-044 | CAMP-004 | Restauration des métadonnées                                        | 100 %            | À exécuter |
| TEST-045 | CRIT-045 | CAMP-004 | Restauration des révisions                                          | 100 %            | À exécuter |
| TEST-046 | CRIT-046 | CAMP-004 | Restauration des snapshots                                          | 100 %            | À exécuter |
| TEST-047 | CRIT-047 | CAMP-004 | Conservation des identifiants                                       | 100 %            | À exécuter |
| TEST-048 | CRIT-048 | CAMP-004 | Conservation des relations                                          | 100 %            | À exécuter |
| TEST-049 | CRIT-049 | CAMP-004 | Conservation des ancres documentaires                               | 100 %            | À exécuter |
| TEST-050 | CRIT-050 | CAMP-004 | Restaurations de référence réussies                                 | 10/10            | À exécuter |
| TEST-051 | CRIT-051 | CAMP-004 | Protection de l'espace actif                                        | 100 %            | À exécuter |
| TEST-052 | CRIT-052 | CAMP-004 | Copie de récupération avant remplacement                            | 100 %            | À exécuter |
| TEST-053 | CRIT-053 | CAMP-004 | Basculement contrôlé                                                | 100 %            | À exécuter |
| TEST-054 | CRIT-054 | CAMP-004 | Retour à l'état précédent lorsque requis                            | 100 %            | À exécuter |
| TEST-055 | CRIT-055 | CAMP-004 | Perte de données validées                                           | 0                | À exécuter |
| TEST-056 | CRIT-056 | CAMP-004 | États hybrides après récupération                                   | 0                | À exécuter |
| TEST-057 | CRIT-057 | CAMP-005 | Inventaire des sauvegardes                                          | 100 %            | À exécuter |
| TEST-058 | CRIT-058 | CAMP-005 | Classement chronologique                                            | 100 %            | À exécuter |
| TEST-059 | CRIT-059 | CAMP-005 | Application des règles de rétention                                 | 100 %            | À exécuter |
| TEST-060 | CRIT-060 | CAMP-005 | Protection de la dernière sauvegarde valide                         | 100 %            | À exécuter |
| TEST-061 | CRIT-061 | CAMP-005 | Protection des archives marquées à conserver                        | 100 %            | À exécuter |
| TEST-062 | CRIT-062 | CAMP-005 | Exclusion des archives incomplètes du calcul de rétention           | 100 %            | À exécuter |
| TEST-063 | CRIT-063 | CAMP-005 | Exclusion des archives corrompues des sauvegardes valides           | 100 %            | À exécuter |
| TEST-064 | CRIT-064 | CAMP-005 | Protection des fichiers étrangers                                   | 100 %            | À exécuter |
| TEST-065 | CRIT-065 | CAMP-005 | Rotation prématurée après échec                                     | 0                | À exécuter |
| TEST-066 | CRIT-066 | CAMP-005 | Suppressions non autorisées                                         | 0                | À exécuter |
| TEST-067 | CRIT-067 | CAMP-006 | Interruption pendant la préparation                                 | 10/10            | À exécuter |
| TEST-068 | CRIT-068 | CAMP-006 | Interruption pendant la copie SQLite                                | 10/10            | À exécuter |
| TEST-069 | CRIT-069 | CAMP-006 | Interruption pendant la copie des ressources                        | 10/10            | À exécuter |
| TEST-070 | CRIT-070 | CAMP-006 | Interruption pendant le calcul des empreintes                       | 10/10            | À exécuter |
| TEST-071 | CRIT-071 | CAMP-006 | Interruption pendant la compression                                 | 10/10            | À exécuter |
| TEST-072 | CRIT-072 | CAMP-006 | Interruption pendant l'écriture temporaire                          | 10/10            | À exécuter |
| TEST-073 | CRIT-073 | CAMP-006 | Interruption pendant la vérification                                | 10/10            | À exécuter |
| TEST-074 | CRIT-074 | CAMP-006 | Interruption pendant la publication                                 | 10/10            | À exécuter |
| TEST-075 | CRIT-075 | CAMP-006 | Interruption pendant la rotation                                    | 10/10            | À exécuter |
| TEST-076 | CRIT-076 | CAMP-006 | Interruption pendant le nettoyage                                   | 10/10            | À exécuter |
| TEST-077 | CRIT-077 | CAMP-006 | Perte des sauvegardes précédemment protégées                        | 0                | À exécuter |
| TEST-078 | CRIT-078 | CAMP-006 | Archives incomplètes déclarées valides                              | 0                | À exécuter |
| TEST-079 | CRIT-079 | CAMP-007 | Interruption pendant la préparation                                 | 10/10            | À exécuter |
| TEST-080 | CRIT-080 | CAMP-007 | Interruption pendant la lecture du manifeste                        | 10/10            | À exécuter |
| TEST-081 | CRIT-081 | CAMP-007 | Interruption pendant l'extraction SQLite                            | 10/10            | À exécuter |
| TEST-082 | CRIT-082 | CAMP-007 | Interruption pendant l'extraction des ressources                    | 10/10            | À exécuter |
| TEST-083 | CRIT-083 | CAMP-007 | Interruption pendant la vérification des empreintes                 | 10/10            | À exécuter |
| TEST-084 | CRIT-084 | CAMP-007 | Interruption pendant la vérification logique                        | 10/10            | À exécuter |
| TEST-085 | CRIT-085 | CAMP-007 | Interruption pendant la copie de récupération                       | 10/10            | À exécuter |
| TEST-086 | CRIT-086 | CAMP-007 | Interruption avant basculement                                      | 10/10            | À exécuter |
| TEST-087 | CRIT-087 | CAMP-007 | Interruption pendant basculement                                    | 10/10            | À exécuter |
| TEST-088 | CRIT-088 | CAMP-007 | Interruption après validation du basculement                        | 10/10            | À exécuter |
| TEST-089 | CRIT-089 | CAMP-007 | Interruption pendant le nettoyage                                   | 10/10            | À exécuter |
| TEST-090 | CRIT-090 | CAMP-007 | Interruption pendant une récupération                               | 10/10            | À exécuter |
| TEST-091 | CRIT-091 | CAMP-007 | Récupération conforme au journal persistant                         | 100 %            | À exécuter |
| TEST-092 | CRIT-092 | CAMP-007 | Corruption persistante après récupération                           | 0                | À exécuter |
| TEST-093 | CRIT-093 | CAMP-008 | Gestion d'un espace disque insuffisant                              | 10/10            | À exécuter |
| TEST-094 | CRIT-094 | CAMP-008 | Gestion d'une erreur d'écriture                                     | 10/10            | À exécuter |
| TEST-095 | CRIT-095 | CAMP-008 | Gestion d'une erreur de lecture                                     | 10/10            | À exécuter |
| TEST-096 | CRIT-096 | CAMP-008 | Gestion d'une destination inaccessible                              | 10/10            | À exécuter |
| TEST-097 | CRIT-097 | CAMP-008 | Gestion d'une destination supprimée                                 | 10/10            | À exécuter |
| TEST-098 | CRIT-098 | CAMP-008 | Gestion des permissions insuffisantes                               | 10/10            | À exécuter |
| TEST-099 | CRIT-099 | CAMP-008 | Gestion des fichiers verrouillés                                    | 10/10            | À exécuter |
| TEST-100 | CRIT-100 | CAMP-008 | Gestion d'un échec de renommage                                     | 10/10            | À exécuter |
| TEST-101 | CRIT-101 | CAMP-008 | Gestion d'un échec de suppression                                   | 10/10            | À exécuter |
| TEST-102 | CRIT-102 | CAMP-008 | Gestion d'une annulation                                            | 10/10            | À exécuter |
| TEST-103 | CRIT-103 | CAMP-008 | Erreurs silencieuses                                                | 0                | À exécuter |
| TEST-104 | CRIT-104 | CAMP-008 | Altération des données sources                                      | 0                | À exécuter |
| TEST-105 | CRIT-105 | CAMP-009 | Sauvegarde d'une base ouverte                                       | 10/10            | À exécuter |
| TEST-106 | CRIT-106 | CAMP-009 | Sauvegarde avec WAL actif                                           | 10/10            | À exécuter |
| TEST-107 | CRIT-107 | CAMP-009 | Sauvegarde avec transaction non validée                             | 10/10            | À exécuter |
| TEST-108 | CRIT-108 | CAMP-009 | Sauvegarde avec lectures concurrentes                               | 10/10            | À exécuter |
| TEST-109 | CRIT-109 | CAMP-009 | Sauvegarde avec écritures concurrentes                              | 10/10            | À exécuter |
| TEST-110 | CRIT-110 | CAMP-009 | Modifications coordonnées DB/ressources                             | 10/10            | À exécuter |
| TEST-111 | CRIT-111 | CAMP-009 | Incohérences entre SQLite et les ressources                         | 0                | À exécuter |
| TEST-112 | CRIT-112 | CAMP-009 | Corruption de la base source                                        | 0                | À exécuter |
| TEST-113 | CRIT-113 | CAMP-010 | Traversées de répertoires                                           | 0 autorisée      | À exécuter |
| TEST-114 | CRIT-114 | CAMP-010 | Chemins absolus Windows                                             | 100 % rejetés    | À exécuter |
| TEST-115 | CRIT-115 | CAMP-010 | Chemins absolus Unix                                                | 100 % rejetés    | À exécuter |
| TEST-116 | CRIT-116 | CAMP-010 | Chemins UNC                                                         | 100 % rejetés    | À exécuter |
| TEST-117 | CRIT-117 | CAMP-010 | Lettres de lecteurs interdites                                      | 100 % rejetées   | À exécuter |
| TEST-118 | CRIT-118 | CAMP-010 | Séparateurs mixtes dangereux                                        | 100 % rejetés    | À exécuter |
| TEST-119 | CRIT-119 | CAMP-010 | Liens symboliques dangereux                                         | 100 % rejetés    | À exécuter |
| TEST-120 | CRIT-120 | CAMP-010 | Jonctions Windows dangereuses                                       | 100 % bloquées   | À exécuter |
| TEST-121 | CRIT-121 | CAMP-010 | Collisions de casse                                                 | 100 % rejetées   | À exécuter |
| TEST-122 | CRIT-122 | CAMP-010 | Entrées dupliquées                                                  | 100 % rejetées   | À exécuter |
| TEST-123 | CRIT-123 | CAMP-010 | Noms réservés Windows                                               | 100 % rejetés    | À exécuter |
| TEST-124 | CRIT-124 | CAMP-010 | Caractères interdits                                                | 100 % rejetés    | À exécuter |
| TEST-125 | CRIT-125 | CAMP-010 | Flux alternatifs NTFS                                               | 100 % rejetés    | À exécuter |
| TEST-126 | CRIT-126 | CAMP-010 | Chemins excessivement longs                                         | 100 % rejetés    | À exécuter |
| TEST-127 | CRIT-127 | CAMP-010 | Profondeurs excessives                                              | 100 % rejetées   | À exécuter |
| TEST-128 | CRIT-128 | CAMP-010 | Collisions fichier/répertoire                                       | 100 % rejetées   | À exécuter |
| TEST-129 | CRIT-129 | CAMP-010 | Dépassement du nombre de fichiers                                   | 100 % bloqué     | À exécuter |
| TEST-130 | CRIT-130 | CAMP-010 | Dépassement de taille individuelle                                  | 100 % bloqué     | À exécuter |
| TEST-131 | CRIT-131 | CAMP-010 | Dépassement de taille totale                                        | 100 % bloqué     | À exécuter |
| TEST-132 | CRIT-132 | CAMP-010 | Dépassement du taux de compression autorisé                         | 100 % bloqué     | À exécuter |
| TEST-133 | CRIT-133 | CAMP-010 | Dépassement des tailles déclarées                                   | 100 % bloqué     | À exécuter |
| TEST-134 | CRIT-134 | CAMP-010 | Méthodes de compression incompatibles                               | 100 % rejetées   | À exécuter |
| TEST-135 | CRIT-135 | CAMP-010 | Archives chiffrées non supportées                                   | 100 % rejetées   | À exécuter |
| TEST-136 | CRIT-136 | CAMP-010 | Écrasements de fichiers protégés                                    | 0                | À exécuter |
| TEST-137 | CRIT-137 | CAMP-010 | Destinations de restauration interdites                             | 100 % rejetées   | À exécuter |
| TEST-138 | CRIT-138 | CAMP-010 | Situations dangereuses bloquées                                     | 25/25            | À exécuter |
| TEST-139 | CRIT-139 | CAMP-011 | Utilisation de données fictives                                     | 100 %            | À exécuter |
| TEST-140 | CRIT-140 | CAMP-011 | Utilisation de manuscrits réels                                     | 0                | À exécuter |
| TEST-141 | CRIT-141 | CAMP-011 | Transmission externe interdite                                      | 0                | À exécuter |
| TEST-142 | CRIT-142 | CAMP-011 | Données expérimentales ajoutées à Git                               | 0                | À exécuter |
| TEST-143 | CRIT-143 | CAMP-011 | Secrets présents dans les archives                                  | 0                | À exécuter |
| TEST-144 | CRIT-144 | CAMP-011 | Données sensibles présentes dans les journaux                       | 0                | À exécuter |
| TEST-145 | CRIT-145 | CAMP-011 | Fichiers expérimentaux hors périmètre autorisé                      | 0                | À exécuter |
| TEST-146 | CRIT-146 | CAMP-011 | Nettoyage non autorisé                                              | 0                | À exécuter |
| TEST-147 | CRIT-147 | CAMP-012 | Sauvegarde du corpus minimal                                        | 5 s maximum      | À exécuter |
| TEST-148 | CRIT-148 | CAMP-012 | Restauration du corpus minimal                                      | 5 s maximum      | À exécuter |
| TEST-149 | CRIT-149 | CAMP-012 | Sauvegarde du roman standard                                        | 15 s maximum     | À exécuter |
| TEST-150 | CRIT-150 | CAMP-012 | Restauration du roman standard                                      | 15 s maximum     | À exécuter |
| TEST-151 | CRIT-151 | CAMP-012 | Vérification du roman standard                                      | 10 s maximum     | À exécuter |
| TEST-152 | CRIT-152 | CAMP-012 | Sauvegarde du roman illustré                                        | 60 s maximum     | À exécuter |
| TEST-153 | CRIT-153 | CAMP-012 | Restauration du roman illustré                                      | 60 s maximum     | À exécuter |
| TEST-154 | CRIT-154 | CAMP-012 | Vérification du roman illustré                                      | 30 s maximum     | À exécuter |
| TEST-155 | CRIT-155 | CAMP-012 | Sauvegarde du corpus volumineux                                     | 600 s maximum    | À exécuter |
| TEST-156 | CRIT-156 | CAMP-012 | Restauration du corpus volumineux                                   | 600 s maximum    | À exécuter |
| TEST-157 | CRIT-157 | CAMP-012 | Vérification du corpus volumineux                                   | 300 s maximum    | À exécuter |
| TEST-158 | CRIT-158 | CAMP-012 | Mesure de la taille des archives                                    | 100 %            | À exécuter |
| TEST-159 | CRIT-159 | CAMP-012 | Progression cohérente et monotone                                   | 100 %            | À exécuter |
| TEST-160 | CRIT-160 | CAMP-012 | Confirmation prématurée de fin                                      | 0                | À exécuter |
| TEST-161 | CRIT-161 | CAMP-012 | Annulation hors phase critique                                      | 5 s maximum      | À exécuter |
| TEST-162 | CRIT-162 | CAMP-013 | Erreurs TypeScript                                                  | 0                | À exécuter |
| TEST-163 | CRIT-163 | CAMP-013 | Erreurs ESLint                                                      | 0                | À exécuter |
| TEST-164 | CRIT-164 | CAMP-013 | Avertissements ESLint                                               | 0                | À exécuter |
| TEST-165 | CRIT-165 | CAMP-013 | Conformité Prettier                                                 | 100 %            | À exécuter |
| TEST-166 | CRIT-166 | CAMP-013 | Essais obligatoires réussis                                         | 100 %            | À exécuter |
| TEST-167 | CRIT-167 | CAMP-013 | Génération reproductible des corpus                                 | 100 %            | À exécuter |
| TEST-168 | CRIT-168 | CAMP-013 | Traçabilité des essais                                              | 100 %            | À exécuter |
| TEST-169 | CRIT-169 | CAMP-013 | Anomalies critiques G1 ouvertes                                     | 0                | À exécuter |
| TEST-170 | CRIT-170 | CAMP-013 | Anomalies majeures G2 ouvertes                                      | 0                | À exécuter |
| TEST-171 | CRIT-171 | CAMP-013 | Vulnérabilités critiques non traitées                               | 0                | À exécuter |
| TEST-172 | CRIT-172 | CAMP-013 | Compatibilité minimale Electron/Windows                             | Validée          | À exécuter |
| TEST-173 | CRIT-173 | CAMP-014 | Sauvegarde sur USB réel                                             | Mesuré           | À exécuter |
| TEST-174 | CRIT-174 | CAMP-014 | Restauration depuis USB réel                                        | Mesuré           | À exécuter |
| TEST-175 | CRIT-175 | CAMP-014 | Sauvegarde sur NAS réel                                             | Mesuré           | À exécuter |
| TEST-176 | CRIT-176 | CAMP-014 | Restauration depuis NAS réel                                        | Mesuré           | À exécuter |
| TEST-177 | CRIT-177 | CAMP-014 | Estimation de l'espace récupérable                                  | Mesuré           | À exécuter |
| TEST-178 | CRIT-178 | CAMP-014 | Consommation mémoire                                                | Mesurée          | À exécuter |
| TEST-179 | CRIT-179 | CAMP-014 | Consommation processeur                                             | Mesurée          | À exécuter |
| TEST-180 | CRIT-180 | CAMP-014 | Comparaison des niveaux de compression                              | 50 essais        | À exécuter |
| TEST-181 | CRIT-181 | CAMP-014 | Sauvegarde du corpus de stress                                      | Mesurée          | À exécuter |
| TEST-182 | CRIT-182 | CAMP-014 | Restauration du corpus de stress                                    | Mesurée          | À exécuter |

Un essai principal peut contenir plusieurs cas et répétitions.

Les 182 identifiants TEST ne représentent pas
le nombre total d'exécutions expérimentales.

Les commandes, paramètres, références individuelles et preuves
attendues seront finalisés avant autorisation des essais.

## 23. Essais positifs

- Créer les sauvegardes des corpus valides.
- Vérifier les manifestes et empreintes.
- Restaurer les dix espaces de référence.
- Comparer les données aux oracles indépendants.
- Vérifier les historiques et ressources référencées.
- Tester les destinations autorisées.
- Vérifier la rotation des archives valides.
- Vérifier les six configurations SQLite.

Chaque essai devra identifier ses entrées, ses préconditions,
son résultat attendu et son résultat réel.

Les archives de référence ne devront contenir aucun secret.

## 24. Essais négatifs

Exécuter les variantes ARC-001 à ARC-020,
MAN-001 à MAN-020 et SEC-001 à SEC-025.

Pour chaque variante :

1. Préparer une archive ou situation contrôlée.
2. Enregistrer l'état initial de l'espace actif.
3. Déclencher la validation ou la restauration.
4. Vérifier le rejet ou le blocage attendu.
5. Vérifier l'absence d'écriture non autorisée.
6. Comparer l'état actif à sa référence.
7. Conserver les preuves autorisées.

Résultats exigés : 20/20 archives corrompues rejetées,
20/20 manifestes invalides rejetés et 25/25 situations
dangereuses bloquées.

Les variantes seront isolées autant que possible afin
d'identifier précisément le contrôle responsable du rejet.

## 25. Essais aux limites

| Limite                     | Profil réduit  | Profil normal  |
| -------------------------- | -------------- | -------------- |
| Nombre de fichiers         | 100            | 100000         |
| Taille individuelle        | 10 Mio         | 2 Gio          |
| Taille totale décompressée | 100 Mio        | 50 Gio         |
| Profondeur des répertoires | 5              | 20             |
| Longueur du chemin relatif | 100 caractères | 240 caractères |
| Rapport de décompression   | 100:1          | 1000:1         |

Tester les valeurs immédiatement inférieures, égales
et supérieures aux limites applicables.

Les tailles déclarées et réellement décompressées
doivent être contrôlées.

Les limites doivent être compatibles avec les corpus valides.

Les fichiers légitimes fortement compressibles seront étudiés.

La méthode de calcul du rapport de décompression,
les unités, les cas de taille compressée nulle et la longueur
du chemin absolu Windows restent à préciser.

Les dépassements seront simulés avec le profil réduit.
Aucune saturation volontaire du stockage réel n'est autorisée.

## 26. Essais de performance

| Critère  | Opération                         | Seuil         |
| -------- | --------------------------------- | ------------- |
| CRIT-147 | Sauvegarde du corpus minimal      | 5 s maximum   |
| CRIT-148 | Restauration du corpus minimal    | 5 s maximum   |
| CRIT-149 | Sauvegarde du roman standard      | 15 s maximum  |
| CRIT-150 | Restauration du roman standard    | 15 s maximum  |
| CRIT-151 | Vérification du roman standard    | 10 s maximum  |
| CRIT-152 | Sauvegarde du roman illustré      | 60 s maximum  |
| CRIT-153 | Restauration du roman illustré    | 60 s maximum  |
| CRIT-154 | Vérification du roman illustré    | 30 s maximum  |
| CRIT-155 | Sauvegarde du corpus volumineux   | 600 s maximum |
| CRIT-156 | Restauration du corpus volumineux | 600 s maximum |
| CRIT-157 | Vérification du corpus volumineux | 300 s maximum |

Effectuer dix mesures à froid et dix mesures à chaud
pour chaque scénario lorsque cette distinction est applicable.

Enregistrer les valeurs individuelles, le minimum,
le maximum, la moyenne et la médiane.

Le maximum observé devra respecter le seuil obligatoire.

Utiliser une horloge monotone et relever la taille des données,
le matériel, le stockage et les conditions de mesure.

Les opérations de sauvegarde incluront la capture,
la compression, la vérification et la publication.

Les opérations de restauration incluront la validation,
l'extraction, la protection de l'état actif lorsque nécessaire,
le basculement et la vérification finale.

La définition exacte des fenêtres de mesure, des caches
et des opérations de nettoyage reste à consolider.

La progression doit être cohérente et monotone.
La valeur 100 % ne sera affichée qu'après validation effective.

L'annulation hors phase critique doit respecter le seuil de 5 s.

Une annulation pendant le basculement pourra être différée
jusqu'à un point sûr avec indication explicite.

## 27. Essais de robustesse

Les interruptions seront injectées dans des processus isolés,
à des points déterministes.

Campagnes obligatoires :

- 100 interruptions de sauvegarde.
- 120 interruptions de restauration.
- 100 erreurs de stockage.
- 60 scénarios SQLite.

Après interruption, relever le journal persistant,
les fichiers présents et les états récupérables.

L'état final doit correspondre à l'ancien état complet
ou au nouvel état complet selon le point de validation durable.

Aucun état hybride ne sera accepté.

Les erreurs seront injectées par des adaptateurs
ou des processus expérimentaux.

Aucune panne volontaire du stockage principal
ni coupure électrique réelle n'est imposée.

Les arrêts de processus ne démontrent pas une résistance
absolue aux pannes physiques ou aux coupures électriques.

## 28. Essais de sécurité

Vérifier les 25 situations dangereuses du CORPUS-011.

Contrôler les chemins normalisés, les chemins absolus,
les chemins UNC, les séparateurs mixtes, les noms réservés,
les flux alternatifs NTFS, les collisions et les doublons.

Rejeter les liens symboliques et empêcher les écritures
via des jonctions ou points de réanalyse dangereux.

Vérifier les limites avant et pendant la décompression.

L'extraction ne doit jamais écrire directement
dans l'espace actif.

Les répertoires de préparation doivent être isolés,
contrôlés et protégés contre les modifications concurrentes.

Les vérifications devront couvrir les changements de chemins
entre validation et utilisation.

Les fichiers étrangers et les destinations non autorisées
ne doivent jamais être supprimés ou écrasés.

Contrôler également :

- Absence de manuscrits réels.
- Absence de secrets dans les archives.
- Absence de contenu expérimental dans Git.
- Absence de transmission externe interdite.
- Journalisation expurgée.
- Nettoyage limité aux fichiers autorisés.

Les essais NAS ne sont pas autorisés en l'état.

## 29. Procédure d'exécution

### Sauvegarde

1. Préparer le corpus et son oracle.
2. Contrôler l'environnement et la destination.
3. Capturer un état cohérent de SQLite et des ressources.
4. Créer une copie SQLite par l'API de sauvegarde.
5. Capturer les ressources correspondant au même état.
6. Calculer les empreintes et construire le manifeste.
7. Créer une archive temporaire .partial.
8. Relire et vérifier l'archive.
9. Publier l'archive définitive après validation.
10. Appliquer la rotation autorisée.
11. Contrôler les données sources.
12. Enregistrer les résultats.

La capture doit coordonner les écritures applicatives
et les modifications de ressources.

Une archive .partial n'est jamais une sauvegarde valide.

### Restauration

1. Sélectionner une archive autorisée.
2. Inspecter le conteneur ZIP.
3. Valider le manifeste.
4. Extraire dans staging.
5. Contrôler les empreintes.
6. Contrôler SQLite et les relations.
7. Contrôler les ressources.
8. Préserver et vérifier l'état actif dans recovery.
9. Fermer les accès concernés et préparer le basculement.
10. Effectuer le basculement contrôlé.
11. Vérifier l'état final.
12. Confirmer et nettoyer uniquement après validation.

### États candidats du journal

| État              | Responsabilité                             |
| ----------------- | ------------------------------------------ |
| PREPARING         | Préparation de l’opération                 |
| EXTRACTING        | Extraction isolée                          |
| VERIFYING         | Vérification des données                   |
| READY             | Nouvel état prêt et état précédent protégé |
| SWITCHING         | Basculement contrôlé                       |
| COMMITTED         | Nouvel état validé durablement             |
| COMPLETED         | Finalisation terminée                      |
| ROLLBACK          | Retour à l’état précédent                  |
| RECOVERY_REQUIRED | Récupération nécessaire                    |

Les états sont des candidats approuvés pour conception.

Les transitions, écritures durables, synchronisations,
verrous, opérations de renommage et procédures idempotentes
restent à spécifier avant expérimentation.

Un simple renommage de répertoire ne garantit pas
l'atomicité de l'ensemble.

### Rotation

Inventorier les archives, vérifier leur validité,
calculer les règles de rétention et préserver les archives
protégées ainsi que la dernière sauvegarde valide.

N'effectuer aucune rotation prématurée après un échec.

La politique initiale est de 7 quotidiennes,
4 hebdomadaires et 6 mensuelles.

Les règles de calendrier, de fuseau horaire,
de départage et de protection restent à préciser.

### Exécution des campagnes

Les commandes exactes seront documentées après implémentation.

Les essais exploratoires ne constitueront pas des preuves
de réception sans autorisation et protocole applicable.

## 30. Collecte des preuves

Chaque preuve recevra un identifiant PREUVE-NNN.

Enregistrer :

- Identifiant du critère et de l'essai.
- Campagne et corpus.
- Version du générateur et graine.
- Commit, branche et état Git.
- Empreinte du lockfile.
- Environnement matériel et logiciel.
- Commande et paramètres.
- Résultat attendu et résultat réel.
- Mesures individuelles et statistiques.
- Empreintes et contrôles d'intégrité.
- Anomalies et écarts constatés.

Les preuves brutes resteront locales.

Seules les preuves documentaires expurgées et autorisées
pourront être intégrées au dépôt privé.

Les contenus expérimentaux, y compris fictifs,
ne devront pas être transmis à un service externe.

## 31. Conditions d'arrêt

Suspendre immédiatement l'expérimentation en cas de :

- Perte de données validées.
- Corruption persistante.
- Extraction hors du périmètre autorisé.
- Suppression non autorisée.
- Acceptation d'une archive invalide.
- Impossibilité de récupérer un état cohérent.
- Transmission externe interdite.
- Présence d'un manuscrit réel.
- Risque matériel ou espace disque insuffisant.
- Anomalie critique G1.

Préserver les preuves locales disponibles.

Analyser l'anomalie et obtenir les autorisations nécessaires
avant reprise des essais concernés.

## 32. Gestion des anomalies

Utiliser le modèle anomalies.template.md.

Identifiants : POC-05-ANO-NNN.

Gravités : G1 critique, G2 majeure, G3 modérée, G4 mineure.

Priorités : P0 à P3, distinctes de la criticité des exigences.

Documenter la reproduction, le résultat attendu,
le résultat réel, la correction et les preuves.

Conserver les résultats défavorables.

Aucune anomalie G1 ou G2 ouverte ne sera acceptée à la réception.

Les anomalies G3 et G4 ne pourront être reportées
qu'avec justification, responsable, échéance et approbation,
sans incidence sur un critère obligatoire.

## 33. Modification du protocole

Toute modification devra être versionnée et motivée.

Les changements de périmètre, seuils, corpus,
technologies ou procédures seront identifiés.

Une modification significative nécessitera
une nouvelle approbation avant les essais concernés.

Les résultats historiques ne seront pas supprimés.

Les compléments techniques encore en attente seront
consolidés avant autorisation expérimentale.

Aucun changement ne pourra contourner les règles
de confidentialité approuvées.

## 34. Conditions de réception

| Identifiant | Condition                                    | Statut     |
| ----------- | -------------------------------------------- | ---------- |
| REC-001     | 172 critères obligatoires satisfaits         | À vérifier |
| REC-002     | 10 restaurations de référence réussies       | À vérifier |
| REC-003     | 65 variantes invalides rejetées ou bloquées  | À vérifier |
| REC-004     | 100 interruptions de sauvegarde maîtrisées   | À vérifier |
| REC-005     | 120 interruptions de restauration maîtrisées | À vérifier |
| REC-006     | 100 erreurs de stockage maîtrisées           | À vérifier |
| REC-007     | 60 scénarios SQLite conformes                | À vérifier |
| REC-008     | Rotation des sauvegardes conforme            | À vérifier |
| REC-009     | Seuils de performance respectés              | À vérifier |
| REC-010     | Aucune perte de données validées             | À vérifier |
| REC-011     | Aucune corruption persistante                | À vérifier |
| REC-012     | Aucune transmission externe interdite        | À vérifier |
| REC-013     | Aucune anomalie G1 ouverte                   | À vérifier |
| REC-014     | Aucune anomalie G2 ouverte                   | À vérifier |
| REC-015     | Preuves et résultats documentés              | À vérifier |
| REC-016     | Décision technique motivée                   | À vérifier |
| REC-017     | Approbation finale de l'auteur               | À vérifier |

Les 172 critères obligatoires doivent être satisfaits.

Les critères complémentaires non exécutés seront documentés.

Une réception avec réserves ne pourra concerner
que des anomalies G3 ou G4 sans incidence obligatoire.

La décision technique sera motivée et accompagnée
des résultats, anomalies et preuves autorisées.

La réception identifiera le commit exact du prototype.

La réception du POC-05 ne constitue pas à elle seule
une autorisation d'importer un manuscrit réel.

## 35. Historique du protocole

| Version | Date       | Modification                                                             | Validation |
| ------- | ---------- | ------------------------------------------------------------------------ | ---------- |
| 1.0     | 04/12/2026 | Consolidation du périmètre, des technologies, des corpus et des critères | Approuvé   |

Les compléments techniques seront identifiés
dans une révision ultérieure du protocole.

## 36. Approbation avant expérimentation

| Contrôle                              | Statut                    |
| ------------------------------------- | ------------------------- |
| Périmètre défini                      | Approuvé                  |
| Technologies candidates               | Approuvées                |
| Exigences identifiées                 | Partiellement vérifié     |
| Schéma SQLite consolidé               | En attente                |
| Contrat RS-DOC consolidé              | En attente                |
| Manifeste définitif                   | En attente                |
| Basculement durable consolidé         | En attente                |
| Prérequis vérifiés                    | En attente                |
| Corpus définis                        | Approuvés                 |
| Corpus générés                        | Non réalisé               |
| Critères mesurables                   | Approuvés                 |
| Campagnes définies                    | Approuvées                |
| Essais principaux identifiés          | Défini                    |
| Procédures exécutables finalisées     | En attente                |
| Conditions d’arrêt définies           | Défini                    |
| Essais NAS réels                      | Suspendus à clarification |
| Protocole documentaire approuvé       | Oui                       |
| Autorisation des essais de validation | Non                       |

Approbation documentaire du présent protocole : approuvée.

Date d'approbation documentaire : 04/12/2026.

Responsable de l'approbation : auteur du projet.

Date d'autorisation expérimentale : en attente.

Aucun résultat expérimental n'est disponible
à la date de création du présent protocole.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
