# POC-02 — Protocole expérimental

## 1. Identification

| Propriété            | Valeur                               |
| -------------------- | ------------------------------------ |
| Projet               | Roman Studio                         |
| Prototype            | POC-02                               |
| Intitulé             | Éditeur de texte et contrat RS-DOC   |
| Version cible        | V0.1                                 |
| Lot                  | L02                                  |
| Version du protocole | 1.0                                  |
| Statut               | Approuvé — préparation expérimentale |
| Date de création     | 04/12/2026                           |
| Date de validation   | 04/12/2026                           |
| Responsable          | Auteur du projet                     |

## 2. Objet du protocole

Démontrer la faisabilité d'un éditeur de texte enrichi
adapté à la rédaction de romans.

L'expérimentation doit déterminer si Tiptap et ProseMirror
peuvent répondre aux besoins de Roman Studio V0.1.

La décision technique doit notamment tenir compte :

- De l'intégrité documentaire.
- De la stabilité des identifiants.
- De la conservation des mises en forme.
- De la gestion des transactions.
- De l'historique des modifications.
- De la compatibilité Unicode et IME.
- Des performances.
- De la persistance locale.
- De la sécurité.
- De la maintenabilité.

La validation du prototype ne constitue pas
une validation du futur éditeur de production.

## 3. Problématique technique

Roman Studio doit disposer d'un éditeur capable
de manipuler des documents structurés sans perte
involontaire de contenu.

Le moteur d'édition ne doit pas constituer
l'unique contrat documentaire du logiciel.

Un adaptateur doit assurer la correspondance
entre le moteur d'édition et RS-DOC.

Les principales difficultés étudiées sont :

- La conservation du contenu et de son ordre.
- La stabilité des identifiants de blocs.
- La validation des structures documentaires.
- La gestion des opérations annuler et rétablir.
- La saisie de caractères complexes.
- La manipulation de chapitres volumineux.
- La sauvegarde et le rechargement.
- La résistance aux entrées invalides.
- La séparation entre identité et version d'un bloc.

## 4. Références documentaires

| Document                   | Version            | Référence                                      |
| -------------------------- | ------------------ | ---------------------------------------------- |
| Cahier des charges         | V5.0               | Chapitre 27 et annexe A29                      |
| Contrat documentaire       | RS-DOC 1           | Contrat éditorial canonique                    |
| Plan de pilotage           | V0.3               | Sections 4, 5 et 7                             |
| Matrice de pilotage        | V0.3 revue         | POC-02 et décision D03                         |
| Décision architecturale    | ADR-0001           | Architecture générale                          |
| Conventions des prototypes | Version applicable | docs/prototypes/conventions.md                 |
| Règles communes            | 1.0                | docs/prototypes/validation-rules.md            |
| Modèle de protocole        | Version applicable | docs/prototypes/templates/protocol.template.md |

Toute contradiction entre ces documents doit être
identifiée et arbitrée avant expérimentation.

## 5. Exigences concernées

| Identifiant           | Description                | Criticité                      | Critères associés              |
| --------------------- | -------------------------- | ------------------------------ | ------------------------------ |
| REQ-FUN-027.01        | Arbre éditorial canonique  | Selon matrice revue            | CRIT-016 à CRIT-024            |
| REQ-FUN-027.02        | Identifiants de blocs      | P0                             | CRIT-014 et CRIT-015           |
| REQ-FUN-027.03        | Autosave                   | Selon matrice revue            | CRIT-018, CRIT-038 et CRIT-041 |
| REQ-FUN-027.04        | États durable et erreur    | Selon matrice revue            | CRIT-039 et CRIT-040           |
| A29 / POC-02          | Historique, accents et IME | Obligatoire pour le POC        | CRIT-010 à CRIT-012            |
| Plan V0.3 / section 4 | Révisions et manifestes    | Selon décision D03             | CRIT-014 à CRIT-024            |
| Plan V0.3 / section 5 | Chapitre de 20 000 mots    | Obligatoire pour le POC        | CRIT-025 à CRIT-028            |
| Plan V0.3 / section 7 | Performances               | Seuils expérimentaux approuvés | CRIT-025 à CRIT-034            |

Cette correspondance constitue une traçabilité
expérimentale et non une réception complète
des exigences du logiciel.

La criticité officielle des exigences reste
celle de la matrice de pilotage revue.

Les identifiants ED, CRIT, TEST et CAMP
sont propres au prototype.

La correspondance exhaustive avec les exigences
applicables doit être vérifiée avant les essais.

## 6. Hypothèses expérimentales

| Identifiant | Hypothèse                                             | Méthode de vérification                 |
| ----------- | ----------------------------------------------------- | --------------------------------------- |
| H-001       | Tiptap permet l'édition enrichie attendue             | Essais fonctionnels                     |
| H-002       | Les transactions préservent l'intégrité               | Comparaisons structurelles              |
| H-003       | Les identifiants peuvent rester stables               | Tests de création et modification       |
| H-004       | L'historique supporte 100 modifications distinctes    | Annulations et rétablissements          |
| H-005       | Unicode et IME sont correctement pris en charge       | Tests automatisés et manuels            |
| H-006       | RS-DOC peut être validé indépendamment de l'interface | Tests de schéma et adaptateur           |
| H-007       | La persistance expérimentale préserve les données     | Sauvegardes et rechargements            |
| H-008       | Un chapitre de 20 000 mots reste manipulable          | Mesures instrumentées                   |
| H-009       | Les entrées invalides sont rejetées sans corruption   | Essais négatifs                         |
| H-010       | L'éditeur fonctionne sans transmission externe        | Isolation et contrôles réseau           |
| H-011       | La solution est compatible avec Electron              | Essais dans Electron                    |
| H-012       | Le modèle de révisions reste compatible avec D03      | Vérification des manifestes et versions |

Une hypothèse non démontrée ne doit pas
être présentée comme confirmée.

## 7. Périmètre inclus

| Identifiant | Fonctionnalité                    | Statut         |
| ----------- | --------------------------------- | -------------- |
| ED-001      | Saisie et modification du texte   | Obligatoire    |
| ED-002      | Paragraphes                       | Obligatoire    |
| ED-003      | Titres et sous-titres             | Obligatoire    |
| ED-004      | Texte en gras                     | Obligatoire    |
| ED-005      | Texte en italique                 | Obligatoire    |
| ED-006      | Texte souligné                    | Obligatoire    |
| ED-007      | Listes ordonnées et non ordonnées | Obligatoire    |
| ED-008      | Sélection du texte                | Obligatoire    |
| ED-009      | Copier, couper et coller          | Obligatoire    |
| ED-010      | Annuler et rétablir               | Obligatoire    |
| ED-011      | Accents et caractères Unicode     | Obligatoire    |
| ED-012      | Saisie IME                        | Obligatoire    |
| ED-013      | Raccourcis clavier                | Obligatoire    |
| ED-014      | Identifiants stables des blocs    | Obligatoire    |
| ED-015      | Sérialisation du document         | Obligatoire    |
| ED-016      | Rechargement du document          | Obligatoire    |
| ED-017      | Sauvegarde locale expérimentale   | Obligatoire    |
| ED-018      | Conservation de la structure      | Obligatoire    |
| ED-019      | Chapitre de 20 000 mots           | Obligatoire    |
| ED-020      | Mesures de réactivité             | Obligatoire    |
| ED-021      | Compteur de mots                  | Complémentaire |
| ED-022      | Compteur de caractères            | Complémentaire |

