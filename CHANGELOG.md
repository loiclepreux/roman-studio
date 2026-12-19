# Historique des modifications — Roman Studio

Toutes les modifications importantes du projet Roman Studio
seront documentées dans ce fichier.

Le format s'inspire de Keep a Changelog et le projet adopte
les principes du versionnement sémantique (Semantic Versioning).

## [Unreleased]

### Lot L09 — exportation et distribution (2026-12-19)

- Réceptionné par l'auteur (D56) : 6 exigences validées, sans réserve
  (REQ-FUN-064.01 pour Word et PDF, l'EPUB en V0.5) ; contrôle complet
  sous Windows 1 909 essais réussis, aucun échec ; 138 essais de bout
  en bout ; application empaquetée, installateur réel et vérification
  réseau conformes.
- `packages/export` : export Word et PDF de la version enregistrée,
  écrit sous un nom provisoire, relu par un validateur indépendant,
  puis publié ; jamais d'écrasement sans accord ; reprise après coupure.
- PDF en manuscrit A4 : fenêtre Chromium cachée et sans réseau, Noto
  Serif incorporée, relu par pdf.js et pdf-lib dans un worker isolé.
- Écran « Exporter » avec rapport avant l'export ; styles d'exportation
  globaux (tailles, interligne, numéros de page, séparateur de scène).
- Installateur Windows par utilisateur, sans droits d'administrateur ;
  assistant de premier lancement avec le choix du dossier des romans.
- Accélération graphique coupée (constat L09-C2).
- Constats techniques L09-C1 à L09-C7 dans `docs/project/l09-closure.md`.

### Lot L08 — révisions, sauvegardes et récupération (2026-12-18)

- Réceptionné par l'auteur (D48) : 7 exigences validées, sans réserve ;
  contrôle complet sous Windows 1 764 essais réussis, aucun échec ;
  119 essais de bout en bout ; application empaquetée (schéma 14,
  sauvegarde publiée) et vérification réseau conformes.
- Historique d'un roman : versions de la plus récente à la plus
  ancienne, instantanés nommés, restauration d'une version sans rien
  effacer (migration 13) ; au-delà de 90 jours, une version par jour
  (migration 14).
- `packages/backup`, repris du POC-05 : archive `.rsbackup` (base copiée
  pendant l'écriture, images, documents importés, empreintes), relue en
  entier avant publication ; rotation 7/4/6 ; reprise après coupure.
- Sauvegarde à la fermeture et une fois par jour ; écran « Sauvegardes »
  dans Réglages ; second dossier (clé USB, NAS, dossier synchronisé)
  avec copie vérifiée.
- Restauration de tout l'espace : relecture et zone isolée, sauvegarde
  « avant restauration », bascule au redémarrage, jamais d'état mélangé.
- Constats techniques L08-C1 à L08-C6 dans `docs/project/l08-closure.md`.

### Lot L07 — importation Word et recherche (2026-12-17)

- Réceptionné par l'auteur (D37) : 8 exigences conformes, sans réserve ;
  contrôle complet sous Windows 1 656 essais réussis, aucun échec ;
  95 essais de bout en bout ; application empaquetée (schéma 12) et
  vérification réseau conformes.
- `packages/import` : analyse d'un document Word dans un worker isolé
  (sans réseau, disque ni processus), inventaire, pertes et éléments
  exclus (macros, objets intégrés) jamais exécutés.
- Importation : zone d'attente de 30 minutes, copie immuable de
  l'original dans `sources/`, rien créé avant « Importer », confirmation
  en une transaction (migration 12) ; écran de la Bibliothèque avec le
  rapport avant décision et le choix des modifications suivies.
- Recherche dans tout le roman (Ctrl+Maj+F) : index FTS5 puis
  vérification exacte, titres, notes, tableaux et légendes compris.
- Remplacement prévisualisé, cas par cas : rien de coché d'avance,
  chapitres verrouillés exclus, « Annuler ce remplacement ».
- Constats techniques L07-C1 à L07-C5 dans `docs/project/l07-closure.md`.

### Lot L06 — projets, manuscrits et éditeur (2026-12-17)

- Réceptionné par l'auteur (D33) : 15 exigences conformes, sans réserve ;
  contrôle complet sous Windows 1 574 essais réussis, aucun échec ;
  72 essais de bout en bout ; application empaquetée (schéma 11) et
  vérification réseau conformes.
- Vie des ouvrages : roman ou nouvelle, métadonnées et synopsis, copie,
  archives, corbeille, suppression définitive après le titre retapé
  (migration 10).
- `packages/editor` : éditeur Tiptap limité au format RS-DOC, une scène à
  la fois, identifiants de blocs stables, raccourcis compatibles AZERTY,
  tableaux, images (texte alternatif obligatoire) et notes.
- Enregistrement automatique 2 s après la frappe, états « en attente »,
  « enregistré à », échec explicite avec « Réessayer » ; texte retrouvé
  après une coupure brutale.
- Structure : scinder, fusionner, déplacer des scènes, statuts, verrou de
  chapitre refusé par le domaine (migration 11).
- Constats techniques L06-C1 à L06-C5 dans `docs/project/l06-closure.md`.

### Lot L05 — interface Royal Midnight (2026-12-16)

- Réceptionné par l'auteur (D31) : 16 exigences conformes, sans réserve,
  plus REQ-FUN-019.02 validée par anticipation (D32) ; contrôle complet
  sous Windows 1 517 essais réussis, aucun échec ; 45 essais de bout en
  bout ; application empaquetée et vérification réseau conformes.
- `packages/ui` : jetons Royal Midnight, composants accessibles (Radix),
  contraste vérifié, logo provisoire.
- Fenêtre : navigation des ateliers selon les modules présents, zoom de
  50 à 300 %, parcours complet au clavier, axe-core sans violation.
- Bibliothèque : romans créés sans compte, recherche par titre, roman
  ouvert conservé d'un atelier à l'autre ; indicateur de sauvegarde,
  reprise de session proposée, assistant de premier lancement.
- Constats techniques L05-C1 à L05-C6 dans `docs/project/l05-closure.md`.

### Lot L04 — données et protection (2026-12-15)

- Réceptionné par l'auteur (D30) : 15 exigences conformes, sans réserve,
  dont les deux réserves de L03 levées (REQ-FUN-010.04 disque plein,
  REQ-FUN-012.03 réindexation réelle) ; contrôle complet sous Windows
  1 457 essais réussis (1 échec intermittent hors périmètre, L03-C10),
  22 essais de bout en bout, application empaquetée et vérification
  réseau conformes.
- `packages/writing` et `packages/database` : base du roman (migrations
  2 à 9), révisions immuables, contrôle de révision, annulation,
  recherche plein texte, RS-DOC v2 et annexes d'importation.
- Protection : disque plein sans perte, copie vérifiée avant migration,
  migration interrompue sans demi-état, contrôle d'intégrité au
  démarrage ; images par empreinte, copie en deux temps, liens
  indépendants, effacement seulement confirmé.
- Confidentialité : local strict par défaut, porte de sortie unique,
  autorisations par fournisseur, journaux expurgés.
- Décision D29 : ARB-12 reporté à L09. Constats techniques L04-C1 à
  L04-C9 dans `docs/project/l04-closure.md`.

### Lot L03 — socle applicatif et noyau (2026-12-14)

- Réceptionné par l'auteur (D28) : 21 exigences conformes, 2 conformes
  avec réserve (REQ-FUN-010.04 disque plein, REQ-FUN-012.03 réindexation
  réelle), reportées à L04 ; `pnpm run check` 1 328 essais réussis sous
  Windows, 17 essais de bout en bout, application empaquetée et
  vérification réseau conformes.
- `packages/shared` (RS-DOC v1, enveloppe A13), `packages/core`
  (commandes typées, idempotence, tâches annulables, registre de
  modules), `packages/database` (SQLite, unité de travail, outbox,
  reprise après panne).
- `apps/desktop` : fenêtre sandboxée servie par `app://roman-studio`,
  preload minimal, canal IPC unique contrôlé, CSP stricte, hors réseau,
  jetons de fichier, worker isolé sous le modèle de permissions de Node.
- Décision D27 : ARB-07, ARB-11 et ARB-12 reportés à L04. Constats
  techniques L03-C1 à L03-C11 dans `docs/project/l03-closure.md`.

### POC-13 partiel — installation Windows (2026-12-10)

- Réceptionné par l'auteur après essais sur le PC Windows de référence :
  installation NSIS par utilisateur sans droits administrateur,
  désinstallation et réinstallation sans perte ; 10 cycles automatiques
  conformes sur 10 (script `cycles.ps1`), désinstallation avec
  l'application ouverte et réinstallation par-dessus conformes.
  Décisions D23 à D25.
- Données fictives hors du dossier d'installation (Documents et
  %APPDATA%), jamais réécrites, contrôlées par empreinte SHA-256.
- Reporté au POC-13 complet : signature, mise à jour et retour arrière,
  Windows propre en machine virtuelle.

### POC-14A — exportation PDF A5 simple (2026-12-09)

- Réceptionné par l'auteur après essais sur le PC Windows de référence :
  `pnpm run check` 1 146 essais réussis ; PERF-001 à PERF-006 conformes
  (250 000 mots en 29,9 s, seuil 90 s) ; annulation en 0,05 s ; 10 PDF
  de référence (1 864 pages) ouverts et rendus par Windows.Data.Pdf.
  Décisions D20 à D22.
- Chaîne HTML/CSS paginée → Chromium isolé (Electron) → pdf-lib ;
  validateur indépendant (pdf.js, pdf-lib) avant toute publication ;
  cycle de vie et récupération de POC-01B réutilisés.
- 338 variantes et 153 critères couverts ; anomalies ANO-01 à ANO-17
  corrigées, dont trois propres au rendu des émojis composés sous Windows.

### POC-01B — exportation DOCX (2026-12-08)

- Réceptionné par l'auteur après essais sur le PC Windows de référence :
  Word 16.0, 20/20 documents ouverts sans réparation, texte intact ;
  250 000 mots en 2,06 s ; ARB-09 à ARB-12 validés (D16 à D19).

- Exportation locale, validée et non destructive : instantané figé d'une
  révision, rapport de compatibilité N1–N4 avant confirmation, jeton
  lié, génération `docx` et validation indépendante (lecteur POC-01A)
  dans un worker, publication sans écrasement non autorisé.
- Campagnes sous Linux : 10 documents natifs et 10 réexportations
  identiques à l'oracle ; TXT 24/24, CMP 16/16, PROF 10/10, RSD 20/20,
  RES 15/15, PATH 20/20, SEC 25/25, CONF 15/15, LIM 30/30, VAL 12/12,
  ZIP 20/20 ; TRX, INT, ERR 120/120 chacune, CONC 100/100 ;
  reproductibilité logique 45/45 ; 250 000 mots en 4,0 s (seuil 90 s).
- Anomalies A01B-01 à A01B-11 corrigées pendant les essais.

### POC-01A — importation DOCX (2026-12-08)

- Réceptionné par l'auteur après essais sur le PC Windows de référence
  (origine Word comprise) ; ARB-06 à ARB-08 validés (D13 à D15).
- Importation locale et non destructive : copie indépendante, ZIP et XML
  contrôlés, analyse OOXML directe dans un worker, RS-DOC v1 + annexe,
  rapport JSON versionné, activation transactionnelle après confirmation.
- Campagnes sous Linux : 10/10 documents de référence identiques à
  l'oracle après activation ; ZIP 15/15, XML 20/20, sécurité 25/25,
  limites 21/21 ; transactions, interruptions et erreurs 100/100 chacune ;
  CRIT-213 à 220 sous les seuils (250 000 mots en 1,9 s).
- Arbitrages proposés : ARB-06 (Mammoth comparatif), ARB-07 (annexe hors
  RS-DOC v1), ARB-08 (correctif additif de l'éditeur POC-02).
- POC-02 : exposant, indice, retrait sémantique et « solidaire du
  suivant » acceptés par l'éditeur (compatibilité CRIT-144).

### POC-05 — sauvegarde et restauration (2026-12-08)

- Réceptionné par l'auteur après essais sur le PC Windows de référence ;
  décision D12 reportée dans la matrice de pilotage.
- Format `.rsbackup` : manifeste strict, empreintes SHA-256, copie SQLite
  cohérente, publication atomique, rotation GFS 7/4/6.
- Restauration isolée avec bascule et retour arrière ; reprise après
  interruption par journal d'opération.
- Campagnes du protocole sous Linux : 147 tests (220 interruptions,
  60 scénarios de concurrence, 25 attaques d'archive, 14 pannes de
  stockage) ; CRIT-147 à 157 sous les seuils.
- Anomalies A05-01 à A05-05 corrigées (voir `prototypes/poc-05-backup/docs/results.md`).

### Réception de POC-02 et POC-03A (2026-12-07)

- Prototypes réceptionnés par l'auteur ; matrice : décisions D07 à D11.

### Décisions de l'auteur sur le lot L02 (2026-12-07)

- ARB-01 : modèle de révisions à manifestes de scène partagés validé.
- ARB-02 : pagination visuelle conservée, gelée jusqu'à POC-06.
- ARB-03 : un paragraphe transformé en citation ou en liste garde son
  identifiant de bloc (implémenté et testé).
- ARB-04 : schéma RS-DOC mutualisé dans `packages/shared` au lot L03.
- ARB-05 : saisie IME asiatique hors besoin.

### Réalignement du lot L02 (2026-12-07)

Revue du dépôt par rapport au cahier des charges V5.0, au plan de
pilotage V0.3 et à la matrice V0.3 : voir `docs/project/l02-realignment.md`.

- POC-03A refondu : projets, registre des entités, scènes, blocs,
  versions de blocs immuables, révisions et manifestes de scène partagés
  (D03), contrôle de révision optimiste, FTS5, migrations S1 → S4.
- POC-03A : variantes INV-001 à 024, REV-001 à 016 et JSON-INV-001 à 020
  testées ; CORPUS-014 mesuré (CRIT-081 à 088 sous les seuils).
- POC-02 : identifiants de blocs stables, conversion RS-DOC avec rapport
  des pertes, tests 100 annuler/rétablir, Unicode et 20 000 mots.
- Correction des statistiques de texte (paragraphes, ponctuation).
- CSP de production sans connexion WebSocket locale.
- `pnpm run check` de nouveau vert ; contrôle des fichiers sensibles ;
  vérification des types des prototypes.
- Intégration continue GitHub Actions (Windows et Linux).

### Réception du lot L01

- Validation des dix étapes d'initialisation.
- Indexation contrôlée des 29 fichiers initiaux.
- Création du premier commit `6673df5`.
- Réalisation du premier push GitHub.
- Vérification de la synchronisation locale et distante.
- Clôture des 18 anomalies AUD identifiées.
- Réception du lot L01 à 100 %.
- Préparation du lot L02 consacré aux prototypes techniques.

Aucune version applicative n'est encore distribuée.

### Réception technique de l'environnement

- Réinstallation propre des 146 paquets depuis le cache pnpm.
- Conservation des trois empreintes SHA256.
- Validation des huit tests techniques.
- Couverture technique ciblée de 100 %.
- Aucun conflit de dépendances détecté.
- Aucune vulnérabilité connue signalée lors des audits.
- Suppression de l'ancienne installation après validation.

### Added

#### Initialisation du projet

- Création du dépôt Git local.
- Configuration de la branche principale `main`.
- Configuration du dépôt distant GitHub privé.
- Initialisation du monorepo pnpm.
- Création de la structure initiale des répertoires.
- Création du fichier de verrouillage des dépendances.
- Configuration des métadonnées du projet.

#### Environnement de développement

- Configuration de Visual Studio Code.
- Configuration des extensions recommandées.
- Configuration d'EditorConfig.
- Configuration des conventions d'encodage UTF-8.
- Configuration des fins de ligne LF.
- Configuration des attributs Git.
- Configuration de TypeScript en mode strict.
- Configuration de TypeScript pour les fichiers techniques.
- Configuration de TypeScript pour les fichiers de configuration.

#### Qualité du code

- Intégration d'ESLint.
- Intégration de typescript-eslint.
- Intégration de Prettier.
- Configuration des règles de qualité du code.
- Configuration des exclusions ESLint et Prettier.
- Création des commandes de vérification technique.
- Création de la commande globale `pnpm check`.

#### Tests automatisés

- Intégration de Vitest.
- Intégration de la couverture de code V8.
- Configuration des tests automatisés.
- Création des huit premiers tests techniques.
- Création des rapports de couverture technique.
- Vérification du comportement des outils en cas d'erreur.

#### Documentation

- Création du fichier `README.md`.
- Création du fichier `CHANGELOG.md`.

### Changed

- Mise à niveau de pnpm vers la version 11.11.0.
- Ajustement de la version minimale de Node.js à 22.13.0.
- Harmonisation des exclusions Git, ESLint, Prettier et Vitest.
- Harmonisation des conventions de formatage.
- Ajustement des paramètres de Visual Studio Code.
- Verrouillage des versions des dépendances de développement.

### Fixed

- Correction des incompatibilités entre TypeScript et typescript-eslint.
- Correction des contraintes de version des dépendances.
- Correction des exclusions trop générales de certains répertoires.
- Correction des conflits de configuration concernant les fichiers Markdown.
- Correction des exclusions manquantes dans les outils de développement.
- Résolution des treize anomalies identifiées pendant
  l'audit initial de l'environnement.

### Security

- Configuration des exclusions Git pour les informations sensibles.
- Exclusion des manuscrits et documents littéraires personnels.
- Exclusion des bases de données et des sauvegardes personnelles.
- Exclusion des clés privées et des fichiers de configuration secrets.
- Exclusion des formats de fichiers natifs de Roman Studio.
- Vérification de la confidentialité du dépôt GitHub
  par son propriétaire.
- Mise à niveau de pnpm pour corriger trois vulnérabilités
  signalées lors de l'audit des dépendances.
- Vérification des fichiers candidats au premier commit.
- Recherche initiale de secrets et de jetons d'accès.
- Validation des règles d'exclusion Git.

## Versions planifiées

Les versions suivantes constituent la feuille de route
prévisionnelle du projet.

| Version | Objectif principal                 | Statut           |
| ------- | ---------------------------------- | ---------------- |
| V0.1    | Écriture et gestion des manuscrits | En développement |
| V0.2    | Confort et productivité            | Planifiée        |
| V0.3    | Correction et sécurité             | Planifiée        |
| V0.4    | Gestion narrative                  | Planifiée        |
| V0.5    | Création et préparation du livre   | Planifiée        |
| V0.6    | Cohérence narrative                | Planifiée        |
| V1.0    | Version stable et complète         | Planifiée        |

Aucune version officielle n'a encore été publiée.

## Conventions de versionnement

Roman Studio utilise une numérotation de type `MAJOR.MINOR.PATCH`.

- `MAJOR` : évolution majeure ou rupture de compatibilité.
- `MINOR` : évolution fonctionnelle.
- `PATCH` : correction ou amélioration compatible.

Pendant la phase de développement initiale, les versions `0.x.y`
peuvent introduire des changements incompatibles.

Les versions officielles seront associées à des tags Git.

Une version ne pourra être considérée comme publiée qu'après
validation de ses critères de réception.

## Règles de maintenance

- Documenter les modifications importantes.
- Maintenir les descriptions en français.
- Conserver les catégories standards de Keep a Changelog.
- Ne pas documenter de fonctionnalités non implémentées
  comme étant disponibles.
- Ne pas inscrire de données personnelles ou de secrets.
- Mettre à jour la section `Unreleased` pendant le développement.
- Créer une section dédiée lors de chaque publication officielle.
- Conserver l'historique des versions précédentes.

## Références

- Keep a Changelog : https://keepachangelog.com/
- Semantic Versioning : https://semver.org/

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