Le prototype comprend un adaptateur documentaire,
une interface expérimentale et une persistance locale.

La représentation canonique des listes nécessite
un arbitrage préalable du contrat RS-DOC.

Aucune extension silencieuse du schéma
documentaire officiel n'est autorisée.

## 8. Périmètre exclu

| Fonctionnalité                    | Traitement ultérieur    |
| --------------------------------- | ----------------------- |
| Import Word                       | POC-01A                 |
| Export Word                       | POC-01B                 |
| Export PDF                        | POC-14A                 |
| Persistance SQLite                | POC-03A                 |
| Sauvegarde complète des projets   | POC-05                  |
| Correction orthographique avancée | Module de correction    |
| Intelligence artificielle         | Module IA               |
| Annotations avancées              | V0.2                    |
| Comparaison des versions          | Module de versionnement |
| Pagination réelle du livre        | Studio graphique        |
| Illustrations et couvertures      | Studio graphique        |
| Gestion complète des romans       | Modules de production   |

Les fonctions avancées du contrat RS-DOC
non étudiées dans ce prototype restent prévues.

Une exclusion ne constitue pas un abandon.

## 9. Prérequis documentaires

| Prérequis                                 | Statut       |
| ----------------------------------------- | ------------ |
| Référentiels identifiés                   | Satisfait    |
| Périmètre approuvé                        | Satisfait    |
| Technologies candidates approuvées        | Satisfait    |
| Corpus définis et approuvés               | Satisfait    |
| Critères approuvés                        | Satisfait    |
| Campagnes approuvées                      | Satisfait    |
| Correspondance exhaustive avec la matrice | À vérifier   |
| Contrat RS-DOC applicable                 | À consolider |
| Représentation canonique des listes       | À arbitrer   |
| Règles de canonicalisation et de hachage  | À préciser   |
| Protocole individuel                      | Approuvé     |

Aucun essai de validation ne peut commencer
tant qu'un prérequis documentaire obligatoire manque.

## 10. Prérequis techniques

| Prérequis             | Version ou condition            | Statut      |
| --------------------- | ------------------------------- | ----------- |
| Lot L01               | Réceptionné                     | Satisfait   |
| Node.js               | 22.23.5, à reconfirmer          | Connu       |
| pnpm                  | 11.11.0, à reconfirmer          | Connu       |
| TypeScript            | 6.0.3, à reconfirmer            | Connu       |
| Vitest                | 5.1.2, à reconfirmer            | Connu       |
| React                 | Version exacte compatible       | Non vérifié |
| Vite                  | Version exacte compatible       | Non vérifié |
| Tiptap                | Version exacte compatible       | Non vérifié |
| ProseMirror           | Versions exactes compatibles    | Non vérifié |
| Zod                   | Version exacte compatible       | Non vérifié |
| Playwright            | Version exacte compatible       | Non vérifié |
| Chromium              | Version identifiée              | Non vérifié |
| Electron              | Version exacte compatible       | Non vérifié |
| Licences              | Compatibilité vérifiée          | Non vérifié |
| Dépendances           | Audit et verrouillage           | Non vérifié |
| Corpus                | Générés et vérifiés             | Non réalisé |
| Isolation réseau      | Opérationnelle                  | Non vérifié |
| Stockage expérimental | Isolé et accessible             | Non vérifié |
| Exclusions Git        | Vérifiées avant génération      | Non vérifié |
| Saisie IME Windows    | Disponible et vérifiée          | Non vérifié |
| Instrumentation       | Méthodes et précision vérifiées | Non vérifié |

Les versions connues proviennent de la réception
du lot L01 et doivent être reconfirmées.

Les installations de dépendances sont réalisées
séparément des expérimentations.

## 11. Dépendances entre prototypes

Aucun résultat d'un autre prototype n'est nécessaire
pour commencer le développement du POC-02.

Le prototype dépend du lot L01.

| Prototype ultérieur | Résultat attendu du POC-02                       |
| ------------------- | ------------------------------------------------ |
| POC-03A             | Contrat documentaire et modèle de versions       |
| POC-05              | Structures documentaires sauvegardables          |
| POC-01A             | Format cible des documents importés              |
| POC-01B             | Structure source des documents exportés          |
| POC-14A             | Structure source du rendu PDF                    |
| POC-07              | Identifiants stables et opérations structurelles |
| POC-08              | Représentation des états documentaires           |

Ces dépendances constituent des interfaces
à confirmer dans les protocoles concernés.

## 12. Environnement matériel

| Élément                 | Caractéristique             |
| ----------------------- | --------------------------- |
| Machine de référence    | PC Windows de développement |
| Processeur              | À relever                   |
| Mémoire vive            | À relever                   |
| Carte graphique         | À relever                   |
| Architecture matérielle | À relever                   |
| Type de stockage        | À relever                   |
| Espace disponible       | À relever                   |
| Volume expérimental     | À identifier                |
| Résolution d'affichage  | À relever                   |
| Fréquence d'affichage   | À relever                   |

Les mesures doivent être réalisées
sur un environnement matériel identifié.

Les informations personnelles et identifiants
matériels uniques ne doivent pas être publiés.

## 13. Environnement logiciel

| Élément                 | Version                |
| ----------------------- | ---------------------- |
| Windows                 | À relever              |
| Architecture du système | À confirmer            |
| Node.js                 | 22.23.5, à reconfirmer |
| npm                     | 10.9.9, à reconfirmer  |
| pnpm                    | 11.11.0, à reconfirmer |
| TypeScript              | 6.0.3, à reconfirmer   |
| Vitest                  | 5.1.2, à reconfirmer   |
| ESLint                  | 10.16.0, à reconfirmer |
| Prettier                | 3.10.1, à reconfirmer  |
| React                   | À déterminer           |
| Vite                    | À déterminer           |
| Tiptap                  | À déterminer           |
| ProseMirror             | À déterminer           |
| Zod                     | À déterminer           |
| Playwright              | À déterminer           |
| Chromium                | À déterminer           |
| Electron                | À déterminer           |

Les versions effectivement utilisées seront
consignées dans le rapport expérimental.

## 14. Technologies évaluées

| Technologie | Version exacte       | Rôle                 |
| ----------- | -------------------- | -------------------- |
| React       | À déterminer         | Interface            |
| TypeScript  | 6.0.3, à confirmer   | Langage              |
| Vite        | À déterminer         | Compilation          |
| HTML        | Standard applicable  | Structure            |
| CSS         | Standard applicable  | Présentation         |
| Tiptap      | À déterminer         | Interface du moteur  |
| ProseMirror | À déterminer         | Moteur documentaire  |
| Zod         | À déterminer         | Validation           |
| Vitest      | 5.1.2, à confirmer   | Tests automatisés    |
| Playwright  | À déterminer         | Tests navigateur     |
| Node.js     | 22.23.5, à confirmer | Outils locaux        |
| JSON        | Format standard      | Sérialisation        |
| Electron    | À déterminer         | Compatibilité bureau |

Dépendances candidates :

- react.
- react-dom.
- vite.
- @vitejs/plugin-react.
- @types/react.
- @types/react-dom.
- @tiptap/core.
- @tiptap/react.
- @tiptap/pm.
- @tiptap/starter-kit.
- @tiptap/extension-unique-id.
- @tiptap/extension-character-count.
- zod.
- @playwright/test.
- electron.

La liste doit être consolidée avant installation.

Les extensions déjà fournies par StarterKit
ne doivent pas être enregistrées en double.

Les dépendances doivent être compatibles
avec les versions de Node.js et TypeScript retenues.

Aucune dépendance commerciale obligatoire
ne doit être introduite sans décision explicite.

## 15. Alternatives techniques

| Solution                    | Avantage attendu                   | Risque identifié                   |
| --------------------------- | ---------------------------------- | ---------------------------------- |
| A — Tiptap et ProseMirror   | Extensibilité et intégration React | Contraintes des extensions         |
| B — ProseMirror directement | Contrôle détaillé du moteur        | Complexité de développement        |
| C — Lexical                 | Architecture alternative           | Adaptation du contrat documentaire |

La solution A est expérimentée en priorité.

Les solutions B et C sont conditionnelles.

Une alternative devient nécessaire si la solution
principale ne satisfait pas un critère obligatoire
et qu'aucune correction acceptable n'est identifiée.

Le passage à une alternative doit être approuvé.

## 16. Variables expérimentales

Variables modifiées :

- Taille du document.
- Nombre de blocs.
- Longueur des paragraphes.
- Types de mises en forme.
- Nature des caractères.
- Nombre de transactions.
- Type d'opération éditoriale.
- État initial de l'historique.
- État froid ou chaud.
- Présence d'erreurs simulées.

Variables mesurées :

- Temps de chargement.
- Latence de saisie.
- Temps de changement de document.
- Temps de sauvegarde.
- Temps de sérialisation.
- Temps de désérialisation.
- Temps d'annulation et de rétablissement.
- Consommation de mémoire.
- Consommation du processeur.
- Nombre d'erreurs.
- Nombre de divergences documentaires.

Paramètres maintenus constants :

- Machine de référence.
- Versions des dépendances.
- Version du prototype.
- Configuration de compilation.
- Corpus de référence.
- Procédure de mesure.
- Configuration d'affichage.
- Configuration de l'historique.

Facteurs externes à documenter :

- Charge système.
- Processus concurrents.
- Activité antivirus.
- État du stockage.
- Gestion énergétique.
- Température et limitation du processeur.

## 17. Corpus expérimental

| Identifiant | Description         | Volume            | Origine | Statut         |
| ----------- | ------------------- | ----------------- | ------- | -------------- |
| CORPUS-001  | Document vide       | 0 mot             | Fictive | Obligatoire    |
| CORPUS-002  | Texte simple        | 100 mots          | Fictive | Obligatoire    |
| CORPUS-003  | Texte enrichi       | 500 mots          | Fictive | Obligatoire    |
| CORPUS-004  | Dialogues           | 1 000 mots        | Fictive | Obligatoire    |
| CORPUS-005  | Unicode et IME      | 500 mots          | Fictive | Obligatoire    |
| CORPUS-006  | Chapitre standard   | 5 000 mots        | Fictive | Obligatoire    |
| CORPUS-007  | Chapitre volumineux | 20 000 mots       | Fictive | Obligatoire    |
| CORPUS-008  | Chapitre de stress  | 50 000 mots       | Fictive | Complémentaire |
| CORPUS-009  | Documents invalides | 12 variantes      | Fictive | Obligatoire    |
| CORPUS-010  | Historique          | 100 modifications | Fictive | Obligatoire    |

CORPUS-001 vérifie la création, la suppression
intégrale et la réutilisation d'un document vide.

CORPUS-002 contient cinq paragraphes.

CORPUS-003 contient des titres, paragraphes,
listes et combinaisons de marques typographiques.

CORPUS-004 contient des dialogues, incises,
tirets cadratins, guillemets français,
apostrophes typographiques et espaces insécables.

CORPUS-005 contient des accents, caractères combinés,
alphabets étrangers, symboles et caractères complexes.

CORPUS-006 contient des paragraphes de longueurs
variées, des dialogues et des mises en forme.

CORPUS-007 constitue le corpus volumineux obligatoire.

CORPUS-008 constitue un essai exploratoire
au-delà du seuil de référence.

CORPUS-009 contient les variantes suivantes :

| Identifiant | Anomalie volontaire               |
| ----------- | --------------------------------- |
| INV-001     | JSON syntaxiquement invalide      |
| INV-002     | Version documentaire absente      |
| INV-003     | Version non prise en charge       |
| INV-004     | Structure racine invalide         |
| INV-005     | Identifiant de bloc absent        |
| INV-006     | Identifiant de bloc dupliqué      |
| INV-007     | Identifiant de bloc invalide      |
| INV-008     | Type de bloc inconnu              |
| INV-009     | Contenu textuel de type incorrect |
| INV-010     | Mise en forme inconnue            |
| INV-011     | Imbrication interdite             |
| INV-012     | Document tronqué                  |

CORPUS-010 contient la séquence suivante :

| Modification                   | Nombre |
| ------------------------------ | ------ |
| Insertions                     | 20     |
| Suppressions                   | 20     |
| Remplacements                  | 15     |
| Modifications de mise en forme | 15     |
| Créations de paragraphes       | 10     |
| Fusions de paragraphes         | 10     |
| Modifications de titres        | 5      |
| Modifications de listes        | 5      |
| Total                          | 100    |

Les modifications sont suivies de 100 annulations
et de 100 rétablissements.

Aucun manuscrit réel ne doit être utilisé.

## 18. Génération des données

Les corpus sont générés localement
avec Node.js et TypeScript.

La génération utilise des paramètres déterministes.

Une graine fixe est définie lorsque
la génération pseudo-aléatoire est nécessaire.

Les scripts doivent produire :

- Les corpus de référence.
- Les documents invalides.
- Les séquences de modifications.
- Les résultats attendus.
- Les manifestes de génération.
- Les empreintes SHA256.

Les résultats attendus sont calculés
indépendamment du moteur d'édition évalué.

Les identifiants de référence sont reproductibles
et conformes au format UUID retenu.

L'encodage utilisé est UTF-8.

La méthode de comptage des mots est définie
avant la génération et appliquée uniformément.

La génération doit vérifier les volumes annoncés.

Organisation proposée :

- fixtures/generators : scripts autorisés.
- fixtures/generated : corpus locaux.
- fixtures/expected : références locales.
- fixtures/evidence : preuves locales.

Les trois derniers répertoires doivent être
exclus de Git avant toute génération.

Les scripts autorisés ne doivent contenir
aucune donnée expérimentale interdite.

## 19. Intégrité des données

Les comparaisons doivent contrôler :

- Le contenu textuel.
- L'ordre des blocs.
- Les types de blocs.
- Les attributs.
- Les marques typographiques.
- Les identifiants.
- Les références.
- Les empreintes.
- Les versions documentaires.

Le contrat RS-DOC 1 définit un arbre ordonné
de chapitres, scènes et blocs.

Chaque bloc possède un UUID stable.

Le texte brut est dérivé du document canonique.

Il ne constitue pas une seconde source modifiable.

La représentation canonique doit respecter
le contrat RS-DOC applicable et ses arbitrages.

Règles expérimentales de gestion des identifiants :

| Opération                  | Résultat attendu                           |
| -------------------------- | ------------------------------------------ |
| Modification du texte      | Identifiant conservé                       |
| Modification du style      | Identifiant conservé                       |
| Création                   | Nouvel identifiant                         |
| Déplacement                | Identifiant conservé                       |
| Duplication                | Nouvel identifiant pour la copie           |
| Division                   | Premier bloc conservé, second créé         |
| Fusion                     | Identifiant du premier bloc conservé       |
| Annulation                 | Identifiants de l'état antérieur restaurés |
| Rétablissement             | Identifiants de l'état rétabli restaurés   |
| Sauvegarde et rechargement | Identifiants conservés                     |

Ces règles doivent être confrontées au contrat
documentaire avant leur implémentation.

Le modèle expérimental de révisions respecte D03 :

- Une révision immuable par manuscrit.
- Un manifeste ordonné de chapitres, scènes et blocs.
- Un identifiant stable distinct de l'empreinte.
- Des versions de contenu immuables.
- Des références vers les versions de blocs.
- La réutilisation des contenus inchangés.
- La conservation des révisions antérieures.

Une modification de contenu ne doit pas
modifier une version antérieure.

Un déplacement doit modifier l'ordre du manifeste
sans modifier inutilement le contenu du bloc.

La canonicalisation, l'encodage et les champs
inclus dans les empreintes doivent être définis
avant les comparaisons.

Aucune normalisation Unicode silencieuse
ne doit modifier le contenu de référence.

Les tests de persistance SQLite et d'intégrité
relationnelle restent du ressort du POC-03A.

## 20. Préparation de l'expérimentation

1. Vérifier les référentiels applicables.
2. Résoudre les arbitrages documentaires.
3. Identifier l'environnement matériel.
4. Identifier l'environnement logiciel.
5. Vérifier les dépendances candidates.
6. Créer le package indépendant du prototype.
7. Installer les dépendances exactes.
8. Vérifier les licences et vulnérabilités.
9. Configurer les exclusions Git.
10. Vérifier le stockage expérimental.
11. Développer les générateurs de corpus.
12. Générer les références indépendantes.
13. Vérifier les corpus et leurs empreintes.
14. Développer le prototype.
15. Préparer les outils de mesure.
16. Préparer les tests automatisés.
17. Préparer les essais manuels.
18. Configurer l'isolation réseau.
19. Identifier la version du code.
20. Compléter et faire approuver le protocole exécutable.

Les travaux préparatoires et exploratoires
ne constituent pas des essais de réception.

## 21. Critères de validation

| Identifiant | Description                     | Seuil attendu                                  | Méthode                  | Obligatoire |
| ----------- | ------------------------------- | ---------------------------------------------- | ------------------------ | ----------- |
| CRIT-001    | Saisie                          | Texte conforme à 100 %                         | Comparaison              | Oui         |
| CRIT-002    | Paragraphes                     | Contenu et ordre conservés                     | Comparaison              | Oui         |
| CRIT-003    | Titres                          | Niveaux conservés                              | Structure                | Oui         |
| CRIT-004    | Gras                            | Mise en forme conservée                        | Marques                  | Oui         |
| CRIT-005    | Italique                        | Mise en forme conservée                        | Marques                  | Oui         |
| CRIT-006    | Soulignement                    | Mise en forme conservée                        | Marques                  | Oui         |
| CRIT-007    | Listes                          | Type, contenu et ordre conservés               | Structure                | Oui         |
| CRIT-008    | Sélection                       | Plage exacte                                   | Sélection                | Oui         |
| CRIT-009    | Presse-papiers                  | Aucune perte involontaire                      | Comparaison              | Oui         |
| CRIT-010    | Historique                      | 100 annulations et 100 rétablissements réussis | États intermédiaires     | Oui         |
| CRIT-011    | Unicode                         | Aucun caractère altéré                         | Comparaison Unicode      | Oui         |
| CRIT-012    | IME                             | Aucune perte ou duplication                    | Saisie réelle            | Oui         |
| CRIT-013    | Raccourcis                      | 100 % des raccourcis définis opérationnels     | Tests clavier            | Oui         |
| CRIT-014    | Unicité des identifiants        | 100 % uniques                                  | Validation               | Oui         |
| CRIT-015    | Stabilité des identifiants      | Aucune modification injustifiée                | Comparaison              | Oui         |
| CRIT-016    | Sérialisation RS-DOC            | 100 % conforme                                 | Schéma                   | Oui         |
| CRIT-017    | Rechargement                    | Texte et structure identiques                  | Comparaison              | Oui         |
| CRIT-018    | Sauvegarde locale               | Aucune perte enregistrée                       | Relecture                | Oui         |
| CRIT-019    | Conservation du texte           | 100 %                                          | Comparaison              | Oui         |
| CRIT-020    | Conservation de l'ordre         | 100 %                                          | Comparaison              | Oui         |
| CRIT-021    | Conservation des mises en forme | 100 % des formats pris en charge               | Comparaison              | Oui         |
| CRIT-022    | Documents invalides             | 12 sur 12 rejetés                              | Tests négatifs           | Oui         |
| CRIT-023    | Protection du document actif    | Aucun écrasement                               | Comparaison              | Oui         |
| CRIT-024    | Transactions invalides          | Aucun état partiellement modifié               | Tests négatifs           | Oui         |
| CRIT-025    | Chargement                      | Inférieur à 1 000 ms                           | Mesure instrumentée      | Oui         |
| CRIT-026    | Réactivité de saisie            | Inférieure à 50 ms                             | Mesure du rendu          | Oui         |
| CRIT-027    | Changement de document          | Inférieur à 500 ms                             | Mesure instrumentée      | Oui         |
| CRIT-028    | Sauvegarde locale               | Inférieure à 1 000 ms                          | Mesure instrumentée      | Oui         |
| CRIT-029    | Sérialisation                   | Mesure documentée                              | Chronométrage            | Non         |
| CRIT-030    | Désérialisation                 | Mesure documentée                              | Chronométrage            | Non         |
| CRIT-031    | Mémoire vive                    | Mesure documentée                              | Instrumentation          | Non         |
| CRIT-032    | Processeur                      | Mesure documentée                              | Instrumentation          | Non         |
| CRIT-033    | Chapitre de 50 000 mots         | Comportement documenté                         | Essai de stress          | Non         |
| CRIT-034    | Temps undo/redo                 | Mesure documentée                              | Chronométrage            | Non         |
| CRIT-035    | Document vide                   | Fonctionnement normal                          | Test fonctionnel         | Oui         |
| CRIT-036    | Suppression intégrale           | Document valide et réutilisable                | Test fonctionnel         | Oui         |
| CRIT-037    | Modifications successives       | Aucune corruption                              | Comparaison              | Oui         |
| CRIT-038    | Sauvegardes successives         | Dernier état enregistré conservé               | Relecture                | Oui         |
| CRIT-039    | Sauvegarde interrompue          | Dernier état valide préservé                   | Injection de panne       | Oui         |
| CRIT-040    | Erreur d'écriture               | Aucune fausse confirmation                     | Injection de panne       | Oui         |
| CRIT-041    | Rechargement après fermeture    | Dernier état enregistré restauré               | Redémarrage              | Oui         |
| CRIT-042    | Collage non pris en charge      | Traitement contrôlé et documenté               | Tests négatifs           | Oui         |
| CRIT-043    | Transmission externe            | 0 transmission de contenu                      | Isolation et observation | Oui         |
| CRIT-044    | Données réelles                 | 0 manuscrit réel                               | Contrôle des corpus      | Oui         |
| CRIT-045    | Scripts collés                  | 0 exécution                                    | Tests de sécurité        | Oui         |
| CRIT-046    | Ressources externes             | 0 requête déclenchée par le document           | Contrôle réseau          | Oui         |
| CRIT-047    | Validation des entrées          | 100 % des cas invalides identifiés rejetés     | Tests négatifs           | Oui         |
| CRIT-048    | Corpus dans Git                 | 0 fichier expérimental interdit                | Contrôle Git             | Oui         |
| CRIT-049    | Secrets dans Git                | 0 secret identifié                             | Contrôle Git             | Oui         |
| CRIT-050    | TypeScript                      | 0 erreur                                       | Compilation de types     | Oui         |
| CRIT-051    | ESLint                          | 0 erreur et 0 avertissement                    | Analyse statique         | Oui         |
| CRIT-052    | Prettier                        | 100 % conforme                                 | Vérification             | Oui         |
| CRIT-053    | Tests automatisés               | 100 % des tests obligatoires réussis           | Rapports                 | Oui         |
| CRIT-054    | Compilation                     | Réussie                                        | Build                    | Oui         |
| CRIT-055    | Installation reproductible      | Réussie                                        | Installation verrouillée | Oui         |
| CRIT-056    | Compatibilité Electron          | Tous les essais obligatoires réussis           | Exécution Electron       | Oui         |
| CRIT-057    | Documentation et preuves        | Complètes                                      | Contrôle documentaire    | Oui         |
| CRIT-058    | Compteur de mots                | Conforme à la méthode définie                  | Comparaison              | Non         |
| CRIT-059    | Compteur de caractères          | Conforme à la méthode définie                  | Comparaison              | Non         |

Total : 59 critères.

- 51 critères obligatoires.
- 8 critères complémentaires.

Les seuils CRIT-025 à CRIT-028 sont approuvés
pour l'expérimentation sur la machine de référence.

La médiane et le maximum doivent respecter
le seuil applicable.

Les mesures exploratoires ne constituent pas
des seuils bloquants.

Les méthodes de mesure, les raccourcis,
les cas détaillés et les prérequis doivent
être finalisés avant les essais de validation.

## 22. Inventaire des essais

| Campagne | Objet                       | Méthode                     |
| -------- | --------------------------- | --------------------------- |
| CAMP-01  | Saisie et édition           | Playwright et manuel        |
| CAMP-02  | Mises en forme              | Playwright et comparaison   |
| CAMP-03  | Sélection et presse-papiers | Playwright et manuel        |
| CAMP-04  | Historique                  | Automatisée                 |
| CAMP-05  | Unicode et IME              | Automatisée et manuelle     |
| CAMP-06  | Identifiants                | Vitest et Playwright        |
| CAMP-07  | Sérialisation RS-DOC        | Vitest                      |
| CAMP-08  | Sauvegarde et rechargement  | Intégration                 |
| CAMP-09  | Documents invalides         | Vitest                      |
| CAMP-10  | Performances                | Instrumentation             |
| CAMP-11  | Robustesse et sécurité      | Essais positifs et négatifs |
| CAMP-12  | Qualité et compatibilité    | Compilation et Electron     |

| Identifiant | Campagne | Type           | Objectif                     | Critères |
| ----------- | -------- | -------------- | ---------------------------- | -------- |
| TEST-001    | CAMP-01  | Positif        | Saisie simple                | CRIT-001 |
| TEST-002    | CAMP-01  | Positif        | Paragraphes                  | CRIT-002 |
| TEST-003    | CAMP-02  | Positif        | Titres                       | CRIT-003 |
| TEST-004    | CAMP-02  | Positif        | Gras                         | CRIT-004 |
| TEST-005    | CAMP-02  | Positif        | Italique                     | CRIT-005 |
| TEST-006    | CAMP-02  | Positif        | Soulignement                 | CRIT-006 |
| TEST-007    | CAMP-02  | Positif        | Listes                       | CRIT-007 |
| TEST-008    | CAMP-03  | Positif        | Sélection                    | CRIT-008 |
| TEST-009    | CAMP-03  | Positif        | Presse-papiers               | CRIT-009 |
| TEST-010    | CAMP-04  | Positif        | Historique complet           | CRIT-010 |
| TEST-011    | CAMP-05  | Positif        | Unicode                      | CRIT-011 |
| TEST-012    | CAMP-05  | Manuel         | IME Windows                  | CRIT-012 |
| TEST-013    | CAMP-03  | Positif        | Raccourcis                   | CRIT-013 |
| TEST-014    | CAMP-06  | Positif        | Unicité des identifiants     | CRIT-014 |
| TEST-015    | CAMP-06  | Positif        | Stabilité des identifiants   | CRIT-015 |
| TEST-016    | CAMP-07  | Positif        | Sérialisation                | CRIT-016 |
| TEST-017    | CAMP-08  | Positif        | Rechargement                 | CRIT-017 |
| TEST-018    | CAMP-08  | Positif        | Sauvegarde                   | CRIT-018 |
| TEST-019    | CAMP-07  | Positif        | Conservation du texte        | CRIT-019 |
| TEST-020    | CAMP-07  | Positif        | Conservation de l'ordre      | CRIT-020 |
| TEST-021    | CAMP-07  | Positif        | Conservation des marques     | CRIT-021 |
| TEST-022    | CAMP-09  | Négatif        | Douze documents invalides    | CRIT-022 |
| TEST-023    | CAMP-09  | Négatif        | Protection du document actif | CRIT-023 |
| TEST-024    | CAMP-09  | Négatif        | Transaction invalide         | CRIT-024 |
| TEST-025    | CAMP-10  | Performance    | Chargement                   | CRIT-025 |
| TEST-026    | CAMP-10  | Performance    | Saisie                       | CRIT-026 |
| TEST-027    | CAMP-10  | Performance    | Changement de document       | CRIT-027 |
| TEST-028    | CAMP-10  | Performance    | Sauvegarde                   | CRIT-028 |
| TEST-029    | CAMP-10  | Exploratoire   | Sérialisation                | CRIT-029 |
| TEST-030    | CAMP-10  | Exploratoire   | Désérialisation              | CRIT-030 |
| TEST-031    | CAMP-10  | Exploratoire   | Mémoire                      | CRIT-031 |
| TEST-032    | CAMP-10  | Exploratoire   | Processeur                   | CRIT-032 |
| TEST-033    | CAMP-10  | Exploratoire   | Stress 50 000 mots           | CRIT-033 |
| TEST-034    | CAMP-10  | Exploratoire   | Latence undo/redo            | CRIT-034 |
| TEST-035    | CAMP-01  | Limite         | Document vide                | CRIT-035 |
| TEST-036    | CAMP-01  | Limite         | Suppression intégrale        | CRIT-036 |
| TEST-037    | CAMP-11  | Robustesse     | Modifications successives    | CRIT-037 |
| TEST-038    | CAMP-08  | Robustesse     | Sauvegardes successives      | CRIT-038 |
| TEST-039    | CAMP-11  | Robustesse     | Interruption de sauvegarde   | CRIT-039 |
| TEST-040    | CAMP-11  | Négatif        | Erreur d'écriture            | CRIT-040 |
| TEST-041    | CAMP-08  | Robustesse     | Fermeture et rechargement    | CRIT-041 |
| TEST-042    | CAMP-11  | Négatif        | Collage non pris en charge   | CRIT-042 |
| TEST-043    | CAMP-11  | Sécurité       | Transmission externe         | CRIT-043 |
| TEST-044    | CAMP-11  | Sécurité       | Origine des données          | CRIT-044 |
| TEST-045    | CAMP-11  | Sécurité       | Scripts collés               | CRIT-045 |
| TEST-046    | CAMP-11  | Sécurité       | Ressources externes          | CRIT-046 |
| TEST-047    | CAMP-11  | Sécurité       | Validation des entrées       | CRIT-047 |
| TEST-048    | CAMP-11  | Sécurité       | Exclusions Git               | CRIT-048 |
| TEST-049    | CAMP-11  | Sécurité       | Absence de secrets           | CRIT-049 |
| TEST-050    | CAMP-12  | Qualité        | TypeScript                   | CRIT-050 |
| TEST-051    | CAMP-12  | Qualité        | ESLint                       | CRIT-051 |
| TEST-052    | CAMP-12  | Qualité        | Prettier                     | CRIT-052 |
| TEST-053    | CAMP-12  | Qualité        | Tests automatisés            | CRIT-053 |
| TEST-054    | CAMP-12  | Qualité        | Compilation                  | CRIT-054 |
| TEST-055    | CAMP-12  | Qualité        | Reproductibilité             | CRIT-055 |
| TEST-056    | CAMP-12  | Compatibilité  | Electron                     | CRIT-056 |
| TEST-057    | CAMP-12  | Documentation  | Preuves                      | CRIT-057 |
| TEST-058    | CAMP-01  | Complémentaire | Compteur de mots             | CRIT-058 |
| TEST-059    | CAMP-01  | Complémentaire | Compteur de caractères       | CRIT-059 |

Chaque identifiant désigne un scénario principal.

Les variantes et répétitions doivent disposer
d'identifiants secondaires uniques.

Les cas détaillés seront associés aux fichiers
de tests effectivement développés.

## 23. Essais positifs

Les essais positifs utilisent les corpus valides.

Pour chaque essai :

1. Identifier le corpus.
2. Vérifier son empreinte.
3. Charger un état initial indépendant.
4. Exécuter l'opération définie.
5. Capturer l'état obtenu.
6. Comparer avec le résultat attendu.
7. Vérifier les identifiants.
8. Vérifier la validité documentaire.
9. Enregistrer le résultat et la preuve.

TEST-001 à TEST-009 vérifient les opérations
éditoriales et les mises en forme.

TEST-010 vérifie l'historique complet :

1. Charger CORPUS-010.
2. Conserver l'état initial A.
3. Exécuter 100 modifications distinctes.
4. Vérifier chaque état intermédiaire.
5. Comparer l'état B à la référence indépendante.
6. Exécuter 100 annulations.
7. Vérifier chaque état intermédiaire.
8. Comparer intégralement avec A.
9. Exécuter 100 rétablissements.
10. Vérifier chaque état intermédiaire.
11. Comparer intégralement avec B.

L'historique doit être configuré pour conserver
les 100 modifications distinctes.

Le regroupement automatique des transactions
doit être maîtrisé.

Les preuves comprennent les nombres d'opérations,
les empreintes et les divergences éventuelles.

TEST-011 vérifie les caractères Unicode
sans normalisation silencieuse.

TEST-012 utilise une véritable composition IME
sous Windows.

Il vérifie notamment :

- Le début de composition.
- La modification de la composition.
- La validation.
- L'annulation.
- La poursuite de la saisie.
- La sauvegarde après composition.

Une simulation JavaScript ne remplace pas
l'essai manuel avec un véritable IME.

TEST-013 vérifie les raccourcis définis
avant les essais.

TEST-014 et TEST-015 vérifient les identifiants
lors des opérations définies en section 19.

TEST-016 à TEST-021 vérifient la sérialisation,
la sauvegarde, le rechargement et la conservation.

Les essais de structure comprennent également
la vérification du modèle de révisions D03.

Les révisions antérieures doivent rester immuables.

Les blocs inchangés doivent conserver
leurs références de version.

## 24. Essais négatifs

TEST-022 utilise les douze variantes invalides
du CORPUS-009.

Pour chaque variante :

1. Charger un document valide.
2. Conserver son état et son empreinte.
3. Présenter le document invalide.
4. Vérifier le diagnostic.
5. Vérifier le rejet.
6. Comparer le document actif à l'état initial.
7. Vérifier l'absence de sauvegarde invalide.

Le rejet doit intervenir sans écrasement
du document précédemment chargé.

TEST-023 vérifie spécifiquement
la conservation du document actif.

TEST-024 présente une transaction invalide.

Le résultat attendu est un rejet contrôlé
sans état partiellement modifié.

Les essais de révisions vérifient également
le rejet des manifestes incohérents,
des références absentes et des versions altérées.

TEST-040 simule une erreur d'écriture.

TEST-042 présente un contenu collé
non pris en charge.

Les transformations autorisées et les pertes
éventuelles doivent être signalées et documentées.

Le comportement d'import DOCX avec blocs opaques
reste à vérifier dans le POC-01A.

TEST-045 à TEST-047 vérifient les entrées
susceptibles de compromettre la sécurité.

## 25. Essais aux limites

| Corpus     | Situation                       | Résultat attendu               |
| ---------- | ------------------------------- | ------------------------------ |
| CORPUS-001 | Document vide                   | Document valide                |
| CORPUS-002 | Suppression intégrale           | Éditeur réutilisable           |
| CORPUS-005 | Caractères complexes            | Aucune altération              |
| CORPUS-006 | Chapitre standard               | Édition normale                |
| CORPUS-007 | 20 000 mots                     | Édition et seuils obligatoires |
| CORPUS-008 | 50 000 mots                     | Comportement documenté         |
| CORPUS-010 | Historique de 100 modifications | Aucun état perdu               |

Les essais incluent les paragraphes longs,
les sélections traversant plusieurs blocs
et les combinaisons de mises en forme.

Le corpus de stress reste complémentaire.

Un échec de performance sur ce corpus
ne bloque pas à lui seul la réception.

Une corruption ou violation de confidentialité
observée reste une anomalie à traiter.

## 26. Essais de performance

| Mesure                       | Unité             | Seuil                          | Répétitions     |
| ---------------------------- | ----------------- | ------------------------------ | --------------- |
| Chargement                   | ms                | Strictement inférieur à 1 000  | 10 par scénario |
| Réactivité de saisie         | ms                | Strictement inférieure à 50    | 10 par scénario |
| Changement de document       | ms                | Strictement inférieur à 500    | 10 par scénario |
| Sauvegarde                   | ms                | Strictement inférieure à 1 000 | 10 par scénario |
| Sérialisation                | ms                | Exploratoire                   | 10              |
| Désérialisation              | ms                | Exploratoire                   | 10              |
| Mémoire vive                 | MiB               | Exploratoire                   | 10              |
| Processeur                   | Pourcentage       | Exploratoire                   | 10              |
| Stress 50 000 mots           | Mesures multiples | Exploratoire                   | 10              |
| Annulation et rétablissement | ms                | Exploratoire                   | 10              |

Les quatre mesures obligatoires utilisent
CORPUS-007 ou des documents de volume équivalent.

Le chargement est mesuré depuis la demande
de chargement jusqu'à un éditeur utilisable.

La saisie est mesurée depuis l'entrée utilisateur
jusqu'au rendu visuel correspondant.

Un chronométrage de fonction JavaScript
ne suffit pas à démontrer la latence visuelle.

La méthode d'instrumentation doit préciser
sa résolution et ses limites.

Le changement de document utilise deux documents
déjà disponibles en mémoire.

La sauvegarde est mesurée depuis la demande
jusqu'à la confirmation de persistance.

Cette confirmation ne doit pas être émise
avant la réussite de l'écriture prévue.

La portée exacte de la durabilité expérimentale
doit être documentée.

Les mesures sont effectuées sur une compilation
de production du prototype.

Les conditions à froid et à chaud sont séparées
lorsqu'elles sont pertinentes.

Chaque série comporte dix mesures valides.

Les exclusions de mesures doivent être justifiées
et les valeurs initiales conservées.

Les statistiques comprennent :

- Minimum.
- Maximum.
- Moyenne.
- Médiane.

Pour les critères obligatoires, la médiane
et le maximum doivent respecter le seuil.

Les valeurs ne doivent pas être arrondies
avant la comparaison avec le seuil.

Les performances de Chromium et Electron
doivent être identifiées séparément.

Les mesures de démarrage complet et de recherche FTS
ne sont pas des critères du présent prototype.

## 27. Essais de robustesse

TEST-037 vérifie les modifications successives.

TEST-038 vérifie plusieurs sauvegardes
et la conservation du dernier état confirmé.

TEST-039 simule une interruption
pendant une opération de sauvegarde.

Les points d'interruption comprennent :

- Avant écriture.
- Pendant écriture.
- Après écriture temporaire.
- Avant publication du nouvel état.

La dernière sauvegarde valide doit rester
récupérable.

TEST-040 simule une erreur d'écriture
ou une capacité de stockage insuffisante.

La simulation ne doit pas remplir
le disque réel de l'utilisateur.

Le prototype doit afficher un état d'erreur
et conserver les données précédemment enregistrées.

TEST-041 vérifie la fermeture et le rechargement.

Une fermeture brutale après confirmation
doit permettre de retrouver l'état confirmé.

TEST-042 vérifie le collage de contenus
non pris en charge.

Les fichiers temporaires sont isolés
dans le stockage expérimental.

Ces essais ne remplacent pas les garanties
transactionnelles et les sauvegardes de production.

## 28. Essais de sécurité

Les essais contrôlent :

- La validation des entrées.
- L'isolation des fichiers.
- Les contenus collés.
- Les ressources externes.
- Les URL interdites.
- Les scripts exécutables.
- Les chemins locaux libres.
- Les fichiers temporaires.
- Les exclusions Git.
- Les journaux techniques.
- Les communications réseau.

TEST-043 vérifie l'absence de transmission
de contenu expérimental.

Les essais utilisent un environnement isolé
des communications externes.

Les communications locales nécessaires
au prototype doivent être identifiées.

Les tentatives de communication externe
sont observées et bloquées.

TEST-044 vérifie la provenance des corpus.

TEST-045 présente des contenus collés
susceptibles de déclencher du code.

Aucun script issu du document ne doit être exécuté.

TEST-046 vérifie qu'un contenu documentaire
ne déclenche aucune requête externe.

Les essais utilisent des destinations fictives
et une instrumentation locale.

TEST-047 vérifie les entrées invalides.

TEST-048 vérifie les exclusions Git
et le contenu susceptible d'être indexé.

TEST-049 vérifie l'absence de secrets identifiés
dans les fichiers destinés au dépôt.

Les contrôles Git ne constituent pas
une garantie absolue d'absence de secret.

Aucune transmission de contenu expérimental
vers un service externe n'est autorisée.

Cette interdiction concerne également
les données fictives et synthétiques.

Aucun protocole expérimental ne peut
déroger aux conventions générales.

L'installation des dépendances reste
distincte de l'exécution des prototypes.

Les corpus et preuves interdits de transmission
restent dans un stockage local.

## 29. Procédure d'exécution

La procédure définitive sera complétée
avec les scripts réellement implémentés.

Ordre prévisionnel :

1. Vérifier la version du code.
2. Vérifier l'état Git.
3. Vérifier les versions des outils.
4. Vérifier le verrouillage des dépendances.
5. Vérifier les exclusions Git.
6. Vérifier les corpus et leurs empreintes.
7. Vérifier l'isolation expérimentale.
8. Vérifier les prérequis obligatoires.
9. Exécuter les contrôles TypeScript.
10. Exécuter les contrôles ESLint.
11. Exécuter les contrôles Prettier.
12. Compiler le prototype.
13. Exécuter les tests unitaires.
14. Exécuter les tests d'intégration.
15. Exécuter les tests navigateur.
16. Exécuter les essais manuels.
17. Exécuter les essais de robustesse.
18. Exécuter les essais de sécurité.
19. Exécuter les mesures de performance.
20. Exécuter les essais Electron.
21. Consolider les résultats.
22. Identifier les anomalies.
23. Exécuter les régressions nécessaires.
24. Formaliser la décision technique.
25. Préparer la réception.

Commandes générales déjà disponibles :

- node --version
- pnpm --version
- git status --short
- git rev-parse HEAD
- sha256sum pnpm-lock.yaml
- pnpm install --frozen-lockfile
- pnpm run check

L'installation doit être réalisée avant
la phase d'exécution isolée.

Les commandes propres au prototype,
leurs arguments et leurs codes de retour
seront définis avant validation expérimentale.

Aucune commande prévisionnelle non implémentée
ne doit être présentée comme opérationnelle.

## 30. Collecte des preuves

Chaque essai conserve :

- Son identifiant.
- Ses variantes.
- Sa date et son heure.
- La version du protocole.
- La version du code.
- Le commit de référence.
- L'état du répertoire de travail.
- L'empreinte du fichier de verrouillage.
- L'identifiant du corpus.
- L'empreinte du corpus.
- Les commandes exécutées.
- Le résultat attendu.
- Le résultat obtenu.
- Le statut.
- Les observations.
- Les preuves associées.

Les preuves peuvent comprendre :

- Rapports de tests.
- Empreintes SHA256.
- Résultats de comparaison.
- Journaux techniques expurgés.
- Mesures individuelles.
- Statistiques.
- Captures expérimentales locales.
- Références aux fichiers locaux.

Les preuves contenant du contenu expérimental
ne doivent pas être transmises à un service externe.

Les rapports destinés au dépôt doivent être
expurgés des contenus interdits.

Aucune preuve ne doit contenir
de donnée personnelle ou confidentielle.

## 31. Conditions d'arrêt

Suspendre l'expérimentation en cas de :

- Perte de données non maîtrisée.
- Corruption documentaire.
- Violation de confidentialité.
- Transmission externe interdite.
- Prérequis obligatoire absent.
- Environnement non conforme.
- Critère obligatoire insuffisamment défini.
- Contrat documentaire contradictoire.
- Comportement destructif non maîtrisé.
- Anomalie critique.
- Risque pour les données personnelles.

Conserver les résultats disponibles.

Identifier la cause de l'arrêt.

Documenter les actions correctives.

La reprise nécessite la résolution du blocage
et les vérifications appropriées.

## 32. Gestion des anomalies

Les anomalies sont enregistrées dans :

docs/anomalies.md

Format des identifiants :

POC-02-ANO-NNN

Les gravités G1 à G4 et les priorités P0 à P3
respectent les conventions générales.

Chaque anomalie conserve :

- Sa description.
- Sa gravité.
- Sa priorité.
- Sa procédure de reproduction.
- Son résultat attendu.
- Son résultat observé.
- Ses preuves.
- Sa correction éventuelle.
- Ses résultats de régression.
- Son statut.

Les résultats défavorables restent conservés.

Aucune anomalie G1 ou G2 ouverte
n'est compatible avec la réception.

Les reports G3 et G4 nécessitent
les conditions définies par EXP-020.

## 33. Modification du protocole

Toute modification ultérieure doit :

- Être justifiée.
- Être datée.
- Être versionnée.
- Identifier les critères concernés.
- Conserver les résultats antérieurs.
- Identifier les essais à recommencer.
- Faire l'objet d'une approbation.

Les seuils ne doivent pas être abaissés
silencieusement après un résultat défavorable.

Les arbitrages du contrat RS-DOC
doivent être documentés.

Le passage à une solution alternative
nécessite une décision explicite.

L'approbation documentaire initiale
ne dispense pas de compléter les prérequis.

La version exécutable du protocole
doit être approuvée avant les essais de validation.

## 34. Conditions de réception

La réception du POC-02 nécessite :

- Un protocole exécutable approuvé.
- Des prérequis obligatoires satisfaits.
- Des corpus vérifiés.
- Des résultats reproductibles.
- 51 critères obligatoires satisfaits sur 51.
- 100 annulations réussies sur 100.
- 100 rétablissements réussis sur 100.
- 12 documents invalides rejetés sur 12.
- Des essais Unicode et IME réussis.
- Un chapitre de 20 000 mots manipulable.
- Les quatre seuils obligatoires respectés.
- Une compatibilité Electron démontrée.
- Aucune perte de données non maîtrisée.
- Aucune transmission externe interdite.
- Aucune anomalie G1 ou G2 ouverte.
- Des réserves éventuelles approuvées.
- Une documentation complète.
- Une décision technique favorable.
- Un commit de référence identifiable.
- Une réception explicite par l'auteur.

Un critère non évalué n'est pas satisfait.

Les critères complémentaires non exécutés
doivent être identifiés et justifiés.

La réception ne constitue pas une autorisation
d'utiliser un manuscrit réel.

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
| Contrat RS-DOC consolidé              | En attente            |
| Prérequis vérifiés                    | En attente            |
| Corpus définis                        | Approuvés             |
| Corpus générés                        | Non réalisé           |
| Critères mesurables                   | Approuvés             |
| Campagnes définies                    | Approuvées            |
| Essais principaux identifiés          | Défini                |
| Procédures exécutables finalisées     | En attente            |
| Conditions d'arrêt définies           | Défini                |
| Protocole documentaire approuvé       | Oui                   |
| Autorisation des essais de validation | Non                   |

Date d'approbation documentaire : 04/12/2026.

Responsable de l'approbation : auteur du projet.

Date d'autorisation expérimentale : en attente.

Aucun résultat expérimental n'est disponible
à la date de création du présent protocole.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
