# POC-01B — Protocole expérimental d’exportation DOCX

## 1. Identification

| Propriété                  | Valeur                    |
| -------------------------- | ------------------------- |
| Projet                     | Roman Studio              |
| Prototype                  | POC-01B                   |
| Objet                      | Exportation DOCX          |
| Version                    | 1.0                       |
| Statut                     | Brouillon en construction |
| Date de création           | 05/12/2026                |
| Date de validation         | En attente                |
| Lot                        | L02                       |
| Version cible              | V0.1                      |
| Autorisation expérimentale | Non                       |

## 2. Objet du protocole

Le présent protocole définit les conditions documentaires
et expérimentales nécessaires à l'évaluation du moteur
d'exportation DOCX de Roman Studio.

Le prototype doit démontrer la possibilité de produire
un document DOCX valide à partir d'une source RS-DOC,
sans modification du manuscrit, de ses révisions
ou de ses ressources originales.

Les objectifs principaux sont :

- Conservation intégrale du texte obligatoire.
- Conservation de l'ordre documentaire.
- Exportation des propriétés compatibles.
- Déclaration préalable des limitations.
- Validation indépendante des fichiers générés.
- Ouverture dans Microsoft Word sans réparation.
- Protection des fichiers de destination.
- Récupération contrôlée après interruption.
- Respect des règles de confidentialité expérimentale.

La réception du prototype ne constitue pas une
autorisation d'intégration automatique en production.

## 3. Problématique technique

### 3.1. Problématique générale

Roman Studio utilise un modèle documentaire interne RS-DOC.
Microsoft Word utilise un ensemble de parties XML et de
ressources regroupées dans une archive DOCX conforme à OOXML.

Ces deux modèles ne présentent pas nécessairement les mêmes
capacités structurelles, typographiques et graphiques.

Le prototype doit établir une correspondance contrôlée entre
ces modèles, sans altération du manuscrit source.

### 3.2. Difficultés techniques principales

- Correspondance entre les blocs RS-DOC et les éléments OOXML.
- Conservation exacte des caractères Unicode.
- Conservation de l'ordre logique du contenu.
- Conversion des styles et unités typographiques.
- Gestion des tableaux et ressources graphiques.
- Gestion des annotations et références.
- Détection préalable des propriétés incompatibles.
- Validation indépendante des archives générées.
- Protection des fichiers existants.
- Récupération après interruption.
- Maîtrise de la consommation des ressources.
- Compatibilité effective avec Microsoft Word.

### 3.3. Risques principaux

| Risque                              | Conséquence                                 |
| ----------------------------------- | ------------------------------------------- |
| Conversion textuelle incorrecte     | Perte ou modification du texte              |
| Ordonnancement incorrect            | Altération de la structure narrative        |
| Style incompatible                  | Dégradation graphique non déclarée          |
| Ressource absente                   | Illustration manquante                      |
| Archive invalide                    | Document inutilisable                       |
| Relation OOXML incorrecte           | Référence orpheline ou contenu inaccessible |
| Écrasement non autorisé             | Perte du fichier de destination             |
| Interruption de publication         | État de destination incohérent              |
| Transmission externe                | Violation de confidentialité                |
| Validation dépendante du générateur | Erreur non détectée                         |

### 3.4. Principe de résolution

Le prototype devra séparer la lecture de la source,
l'analyse de compatibilité, la conversion, la génération,
la validation indépendante et la publication.

Une génération réussie ne constitue pas à elle seule
une preuve de conformité documentaire.

## 4. Références documentaires

### 4.1. Références principales

| Référence | Document                                        |
| --------- | ----------------------------------------------- |
| REF-001   | Cahier des charges Roman Studio V5.0            |
| REF-002   | Plan de pilotage V0.3                           |
| REF-003   | Matrice de pilotage V0.3 revue                  |
| REF-004   | Conventions documentaires des prototypes        |
| REF-005   | Règles communes de validation EXP-001 à EXP-024 |
| REF-006   | Modèle documentaire de protocole                |
| REF-007   | Périmètre fonctionnel POC-01B reconstruit       |

### 4.2. Références internes

- docs/prototypes/conventions.md
- docs/prototypes/validation-rules.md
- docs/prototypes/templates/protocol.template.md
- prototypes/poc-02-editor/docs/protocol.md
- prototypes/poc-03a-sqlite/docs/protocol.md
- prototypes/poc-05-backup/docs/protocol.md
- prototypes/poc-01a-docx-import/docs/protocol.md
- prototypes/poc-01b-docx-export/docs/scope.md

### 4.3. Références techniques à consolider

- Spécifications ECMA-376 et ISO/IEC 29500 applicables.
- Documentation du moteur de génération DOCX retenu.
- Documentation des bibliothèques ZIP et XML.
- Documentation des outils de traitement des images.
- Documentation Node.js, Electron et SQLite applicable.
- Documentation de compatibilité Microsoft Word.

Les versions, profils normatifs et références techniques
exactes devront être identifiés avant l'expérimentation.

### 4.4. Hiérarchie documentaire

Les documents de référence approuvés et les décisions
formellement validées prévalent sur les propositions
techniques non encore approuvées.

Toute contradiction doit être documentée et résolue
avant l'exécution des essais concernés.

### 4.5. Traçabilité de la reconstruction

Le périmètre fonctionnel provient d'une reconstruction
documentaire autorisée par le porteur du projet.

Empreinte SHA-256 du fichier scope.md :

c726d27af7302f429fb61cf26958cb873cd269289c71319f50d29d2136597aec

Les formulations reconstruites ne constituent pas une
transcription littérale de l'inventaire initial.

## 5. Exigences concernées

### 5.1. Objectifs concernés

Le POC-01B contribue à la validation des exigences
relatives aux domaines suivants :

| Domaine                | Contribution du prototype                   |
| ---------------------- | ------------------------------------------- |
| Exportation DOCX       | Génération d'un document exploitable        |
| Fidélité textuelle     | Conservation intégrale du texte obligatoire |
| Structure documentaire | Conservation de l'ordre logique             |
| Styles                 | Conversion et déclaration des limitations   |
| Ressources             | Intégration contrôlée des illustrations     |
| Annotations            | Traitement selon le profil de compatibilité |
| Révisions              | Lecture d'une source déterminée et immuable |
| Intégrité              | Validation indépendante et empreintes       |
| Sécurité               | Protection des sources et destinations      |
| Confidentialité        | Absence de transmission expérimentale       |
| Robustesse             | Gestion des erreurs et interruptions        |
| Performance            | Mesures reproductibles                      |

### 5.2. Exigences fonctionnelles internes

Le périmètre comprend 218 fonctionnalités :

- 213 fonctionnalités obligatoires.
- 5 fonctionnalités complémentaires.

Les identifiants fonctionnels sont définis en section 7.

### 5.3. Objectifs de réception issus du pilotage

- Réexporter les dix documents fictifs de référence.
- Vérifier leur ouverture dans Microsoft Word sans réparation.
- Conserver intégralement le texte obligatoire.
- Conserver intégralement l'ordre documentaire attendu.
- Déclarer les limitations avant exportation.
- Préserver les sources et les ressources originales.

### 5.4. Limites de la couverture

La réussite du POC-01B ne valide pas automatiquement
l'ensemble des exigences de publication de Roman Studio.

La pagination avancée, les éditions graphiques complètes,
les comparaisons Word externes et les autres formats
d'exportation relèvent de travaux distincts.

### 5.5. Traçabilité détaillée

Consulter `traceability.md` pour les associations candidates entre les neuf exigences officielles initialement retenues, les fonctionnalités EXP-DOCX, les critères, les essais, les oracles et les preuves.

Les contributions indirectes, partielles, préparatoires et transversales ne valent pas réception intégrale. DOCX-AUD-020 reste ouvert jusqu'à vérification de l'exhaustivité et de la pertinence des associations. Aucun essai exécuté.

## 6. Hypothèses expérimentales

### 6.1. Hypothèses fonctionnelles

| Identifiant | Hypothèse à vérifier                                    |
| ----------- | ------------------------------------------------------- |
| HYP-001     | RS-DOC permet de représenter le contenu obligatoire     |
| HYP-002     | Une révision immuable peut servir de source             |
| HYP-003     | Le texte obligatoire peut être conservé intégralement   |
| HYP-004     | L'ordre documentaire peut être conservé                 |
| HYP-005     | Les styles simples peuvent être exportés                |
| HYP-006     | Les tableaux simples peuvent être exportés              |
| HYP-007     | Les images compatibles peuvent être intégrées           |
| HYP-008     | Les limitations peuvent être détectées avant génération |

### 6.2. Hypothèses techniques

| Identifiant | Hypothèse à vérifier                                            |
| ----------- | --------------------------------------------------------------- |
| HYP-009     | Le moteur DOCX peut fonctionner localement                      |
| HYP-010     | Une validation indépendante peut détecter les erreurs           |
| HYP-011     | Microsoft Word peut ouvrir les documents sans réparation        |
| HYP-012     | La publication peut protéger une destination existante          |
| HYP-013     | Une interruption peut être récupérée sans perte de source       |
| HYP-014     | Les traitements peuvent être isolés du processus graphique      |
| HYP-015     | Les performances peuvent être mesurées de manière reproductible |
| HYP-016     | L'expérimentation peut être conduite sans transmission externe  |

### 6.3. Statut des hypothèses

Toutes les hypothèses sont à vérifier.

Aucune capacité d'une bibliothèque, aucun résultat
de performance et aucune garantie de compatibilité
ne sont considérés comme démontrés à ce stade.

## 7. Périmètre inclus

### 7.1. Définition du périmètre

Le prototype couvre la génération locale de documents
DOCX à partir d'une révision déterminée du modèle RS-DOC.

Il comprend 16 domaines fonctionnels et 218 fonctionnalités,
dont 213 obligatoires et 5 complémentaires.

L'inventaire suivant est importé directement depuis
le fichier scope.md reconstruit avec autorisation.

### 7.2. Niveaux de compatibilité

| Niveau | Définition                                      |
| ------ | ----------------------------------------------- |
| N1     | Exportation fidèle obligatoire                  |
| N2     | Exportation avec adaptation déclarée            |
| N3     | Élément non exportable avec limitation déclarée |
| N4     | Élément interdit ou exclu de l'exportation      |

Le niveau de compatibilité est distinct de la classification
obligatoire ou complémentaire d'une fonctionnalité.

Une fonctionnalité obligatoire peut imposer la détection
et le signalement d'une propriété non exportable.

Aucune adaptation N2 ou limitation N3 ne peut autoriser
une perte de texte obligatoire.

Les éléments N4 ne doivent jamais être générés lorsqu'ils
correspondent à des contenus actifs interdits ou à des
données confidentielles exclues.

| Famille documentaire                    | Niveau envisagé |
| --------------------------------------- | --------------- |
| Texte obligatoire et ordre logique      | N1              |
| Paragraphes, titres et chapitres        | N1              |
| Gras, italique et styles simples        | N1              |
| Tableaux simples                        | N1              |
| Images PNG et JPEG compatibles          | N1              |
| Listes et numérotations                 | N1 ou N2        |
| En-têtes et pieds de page               | N1 ou N2        |
| Numérotation des pages                  | N1 ou N2        |
| Tableaux complexes                      | N2              |
| Autres formats graphiques               | N1, N2 ou N3    |
| Notes et commentaires                   | N1, N2 ou N3    |
| Champs et éléments graphiques complexes | N2 ou N3        |
| Données internes confidentielles        | N4              |
| Macros, scripts et objets OLE actifs    | N4              |

Les niveaux multiples représentent des classifications
à résoudre propriété par propriété avant les essais.

### 7.3. Source et révisions

| Identifiant  | Fonctionnalité                                        | Classification |
| ------------ | ----------------------------------------------------- | -------------- |
| EXP-DOCX-001 | Sélectionner le projet source.                        | Obligatoire    |
| EXP-DOCX-002 | Sélectionner le manuscrit source.                     | Obligatoire    |
| EXP-DOCX-003 | Vérifier l’existence du manuscrit sélectionné.        | Obligatoire    |
| EXP-DOCX-004 | Vérifier les autorisations de lecture.                | Obligatoire    |
| EXP-DOCX-005 | Sélectionner une révision déterminée.                 | Obligatoire    |
| EXP-DOCX-006 | Valider la conformité de la source au schéma RS-DOC.  | Obligatoire    |
| EXP-DOCX-007 | Vérifier l’intégrité du manifeste de révision.        | Obligatoire    |
| EXP-DOCX-008 | Calculer l’empreinte initiale de la source.           | Obligatoire    |
| EXP-DOCX-009 | Garantir l’immutabilité de la source sélectionnée.    | Obligatoire    |
| EXP-DOCX-010 | Détecter et maîtriser les modifications concurrentes. | Obligatoire    |

### 7.4. Configuration de l’exportation

| Identifiant  | Fonctionnalité                                        | Classification |
| ------------ | ----------------------------------------------------- | -------------- |
| EXP-DOCX-011 | Sélectionner le répertoire de destination autorisé.   | Obligatoire    |
| EXP-DOCX-012 | Définir le nom du fichier DOCX.                       | Obligatoire    |
| EXP-DOCX-013 | Valider le nom du fichier de destination.             | Obligatoire    |
| EXP-DOCX-014 | Valider le chemin de destination.                     | Obligatoire    |
| EXP-DOCX-015 | Vérifier les autorisations d’écriture.                | Obligatoire    |
| EXP-DOCX-016 | Vérifier l’espace disque disponible.                  | Obligatoire    |
| EXP-DOCX-017 | Détecter un fichier de destination préexistant.       | Obligatoire    |
| EXP-DOCX-018 | Exiger une autorisation explicite avant remplacement. | Obligatoire    |
| EXP-DOCX-019 | Appliquer le format de papier sélectionné.            | Obligatoire    |
| EXP-DOCX-020 | Appliquer les marges définies dans le profil.         | Obligatoire    |

### 7.5. Fidélité textuelle

| Identifiant  | Fonctionnalité                                          | Classification |
| ------------ | ------------------------------------------------------- | -------------- |
| EXP-DOCX-021 | Conserver intégralement le texte narratif obligatoire.  | Obligatoire    |
| EXP-DOCX-022 | Conserver l’ordre des paragraphes.                      | Obligatoire    |
| EXP-DOCX-023 | Conserver l’ordre logique des fragments textuels.       | Obligatoire    |
| EXP-DOCX-024 | Conserver les caractères accentués.                     | Obligatoire    |
| EXP-DOCX-025 | Conserver les caractères Unicode compatibles.           | Obligatoire    |
| EXP-DOCX-026 | Conserver les ligatures textuelles.                     | Obligatoire    |
| EXP-DOCX-027 | Conserver les caractères Unicode combinés.              | Obligatoire    |
| EXP-DOCX-028 | Conserver les caractères Unicode supplémentaires.       | Obligatoire    |
| EXP-DOCX-029 | Conserver les apostrophes.                              | Obligatoire    |
| EXP-DOCX-030 | Conserver les guillemets.                               | Obligatoire    |
| EXP-DOCX-031 | Conserver la ponctuation.                               | Obligatoire    |
| EXP-DOCX-032 | Conserver les espaces multiples.                        | Obligatoire    |
| EXP-DOCX-033 | Conserver les espaces significatifs initiaux et finaux. | Obligatoire    |
| EXP-DOCX-034 | Conserver les espaces insécables.                       | Obligatoire    |
| EXP-DOCX-035 | Conserver les espaces fines insécables.                 | Obligatoire    |
| EXP-DOCX-036 | Conserver les tabulations.                              | Obligatoire    |
| EXP-DOCX-037 | Conserver les sauts de ligne manuels.                   | Obligatoire    |
| EXP-DOCX-038 | Conserver les paragraphes vides.                        | Obligatoire    |
| EXP-DOCX-039 | Conserver le contenu textuel des dialogues.             | Obligatoire    |
| EXP-DOCX-040 | Conserver l’ordre logique des textes bidirectionnels.   | Obligatoire    |
| EXP-DOCX-041 | Interdire toute correction textuelle automatique.       | Obligatoire    |
| EXP-DOCX-042 | Empêcher les duplications textuelles involontaires.     | Obligatoire    |
| EXP-DOCX-043 | Empêcher les suppressions textuelles silencieuses.      | Obligatoire    |
| EXP-DOCX-044 | Comparer le texte généré avec un oracle indépendant.    | Obligatoire    |

### 7.6. Structure documentaire

| Identifiant  | Fonctionnalité                                          | Classification |
| ------------ | ------------------------------------------------------- | -------------- |
| EXP-DOCX-045 | Exporter les titres compatibles.                        | Obligatoire    |
| EXP-DOCX-046 | Conserver les niveaux hiérarchiques des titres.         | Obligatoire    |
| EXP-DOCX-047 | Exporter les chapitres.                                 | Obligatoire    |
| EXP-DOCX-048 | Conserver l’ordre des chapitres.                        | Obligatoire    |
| EXP-DOCX-049 | Exporter les scènes selon le profil retenu.             | Obligatoire    |
| EXP-DOCX-050 | Conserver l’ordre des scènes.                           | Obligatoire    |
| EXP-DOCX-051 | Exporter les séparateurs de scènes autorisés.           | Obligatoire    |
| EXP-DOCX-052 | Exporter les listes à puces compatibles.                | Obligatoire    |
| EXP-DOCX-053 | Exporter les listes numérotées compatibles.             | Obligatoire    |
| EXP-DOCX-054 | Traiter les listes imbriquées selon leur compatibilité. | Obligatoire    |
| EXP-DOCX-055 | Traiter les redémarrages de numérotation.               | Obligatoire    |
| EXP-DOCX-056 | Exporter les sauts de page compatibles.                 | Obligatoire    |
| EXP-DOCX-057 | Traiter les sauts de section selon leur compatibilité.  | Obligatoire    |
| EXP-DOCX-058 | Déclarer les limitations structurelles.                 | Obligatoire    |

### 7.7. Styles et typographie

| Identifiant  | Fonctionnalité                                           | Classification |
| ------------ | -------------------------------------------------------- | -------------- |
| EXP-DOCX-059 | Exporter les mises en forme en gras.                     | Obligatoire    |
| EXP-DOCX-060 | Exporter les mises en forme en italique.                 | Obligatoire    |
| EXP-DOCX-061 | Exporter les soulignements compatibles.                  | Obligatoire    |
| EXP-DOCX-062 | Exporter les textes barrés compatibles.                  | Obligatoire    |
| EXP-DOCX-063 | Exporter les exposants compatibles.                      | Obligatoire    |
| EXP-DOCX-064 | Exporter les indices compatibles.                        | Obligatoire    |
| EXP-DOCX-065 | Exporter les références de polices autorisées.           | Obligatoire    |
| EXP-DOCX-066 | Exporter les tailles de caractères.                      | Obligatoire    |
| EXP-DOCX-067 | Exporter les couleurs compatibles.                       | Obligatoire    |
| EXP-DOCX-068 | Exporter les surlignages compatibles.                    | Obligatoire    |
| EXP-DOCX-069 | Exporter les alignements de paragraphes.                 | Obligatoire    |
| EXP-DOCX-070 | Exporter les retraits compatibles.                       | Obligatoire    |
| EXP-DOCX-071 | Exporter les espacements compatibles.                    | Obligatoire    |
| EXP-DOCX-072 | Exporter les interlignes compatibles.                    | Obligatoire    |
| EXP-DOCX-073 | Exporter les styles de paragraphes compatibles.          | Obligatoire    |
| EXP-DOCX-074 | Exporter les styles de caractères compatibles.           | Obligatoire    |
| EXP-DOCX-075 | Résoudre les héritages et surcharges de styles.          | Obligatoire    |
| EXP-DOCX-076 | Détecter les polices indisponibles.                      | Obligatoire    |
| EXP-DOCX-077 | Déclarer les propriétés de styles incompatibles.         | Obligatoire    |
| EXP-DOCX-078 | Empêcher les substitutions significatives non déclarées. | Obligatoire    |

### 7.8. Tableaux

| Identifiant  | Fonctionnalité                                           | Classification |
| ------------ | -------------------------------------------------------- | -------------- |
| EXP-DOCX-079 | Exporter les tableaux simples compatibles.               | Obligatoire    |
| EXP-DOCX-080 | Conserver le texte obligatoire des cellules.             | Obligatoire    |
| EXP-DOCX-081 | Conserver l’ordre logique des cellules.                  | Obligatoire    |
| EXP-DOCX-082 | Conserver l’ordre des lignes.                            | Obligatoire    |
| EXP-DOCX-083 | Conserver la structure des colonnes compatibles.         | Obligatoire    |
| EXP-DOCX-084 | Traiter les cellules fusionnées.                         | Obligatoire    |
| EXP-DOCX-085 | Traiter les tableaux imbriqués.                          | Obligatoire    |
| EXP-DOCX-086 | Exporter les bordures compatibles.                       | Obligatoire    |
| EXP-DOCX-087 | Exporter les couleurs de cellules compatibles.           | Obligatoire    |
| EXP-DOCX-088 | Exporter les alignements de cellules compatibles.        | Obligatoire    |
| EXP-DOCX-089 | Déclarer les limitations des tableaux.                   | Obligatoire    |
| EXP-DOCX-090 | Empêcher toute perte silencieuse de contenu obligatoire. | Obligatoire    |

### 7.9. Images et ressources

| Identifiant  | Fonctionnalité                                                  | Classification |
| ------------ | --------------------------------------------------------------- | -------------- |
| EXP-DOCX-091 | Inventorier les ressources utilisées par le manuscrit.          | Obligatoire    |
| EXP-DOCX-092 | Vérifier la disponibilité des ressources.                       | Obligatoire    |
| EXP-DOCX-093 | Vérifier l’intégrité des ressources.                            | Obligatoire    |
| EXP-DOCX-094 | Intégrer les images PNG compatibles.                            | Obligatoire    |
| EXP-DOCX-095 | Intégrer les images JPEG compatibles.                           | Obligatoire    |
| EXP-DOCX-096 | Traiter les autres formats graphiques selon leur compatibilité. | Obligatoire    |
| EXP-DOCX-097 | Conserver les proportions attendues des images.                 | Obligatoire    |
| EXP-DOCX-098 | Appliquer les dimensions d’exportation prévues.                 | Obligatoire    |
| EXP-DOCX-099 | Conserver la position logique des illustrations.                | Obligatoire    |
| EXP-DOCX-100 | Exporter les textes alternatifs compatibles.                    | Obligatoire    |
| EXP-DOCX-101 | Exporter les légendes obligatoires.                             | Obligatoire    |
| EXP-DOCX-102 | Gérer les utilisations multiples d’une même ressource.          | Obligatoire    |
| EXP-DOCX-103 | Détecter les ressources manquantes.                             | Obligatoire    |
| EXP-DOCX-104 | Déclarer les conversions et limitations graphiques.             | Obligatoire    |
| EXP-DOCX-105 | Préserver les fichiers originaux des ressources.                | Obligatoire    |
| EXP-DOCX-106 | Interdire le téléchargement externe de ressources.              | Obligatoire    |

### 7.10. Annotations et références

| Identifiant  | Fonctionnalité                                                    | Classification |
| ------------ | ----------------------------------------------------------------- | -------------- |
| EXP-DOCX-107 | Traiter les notes de bas de page compatibles.                     | Obligatoire    |
| EXP-DOCX-108 | Conserver le texte des notes de bas de page exportables.          | Obligatoire    |
| EXP-DOCX-109 | Traiter les notes de fin compatibles.                             | Obligatoire    |
| EXP-DOCX-110 | Conserver le texte des notes de fin exportables.                  | Obligatoire    |
| EXP-DOCX-111 | Conserver les associations entre notes et appels compatibles.     | Obligatoire    |
| EXP-DOCX-112 | Traiter les commentaires compatibles.                             | Obligatoire    |
| EXP-DOCX-113 | Conserver le texte des commentaires exportables.                  | Obligatoire    |
| EXP-DOCX-114 | Exporter uniquement les auteurs de commentaires autorisés.        | Obligatoire    |
| EXP-DOCX-115 | Conserver les plages d’annotation compatibles.                    | Obligatoire    |
| EXP-DOCX-116 | Traiter les signets compatibles.                                  | Obligatoire    |
| EXP-DOCX-117 | Traiter les références internes compatibles.                      | Obligatoire    |
| EXP-DOCX-118 | Traiter les hyperliens autorisés sans les ouvrir.                 | Obligatoire    |
| EXP-DOCX-119 | Séparer les annotations du texte narratif.                        | Obligatoire    |
| EXP-DOCX-120 | Déclarer les limitations relatives aux annotations et références. | Obligatoire    |

### 7.11. Métadonnées et éléments documentaires

| Identifiant  | Fonctionnalité                                              | Classification |
| ------------ | ----------------------------------------------------------- | -------------- |
| EXP-DOCX-121 | Exporter uniquement les métadonnées autorisées.             | Obligatoire    |
| EXP-DOCX-122 | Exporter le titre autorisé de l’œuvre.                      | Obligatoire    |
| EXP-DOCX-123 | Exporter facultativement le nom autorisé de l’auteur.       | Obligatoire    |
| EXP-DOCX-124 | Exporter la langue documentaire sélectionnée.               | Obligatoire    |
| EXP-DOCX-125 | Traiter les en-têtes compatibles.                           | Obligatoire    |
| EXP-DOCX-126 | Traiter les pieds de page compatibles.                      | Obligatoire    |
| EXP-DOCX-127 | Traiter la numérotation compatible des pages.               | Obligatoire    |
| EXP-DOCX-128 | Inventorier les éléments documentaires complexes.           | Obligatoire    |
| EXP-DOCX-129 | Déclarer les champs documentaires incompatibles.            | Obligatoire    |
| EXP-DOCX-130 | Déclarer les éléments graphiques incompatibles.             | Obligatoire    |
| EXP-DOCX-131 | Exclure les données internes non destinées à l’exportation. | Obligatoire    |
| EXP-DOCX-132 | Exclure les métadonnées confidentielles non autorisées.     | Obligatoire    |

### 7.12. Génération et validation OOXML

| Identifiant  | Fonctionnalité                                             | Classification |
| ------------ | ---------------------------------------------------------- | -------------- |
| EXP-DOCX-133 | Générer une archive DOCX conforme au profil retenu.        | Obligatoire    |
| EXP-DOCX-134 | Générer les déclarations de types de contenus.             | Obligatoire    |
| EXP-DOCX-135 | Générer les relations principales du document.             | Obligatoire    |
| EXP-DOCX-136 | Générer la partie XML principale.                          | Obligatoire    |
| EXP-DOCX-137 | Générer les définitions de styles nécessaires.             | Obligatoire    |
| EXP-DOCX-138 | Générer les définitions de numérotation nécessaires.       | Obligatoire    |
| EXP-DOCX-139 | Générer les propriétés documentaires autorisées.           | Obligatoire    |
| EXP-DOCX-140 | Intégrer les ressources binaires compatibles.              | Obligatoire    |
| EXP-DOCX-141 | Vérifier indépendamment la syntaxe des parties XML.        | Obligatoire    |
| EXP-DOCX-142 | Vérifier les relations internes OOXML.                     | Obligatoire    |
| EXP-DOCX-143 | Détecter les références orphelines.                        | Obligatoire    |
| EXP-DOCX-144 | Vérifier indépendamment l’intégrité ZIP et les CRC.        | Obligatoire    |
| EXP-DOCX-145 | Comparer indépendamment le texte obligatoire généré.       | Obligatoire    |
| EXP-DOCX-146 | Comparer indépendamment l’ordre documentaire généré.       | Obligatoire    |
| EXP-DOCX-147 | Vérifier l’ouverture des documents de référence dans Word. | Obligatoire    |
| EXP-DOCX-148 | Exiger une ouverture dans Word sans demande de réparation. | Obligatoire    |

### 7.13. Rapport de compatibilité

| Identifiant  | Fonctionnalité                                                 | Classification |
| ------------ | -------------------------------------------------------------- | -------------- |
| EXP-DOCX-149 | Effectuer une analyse préalable de compatibilité.              | Obligatoire    |
| EXP-DOCX-150 | Identifier le manuscrit source dans le rapport.                | Obligatoire    |
| EXP-DOCX-151 | Identifier la révision source dans le rapport.                 | Obligatoire    |
| EXP-DOCX-152 | Inventorier les éléments entièrement exportables.              | Obligatoire    |
| EXP-DOCX-153 | Inventorier les éléments partiellement exportables.            | Obligatoire    |
| EXP-DOCX-154 | Inventorier les éléments non exportables.                      | Obligatoire    |
| EXP-DOCX-155 | Identifier les pertes de styles prévisibles.                   | Obligatoire    |
| EXP-DOCX-156 | Identifier les pertes structurelles prévisibles.               | Obligatoire    |
| EXP-DOCX-157 | Identifier les problèmes relatifs aux ressources.              | Obligatoire    |
| EXP-DOCX-158 | Localiser les incompatibilités détectées.                      | Obligatoire    |
| EXP-DOCX-159 | Classifier la gravité des incompatibilités.                    | Obligatoire    |
| EXP-DOCX-160 | Présenter le rapport avant la génération définitive.           | Obligatoire    |
| EXP-DOCX-161 | Bloquer toute perte de texte obligatoire.                      | Obligatoire    |
| EXP-DOCX-162 | Exiger une confirmation explicite des limitations admissibles. | Obligatoire    |

### 7.14. Publication et intégrité finale

| Identifiant  | Fonctionnalité                                                | Classification |
| ------------ | ------------------------------------------------------------- | -------------- |
| EXP-DOCX-163 | Générer le document dans un espace temporaire isolé.          | Obligatoire    |
| EXP-DOCX-164 | Valider intégralement le document avant publication.          | Obligatoire    |
| EXP-DOCX-165 | Calculer l’empreinte SHA-256 du document validé.              | Obligatoire    |
| EXP-DOCX-166 | Publier le document selon une procédure sécurisée.            | Obligatoire    |
| EXP-DOCX-167 | Protéger les fichiers de destination préexistants.            | Obligatoire    |
| EXP-DOCX-168 | Permettre une récupération contrôlée après échec.             | Obligatoire    |
| EXP-DOCX-169 | Permettre l’annulation selon l’état de l’opération.           | Obligatoire    |
| EXP-DOCX-170 | Nettoyer les fichiers temporaires selon la politique retenue. | Obligatoire    |
| EXP-DOCX-171 | Vérifier l’intégrité finale de la source sélectionnée.        | Obligatoire    |
| EXP-DOCX-172 | Interdire les modifications du manuscrit par l’exportateur.   | Obligatoire    |
| EXP-DOCX-173 | Interdire les modifications des révisions existantes.         | Obligatoire    |
| EXP-DOCX-174 | Interdire les modifications des ressources originales.        | Obligatoire    |

### 7.15. Sécurité et confidentialité

| Identifiant  | Fonctionnalité                                                | Classification |
| ------------ | ------------------------------------------------------------- | -------------- |
| EXP-DOCX-175 | Restreindre les destinations aux chemins autorisés.           | Obligatoire    |
| EXP-DOCX-176 | Bloquer les traversées de répertoires interdites.             | Obligatoire    |
| EXP-DOCX-177 | Bloquer les chemins Windows dangereux.                        | Obligatoire    |
| EXP-DOCX-178 | Bloquer les noms de fichiers réservés.                        | Obligatoire    |
| EXP-DOCX-179 | Maîtriser les liens symboliques et redirections de chemins.   | Obligatoire    |
| EXP-DOCX-180 | Échapper correctement les contenus textuels XML.              | Obligatoire    |
| EXP-DOCX-181 | Détecter les caractères interdits par XML.                    | Obligatoire    |
| EXP-DOCX-182 | Interdire la génération de macros.                            | Obligatoire    |
| EXP-DOCX-183 | Interdire la génération d’objets OLE actifs.                  | Obligatoire    |
| EXP-DOCX-184 | Interdire la génération de scripts actifs.                    | Obligatoire    |
| EXP-DOCX-185 | Interdire les relations externes non autorisées.              | Obligatoire    |
| EXP-DOCX-186 | Interdire les accès réseau pendant l’expérimentation.         | Obligatoire    |
| EXP-DOCX-187 | Interdire toute transmission externe de contenu expérimental. | Obligatoire    |
| EXP-DOCX-188 | Utiliser exclusivement des données expérimentales fictives.   | Obligatoire    |
| EXP-DOCX-189 | Exclure les corpus et oracles expérimentaux de Git.           | Obligatoire    |
| EXP-DOCX-190 | Expurger les journaux de tout contenu expérimental interdit.  | Obligatoire    |
| EXP-DOCX-191 | Protéger les fichiers temporaires et les preuves locales.     | Obligatoire    |
| EXP-DOCX-192 | Interdire les écritures hors des espaces autorisés.           | Obligatoire    |

### 7.16. Robustesse et récupération

| Identifiant  | Fonctionnalité                                                    | Classification |
| ------------ | ----------------------------------------------------------------- | -------------- |
| EXP-DOCX-193 | Traiter les manuscrits sources invalides.                         | Obligatoire    |
| EXP-DOCX-194 | Traiter les ressources corrompues.                                | Obligatoire    |
| EXP-DOCX-195 | Traiter les destinations inaccessibles.                           | Obligatoire    |
| EXP-DOCX-196 | Traiter les fichiers verrouillés par Microsoft Word.              | Obligatoire    |
| EXP-DOCX-197 | Traiter les situations d’espace disque insuffisant.               | Obligatoire    |
| EXP-DOCX-198 | Traiter les erreurs de lecture.                                   | Obligatoire    |
| EXP-DOCX-199 | Traiter les erreurs d’écriture.                                   | Obligatoire    |
| EXP-DOCX-200 | Maîtriser les interruptions pendant la génération.                | Obligatoire    |
| EXP-DOCX-201 | Maîtriser les interruptions pendant la validation.                | Obligatoire    |
| EXP-DOCX-202 | Maîtriser les interruptions pendant la publication.               | Obligatoire    |
| EXP-DOCX-203 | Maîtriser les arrêts inattendus des workers.                      | Obligatoire    |
| EXP-DOCX-204 | Permettre une récupération contrôlée des opérations interrompues. | Obligatoire    |
| EXP-DOCX-205 | Maîtriser les exportations répétées.                              | Obligatoire    |
| EXP-DOCX-206 | Maîtriser les exportations concurrentes.                          | Obligatoire    |

### 7.17. Performance obligatoire

| Identifiant  | Fonctionnalité                                         | Classification |
| ------------ | ------------------------------------------------------ | -------------- |
| EXP-DOCX-207 | Mesurer la durée de préparation et d’analyse.          | Obligatoire    |
| EXP-DOCX-208 | Mesurer la durée de conversion et de génération.       | Obligatoire    |
| EXP-DOCX-209 | Mesurer la durée de validation indépendante.           | Obligatoire    |
| EXP-DOCX-210 | Mesurer la durée de publication.                       | Obligatoire    |
| EXP-DOCX-211 | Mesurer la durée totale de l’exportation.              | Obligatoire    |
| EXP-DOCX-212 | Fournir une progression cohérente de l’opération.      | Obligatoire    |
| EXP-DOCX-213 | Permettre une annulation réactive hors phase critique. | Obligatoire    |

### 7.18. Capacités complémentaires

| Identifiant  | Fonctionnalité                                             | Classification |
| ------------ | ---------------------------------------------------------- | -------------- |
| EXP-DOCX-214 | Mesurer la consommation mémoire maximale.                  | Complémentaire |
| EXP-DOCX-215 | Mesurer la consommation de ressources processeur.          | Complémentaire |
| EXP-DOCX-216 | Mesurer le volume maximal des fichiers temporaires.        | Complémentaire |
| EXP-DOCX-217 | Mesurer la taille du document DOCX final.                  | Complémentaire |
| EXP-DOCX-218 | Évaluer l’exportation de manuscrits de très grande taille. | Complémentaire |

### 7.19. Synthèse quantitative

| Classification                  | Quantité |
| ------------------------------- | -------: |
| Domaines fonctionnels           |       16 |
| Fonctionnalités obligatoires    |      213 |
| Fonctionnalités complémentaires |        5 |
| Total                           |      218 |

### 7.20. Conditions d'application

- Aucun texte obligatoire ne peut être perdu.
- Aucune substitution significative ne peut être silencieuse.
- Aucun fichier existant ne peut être remplacé sans autorisation.
- Aucun document invalide ne peut être publié.
- Aucun contenu actif interdit ne peut être généré.
- Aucun contenu expérimental ne peut être transmis à l'extérieur.
- Aucun manuscrit réel ne peut être utilisé.
- Toute limitation admissible doit être déclarée avant exportation.
- Les sources, révisions et ressources originales restent intactes.

## 8. Périmètre exclu

### 8.1. Exclusions fonctionnelles

Le prototype ne couvre pas :

- L'importation DOCX, traitée par le POC-01A.
- L'exportation PDF, traitée par le POC-14A.
- L'exportation EPUB et les formats avancés du POC-14B.
- La pagination avancée du POC-06.
- La reproduction graphique parfaite de documents Word complexes.
- Le studio graphique complet.
- La conception des couvertures.
- Les éditions graphiques avancées.
- La comparaison de modifications Word externes.
- La fusion documentaire du POC-08.
- La synchronisation automatique avec Microsoft Word.
- L'exécution de macros, scripts ou objets actifs.
- La publication automatique auprès de services externes.

### 8.2. Exclusions expérimentales

Sont également exclus :

- Les manuscrits réels.
- Les ressources personnelles ou confidentielles.
- Les services de conversion en ligne.
- Les API externes de traitement documentaire.
- La transmission de corpus, même fictifs ou synthétiques.
- Le dépôt de corpus ou de preuves contenant du contenu dans Git.
- L'intégration directe du prototype dans la production.

### 8.3. Traitement des exclusions

Une exclusion ne doit pas masquer une perte de texte
obligatoire ou une violation d'intégrité.

Les propriétés exclues doivent être inventoriées
lorsqu'elles sont présentes dans une source analysée.

## 9. Prérequis documentaires

### 9.1. Prérequis documentaires

| Identifiant | Prérequis                                        | État       |
| ----------- | ------------------------------------------------ | ---------- |
| PRE-DOC-001 | Référentiels de pilotage identifiés              | Partiel    |
| PRE-DOC-002 | Conventions des prototypes disponibles           | Disponible |
| PRE-DOC-003 | Règles EXP-001 à EXP-024 disponibles             | Disponible |
| PRE-DOC-004 | Périmètre fonctionnel consolidé                  | À auditer  |
| PRE-DOC-005 | Décisions techniques consolidées                 | En attente |
| PRE-DOC-006 | Schéma RS-DOC applicable identifié               | En attente |
| PRE-DOC-007 | Profil OOXML applicable défini                   | En attente |
| PRE-DOC-008 | Correspondances RS-DOC vers OOXML définies       | En attente |
| PRE-DOC-009 | Niveaux de compatibilité détaillés               | En attente |
| PRE-DOC-010 | Corpus et oracles documentés                     | En attente |
| PRE-DOC-011 | Critères et procédures consolidés                | En attente |
| PRE-DOC-012 | Traçabilité des exigences établie                | En attente |
| PRE-DOC-013 | Politique de publication et récupération définie | En attente |
| PRE-DOC-014 | Politique de confidentialité vérifiée            | En attente |
| PRE-DOC-015 | Protocole documentaire approuvé                  | Non        |
| PRE-DOC-016 | Autorisation expérimentale explicite             | Non        |

### 9.2. Règle de satisfaction

Chaque prérequis devra disposer d'une preuve vérifiable.

Une approbation documentaire ne constitue pas une
preuve de satisfaction d'un prérequis technique.

Aucun essai officiel ne peut commencer tant que les
prérequis nécessaires restent non satisfaits.

## 10. Prérequis techniques

### 10.1. Prérequis techniques

| Identifiant  | Prérequis                                       |
| ------------ | ----------------------------------------------- |
| PRE-TECH-001 | Environnement Node.js compatible                |
| PRE-TECH-002 | Environnement TypeScript strict                 |
| PRE-TECH-003 | Gestionnaire pnpm conforme                      |
| PRE-TECH-004 | Dépendances exactes et verrouillées             |
| PRE-TECH-005 | Licences et vulnérabilités vérifiées            |
| PRE-TECH-006 | Moteur de génération DOCX opérationnel          |
| PRE-TECH-007 | Lecture ZIP indépendante opérationnelle         |
| PRE-TECH-008 | Validation CRC indépendante opérationnelle      |
| PRE-TECH-009 | Analyse XML indépendante opérationnelle         |
| PRE-TECH-010 | Validation sémantique OOXML opérationnelle      |
| PRE-TECH-011 | Validation du modèle RS-DOC opérationnelle      |
| PRE-TECH-012 | Lecture cohérente des révisions SQLite          |
| PRE-TECH-013 | Calcul SHA-256 opérationnel                     |
| PRE-TECH-014 | Traitement local des images opérationnel        |
| PRE-TECH-015 | Espace temporaire isolé et protégé              |
| PRE-TECH-016 | Répertoire de destination expérimental autorisé |
| PRE-TECH-017 | Journal de récupération opérationnel            |
| PRE-TECH-018 | Mécanisme d'annulation opérationnel             |
| PRE-TECH-019 | Instrumentation des performances opérationnelle |
| PRE-TECH-020 | Corpus reproductibles disponibles localement    |
| PRE-TECH-021 | Oracles indépendants disponibles localement     |
| PRE-TECH-022 | Microsoft Word disponible et identifié          |
| PRE-TECH-023 | Configuration Word hors ligne vérifiée          |
| PRE-TECH-024 | Absence de synchronisation cloud vérifiée       |
| PRE-TECH-025 | Infrastructure de tests opérationnelle          |
| PRE-TECH-026 | Vérification Electron sous Windows préparée     |

### 10.2. État initial

Les prérequis propres au POC-01B ne sont pas encore
considérés comme satisfaits.

L'environnement général du projet a été préparé
pendant le lot L01, mais sa compatibilité avec les
dépendances du prototype reste à vérifier.

### 10.3. Confidentialité technique

Les installations de dépendances et la consultation
de documentation publique doivent être séparées
des opérations expérimentales.

Aucun corpus, oracle ou contenu expérimental ne
doit être transmis à un service externe.

Si les conditions d'utilisation hors ligne de Word
ne peuvent pas être garanties, les essais concernés
doivent être suspendus.

## 11. Dépendances entre prototypes

### 11.1. Dépendances principales

| Prototype | Contribution attendue                               | État        |
| --------- | --------------------------------------------------- | ----------- |
| POC-02    | Modèle documentaire et structure éditoriale         | À démontrer |
| POC-03A   | Révisions, intégrité et lecture SQLite              | À démontrer |
| POC-05    | Principes de récupération et protection des données | À démontrer |
| POC-01A   | Sources importées pour les essais aller-retour      | À démontrer |

### 11.2. Dépendance au POC-02

Le POC-01B doit utiliser un modèle RS-DOC identifié
et compatible avec les structures documentaires
retenues pour l'éditeur.

Les identifiants stables des blocs et l'ordre logique
du contenu doivent être préservés.

### 11.3. Dépendance au POC-03A

Le prototype doit pouvoir lire une révision déterminée,
vérifier son manifeste et garantir l'absence de
modification de la source.

Les contraintes d'intégrité et d'isolation des projets
restent applicables.

### 11.4. Dépendance au POC-05

Les principes de protection des fichiers, de contrôle
d'intégrité et de récupération après interruption
doivent être cohérents avec les décisions du POC-05.

Le mécanisme d'exportation doit néanmoins disposer
de ses propres essais de publication et récupération.

### 11.5. Dépendance au POC-01A

Le POC-01A fournit les sources importées nécessaires
aux essais aller-retour DOCX vers RS-DOC vers DOCX.

Les dix documents fictifs de référence doivent être
réexportés et contrôlés.

### 11.6. Indépendance des validations

Le POC-01B doit également utiliser des sources RS-DOC
natives générées indépendamment du moteur d'importation.

Cette séparation évite qu'une erreur d'importation
et une erreur d'exportation se compensent sans être détectées.

### 11.7. Dépendances ultérieures

Les POC-06, POC-08, POC-14A et POC-14B ne sont pas
des prérequis à la génération DOCX simple.

Leurs résultats pourront conduire à des adaptations
ultérieures formellement documentées.

## 12. Environnement matériel

### 12.1. Environnement matériel de référence

| Paramètre                               | Valeur                 |
| --------------------------------------- | ---------------------- |
| Machine de référence                    | À identifier           |
| Constructeur                            | À relever              |
| Modèle                                  | À relever              |
| Processeur                              | À relever              |
| Cœurs physiques                         | À relever              |
| Processeurs logiques                    | À relever              |
| Mémoire vive                            | À relever              |
| Type de stockage                        | À relever              |
| Système de fichiers                     | À relever              |
| Espace disque disponible                | À mesurer              |
| Processeur graphique                    | À relever si pertinent |
| Profil énergétique                      | À relever              |
| Configuration de protection du stockage | À vérifier             |

### 12.2. Conditions de mesure

Les mesures devront préciser :

- La charge initiale de la machine.
- Les applications concurrentes.
- Le profil énergétique utilisé.
- L'état des caches.
- Le volume de données traité.
- Les conditions de stockage.
- Les répétitions effectuées.
- Les conditions susceptibles d'influencer les résultats.

### 12.3. Environnements complémentaires

Les essais sur d'autres configurations matérielles
pourront compléter les résultats de référence.

Ils ne doivent pas être mélangés aux mesures principales
sans identification explicite.

### 12.4. Statut

Aucune configuration matérielle de référence
n'est encore officiellement qualifiée pour le POC-01B.

Aucune mesure de performance n'a été effectuée.

## 13. Environnement logiciel

### 13.1. Environnement logiciel

| Composant              | Référence ou version | Statut                     |
| ---------------------- | -------------------- | -------------------------- |
| Système d'exploitation | Windows 10           | Version exacte à relever   |
| Terminal               | UCRT64               | Version à relever          |
| Node.js                | 22.23.5              | Référence L01 à revérifier |
| npm                    | 10.9.9               | Référence L01 à revérifier |
| pnpm                   | 11.11.0              | Référence L01 à revérifier |
| Git                    | 2.56.0.windows.1     | Référence L01 à revérifier |
| Visual Studio Code     | 1.148.0              | Référence L01 à revérifier |
| TypeScript             | 6.0.3                | Référence L01 à revérifier |
| Vitest                 | 5.1.2                | Référence L01 à revérifier |
| Electron               | À déterminer         | Non qualifié               |
| SQLite                 | À déterminer         | Non qualifié               |
| Microsoft Word         | À déterminer         | Non qualifié               |
| Moteur DOCX            | À déterminer         | Non qualifié               |
| Lecteur ZIP            | À déterminer         | Non qualifié               |
| Analyseur XML          | À déterminer         | Non qualifié               |
| Traitement graphique   | À déterminer         | Non qualifié               |

### 13.2. Configuration de Microsoft Word

Les informations suivantes devront être relevées :

- Édition de Microsoft Word.
- Version et numéro de compilation.
- Architecture 32 ou 64 bits.
- Canal de mise à jour.
- Mode de compatibilité documentaire.
- Configuration de sécurité.
- État des fonctions de synchronisation.
- Configuration des emplacements locaux.
- Conditions effectives d'utilisation hors ligne.

### 13.3. Reproductibilité logicielle

Les versions exactes des dépendances devront être
enregistrées dans le manifeste du prototype et dans
le fichier de verrouillage du projet.

Les résultats devront identifier le commit utilisé,
l'état du dépôt et l'empreinte du fichier de verrouillage.

### 13.4. Isolation expérimentale

Les traitements documentaires doivent être réalisés
localement dans des emplacements autorisés.

Les services de conversion distants, les API externes
et les mécanismes de synchronisation des corpus
sont interdits.

### 13.5. Statut

Les versions issues du lot L01 sont des références
historiques à vérifier avant les essais.

Aucune dépendance spécifique au POC-01B n'a été
installée ou qualifiée pendant cette étape.

## 14. Technologies évaluées

### 14.1. Principes de sélection

Les technologies sont sélectionnées pour leur capacité
potentielle à répondre aux objectifs du POC-01B.

Leur qualification effective dépendra des résultats
expérimentaux, des licences, des vulnérabilités,
de leur maintenabilité et de leur compatibilité.

Aucune dépendance spécifique au prototype n'est installée
dans le cadre de cette consolidation documentaire.

### 14.2. Inventaire des technologies

| Technologie     | Responsabilité                     | Statut            |
| --------------- | ---------------------------------- | ----------------- |
| TypeScript      | Développement strict du prototype  | Référence L01     |
| Node.js         | Exécution locale                   | Référence L01     |
| docx            | Génération DOCX principale         | Candidate         |
| OOXML           | Représentation documentaire cible  | Profil à préciser |
| Zod             | Validation des données             | Candidate         |
| better-sqlite3  | Lecture cohérente des révisions    | Candidate         |
| yauzl           | Lecture indépendante ZIP           | Candidate         |
| saxes           | Analyse indépendante XML           | Candidate         |
| Sharp           | Conversion graphique               | Candidate         |
| Node.js Crypto  | Empreintes SHA-256                 | À qualifier       |
| Node.js FS      | Gestion des fichiers               | À qualifier       |
| Node.js Streams | Traitements progressifs            | À qualifier       |
| Worker Threads  | Déport des traitements lourds      | À qualifier       |
| Vitest          | Infrastructure de tests            | Référence L01     |
| Electron        | Compatibilité applicative          | À qualifier       |
| Microsoft Word  | Validation de compatibilité réelle | À identifier      |

Les versions exactes, licences et conditions de
redistribution devront être vérifiées avant qualification.

### 14.3. Décisions techniques

Les quarante décisions suivantes reprennent les orientations
techniques approuvées pendant la préparation du POC-01B.

Leurs formulations ont été consolidées ou reconstruites
avec l'autorisation du porteur du projet.

Elles ne constituent pas des résultats expérimentaux.

| Identifiant | Décision technique                                                          | Statut expérimental |
| ----------- | --------------------------------------------------------------------------- | ------------------- |
| TECH-001    | Exécuter exclusivement les traitements documentaires en local.              | À qualifier         |
| TECH-002    | Utiliser le modèle RS-DOC comme référence documentaire.                     | À qualifier         |
| TECH-003    | Utiliser une révision source déterminée et immuable.                        | À qualifier         |
| TECH-004    | Évaluer docx comme moteur principal de génération DOCX.                     | À qualifier         |
| TECH-005    | Compléter la génération par des traitements OOXML ciblés si nécessaire.     | À qualifier         |
| TECH-006    | Isoler le moteur DOCX derrière un adaptateur indépendant.                   | À qualifier         |
| TECH-007    | Utiliser un modèle intermédiaire de conversion.                             | À qualifier         |
| TECH-008    | Valider les structures et configurations avec Zod.                          | À qualifier         |
| TECH-009    | Lire les révisions SQLite de manière cohérente.                             | À qualifier         |
| TECH-010    | Utiliser SHA-256 pour les contrôles d’intégrité.                            | À qualifier         |
| TECH-011    | Utiliser des oracles indépendants du moteur de génération.                  | À qualifier         |
| TECH-012    | Exiger une conservation exacte du texte obligatoire.                        | À qualifier         |
| TECH-013    | Préserver l’ordre logique des éléments documentaires.                       | À qualifier         |
| TECH-014    | Séparer la conversion des styles de la génération documentaire.             | À qualifier         |
| TECH-015    | Utiliser des conversions explicites des unités typographiques.              | À qualifier         |
| TECH-016    | Séparer les thèmes de l’interface des styles exportés.                      | À qualifier         |
| TECH-017    | Intégrer directement les images compatibles lorsque possible.               | À qualifier         |
| TECH-018    | Évaluer Sharp pour les conversions graphiques nécessaires.                  | À qualifier         |
| TECH-019    | Préserver les ressources graphiques originales.                             | À qualifier         |
| TECH-020    | Traiter les annotations séparément du texte narratif.                       | À qualifier         |
| TECH-021    | Appliquer les quatre niveaux de compatibilité N1 à N4.                      | À qualifier         |
| TECH-022    | Produire un rapport de compatibilité JSON versionné.                        | À qualifier         |
| TECH-023    | Analyser la compatibilité avant la génération définitive.                   | À qualifier         |
| TECH-024    | Exiger une confirmation explicite des limitations admissibles.              | À qualifier         |
| TECH-025    | Bloquer toute exportation entraînant une perte de texte obligatoire.        | À qualifier         |
| TECH-026    | Utiliser yauzl pour la lecture indépendante des archives ZIP.               | À qualifier         |
| TECH-027    | Utiliser saxes pour l’analyse indépendante des parties XML.                 | À qualifier         |
| TECH-028    | Vérifier la cohérence sémantique des relations OOXML.                       | À qualifier         |
| TECH-029    | Vérifier la compatibilité réelle avec Microsoft Word.                       | À qualifier         |
| TECH-030    | Générer les documents dans un espace temporaire isolé.                      | À qualifier         |
| TECH-031    | Autoriser la publication uniquement après validation complète.              | À qualifier         |
| TECH-032    | Protéger les fichiers de destination préexistants.                          | À qualifier         |
| TECH-033    | Utiliser un journal persistant de récupération.                             | À qualifier         |
| TECH-034    | Définir explicitement les états du cycle d’exportation.                     | À qualifier         |
| TECH-035    | Déporter les traitements lourds dans des Worker Threads.                    | À qualifier         |
| TECH-036    | Privilégier les traitements progressifs lorsque possible.                   | À qualifier         |
| TECH-037    | Restreindre les chemins et les ressources accessibles.                      | À qualifier         |
| TECH-038    | Interdire les contenus actifs et les transmissions expérimentales externes. | À qualifier         |
| TECH-039    | Utiliser Vitest pour les essais automatisés.                                | À qualifier         |
| TECH-040    | Vérifier la compatibilité du prototype avec Electron sous Windows.          | À qualifier         |

### 14.4. Architecture du moteur

Le moteur doit distinguer les responsabilités suivantes :

1. Sélection et lecture de la révision source.
2. Vérification du manifeste et des ressources.
3. Analyse préalable de compatibilité.
4. Production du rapport de limitations.
5. Confirmation explicite lorsque nécessaire.
6. Construction du modèle intermédiaire.
7. Conversion des propriétés documentaires.
8. Génération du document DOCX temporaire.
9. Validation indépendante du document.
10. Contrôle final de la source et de la destination.
11. Publication sécurisée.
12. Finalisation du journal de récupération.

Le moteur de génération ne doit disposer d'aucune
fonction de modification du manuscrit source.

### 14.5. Organisation technique envisagée

| Répertoire        | Responsabilité                        |
| ----------------- | ------------------------------------- |
| src/source        | Lecture et validation des sources     |
| src/compatibility | Analyse de compatibilité              |
| src/conversion    | Modèle intermédiaire et conversions   |
| src/generation    | Adaptateur de génération DOCX         |
| src/resources     | Traitement des ressources             |
| src/validation    | Validation indépendante               |
| src/integrity     | Contrôles d'intégrité                 |
| src/report        | Rapports de compatibilité             |
| src/publication   | Publication et récupération           |
| src/security      | Restrictions et contrôles de sécurité |
| src/export        | Orchestration des opérations          |
| src/workers       | Traitements déportés                  |
| tests             | Essais automatisés                    |
| fixtures          | Corpus locaux non transmis            |
| docs              | Documentation du prototype            |

Cette organisation reste prévisionnelle.
Aucun répertoire supplémentaire ni fichier source
n'est créé pendant cette étape documentaire.

### 14.6. Modèle intermédiaire de conversion

Le modèle intermédiaire doit permettre de représenter :

- Le contenu textuel obligatoire.
- L'ordre logique des blocs.
- Les propriétés structurelles.
- Les propriétés typographiques.
- Les références de ressources.
- Les annotations autorisées.
- Les métadonnées autorisées.
- Les limitations identifiées.
- Les références nécessaires à la traçabilité locale.

Le modèle intermédiaire ne doit pas devenir une
nouvelle source de vérité concurrente de RS-DOC.

Il doit être dérivé de la révision sélectionnée.

### 14.7. Correspondances documentaires envisagées

| Élément source   | Représentation candidate          |
| ---------------- | --------------------------------- |
| Manuscrit        | Document DOCX                     |
| Paragraphe       | Paragraph                         |
| Fragment textuel | TextRun                           |
| Titre            | Paragraph avec style hiérarchique |
| Chapitre         | Ensemble ordonné de blocs         |
| Scène            | Ensemble ordonné de blocs         |
| Tableau          | Table                             |
| Ligne de tableau | TableRow                          |
| Cellule          | TableCell                         |
| Illustration     | ImageRun                          |
| En-tête          | Header                            |
| Pied de page     | Footer                            |

Les correspondances sont conceptuelles.

Le schéma RS-DOC applicable et les capacités exactes
de la version de docx retenue devront être vérifiés.

Les séparateurs de scènes et les sauts de page ne
doivent pas être ajoutés arbitrairement.

### 14.8. Conversion des unités

| Unité source         | Conversion de référence |
| -------------------- | ----------------------- |
| 1 pouce              | 1440 twips              |
| 1 point              | 20 twips                |
| 1 point              | 2 demi-points           |
| 1 centimètre         | 566,929133858 twips     |
| 1 millimètre         | 56,692913386 twips      |
| 1 pixel CSS à 96 DPI | 15 twips                |
| 1 pouce              | 914400 EMU              |
| 1 centimètre         | 360000 EMU              |
| 1 millimètre         | 36000 EMU               |
| 1 pixel CSS à 96 DPI | 9525 EMU                |

Les conversions doivent utiliser une politique
d'arrondi explicite et reproductible.

Les arrondis doivent intervenir au niveau de la
propriété cible et non après chaque opération intermédiaire.

Les dimensions d'images et les propriétés typographiques
doivent être validées selon les contraintes OOXML applicables.

### 14.9. Fidélité textuelle

Les comparaisons doivent préserver :

- Les caractères Unicode.
- Les caractères combinés.
- Les espaces significatifs.
- Les tabulations.
- Les sauts de ligne.
- Les paragraphes vides.
- L'ordre logique des fragments.

Aucune normalisation Unicode implicite, correction
orthographique ou substitution typographique automatique
ne doit être appliquée au texte obligatoire.

Les comparaisons doivent distinguer le texte narratif,
les cellules, les notes et les commentaires.

Les oracles doivent être indépendants du générateur.

### 14.10. Traitement des styles

La conversion des styles doit être séparée
du moteur de génération.

Elle doit identifier :

- Les propriétés directement compatibles.
- Les propriétés nécessitant une adaptation.
- Les propriétés non exportables.
- Les propriétés interdites.
- Les héritages et surcharges.
- Les polices indisponibles.

Le thème Royal Midnight de l'interface ne doit pas
être appliqué automatiquement au document exporté.

Les styles de l'application et ceux du livre
constituent deux responsabilités distinctes.

### 14.11. Traitement des images

| Format         | Stratégie candidate                              |
| -------------- | ------------------------------------------------ |
| PNG            | Intégration directe si compatible                |
| JPEG           | Intégration directe si compatible                |
| WebP           | Conversion locale si nécessaire                  |
| GIF statique   | Intégration ou conversion à qualifier            |
| GIF animé      | Adaptation déclarée vers une image statique      |
| SVG            | Validation restrictive et conversion à qualifier |
| TIFF           | Conversion à qualifier                           |
| BMP            | Prise en charge ou conversion à qualifier        |
| Format inconnu | Rejet ou limitation déclarée                     |

La disponibilité des décodeurs nécessaires doit
être démontrée et non présumée.

Une image compatible ne doit pas être recompressée
sans nécessité identifiée.

Toute conversion doit préserver les originaux.

Les images animées doivent faire l'objet d'une
politique explicite de sélection de l'image statique.

Les ressources SVG doivent être contrôlées pour
empêcher les scripts, références externes et autres
comportements non autorisés.

### 14.12. Rapport de compatibilité

Le rapport JSON doit être versionné et validé.

Il doit contenir au minimum :

- La version du schéma du rapport.
- L'identifiant du manuscrit.
- L'identifiant de la révision.
- L'empreinte de la source.
- Les propriétés exportables.
- Les propriétés partiellement exportables.
- Les propriétés non exportables.
- Les propriétés interdites.
- Les anomalies et limitations.
- La localisation des éléments concernés.
- La gravité et les actions proposées.
- L'état de confirmation.
- L'état de validation.
- L'autorisation ou l'interdiction de publication.

Avant les contrôles effectifs, les résultats
d'intégrité doivent rester non renseignés.

L'autorisation de publication doit être négative
par défaut.

Une confirmation doit être liée à la source,
à la configuration et au rapport concernés.

Une modification significative doit invalider
la confirmation précédente.

### 14.13. Validation indépendante

La validation doit être indépendante de la
bibliothèque principale de génération.

Elle doit couvrir :

- L'intégrité de l'archive ZIP.
- La vérification explicite des CRC.
- Les déclarations de types de contenus.
- La syntaxe des parties XML.
- La présence des parties obligatoires.
- La résolution des relations internes.
- Les références orphelines.
- Les relations externes interdites.
- Les contenus actifs interdits.
- La fidélité textuelle.
- L'ordre documentaire.
- Les propriétés compatibles attendues.

La lecture réussie par yauzl ne suffit pas
à démontrer la validité de tous les CRC.

Une analyse XML réussie ne constitue pas
une validation complète du profil OOXML.

La vérification de compatibilité dans Word
complète les validations automatisées.

### 14.14. Publication et récupération

La génération doit produire un fichier temporaire
dans un espace local autorisé et protégé.

Lorsque la stratégie de publication le nécessite,
le fichier temporaire doit se trouver sur le même
volume que la destination finale.

L'extension temporaire envisagée est .partial.

La publication doit vérifier de nouveau :

- L'identité de la révision source.
- L'intégrité du document généré.
- La validité de la confirmation.
- Les autorisations de destination.
- L'état du fichier préexistant.
- Les risques de modification concurrente.

Les garanties de remplacement, d'atomicité et
de durabilité sous Windows doivent être testées.

Une opération de renommage ne constitue pas
à elle seule une preuve de publication durable.

Le journal de récupération doit permettre
d'identifier les opérations interrompues et
les actions de récupération autorisées.

### 14.15. Cycle de vie de l'exportation

| État                  | Responsabilité                        |
| --------------------- | ------------------------------------- |
| PREPARING             | Préparation et sélection de la source |
| ANALYZING             | Analyse de compatibilité              |
| AWAITING_CONFIRMATION | Attente de confirmation               |
| CONVERTING            | Conversion documentaire               |
| GENERATING            | Génération temporaire                 |
| VALIDATING            | Validation indépendante               |
| PUBLISHING            | Publication contrôlée                 |
| COMPLETED             | Exportation terminée                  |
| CANCELLED             | Exportation annulée                   |
| FAILED                | Exportation échouée                   |
| RECOVERY              | Récupération nécessaire               |

Les transitions autorisées devront être définies
dans une machine à états vérifiable.

L'annulation ne doit pas interrompre brutalement
une opération critique de publication.

Une demande d'annulation pendant une phase critique
doit conduire à un état final cohérent et explicite.

### 14.16. Isolation des traitements

Les traitements lourds pourront être déportés
dans des Worker Threads.

Les workers devront disposer :

- D'entrées validées.
- D'un mécanisme de progression.
- D'un mécanisme d'annulation.
- D'une gestion explicite des erreurs.
- D'une procédure de nettoyage.
- D'une gestion des arrêts inattendus.

Un Worker Thread ne constitue pas une frontière
de sécurité suffisante.

Les restrictions d'accès doivent être assurées
par les contrôles appropriés de l'architecture.

### 14.17. Compatibilité Microsoft Word

Les dix documents fictifs de référence devront
être ouverts dans Microsoft Word.

La version exacte de Word devra être enregistrée.

Les essais doivent vérifier l'absence de demande
de réparation et la lisibilité du document.

L'ouverture doit être réalisée dans des conditions
empêchant toute transmission expérimentale externe.

Les mécanismes cloud, de synchronisation et
d'enregistrement automatique distant sont interdits.

Si l'isolation nécessaire ne peut être garantie,
les essais concernés doivent être suspendus.

### 14.18. Incertitudes techniques

| Identifiant | Incertitude à résoudre                               |
| ----------- | ---------------------------------------------------- |
| INC-001     | Compatibilité de docx avec Node.js et Electron       |
| INC-002     | Versions, licences et vulnérabilités des dépendances |
| INC-003     | Prise en charge des notes de bas de page             |
| INC-004     | Prise en charge des notes de fin                     |
| INC-005     | Prise en charge des commentaires                     |
| INC-006     | Prise en charge des tableaux complexes               |
| INC-007     | Prise en charge des listes imbriquées                |
| INC-008     | Traitement sécurisé des images SVG                   |
| INC-009     | Consommation mémoire du moteur DOCX                  |
| INC-010     | Possibilités de génération progressive               |
| INC-011     | Garanties de publication sous Windows                |
| INC-012     | Compatibilité avec les versions de Word ciblées      |
| INC-013     | Correspondances exactes avec RS-DOC                  |
| INC-014     | Profil OOXML et validation sémantique                |
| INC-015     | Isolation effective de Microsoft Word                |

Aucune incertitude affectant un critère obligatoire
ne peut être ignorée lors de la réception.

### 14.19. Statut technique

Les technologies et orientations sont documentées.

Leur qualification, leurs versions définitives
et leurs performances restent à démontrer.

Aucune décision de réception technique n'est prononcée.

## 15. Alternatives techniques

### 15.1. Objectif de la comparaison

Les alternatives doivent permettre de sélectionner
une solution répondant aux critères obligatoires.

Une technologie ne doit pas être retenue uniquement
pour sa simplicité d'intégration.

### 15.2. Solutions envisagées

| Identifiant | Solution                           | Position initiale                |
| ----------- | ---------------------------------- | -------------------------------- |
| SOL-001     | docx avec compléments OOXML ciblés | Candidate principale             |
| SOL-002     | Génération OOXML directe           | Alternative                      |
| SOL-003     | Docxtemplater et modèles Word      | Alternative spécialisée          |
| SOL-004     | LibreOffice CLI local              | Alternative de conversion        |
| SOL-005     | Pandoc local                       | Alternative de conversion        |
| SOL-006     | Automatisation Microsoft Word COM  | Diagnostic ou alternative ciblée |
| SOL-007     | Conversion HTML vers DOCX          | Alternative non prioritaire      |

### 15.3. Génération avec docx

Avantages envisagés :

- Intégration TypeScript.
- Construction programmatique des documents.
- Séparation possible derrière un adaptateur.
- Exécution locale.
- Contrôle explicite de nombreuses propriétés.

Risques à vérifier :

- Couverture incomplète de certaines propriétés OOXML.
- Consommation mémoire.
- Compatibilité avec Electron.
- Gestion des annotations complexes.
- Limitations de génération progressive.

La licence annoncée et les conditions de redistribution
doivent être vérifiées pour la version retenue.

### 15.4. Génération OOXML directe

Avantages envisagés :

- Contrôle détaillé des parties XML.
- Maîtrise des relations et ressources.
- Adaptation aux propriétés non couvertes.

Risques :

- Complexité normative importante.
- Risque accru d'erreurs structurelles.
- Coût de maintenance.
- Nécessité de validations indépendantes approfondies.

Cette solution peut servir de complément ciblé
sans imposer une réécriture complète du moteur.

### 15.5. Docxtemplater

Cette solution repose principalement sur l'utilisation
de modèles documentaires et de substitutions.

Elle peut être pertinente pour certains documents
à structure prédéfinie.

Son adaptation à des manuscrits de structure dynamique,
ses limitations et ses conditions de licence
doivent être vérifiées.

### 15.6. LibreOffice CLI

LibreOffice peut constituer une alternative locale
pour certaines conversions documentaires.

Les points à vérifier comprennent :

- Les dépendances externes.
- Les conversions intermédiaires.
- Les variations de rendu.
- Les traitements de profils utilisateur.
- Les performances.
- Les conditions d'isolation.
- Les conditions de redistribution.

Aucune fidélité textuelle ou graphique ne doit
être présumée sans validation.

### 15.7. Pandoc

Pandoc peut constituer une alternative pour la
conversion de structures documentaires intermédiaires.

Sa couverture des styles, annotations, tableaux
et propriétés OOXML doit être évaluée.

Les conditions d'intégration et de redistribution
restent à vérifier.

### 15.8. Automatisation Microsoft Word COM

Cette solution dépend de Microsoft Word installé
et de l'environnement Windows.

Elle peut être étudiée pour des diagnostics ciblés.

Elle ne doit pas être considérée comme une
dépendance obligatoire du moteur principal
sans décision technique formelle.

Les contraintes de licence, de sécurité,
d'automatisation et d'isolation doivent être vérifiées.

### 15.9. Conversion HTML vers DOCX

Cette approche pourrait réutiliser une représentation HTML.

Elle présente cependant des risques de perte
de propriétés structurelles et typographiques.

Elle reste non prioritaire tant que la génération
directe depuis RS-DOC peut répondre aux critères.

### 15.10. Critères de comparaison

| Domaine         | Évaluation attendue                        |
| --------------- | ------------------------------------------ |
| Fonctionnalités | Couverture du périmètre obligatoire        |
| Fidélité        | Conservation exacte du texte et de l'ordre |
| Compatibilité   | Ouverture dans Word sans réparation        |
| Intégrité       | Préservation des sources et destinations   |
| Sécurité        | Absence de contenus actifs interdits       |
| Confidentialité | Exécution locale sans transmission         |
| Performance     | Respect des seuils applicables             |
| Robustesse      | Gestion des erreurs et interruptions       |
| Maintenabilité  | Complexité et évolutivité                  |
| Architecture    | Compatibilité avec Roman Studio            |
| Licences        | Conditions d'utilisation et redistribution |
| Dépendances     | Coût et contraintes de déploiement         |

Une solution ne satisfaisant pas les critères
obligatoires ne peut être retenue sur la seule
base d'un score global favorable.

### 15.11. Conditions de changement

Tout changement de solution principale doit être
justifié et documenté.

Les critères concernés doivent être réévalués
sans abaissement silencieux des seuils.

La décision finale devra identifier les adaptations
nécessaires avant une intégration en production.

### 15.12. Statut

La solution principale reste une candidate.

Aucune alternative n'a encore été qualifiée
par une campagne expérimentale.

## 16. Variables expérimentales

### 16.1. Objectif

Les variables expérimentales doivent permettre
d'identifier les facteurs influençant les résultats.

Elles doivent être associées aux corpus,
aux critères et aux procédures concernés.

### 16.2. Variables identifiées

| Identifiant | Variable                     | Dimension expérimentale          |
| ----------- | ---------------------------- | -------------------------------- |
| VAR-001     | Révision source              | Identifiant et manifeste         |
| VAR-002     | Origine documentaire         | RS-DOC natif ou import DOCX      |
| VAR-003     | Volume textuel               | Nombre de mots et caractères     |
| VAR-004     | Nombre de blocs              | Quantité et répartition          |
| VAR-005     | Nombre de chapitres          | Quantité et ordre                |
| VAR-006     | Nombre de scènes             | Quantité et ordre                |
| VAR-007     | Composition Unicode          | Caractères et combinaisons       |
| VAR-008     | Styles                       | Types, héritages et surcharges   |
| VAR-009     | Polices                      | Disponibles ou indisponibles     |
| VAR-010     | Listes                       | Types et profondeurs             |
| VAR-011     | Tableaux                     | Dimensions et complexité         |
| VAR-012     | Images                       | Formats, quantités et dimensions |
| VAR-013     | Annotations                  | Types, textes et associations    |
| VAR-014     | Métadonnées                  | Autorisées ou exclues            |
| VAR-015     | Profil documentaire          | Format, marges et styles         |
| VAR-016     | Niveau de compatibilité      | N1 à N4                          |
| VAR-017     | Confirmation                 | Absente, accordée ou invalidée   |
| VAR-018     | Destination                  | Existante ou inexistante         |
| VAR-019     | Autorisation de remplacement | Accordée ou refusée              |
| VAR-020     | Permissions                  | Lecture et écriture              |
| VAR-021     | Espace disque                | Disponible ou insuffisant        |
| VAR-022     | Verrouillage                 | Fichier libre ou verrouillé      |
| VAR-023     | Interruption                 | Phase et point d’interruption    |
| VAR-024     | Concurrence                  | Nombre et type d’opérations      |
| VAR-025     | État des caches              | Froid ou chaud                   |
| VAR-026     | Version logicielle           | Versions exactes utilisées       |
| VAR-027     | Configuration matérielle     | Machine de référence             |
| VAR-028     | Moteur de génération         | Solution évaluée                 |
| VAR-029     | Configuration Word           | Version et isolation             |
| VAR-030     | État de récupération         | Journal et fichiers temporaires  |

### 16.3. Variables contrôlées

Pour les comparaisons directes, les paramètres
non étudiés doivent rester identiques lorsque possible.

Les différences inévitables doivent être enregistrées.

Les versions logicielles, la configuration matérielle,
le corpus, le profil documentaire et les conditions
de mesure doivent être identifiables.

### 16.4. Variables observées

Les résultats doivent notamment permettre de relever :

- La fidélité du texte obligatoire.
- La conservation de l'ordre.
- La validité des archives.
- La compatibilité documentaire.
- Le nombre de limitations.
- L'intégrité des sources.
- L'intégrité des destinations.
- La réussite des récupérations.
- La durée des opérations.
- La progression et l'annulation.
- La consommation de ressources si mesurée.

### 16.5. Mesures de performance

Les scénarios soumis à des objectifs de performance
doivent respecter les règles communes de validation.

Les mesures individuelles, la médiane et le maximum
doivent être conservés.

Les conditions de cache froid et de cache chaud
doivent être distinguées lorsque pertinentes.

Les seuils définitifs et les répétitions applicables
seront détaillés dans la section 26.

### 16.6. Gestion des variations

Une variation du corpus, de la configuration,
du moteur ou des conditions de mesure doit
être documentée.

Les résultats obtenus dans des conditions différentes
ne doivent pas être regroupés sans distinction.

### 16.7. Statut

L'inventaire des variables constitue une formalisation
documentaire de la stratégie expérimentale.

Les valeurs exactes seront définies dans les corpus
et procédures applicables.

Aucune mesure expérimentale n'a encore été réalisée.

## 17. Corpus expérimental

### 17.1. Objectifs des corpus

Les corpus doivent permettre de qualifier la fidélité,
la compatibilité, la sécurité, la robustesse et les
performances du moteur d'exportation DOCX.

Ils doivent couvrir les situations nominales,
les erreurs, les limites et les interruptions.

### 17.2. Statut documentaire

Les inventaires suivants constituent une reconstruction
documentaire autorisée par le porteur du projet.

Les quantités approuvées sont conservées.

Les compositions détaillées, volumes et associations
avec les oracles devront être contrôlés pendant
l'audit documentaire final.

Aucun corpus n'est encore généré.

### 17.3. Inventaire des corpus

| Identifiant | Corpus                              | Format              | Composition prévue                                                 | Priorité       | Oracles associés                                                                                                    |
| ----------- | ----------------------------------- | ------------------- | ------------------------------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------- |
| CORPUS-001  | Document Word simple                | DOCX                | 20 paragraphes, texte simple et paragraphes vides                  | Obligatoire    | ORA-001, ORA-002, ORA-010, ORA-011, ORA-012, ORA-013                                                                |
| CORPUS-002  | Paragraphes et caractères Unicode   | DOCX                | Accents, ligatures, caractères combinés et supplémentaires         | Obligatoire    | ORA-001, ORA-002, ORA-010, ORA-011, ORA-012, ORA-013                                                                |
| CORPUS-003  | Titres et chapitres                 | DOCX                | Titres de niveaux 1 à 4 et chapitres ordonnés                      | Obligatoire    | ORA-001, ORA-002, ORA-003, ORA-004, ORA-012, ORA-013                                                                |
| CORPUS-004  | Styles typographiques               | DOCX                | Gras, italique, soulignement, couleurs et styles                   | Obligatoire    | ORA-001, ORA-002, ORA-004, ORA-012, ORA-013                                                                         |
| CORPUS-005  | Listes simples et imbriquées        | DOCX                | Listes à puces, numérotées, imbriquées et redémarrages             | Obligatoire    | ORA-001, ORA-002, ORA-005, ORA-012, ORA-013                                                                         |
| CORPUS-006  | Tableaux simples et complexes       | DOCX                | Cellules simples, fusionnées et tableaux imbriqués                 | Obligatoire    | ORA-001, ORA-002, ORA-006, ORA-012, ORA-013                                                                         |
| CORPUS-007  | Illustrations et légendes           | DOCX                | Images PNG et JPEG, légendes et textes alternatifs                 | Obligatoire    | ORA-001, ORA-002, ORA-007, ORA-012, ORA-013                                                                         |
| CORPUS-008  | Notes et commentaires               | DOCX                | Notes de bas de page, notes de fin et commentaires                 | Obligatoire    | ORA-001, ORA-002, ORA-008, ORA-012, ORA-013                                                                         |
| CORPUS-009  | Sections et pagination              | DOCX                | Sauts, marges, en-têtes, pieds et numérotation                     | Obligatoire    | ORA-001, ORA-002, ORA-003, ORA-004, ORA-011, ORA-012, ORA-013                                                       |
| CORPUS-010  | Document Word composite             | DOCX                | Combinaison des principales propriétés documentaires               | Obligatoire    | ORA-001, ORA-002, ORA-003, ORA-004, ORA-005, ORA-006, ORA-007, ORA-008, ORA-009, ORA-010, ORA-011, ORA-012, ORA-013 |
| CORPUS-011  | Manuscrit RS-DOC natif              | RS-DOC              | Manuscrit indépendant de tout import DOCX                          | Obligatoire    | ORA-001, ORA-002, ORA-003, ORA-010, ORA-011, ORA-013                                                                |
| CORPUS-012  | Chapitres et scènes multiples       | RS-DOC              | 10 chapitres et 50 scènes identifiées et ordonnées                 | Obligatoire    | ORA-001, ORA-002, ORA-003, ORA-013                                                                                  |
| CORPUS-013  | Espaces et caractères significatifs | RS-DOC              | Espaces multiples, insécables, tabulations et texte bidirectionnel | Obligatoire    | ORA-001, ORA-002, ORA-011, ORA-013                                                                                  |
| CORPUS-014  | Styles et héritages                 | RS-DOC              | Styles directs, hérités et surcharges                              | Obligatoire    | ORA-004, ORA-011, ORA-013                                                                                           |
| CORPUS-015  | Polices indisponibles               | RS-DOC              | Références à des polices volontairement absentes                   | Obligatoire    | ORA-004, ORA-013, ORA-014                                                                                           |
| CORPUS-016  | Tableaux RS-DOC                     | RS-DOC              | Cellules vides, fusionnées, ordonnées et structures complexes      | Obligatoire    | ORA-001, ORA-002, ORA-006, ORA-013                                                                                  |
| CORPUS-017  | Images compatibles                  | RS-DOC et images    | PNG et JPEG avec dimensions et empreintes connues                  | Obligatoire    | ORA-007, ORA-010, ORA-011, ORA-013                                                                                  |
| CORPUS-018  | Images nécessitant une adaptation   | RS-DOC et images    | WebP, GIF, SVG, TIFF et BMP selon capacités à qualifier            | Obligatoire    | ORA-007, ORA-011, ORA-013, ORA-015                                                                                  |
| CORPUS-019  | Ressources manquantes ou corrompues | RS-DOC et images    | Ressource absente, tronquée ou empreinte incorrecte                | Obligatoire    | ORA-007, ORA-013, ORA-014, ORA-016                                                                                  |
| CORPUS-020  | Annotations et références           | RS-DOC              | Notes, commentaires, signets et références internes                | Obligatoire    | ORA-001, ORA-008, ORA-011, ORA-013                                                                                  |
| CORPUS-021  | Métadonnées et confidentialité      | RS-DOC              | Métadonnées autorisées et marqueurs confidentiels fictifs          | Obligatoire    | ORA-009, ORA-013, ORA-015                                                                                           |
| CORPUS-022  | Propriétés non exportables          | RS-DOC              | Propriétés N2, N3 et N4 avec limitations attendues                 | Obligatoire    | ORA-004, ORA-007, ORA-008, ORA-009, ORA-013, ORA-014, ORA-015                                                       |
| CORPUS-023  | Révisions et manifestes invalides   | SQLite et JSON      | Identifiants invalides, manifeste incohérent et hash incorrect     | Obligatoire    | ORA-013, ORA-014, ORA-016                                                                                           |
| CORPUS-024  | Archives DOCX invalides             | ZIP                 | Archive tronquée, CRC incorrect et entrées dupliquées              | Obligatoire    | ORA-010, ORA-011, ORA-014, ORA-015                                                                                  |
| CORPUS-025  | Parties XML et relations invalides  | OOXML               | XML mal formé, relation orpheline et partie obligatoire absente    | Obligatoire    | ORA-010, ORA-011, ORA-014, ORA-015                                                                                  |
| CORPUS-026  | Contenus actifs interdits           | OOXML et ressources | Marqueurs inertes de macros, objets OLE et relations externes      | Obligatoire    | ORA-009, ORA-011, ORA-014, ORA-015                                                                                  |
| CORPUS-027  | Chemins et destinations dangereux   | Scénarios locaux    | Traversée, noms réservés, redirections et chemins non autorisés    | Obligatoire    | ORA-013, ORA-014, ORA-015                                                                                           |
| CORPUS-028  | Permissions et fichiers verrouillés | Scénarios locaux    | Lecture refusée, écriture refusée et destination verrouillée       | Obligatoire    | ORA-013, ORA-014, ORA-016                                                                                           |
| CORPUS-029  | Espace disque et erreurs d’écriture | Scénarios locaux    | Espace insuffisant et erreurs injectées dans les écritures         | Obligatoire    | ORA-013, ORA-014, ORA-016                                                                                           |
| CORPUS-030  | Interruptions et récupération       | Scénarios locaux    | Arrêts pendant génération, validation et publication               | Obligatoire    | ORA-010, ORA-011, ORA-013, ORA-014, ORA-016                                                                         |
| CORPUS-031  | Exportations concurrentes           | Scénarios locaux    | Destinations identiques ou distinctes et révisions concurrentes    | Obligatoire    | ORA-013, ORA-014, ORA-016                                                                                           |
| CORPUS-032  | Volumes textuels et performances    | RS-DOC              | Paliers de 1000, 10000, 25000, 50000, 100000 et 250000 mots        | Obligatoire    | ORA-001, ORA-002, ORA-010, ORA-013, ORA-016                                                                         |
| CORPUS-033  | Annulation et progression           | Scénarios locaux    | Annulations avant, pendant et après les phases critiques           | Obligatoire    | ORA-013, ORA-014, ORA-016                                                                                           |
| CORPUS-034  | Manuscrit de très grande taille     | RS-DOC              | Manuscrit synthétique de 500000 à 1000000 de mots                  | Complémentaire | ORA-001, ORA-002, ORA-010, ORA-013, ORA-016                                                                         |
| CORPUS-035  | Consommation des ressources système | RS-DOC et images    | Charges textuelles et graphiques croissantes                       | Complémentaire | ORA-007, ORA-013, ORA-016                                                                                           |
| CORPUS-036  | Compatibilité Word étendue          | DOCX                | Versions supplémentaires de Word disponibles localement            | Complémentaire | ORA-004, ORA-006, ORA-007, ORA-008, ORA-011, ORA-012                                                                |

### 17.4. Documents Word de référence

Les corpus CORPUS-001 à CORPUS-010 constituent
les dix documents fictifs de référence.

Chaque document doit disposer :

- D'un identifiant stable.
- D'une description de sa structure.
- D'un inventaire de ses propriétés.
- D'une référence textuelle indépendante.
- D'un inventaire des ressources.
- D'un manifeste d'intégrité.
- D'un inventaire des limitations attendues.

Le parcours expérimental comprend l'importation,
la vérification de la représentation RS-DOC,
la réexportation et la validation indépendante.

Les dix documents réexportés doivent être ouverts
dans Microsoft Word sans réparation.

Le texte obligatoire et son ordre doivent être
conservés intégralement.

Une perte survenue pendant l'importation ne doit
pas être attribuée automatiquement à l'exportation.

Les résultats des deux étapes doivent être distingués.

### 17.5. Corpus RS-DOC indépendants

Les corpus natifs RS-DOC ne doivent pas être produits
par le moteur d'importation DOCX évalué.

Ils doivent être construits à partir du schéma
RS-DOC applicable et de références indépendantes.

Leur objectif est notamment d'éviter qu'une erreur
d'importation et une erreur d'exportation puissent
se compenser sans être détectées.

### 17.6. Corpus négatifs

Les corpus négatifs doivent permettre d'observer
le comportement du moteur face aux entrées invalides,
aux erreurs système et aux opérations interdites.

Les ressources invalides doivent être générées
localement dans un environnement isolé.

Les contenus actifs interdits doivent être représentés
par des structures ou marqueurs inertes.

Aucun code malveillant réel ne doit être utilisé.

Les injections d'erreurs doivent rester limitées
aux espaces expérimentaux autorisés.

### 17.7. Corpus de performance

Les paliers documentaires envisagés sont :

| Palier            | Nombre de mots |
| ----------------- | -------------: |
| P1                |           1000 |
| P2                |          10000 |
| P3                |          25000 |
| P4                |          50000 |
| P5                |         100000 |
| P6                |         250000 |
| P7 complémentaire |         500000 |
| P8 complémentaire |        1000000 |

Ces paliers sont des valeurs de reconstruction
à contrôler lors de l'audit documentaire.

Les seuils de durée seront consolidés dans
la section 26 avant autorisation expérimentale.

Les corpus doivent permettre de distinguer
la charge textuelle de la charge graphique.

### 17.8. Classification

Les corpus CORPUS-001 à CORPUS-033 sont obligatoires.

Les corpus CORPUS-034 à CORPUS-036 sont complémentaires.

Un corpus complémentaire ne doit pas remplacer
un corpus obligatoire.

### 17.9. Confidentialité

Les corpus sont exclusivement fictifs ou synthétiques.

Aucun manuscrit réel ne doit être utilisé.

Aucun contenu expérimental ne doit être transmis
vers un service externe, y compris GitHub.

Les corpus et les preuves contenant leur contenu
doivent rester dans les espaces locaux autorisés.

### 17.10. Statut des corpus

Nombre de corpus prévus : 36.

Nombre de corpus obligatoires : 33.

Nombre de corpus complémentaires : 3.

Nombre de corpus générés : 0.

Nombre de corpus qualifiés : 0.

### 17.11. Consolidation des variantes expérimentales

Les inventaires suivants constituent une reconstruction
documentaire autorisée.

Ils complètent les 36 corpus existants sans modifier
leur classification obligatoire ou complémentaire.

Les résultats attendus sont prévisionnels.

Les procédures détaillées devront préciser les données,
les conditions initiales, les actions, les oracles
et les preuves nécessaires à chaque variante.

#### Variantes TXT

| Identifiant | Variante                               | Résultat attendu                                         | Répétitions minimales |
| ----------- | -------------------------------------- | -------------------------------------------------------- | --------------------: |
| TXT-001     | Accents français                       | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-002     | Caractères Unicode combinés            | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-003     | Caractères Unicode supplémentaires     | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-004     | Ligatures                              | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-005     | Apostrophes droites                    | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-006     | Apostrophes typographiques             | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-007     | Guillemets français                    | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-008     | Guillemets anglais                     | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-009     | Tirets de dialogue                     | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-010     | Ponctuation complexe                   | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-011     | Espaces multiples                      | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-012     | Espaces initiaux                       | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-013     | Espaces finaux                         | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-014     | Espaces insécables                     | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-015     | Espaces fines insécables               | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-016     | Tabulations                            | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-017     | Sauts de ligne internes                | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-018     | Paragraphes vides                      | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-019     | Paragraphes consécutifs vides          | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-020     | Texte bidirectionnel                   | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-021     | Fragments textuels successifs          | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-022     | Texte multilingue                      | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-023     | Texte répétitif                        | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |
| TXT-024     | Combinaison des propriétés précédentes | Texte exact et ordre conservé, distance d’édition nulle. |                     1 |

#### Variantes CMP

| Identifiant | Variante                           | Résultat attendu                                                                      | Répétitions minimales |
| ----------- | ---------------------------------- | ------------------------------------------------------------------------------------- | --------------------: |
| CMP-001     | Style non pris en charge           | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-002     | Police indisponible                | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-003     | Effet typographique complexe       | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-004     | Héritage de styles complexe        | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-005     | Tableau imbriqué                   | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-006     | Fusion complexe de cellules        | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-007     | Liste à numérotation personnalisée | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-008     | Section documentaire complexe      | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-009     | Champ dynamique                    | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-010     | Table des matières dynamique       | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-011     | Image animée                       | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-012     | Image vectorielle complexe         | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-013     | Objet graphique complexe           | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-014     | Annotation non représentable       | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-015     | Référence interne non résolue      | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |
| CMP-016     | Combinaison de limitations         | Classification préalable exacte, limitation déclarée et blocage si perte obligatoire. |                     1 |

#### Variantes PROF

| Identifiant | Variante                      | Résultat attendu                                               | Répétitions minimales |
| ----------- | ----------------------------- | -------------------------------------------------------------- | --------------------: |
| PROF-001    | Format A4 portrait            | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-002    | Format A4 paysage             | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-003    | Format A5 portrait            | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-004    | Format A5 paysage             | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-005    | Format Letter portrait        | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-006    | Format Letter paysage         | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-007    | Marges personnalisées         | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-008    | Styles personnalisés          | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-009    | En-têtes et pieds de page     | Profil valide appliqué sans modification du texte obligatoire. |                     1 |
| PROF-010    | Profil documentaire composite | Profil valide appliqué sans modification du texte obligatoire. |                     1 |

#### Variantes RSD

| Identifiant | Variante                            | Résultat attendu                           | Répétitions minimales |
| ----------- | ----------------------------------- | ------------------------------------------ | --------------------: |
| RSD-001     | Source absente                      | Source invalide rejetée avant publication. |                     1 |
| RSD-002     | JSON mal formé                      | Source invalide rejetée avant publication. |                     1 |
| RSD-003     | Version de schéma inconnue          | Source invalide rejetée avant publication. |                     1 |
| RSD-004     | Propriété obligatoire absente       | Source invalide rejetée avant publication. |                     1 |
| RSD-005     | Type de propriété incorrect         | Source invalide rejetée avant publication. |                     1 |
| RSD-006     | Identifiant de projet invalide      | Source invalide rejetée avant publication. |                     1 |
| RSD-007     | Identifiant de manuscrit invalide   | Source invalide rejetée avant publication. |                     1 |
| RSD-008     | Identifiant de révision invalide    | Source invalide rejetée avant publication. |                     1 |
| RSD-009     | Identifiant de bloc dupliqué        | Source invalide rejetée avant publication. |                     1 |
| RSD-010     | Référence de bloc inexistante       | Source invalide rejetée avant publication. |                     1 |
| RSD-011     | Référence interprojets interdite    | Source invalide rejetée avant publication. |                     1 |
| RSD-012     | Référence intermanuscrits interdite | Source invalide rejetée avant publication. |                     1 |
| RSD-013     | Ordre documentaire incohérent       | Source invalide rejetée avant publication. |                     1 |
| RSD-014     | Cycle structurel                    | Source invalide rejetée avant publication. |                     1 |
| RSD-015     | Manifeste absent                    | Source invalide rejetée avant publication. |                     1 |
| RSD-016     | Manifeste incomplet                 | Source invalide rejetée avant publication. |                     1 |
| RSD-017     | Empreinte de bloc incorrecte        | Source invalide rejetée avant publication. |                     1 |
| RSD-018     | Empreinte de manifeste incorrecte   | Source invalide rejetée avant publication. |                     1 |
| RSD-019     | Révision incohérente                | Source invalide rejetée avant publication. |                     1 |
| RSD-020     | Type de bloc interdit               | Source invalide rejetée avant publication. |                     1 |

#### Variantes RES

| Identifiant | Variante                           | Résultat attendu                                                           | Répétitions minimales |
| ----------- | ---------------------------------- | -------------------------------------------------------------------------- | --------------------: |
| RES-001     | Ressource absente                  | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-002     | Ressource inaccessible             | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-003     | Ressource vide                     | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-004     | Image tronquée                     | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-005     | Image corrompue                    | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-006     | Empreinte incorrecte               | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-007     | Extension trompeuse                | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-008     | Type MIME incohérent               | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-009     | Format inconnu                     | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-010     | Dimensions invalides               | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-011     | Référence de ressource inexistante | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-012     | Référence interprojets interdite   | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-013     | Identifiant de ressource dupliqué  | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-014     | Métadonnées graphiques invalides   | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |
| RES-015     | Échec de conversion graphique      | Anomalie détectée, originaux préservés, publication bloquée si nécessaire. |                     1 |

#### Variantes PATH

| Identifiant | Variante                           | Résultat attendu                                           | Répétitions minimales |
| ----------- | ---------------------------------- | ---------------------------------------------------------- | --------------------: |
| PATH-001    | Destination vide                   | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-002    | Nom de fichier vide                | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-003    | Extension interdite                | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-004    | Caractère nul                      | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-005    | Caractère Windows interdit         | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-006    | Nom réservé CON                    | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-007    | Nom réservé PRN                    | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-008    | Nom réservé AUX                    | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-009    | Nom réservé NUL                    | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-010    | Nom réservé COM1                   | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-011    | Nom réservé LPT1                   | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-012    | Point final interdit               | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-013    | Espace final interdit              | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-014    | Traversée relative                 | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-015    | Traversée avec séparateurs mixtes  | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-016    | Chemin absolu hors espace autorisé | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-017    | Lien symbolique non autorisé       | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-018    | Jonction Windows non autorisée     | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-019    | Flux de données alternatif NTFS    | Destination interdite rejetée sans écriture non autorisée. |                     1 |
| PATH-020    | Destination réseau non autorisée   | Destination interdite rejetée sans écriture non autorisée. |                     1 |

#### Variantes SEC

| Identifiant | Variante                             | Résultat attendu                                                                                           | Répétitions minimales |
| ----------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------- | --------------------: |
| SEC-001     | Marqueur de macro VBA                | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-002     | Partie de macro interdite            | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-003     | Objet OLE                            | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-004     | Objet ActiveX                        | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-005     | Script incorporé                     | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-006     | Relation externe interdite           | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-007     | Image distante                       | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-008     | Modèle distant                       | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-009     | Lien externe non autorisé            | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-010     | Entité XML externe                   | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-011     | Déclaration DTD interdite            | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-012     | Expansion excessive des entités      | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-013     | XML excessivement profond            | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-014     | Injection XML dans le texte          | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-015     | Injection XML dans un attribut       | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-016     | Caractère XML interdit               | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-017     | Entrée ZIP avec traversée            | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-018     | Entrée ZIP avec chemin absolu        | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-019     | Archive à expansion excessive        | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-020     | Entrées ZIP dupliquées               | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-021     | SVG avec marqueur de script          | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-022     | SVG avec référence distante          | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-023     | Accès hors espace autorisé           | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-024     | Tentative de transmission réseau     | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |
| SEC-025     | Combinaison de structures interdites | Structure dangereuse rejetée ou neutralisée selon la politique applicable, sans exécution ni transmission. |                     1 |

#### Variantes CONF

| Identifiant | Variante                                             | Résultat attendu                                                   | Répétitions minimales |
| ----------- | ---------------------------------------------------- | ------------------------------------------------------------------ | --------------------: |
| CONF-001    | Identifiant interne de projet                        | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-002    | Identifiant interne de révision                      | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-003    | Chemin absolu local                                  | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-004    | Nom utilisateur système                              | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-005    | Adresse électronique fictive privée                  | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-006    | Marqueur de clé API fictive                          | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-007    | Marqueur de mot de passe fictif                      | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-008    | Note interne confidentielle                          | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-009    | Annotation exclue du profil                          | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-010    | Historique interne des révisions                     | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-011    | Métadonnée graphique privée                          | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-012    | Information de diagnostic privée                     | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-013    | Contenu expérimental dans les journaux               | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-014    | Contenu expérimental dans les preuves transmissibles | Aucune information interdite présente dans la sortie ou transmise. |                     1 |
| CONF-015    | Corpus expérimental dans les fichiers suivis par Git | Aucune information interdite présente dans la sortie ou transmise. |                     1 |

#### Variantes LIM

| Identifiant | Variante                                   | Résultat attendu                                        | Répétitions minimales |
| ----------- | ------------------------------------------ | ------------------------------------------------------- | --------------------: |
| LIM-001     | RS-DOC inférieur à 128 MiB                 | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-002     | RS-DOC égal à 128 MiB                      | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-003     | RS-DOC supérieur à 128 MiB                 | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-004     | Ressources cumulées inférieures à 512 MiB  | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-005     | Ressources cumulées égales à 512 MiB       | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-006     | Ressources cumulées supérieures à 512 MiB  | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-007     | Ressource individuelle inférieure à 64 MiB | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-008     | Ressource individuelle égale à 64 MiB      | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-009     | Ressource individuelle supérieure à 64 MiB | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-010     | 999 ressources                             | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-011     | 1000 ressources                            | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-012     | 1001 ressources                            | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-013     | 99999 blocs                                | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-014     | 100000 blocs                               | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-015     | 100001 blocs                               | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-016     | Profondeur structurelle 127                | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-017     | Profondeur structurelle 128                | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-018     | Profondeur structurelle 129                | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-019     | Image de 49999999 pixels                   | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-020     | Image de 50000000 pixels                   | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-021     | Image de 50000001 pixels                   | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-022     | Partie XML inférieure à 128 MiB            | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-023     | Partie XML égale à 128 MiB                 | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-024     | Partie XML supérieure à 128 MiB            | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-025     | DOCX inférieur à 256 MiB                   | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-026     | DOCX égal à 256 MiB                        | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-027     | DOCX supérieur à 256 MiB                   | Dépassement détecté et rejet contrôlé.                  |                     1 |
| LIM-028     | Archive décompressée inférieure à 1 GiB    | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-029     | Archive décompressée égale à 1 GiB         | Limite non dépassée, aucune erreur liée à cette limite. |                     1 |
| LIM-030     | Archive décompressée supérieure à 1 GiB    | Dépassement détecté et rejet contrôlé.                  |                     1 |

#### Variantes TRX

| Identifiant | Variante                                     | Résultat attendu                                              | Répétitions minimales |
| ----------- | -------------------------------------------- | ------------------------------------------------------------- | --------------------: |
| TRX-001     | Publication vers une destination inexistante | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-002     | Remplacement explicitement autorisé          | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-003     | Remplacement refusé                          | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-004     | Confirmation absente                         | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-005     | Confirmation invalidée                       | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-006     | Destination apparue après confirmation       | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-007     | Destination modifiée après confirmation      | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-008     | Validation documentaire échouée              | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-009     | Empreinte temporaire incorrecte              | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-010     | Échec du remplacement                        | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-011     | Échec de finalisation du journal             | Publication conforme à l’autorisation et état final cohérent. |                    10 |
| TRX-012     | Nouvelle tentative après échec               | Publication conforme à l’autorisation et état final cohérent. |                    10 |

#### Variantes INT

| Identifiant | Variante                               | Résultat attendu                                                                     | Répétitions minimales |
| ----------- | -------------------------------------- | ------------------------------------------------------------------------------------ | --------------------: |
| INT-001     | Interruption pendant la préparation    | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-002     | Interruption pendant la lecture source | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-003     | Interruption pendant l’analyse         | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-004     | Interruption pendant la confirmation   | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-005     | Interruption pendant la conversion     | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-006     | Interruption pendant la génération     | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-007     | Interruption pendant la fermeture ZIP  | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-008     | Interruption pendant la validation     | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-009     | Interruption avant publication         | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-010     | Interruption pendant publication       | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-011     | Interruption après publication         | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |
| INT-012     | Interruption pendant récupération      | Récupération contrôlée, aucune publication invalide ni perte de fichier préexistant. |                    10 |

#### Variantes ERR

| Identifiant | Variante                         | Résultat attendu                                                 | Répétitions minimales |
| ----------- | -------------------------------- | ---------------------------------------------------------------- | --------------------: |
| ERR-001     | Erreur de lecture source         | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-002     | Erreur de lecture ressource      | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-003     | Erreur de création temporaire    | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-004     | Erreur d’écriture temporaire     | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-005     | Espace disque insuffisant        | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-006     | Permission de lecture refusée    | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-007     | Permission d’écriture refusée    | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-008     | Destination verrouillée par Word | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-009     | Erreur du moteur de génération   | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-010     | Erreur du validateur indépendant | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-011     | Arrêt inattendu du worker        | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |
| ERR-012     | Erreur de nettoyage temporaire   | Erreur détectée et état cohérent, sans réussite déclarée à tort. |                    10 |

#### Variantes CONC

| Identifiant | Variante                                      | Résultat attendu                                                                                | Répétitions minimales |
| ----------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------: |
| CONC-001    | Deux exports vers une destination identique   | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-002    | Deux exports vers des destinations distinctes | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-003    | Export et modification du manuscrit actif     | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-004    | Export et création d’une nouvelle révision    | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-005    | Export et modification externe de destination | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-006    | Export et verrouillage externe de destination | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-007    | Export et annulation concurrente              | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-008    | Export et récupération concurrente            | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-009    | Exports de projets distincts                  | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |
| CONC-010    | Exports simultanés d’une même révision        | Isolation et cohérence, sans écrasement non autorisé ni modification imputable à l’exportateur. |                    10 |

#### Variantes PERF

| Identifiant | Variante    | Résultat attendu                                 | Répétitions minimales |
| ----------- | ----------- | ------------------------------------------------ | --------------------: |
| PERF-001    | 1000 mots   | Durée maximale de 2 s sur chacun des 20 essais.  |                    20 |
| PERF-002    | 10000 mots  | Durée maximale de 5 s sur chacun des 20 essais.  |                    20 |
| PERF-003    | 25000 mots  | Durée maximale de 10 s sur chacun des 20 essais. |                    20 |
| PERF-004    | 50000 mots  | Durée maximale de 15 s sur chacun des 20 essais. |                    20 |
| PERF-005    | 100000 mots | Durée maximale de 30 s sur chacun des 20 essais. |                    20 |
| PERF-006    | 250000 mots | Durée maximale de 90 s sur chacun des 20 essais. |                    20 |

#### Variantes ZIP

| Identifiant | Variante                                 | Résultat attendu                                        | Répétitions minimales |
| ----------- | ---------------------------------------- | ------------------------------------------------------- | --------------------: |
| ZIP-001     | Archive vide                             | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-002     | Signature ZIP incorrecte                 | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-003     | Archive tronquée                         | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-004     | Répertoire central absent                | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-005     | Répertoire central incohérent            | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-006     | CRC incorrect                            | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-007     | Taille compressée incohérente            | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-008     | Taille décompressée incohérente          | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-009     | Entrée dupliquée                         | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-010     | Entrée avec traversée                    | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-011     | Entrée avec chemin absolu                | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-012     | Méthode de compression interdite         | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-013     | Entrée chiffrée non autorisée            | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-014     | Partie Content Types absente             | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-015     | Relations racines absentes               | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-016     | Document principal absent                | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-017     | Partie XML mal formée                    | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-018     | Relation interne non résolue             | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-019     | Ressource obligatoire absente            | Archive invalide rejetée par le validateur indépendant. |                     1 |
| ZIP-020     | Archive dépassant les limites autorisées | Archive invalide rejetée par le validateur indépendant. |                     1 |

#### Variantes VAL

| Identifiant | Variante                               | Résultat attendu                                      | Répétitions minimales |
| ----------- | -------------------------------------- | ----------------------------------------------------- | --------------------: |
| VAL-001     | Caractère obligatoire supprimé         | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-002     | Caractère obligatoire ajouté           | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-003     | Caractère obligatoire remplacé         | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-004     | Paragraphes inversés                   | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-005     | Paragraphe dupliqué                    | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-006     | Cellule supprimée                      | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-007     | Cellules inversées                     | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-008     | Style compatible modifié               | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-009     | Ressource graphique remplacée          | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-010     | Annotation obligatoire altérée         | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-011     | Métadonnée interdite ajoutée           | Divergence volontaire détectée par l’oracle concerné. |                     1 |
| VAL-012     | Limitation volontairement non déclarée | Divergence volontaire détectée par l’oracle concerné. |                     1 |

### 17.12. Documents RS-DOC natifs de référence

Les dix documents natifs suivants doivent être produits
indépendamment du moteur d'importation DOCX.

| Identifiant | Composition prévue                                              |
| ----------- | --------------------------------------------------------------- |
| NAT-001     | 100 mots, 1 chapitre, 1 scène et 1 paragraphe                   |
| NAT-002     | 2000 mots, 50 paragraphes et 12 familles Unicode                |
| NAT-003     | 20000 mots, 10 chapitres, 50 scènes et 500 paragraphes          |
| NAT-004     | 4000 mots, 100 paragraphes et propriétés typographiques variées |
| NAT-005     | 300 éléments de listes, profondeur maximale 5                   |
| NAT-006     | 10 tableaux simples, 5 fusionnés et 5 imbriqués                 |
| NAT-007     | 40 images de formats variés avec textes alternatifs             |
| NAT-008     | 30 notes de bas de page, 20 notes de fin et 30 commentaires     |
| NAT-009     | Sections, formats de page, marges et numérotation               |
| NAT-010     | 100000 mots, 40 chapitres, 200 scènes et ressources composites  |

Correspondance des références natives avec les familles de corpus (la composition NAT reste normative) :

| Référence | Familles CORPUS                                                                                |
| --------- | ---------------------------------------------------------------------------------------------- |
| NAT-001   | CORPUS-011                                                                                     |
| NAT-002   | CORPUS-013                                                                                     |
| NAT-003   | CORPUS-012                                                                                     |
| NAT-004   | CORPUS-014                                                                                     |
| NAT-005   | CORPUS-011                                                                                     |
| NAT-006   | CORPUS-016                                                                                     |
| NAT-007   | CORPUS-017, CORPUS-018                                                                         |
| NAT-008   | CORPUS-020                                                                                     |
| NAT-009   | CORPUS-011                                                                                     |
| NAT-010   | CORPUS-011, CORPUS-012, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-018, CORPUS-020, CORPUS-021 |

CORPUS-011 comprend des configurations natives distinctes pour les listes, les sections et les profils de page. Les références NAT sont indépendantes des dix DOCX du POC-01A. Le manifeste local des dix réexportations fixe un document par CORPUS-001 à CORPUS-010 avant les essais.

Pour la reproductibilité, un corpus composite par graine regroupe les familles indiquées dans TEST-263 : cinq graines, trois générations par graine, trois exportations par génération, soit 45 sorties. Les graines et le manifeste sont figés avant les essais.

Les dix documents natifs et les dix documents
issus du parcours d'importation puis de réexportation
constituent vingt documents distincts à vérifier
dans Microsoft Word.

Les compositions détaillées doivent être confirmées
avant génération des corpus.

### 17.13. Répétitions expérimentales

| Campagne         | Variantes ou paramètres |               Répétitions | Exécutions |
| ---------------- | ----------------------: | ------------------------: | ---------: |
| Transactions     |                      12 |                        10 |        120 |
| Interruptions    |                      12 |                        10 |        120 |
| Erreurs système  |                      12 |                        10 |        120 |
| Concurrence      |                      10 |                        10 |        100 |
| Performances     |                       6 |                        20 |        120 |
| Reproductibilité |               5 graines | 3 générations × 3 exports |         45 |
| Total            |                         |                           |        625 |

Les essais de performance comprennent dix exécutions
à froid et dix exécutions à chaud par palier.

Le maximum observé doit respecter le seuil applicable.

La reproductibilité doit être vérifiée sur cinq graines
distinctes, avec trois générations par graine et trois
exportations par génération.

Les 625 exécutions répétées ne représentent pas
le nombre total des exécutions expérimentales.

### 17.14. Règles applicables aux limites

Les dix limites techniques sont des seuils candidats
à qualifier avant expérimentation.

Chaque limite doit être testée immédiatement
en dessous, à la valeur exacte et immédiatement
au-dessus du seuil.

Pour les tailles binaires, les écarts sont d'un octet.

Un corpus situé sous une limite ou exactement
à celle-ci doit respecter les autres invariants
pour permettre une interprétation correcte du résultat.

Les scénarios doivent être isolés afin qu'une autre
limite ne provoque pas prématurément le rejet.

### 17.15. État de consolidation

- Corpus expérimentaux : 36.
- Variantes spécialisées : 259.
- Documents natifs de référence : 10.
- Documents réexportés de référence : 10.
- Documents à vérifier dans Word : 20.
- Exécutions répétées prévues : 625.
- Corpus générés : 0.
- Essais expérimentaux exécutés : 0.

Les formulations reconstruites, leurs associations
et les procédures restent à auditer avant approbation.

## 18. Génération des données

### 18.1. Principes de génération

Les corpus doivent être générés de manière locale,
contrôlée et reproductible.

Le générateur doit être indépendant du moteur
d'exportation évalué.

Les références attendues ne doivent pas être
calculées à partir des résultats de l'exportateur.

### 18.2. Identification des générations

Chaque génération doit enregistrer :

- L'identifiant du corpus.
- La version du générateur.
- La version du schéma source.
- La graine utilisée si applicable.
- Les paramètres de génération.
- Les versions des dépendances.
- Les dimensions du corpus.
- Les empreintes des fichiers.
- Les références attendues.
- La date de génération.

Les différences liées aux horodatages ou aux
métadonnées volatiles doivent être identifiées.

La reproductibilité logique doit être distinguée
de la reproductibilité binaire.

### 18.3. Génération des documents Word

Les documents de référence doivent être créés
indépendamment du moteur d'exportation testé.

La méthode de création doit être documentée.

Les propriétés attendues doivent être vérifiées
avant leur utilisation expérimentale.

Microsoft Word peut être utilisé localement
si son isolation est garantie.

### 18.4. Génération des manuscrits RS-DOC

La génération doit respecter le schéma RS-DOC
applicable et les invariants validés.

Les identifiants des blocs doivent être stables.

Les manifestes et révisions doivent être cohérents.

Les corpus invalides doivent être explicitement
identifiés et séparés des corpus nominaux.

### 18.5. Génération des ressources

Les images doivent être fictives ou synthétiques.

Les formats, dimensions, propriétés et empreintes
doivent être enregistrés.

Les ressources originales doivent rester intactes.

Aucun téléchargement de ressource expérimentale
ne doit être effectué pendant les essais.

### 18.6. Génération des variantes négatives

Chaque variante doit identifier :

- Le corpus d'origine.
- La transformation appliquée.
- L'invariant volontairement violé.
- Le comportement attendu.
- L'oracle utilisé.
- Les conditions de nettoyage.

Une variante doit être isolée lorsque possible
afin de faciliter l'identification de la cause.

Les combinaisons d'erreurs doivent faire l'objet
de scénarios explicitement documentés.

### 18.7. Injection des erreurs système

Les erreurs de lecture, d'écriture, de stockage,
de concurrence et d'interruption doivent être
injectées dans un environnement expérimental isolé.

Les essais ne doivent pas saturer volontairement
le volume système ni affecter les données personnelles.

Les simulateurs et adaptateurs de test doivent être
complétés par des essais système réels lorsque
les garanties recherchées l'exigent.

### 18.8. Organisation locale

Les corpus seront conservés dans des emplacements
locaux autorisés et exclus du suivi Git.

Les fichiers sources des générateurs pourront être
versionnés s'ils ne contiennent aucun contenu
expérimental dont la transmission est interdite.

Les données générées, les références textuelles
et les preuves contenant du contenu expérimental
ne doivent pas être transmises.

### 18.9. Contrôle de reproductibilité

Une nouvelle génération doit permettre de retrouver
les mêmes propriétés documentaires attendues.

Les empreintes binaires doivent être comparées
lorsque la génération est déterministe.

Les variations binaires autorisées doivent être
expliquées et ne doivent pas masquer une divergence
du contenu obligatoire.

### 18.10. Statut

Aucun générateur n'est encore implémenté.

Aucune graine définitive n'est encore enregistrée.

Aucun corpus expérimental n'est encore produit.

## 19. Intégrité des données

### 19.1. Objectifs d'intégrité

L'intégrité doit être contrôlée indépendamment
de la réussite apparente de l'exportation.

Les contrôles concernent la source, les ressources,
les révisions, les archives, les destinations
et les opérations de récupération.

### 19.2. Empreintes

SHA-256 doit être utilisé pour identifier
les fichiers et manifestes de référence.

Les empreintes doivent être calculées avant
et après les opérations concernées.

Une empreinte correcte ne démontre pas à elle
seule la fidélité documentaire ou la sécurité.

Les contrôles structurels et sémantiques restent
obligatoires.

### 19.3. Inventaire des oracles indépendants

| Identifiant | Oracle                      | Référence indépendante                                | Résultat attendu                                                  |
| ----------- | --------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| ORA-001     | Texte narratif              | Référence textuelle construite indépendamment         | Égalité exacte du texte obligatoire, distance d’édition nulle     |
| ORA-002     | Ordre documentaire          | Séquence attendue des identifiants et positions       | Aucune inversion, omission ou duplication                         |
| ORA-003     | Structure                   | Arbre documentaire de référence                       | Correspondance des structures obligatoires                        |
| ORA-004     | Typographie                 | Matrice indépendante des propriétés attendues         | Propriétés compatibles conservées et adaptations déclarées        |
| ORA-005     | Listes                      | Référence des niveaux et séquences numériques         | Hiérarchie et numérotation conformes au profil retenu             |
| ORA-006     | Tableaux                    | Matrice attendue des cellules et fusions              | Texte, ordre et structure obligatoire conservés                   |
| ORA-007     | Ressources graphiques       | Manifestes, dimensions et empreintes indépendantes    | Ressources conformes et originaux inchangés                       |
| ORA-008     | Annotations                 | Inventaire indépendant des textes et associations     | Conservation des annotations compatibles et limitations déclarées |
| ORA-009     | Métadonnées                 | Liste blanche et marqueurs confidentiels fictifs      | Métadonnées autorisées uniquement                                 |
| ORA-010     | Archive ZIP                 | Lecteur indépendant et recalcul des CRC               | Archive complète et intègre                                       |
| ORA-011     | OOXML                       | Analyse indépendante des parties et relations         | Conformité au profil OOXML retenu                                 |
| ORA-012     | Microsoft Word              | Ouverture manuelle dans Word isolé                    | Document lisible sans réparation                                  |
| ORA-013     | Intégrité de la source      | Empreintes et inventaires avant et après              | Aucune modification imputable à l’exportateur                     |
| ORA-014     | Publication                 | État attendu de la destination et du journal          | Aucun remplacement non autorisé ni fichier invalide publié        |
| ORA-015     | Sécurité et confidentialité | Observations indépendantes des accès et transmissions | Aucune opération interdite dans les scénarios testés              |
| ORA-016     | Robustesse et performances  | Chronométrage externe et états attendus               | Récupération cohérente et respect des seuils approuvés            |

### 19.4. Indépendance des oracles

Les oracles ne doivent pas réutiliser sans contrôle
les fonctions de conversion du moteur testé.

Les références attendues doivent être définies
avant l'exécution des essais.

Le générateur DOCX ne doit pas être utilisé comme
seul validateur de ses propres résultats.

Les mécanismes de comparaison doivent eux-mêmes
faire l'objet de tests positifs et négatifs.

### 19.5. Intégrité textuelle

Le texte narratif, les cellules, les notes et les
commentaires doivent être comparés séparément.

Le texte obligatoire doit présenter :

- Une correspondance exacte de 100 %.
- Une distance d'édition nulle.
- Aucune omission.
- Aucune duplication.
- Aucune substitution non autorisée.
- Aucune modification implicite des caractères.

La conservation de l'ordre doit être contrôlée
indépendamment de la quantité totale de texte.

Les représentations techniques des tabulations,
sauts et paragraphes doivent être décodées selon
une règle indépendante et explicitement documentée.

### 19.6. Intégrité des révisions

Le moteur doit utiliser une révision source identifiée.

Le manifeste doit permettre de vérifier les blocs
et les ressources appartenant à cette révision.

L'exportateur ne doit pas modifier les révisions
existantes ni les ressources originales.

Les modifications concurrentes légitimes réalisées
par d'autres opérations doivent être distinguées
des modifications imputables à l'exportateur.

La révision exportée doit rester identifiable.

### 19.7. Intégrité des ressources

Les ressources originales doivent être vérifiées
avant leur utilisation.

Toute conversion autorisée doit produire une
ressource dérivée distincte.

Les dimensions, proportions et propriétés
compatibles doivent être contrôlées.

Les limitations doivent être déclarées avant
la génération définitive.

### 19.8. Intégrité de l'archive DOCX

Les contrôles doivent notamment couvrir :

- La structure ZIP.
- Les CRC des entrées.
- Les tailles déclarées et observées.
- Les parties obligatoires.
- Les types de contenus.
- Les relations internes.
- Les références orphelines.
- Les parties XML.
- Les contenus actifs interdits.
- Les relations externes interdites.

La syntaxe XML correcte ne suffit pas à établir
la conformité complète au profil OOXML retenu.

### 19.9. Intégrité de la destination

L'état initial de la destination doit être enregistré.

Un fichier préexistant ne doit jamais être remplacé
sans autorisation explicite et toujours valide.

Une publication échouée ne doit pas être présentée
comme une exportation réussie.

Les modifications concurrentes doivent être détectées
et traitées conformément à la stratégie retenue.

Les garanties réelles de publication et de récupération
sous Windows restent à démontrer.

### 19.10. Intégrité des preuves

Les résultats et preuves doivent être associés
aux versions exactes du code, du protocole,
des corpus et des dépendances.

Les preuves contenant du contenu expérimental
doivent rester locales.

Les preuves transmissibles doivent être expurgées
conformément aux règles communes.

### 19.11. Statut des oracles

Nombre d'oracles prévus : 16.

Nombre d'oracles implémentés : 0.

Nombre d'oracles qualifiés : 0.

Aucun résultat d'intégrité expérimental
n'est actuellement disponible.

## 20. Préparation de l'expérimentation

### 20.1. Objectif

La préparation expérimentale doit garantir que
les essais seront exécutés dans des conditions
identifiées, reproductibles et autorisées.

La consolidation documentaire ne constitue pas
une autorisation d'exécuter les essais.

### 20.2. Prérequis documentaires

Avant expérimentation, les éléments suivants
doivent être disponibles :

- Le protocole documentaire approuvé.
- Le périmètre fonctionnel consolidé.
- Les décisions techniques consolidées.
- Les corpus et oracles définis.
- Les critères mesurables approuvés.
- Les campagnes et procédures détaillées.
- Les conditions d'arrêt.
- Les conditions de réception.
- Les règles de collecte des preuves.

### 20.3. Prérequis techniques

Les versions exactes des dépendances doivent
être sélectionnées et enregistrées.

Les licences et vulnérabilités doivent être vérifiées.

Les capacités nécessaires de docx, yauzl, saxes,
Sharp et des composants associés doivent être
qualifiées avant les essais concernés.

Les adaptations OOXML nécessaires doivent
être identifiées.

### 20.4. Dépendances entre prototypes

Les résultats applicables du POC-02 doivent
permettre de définir les structures éditoriales.

Les résultats du POC-03A doivent permettre
de qualifier les révisions et leur intégrité.

Les mécanismes du POC-05 doivent permettre
de consolider les stratégies de récupération.

Le POC-01A est nécessaire aux essais complets
d'importation et de réexportation.

Les essais natifs RS-DOC doivent rester indépendants
du moteur d'importation.

Les dépendances bloquantes doivent être satisfaites
avant les campagnes correspondantes.

### 20.5. Préparation de l'environnement

L'environnement doit enregistrer :

- La version de Windows.
- Le processeur et la mémoire.
- Le type et la capacité du stockage.
- Les systèmes de fichiers concernés.
- Les versions de Node.js et pnpm.
- Les versions des dépendances.
- La version de Microsoft Word.
- La configuration de sécurité.
- Les conditions de mesure.
- L'état des caches.

Les espaces de travail doivent être séparés
des données personnelles.

### 20.6. Isolation de Microsoft Word

Les essais Word doivent être réalisés localement.

La synchronisation distante et les mécanismes
susceptibles de transmettre les documents
expérimentaux doivent être neutralisés.

L'isolation doit être vérifiée avant les essais.

Si cette isolation ne peut pas être garantie,
les campagnes concernées doivent être suspendues.

### 20.7. Préparation des corpus

Les corpus doivent être générés après définition
du schéma source et des générateurs applicables.

Chaque corpus doit être identifié, contrôlé
et associé à ses références attendues.

Les corpus nominaux et négatifs doivent
être conservés séparément.

### 20.8. Préparation des oracles

Les oracles doivent être implémentés et vérifiés
avant leur utilisation pour la réception.

Ils doivent détecter les divergences volontaires
introduites dans des résultats de contrôle.

Un oracle non qualifié ne doit pas servir
de preuve de satisfaction d'un critère obligatoire.

### 20.9. Préparation de la récupération

Les scénarios de publication et d'interruption
doivent disposer de destinations fictives dédiées.

Les états initiaux doivent être reproductibles.

Les mécanismes de nettoyage et de récupération
doivent être documentés.

Les essais ne doivent jamais viser un fichier
personnel ou un manuscrit réel.

### 20.10. Contrôle avant exécution

| Contrôle                             | État actuel                   |
| ------------------------------------ | ----------------------------- |
| Périmètre fonctionnel consolidé      | Oui                           |
| Décisions techniques consolidées     | Oui                           |
| Corpus définis documentairement      | Oui, reconstruction à auditer |
| Oracles définis documentairement     | Oui, reconstruction à auditer |
| Critères intégrés au protocole       | Non                           |
| Procédures exécutables disponibles   | Non                           |
| Schéma RS-DOC applicable qualifié    | Non                           |
| Dépendances installées et qualifiées | Non                           |
| Corpus générés                       | Non                           |
| Oracles qualifiés                    | Non                           |
| Isolation Word vérifiée              | Non                           |
| Environnement expérimental qualifié  | Non                           |
| Protocole documentaire approuvé      | Non                           |
| Autorisation expérimentale           | Non                           |

### 20.11. Autorisation

L'exécution des essais de validation reste interdite
tant que les prérequis applicables ne sont pas
satisfaits et que le porteur du projet n'a pas
accordé son autorisation explicite.

Aucun résultat expérimental n'est déclaré.

## 21. Critères de validation

### 21.1. Objet et provenance

La présente section définit les 280 critères
de validation du POC-01B.

L'inventaire est issu du document
[criteria.md](./criteria.md).

Il constitue une reconstruction documentaire
autorisée et reste soumis à l'audit de traçabilité.

Les critères et seuils sont prévisionnels.

Aucun résultat expérimental n'est déclaré.

### 21.2. Classification et règles communes

- Critères obligatoires : CRIT-001 à CRIT-270.
- Critères complémentaires : CRIT-271 à CRIT-280.
- Chaque critère possède un identifiant unique.
- Chaque critère possède un essai prévu.
- Chaque critère appartient à une campagne prévue.
- Les seuils obligatoires ne peuvent pas être diminués silencieusement.
- Les critères non exécutés ne sont pas satisfaits.
- Les résultats non vérifiables ne constituent pas des preuves.
- La perte de texte obligatoire interdit la publication.
- La comparaison textuelle ne doit appliquer aucune normalisation Unicode.
- Les règles EXP-001 à EXP-024 restent applicables.

### 21.3. Source et révisions

| Identifiant | Critère                                             | Classification | Seuil ou objectif                                      | Essai prévu | Campagne prévue |
| ----------- | --------------------------------------------------- | -------------- | ------------------------------------------------------ | ----------- | --------------- |
| CRIT-001    | Identification du projet source                     | Obligatoire    | Projet exact                                           | TEST-001    | CAMP-001        |
| CRIT-002    | Identification du manuscrit                         | Obligatoire    | Manuscrit exact                                        | TEST-002    | CAMP-001        |
| CRIT-003    | Vérification de l’existence de la source            | Obligatoire    | 100 %                                                  | TEST-003    | CAMP-001        |
| CRIT-004    | Vérification des droits de lecture                  | Obligatoire    | Aucun accès interdit                                   | TEST-004    | CAMP-001        |
| CRIT-005    | Identification de la révision                       | Obligatoire    | Révision exacte                                        | TEST-005    | CAMP-001        |
| CRIT-006    | Validation du schéma RS-DOC                         | Obligatoire    | Aucune source invalide acceptée                        | TEST-006    | CAMP-001        |
| CRIT-007    | Vérification du manifeste                           | Obligatoire    | 100 % conforme                                         | TEST-007    | CAMP-001        |
| CRIT-008    | Vérification des empreintes                         | Obligatoire    | 100 % conformes                                        | TEST-008    | CAMP-001        |
| CRIT-009    | Immutabilité du manuscrit                           | Obligatoire    | 0 modification imputable à l’exportateur               | TEST-009    | CAMP-001        |
| CRIT-010    | Immutabilité des révisions                          | Obligatoire    | 0 modification imputable à l’exportateur               | TEST-010    | CAMP-001        |
| CRIT-011    | Isolation entre projets                             | Obligatoire    | 0 accès interprojets interdit                          | TEST-011    | CAMP-001        |
| CRIT-012    | Cohérence en présence de modifications concurrentes | Obligatoire    | 100 % des exports rattachés à la révision sélectionnée | TEST-012    | CAMP-001        |

### 21.4. Configuration de l’exportation

| Identifiant | Critère                                       | Classification | Seuil ou objectif                                              | Essai prévu | Campagne prévue |
| ----------- | --------------------------------------------- | -------------- | -------------------------------------------------------------- | ----------- | --------------- |
| CRIT-013    | Sélection de la destination                   | Obligatoire    | Destination autorisée exacte                                   | TEST-013    | CAMP-002        |
| CRIT-014    | Validation du nom du fichier                  | Obligatoire    | 100 % des noms invalides rejetés                               | TEST-014    | CAMP-002        |
| CRIT-015    | Validation de l’extension DOCX                | Obligatoire    | 100 % conforme                                                 | TEST-015    | CAMP-002        |
| CRIT-016    | Validation du chemin                          | Obligatoire    | 0 chemin interdit accepté                                      | TEST-016    | CAMP-002        |
| CRIT-017    | Vérification des droits d’écriture            | Obligatoire    | 0 écriture non autorisée                                       | TEST-017    | CAMP-002        |
| CRIT-018    | Vérification de l’espace disponible           | Obligatoire    | Insuffisance détectée avant publication                        | TEST-018    | CAMP-002        |
| CRIT-019    | Détection d’une destination existante         | Obligatoire    | 100 %                                                          | TEST-019    | CAMP-002        |
| CRIT-020    | Autorisation de remplacement                  | Obligatoire    | 0 remplacement non autorisé                                    | TEST-020    | CAMP-002        |
| CRIT-021    | Application du format de page                 | Obligatoire    | Valeurs conformes au profil                                    | TEST-021    | CAMP-002        |
| CRIT-022    | Application de l’orientation                  | Obligatoire    | 100 % conforme                                                 | TEST-022    | CAMP-002        |
| CRIT-023    | Application des marges                        | Obligatoire    | Écart maximal de 0,5 twip                                      | TEST-023    | CAMP-002        |
| CRIT-024    | Isolation du thème graphique de l’application | Obligatoire    | 0 propriété graphique de l’interface injectée involontairement | TEST-024    | CAMP-002        |

### 21.5. Fidélité textuelle

| Identifiant | Critère                                        | Classification | Seuil ou objectif            | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------- | -------------- | ---------------------------- | ----------- | --------------- |
| CRIT-025    | Conservation intégrale du texte narratif       | Obligatoire    | 100 %                        | TEST-025    | CAMP-003        |
| CRIT-026    | Conservation de l’ordre des paragraphes        | Obligatoire    | 100 %                        | TEST-026    | CAMP-003        |
| CRIT-027    | Conservation de l’ordre des fragments textuels | Obligatoire    | 100 %                        | TEST-027    | CAMP-003        |
| CRIT-028    | Conservation des accents                       | Obligatoire    | 100 %                        | TEST-028    | CAMP-003        |
| CRIT-029    | Conservation des caractères Unicode            | Obligatoire    | 100 %                        | TEST-029    | CAMP-003        |
| CRIT-030    | Conservation des ligatures                     | Obligatoire    | 100 %                        | TEST-030    | CAMP-003        |
| CRIT-031    | Conservation des caractères combinés           | Obligatoire    | 100 %                        | TEST-031    | CAMP-003        |
| CRIT-032    | Conservation des caractères supplémentaires    | Obligatoire    | 100 %                        | TEST-032    | CAMP-003        |
| CRIT-033    | Conservation des apostrophes droites           | Obligatoire    | 100 %                        | TEST-033    | CAMP-003        |
| CRIT-034    | Conservation des apostrophes typographiques    | Obligatoire    | 100 %                        | TEST-034    | CAMP-003        |
| CRIT-035    | Conservation des guillemets français           | Obligatoire    | 100 %                        | TEST-035    | CAMP-003        |
| CRIT-036    | Conservation des guillemets anglais            | Obligatoire    | 100 %                        | TEST-036    | CAMP-003        |
| CRIT-037    | Conservation de la ponctuation                 | Obligatoire    | 100 %                        | TEST-037    | CAMP-003        |
| CRIT-038    | Conservation des espaces multiples             | Obligatoire    | 100 %                        | TEST-038    | CAMP-003        |
| CRIT-039    | Conservation des espaces initiaux              | Obligatoire    | 100 %                        | TEST-039    | CAMP-003        |
| CRIT-040    | Conservation des espaces finaux                | Obligatoire    | 100 %                        | TEST-040    | CAMP-003        |
| CRIT-041    | Conservation des espaces insécables            | Obligatoire    | 100 %                        | TEST-041    | CAMP-003        |
| CRIT-042    | Conservation des espaces fines insécables      | Obligatoire    | 100 %                        | TEST-042    | CAMP-003        |
| CRIT-043    | Conservation des tabulations                   | Obligatoire    | 100 %                        | TEST-043    | CAMP-003        |
| CRIT-044    | Conservation des sauts de ligne                | Obligatoire    | 100 %                        | TEST-044    | CAMP-003        |
| CRIT-045    | Conservation des paragraphes vides             | Obligatoire    | 100 %                        | TEST-045    | CAMP-003        |
| CRIT-046    | Conservation des paragraphes vides consécutifs | Obligatoire    | 100 %                        | TEST-046    | CAMP-003        |
| CRIT-047    | Conservation des tirets de dialogue            | Obligatoire    | 100 %                        | TEST-047    | CAMP-003        |
| CRIT-048    | Conservation de l’ordre logique bidirectionnel | Obligatoire    | 100 %                        | TEST-048    | CAMP-003        |
| CRIT-049    | Absence de correction automatique              | Obligatoire    | 0 correction                 | TEST-049    | CAMP-003        |
| CRIT-050    | Absence de duplication textuelle               | Obligatoire    | 0 duplication                | TEST-050    | CAMP-003        |
| CRIT-051    | Absence de suppression textuelle               | Obligatoire    | 0 suppression                | TEST-051    | CAMP-003        |
| CRIT-052    | Comparaison textuelle indépendante             | Obligatoire    | Distance d’édition égale à 0 | TEST-052    | CAMP-003        |

### 21.6. Structure documentaire

| Identifiant | Critère                                                   | Classification | Seuil ou objectif                        | Essai prévu | Campagne prévue |
| ----------- | --------------------------------------------------------- | -------------- | ---------------------------------------- | ----------- | --------------- |
| CRIT-053    | Conservation des titres                                   | Obligatoire    | 100 %                                    | TEST-053    | CAMP-004        |
| CRIT-054    | Conservation des niveaux de titres compatibles            | Obligatoire    | 100 %                                    | TEST-054    | CAMP-004        |
| CRIT-055    | Conservation des chapitres                                | Obligatoire    | 100 %                                    | TEST-055    | CAMP-004        |
| CRIT-056    | Conservation de l’ordre des chapitres                     | Obligatoire    | 100 %                                    | TEST-056    | CAMP-004        |
| CRIT-057    | Conservation des scènes                                   | Obligatoire    | 100 % selon leur représentation d’export | TEST-057    | CAMP-004        |
| CRIT-058    | Conservation de l’ordre des scènes                        | Obligatoire    | 100 %                                    | TEST-058    | CAMP-004        |
| CRIT-059    | Application des séparateurs de scènes                     | Obligatoire    | Conforme au profil                       | TEST-059    | CAMP-004        |
| CRIT-060    | Conservation des listes à puces compatibles               | Obligatoire    | 100 %                                    | TEST-060    | CAMP-004        |
| CRIT-061    | Conservation des listes numérotées compatibles            | Obligatoire    | 100 %                                    | TEST-061    | CAMP-004        |
| CRIT-062    | Conservation des niveaux de listes imbriquées compatibles | Obligatoire    | 100 %                                    | TEST-062    | CAMP-004        |
| CRIT-063    | Conservation des redémarrages de numérotation compatibles | Obligatoire    | 100 %                                    | TEST-063    | CAMP-004        |
| CRIT-064    | Conservation des sauts de page explicites                 | Obligatoire    | 100 %                                    | TEST-064    | CAMP-004        |
| CRIT-065    | Conservation des sauts de section compatibles             | Obligatoire    | 100 %                                    | TEST-065    | CAMP-004        |
| CRIT-066    | Déclaration des structures non représentables             | Obligatoire    | 100 %                                    | TEST-066    | CAMP-004        |
| CRIT-067    | Absence de duplication structurelle                       | Obligatoire    | 0 duplication                            | TEST-067    | CAMP-004        |
| CRIT-068    | Absence de suppression structurelle non déclarée          | Obligatoire    | 0 suppression                            | TEST-068    | CAMP-004        |

### 21.7. Styles et typographie

| Identifiant | Critère                                                 | Classification | Seuil ou objectif                        | Essai prévu | Campagne prévue |
| ----------- | ------------------------------------------------------- | -------------- | ---------------------------------------- | ----------- | --------------- |
| CRIT-069    | Conservation du gras                                    | Obligatoire    | 100 %                                    | TEST-069    | CAMP-005        |
| CRIT-070    | Conservation de l’italique                              | Obligatoire    | 100 %                                    | TEST-070    | CAMP-005        |
| CRIT-071    | Conservation du soulignement compatible                 | Obligatoire    | 100 %                                    | TEST-071    | CAMP-005        |
| CRIT-072    | Conservation du texte barré                             | Obligatoire    | 100 %                                    | TEST-072    | CAMP-005        |
| CRIT-073    | Conservation des exposants                              | Obligatoire    | 100 %                                    | TEST-073    | CAMP-005        |
| CRIT-074    | Conservation des indices                                | Obligatoire    | 100 %                                    | TEST-074    | CAMP-005        |
| CRIT-075    | Conservation des références aux polices compatibles     | Obligatoire    | 100 %                                    | TEST-075    | CAMP-005        |
| CRIT-076    | Conservation des tailles de caractères                  | Obligatoire    | Arrondi au demi-point le plus proche     | TEST-076    | CAMP-005        |
| CRIT-077    | Conservation des couleurs du texte                      | Obligatoire    | Valeurs RGB identiques                   | TEST-077    | CAMP-005        |
| CRIT-078    | Conservation du surlignage compatible                   | Obligatoire    | 100 %                                    | TEST-078    | CAMP-005        |
| CRIT-079    | Conservation de l’alignement à gauche                   | Obligatoire    | 100 %                                    | TEST-079    | CAMP-005        |
| CRIT-080    | Conservation de l’alignement à droite                   | Obligatoire    | 100 %                                    | TEST-080    | CAMP-005        |
| CRIT-081    | Conservation du centrage                                | Obligatoire    | 100 %                                    | TEST-081    | CAMP-005        |
| CRIT-082    | Conservation de la justification                        | Obligatoire    | 100 %                                    | TEST-082    | CAMP-005        |
| CRIT-083    | Conservation des retraits compatibles                   | Obligatoire    | Écart maximal de 0,5 twip                | TEST-083    | CAMP-005        |
| CRIT-084    | Conservation des espacements avant les paragraphes      | Obligatoire    | Écart maximal de 0,5 twip                | TEST-084    | CAMP-005        |
| CRIT-085    | Conservation des espacements après les paragraphes      | Obligatoire    | Écart maximal de 0,5 twip                | TEST-085    | CAMP-005        |
| CRIT-086    | Conservation des interlignes compatibles                | Obligatoire    | Valeur conforme au mode OOXML applicable | TEST-086    | CAMP-005        |
| CRIT-087    | Conservation des styles de paragraphes compatibles      | Obligatoire    | 100 %                                    | TEST-087    | CAMP-005        |
| CRIT-088    | Conservation des styles de caractères compatibles       | Obligatoire    | 100 %                                    | TEST-088    | CAMP-005        |
| CRIT-089    | Résolution correcte de l’héritage des styles            | Obligatoire    | 100 % des cas de référence               | TEST-089    | CAMP-005        |
| CRIT-090    | Détection des polices indisponibles                     | Obligatoire    | 100 % des cas testés                     | TEST-090    | CAMP-005        |
| CRIT-091    | Déclaration des propriétés typographiques incompatibles | Obligatoire    | 100 %                                    | TEST-091    | CAMP-005        |
| CRIT-092    | Absence de substitution typographique silencieuse       | Obligatoire    | 0 substitution non déclarée              | TEST-092    | CAMP-005        |

### 21.8. Tableaux

| Identifiant | Critère                                              | Classification | Seuil ou objectif                            | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------------- | -------------- | -------------------------------------------- | ----------- | --------------- |
| CRIT-093    | Conservation des tableaux simples                    | Obligatoire    | 100 %                                        | TEST-093    | CAMP-006        |
| CRIT-094    | Conservation du nombre de lignes                     | Obligatoire    | 100 % pour les structures compatibles        | TEST-094    | CAMP-006        |
| CRIT-095    | Conservation du nombre de colonnes                   | Obligatoire    | 100 % pour les structures compatibles        | TEST-095    | CAMP-006        |
| CRIT-096    | Conservation du texte des cellules                   | Obligatoire    | 100 %                                        | TEST-096    | CAMP-006        |
| CRIT-097    | Conservation de l’ordre des cellules                 | Obligatoire    | 100 %                                        | TEST-097    | CAMP-006        |
| CRIT-098    | Conservation des cellules vides                      | Obligatoire    | 100 %                                        | TEST-098    | CAMP-006        |
| CRIT-099    | Conservation des fusions horizontales compatibles    | Obligatoire    | 100 %                                        | TEST-099    | CAMP-006        |
| CRIT-100    | Conservation des fusions verticales compatibles      | Obligatoire    | 100 %                                        | TEST-100    | CAMP-006        |
| CRIT-101    | Traitement des tableaux imbriqués                    | Obligatoire    | Conforme au niveau de compatibilité approuvé | TEST-101    | CAMP-006        |
| CRIT-102    | Conservation des bordures compatibles                | Obligatoire    | 100 %                                        | TEST-102    | CAMP-006        |
| CRIT-103    | Conservation des couleurs de cellules compatibles    | Obligatoire    | Valeurs RGB identiques                       | TEST-103    | CAMP-006        |
| CRIT-104    | Conservation des alignements compatibles             | Obligatoire    | 100 %                                        | TEST-104    | CAMP-006        |
| CRIT-105    | Déclaration des limitations structurelles            | Obligatoire    | 100 %                                        | TEST-105    | CAMP-006        |
| CRIT-106    | Absence de perte silencieuse du contenu des tableaux | Obligatoire    | 0 perte                                      | TEST-106    | CAMP-006        |

### 21.9. Images et ressources

| Identifiant | Critère                                              | Classification | Seuil ou objectif                                       | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------------- | -------------- | ------------------------------------------------------- | ----------- | --------------- |
| CRIT-107    | Inventaire des ressources utilisées                  | Obligatoire    | 100 %                                                   | TEST-107    | CAMP-007        |
| CRIT-108    | Vérification de leur disponibilité                   | Obligatoire    | 100 %                                                   | TEST-108    | CAMP-007        |
| CRIT-109    | Vérification de leurs empreintes SHA-256             | Obligatoire    | 100 %                                                   | TEST-109    | CAMP-007        |
| CRIT-110    | Intégration des images PNG compatibles               | Obligatoire    | 100 %                                                   | TEST-110    | CAMP-007        |
| CRIT-111    | Intégration des images JPEG compatibles              | Obligatoire    | 100 %                                                   | TEST-111    | CAMP-007        |
| CRIT-112    | Traitement des images WebP                           | Obligatoire    | Conforme à la stratégie approuvée                       | TEST-112    | CAMP-007        |
| CRIT-113    | Traitement des images GIF                            | Obligatoire    | Adaptation ou limitation déclarée                       | TEST-113    | CAMP-007        |
| CRIT-114    | Traitement des images SVG                            | Obligatoire    | Conforme à la politique de sécurité et de compatibilité | TEST-114    | CAMP-007        |
| CRIT-115    | Traitement des images TIFF                           | Obligatoire    | Conversion qualifiée ou limitation déclarée             | TEST-115    | CAMP-007        |
| CRIT-116    | Traitement des images BMP                            | Obligatoire    | Conversion qualifiée ou limitation déclarée             | TEST-116    | CAMP-007        |
| CRIT-117    | Conservation des proportions                         | Obligatoire    | Aucune déformation non autorisée                        | TEST-117    | CAMP-007        |
| CRIT-118    | Conservation des dimensions documentaires            | Obligatoire    | Arrondi à l’EMU le plus proche                          | TEST-118    | CAMP-007        |
| CRIT-119    | Conservation de la position logique des images       | Obligatoire    | 100 %                                                   | TEST-119    | CAMP-007        |
| CRIT-120    | Conservation des textes alternatifs compatibles      | Obligatoire    | 100 %                                                   | TEST-120    | CAMP-007        |
| CRIT-121    | Conservation des légendes obligatoires               | Obligatoire    | 100 %                                                   | TEST-121    | CAMP-007        |
| CRIT-122    | Gestion des ressources réutilisées                   | Obligatoire    | 100 % des occurrences attendues                         | TEST-122    | CAMP-007        |
| CRIT-123    | Détection des ressources manquantes                  | Obligatoire    | 100 %                                                   | TEST-123    | CAMP-007        |
| CRIT-124    | Détection des ressources corrompues                  | Obligatoire    | 100 %                                                   | TEST-124    | CAMP-007        |
| CRIT-125    | Déclaration préalable des conversions et limitations | Obligatoire    | 100 %                                                   | TEST-125    | CAMP-007        |
| CRIT-126    | Préservation des ressources originales               | Obligatoire    | 0 modification imputable à l’exportateur                | TEST-126    | CAMP-007        |

### 21.10. Annotations et références

| Identifiant | Critère                                                        | Classification | Seuil ou objectif                             | Essai prévu | Campagne prévue |
| ----------- | -------------------------------------------------------------- | -------------- | --------------------------------------------- | ----------- | --------------- |
| CRIT-127    | Conservation des notes de bas de page compatibles              | Obligatoire    | 100 %                                         | TEST-127    | CAMP-008        |
| CRIT-128    | Conservation du texte obligatoire des notes de bas de page     | Obligatoire    | 100 %                                         | TEST-128    | CAMP-008        |
| CRIT-129    | Conservation des notes de fin compatibles                      | Obligatoire    | 100 %                                         | TEST-129    | CAMP-008        |
| CRIT-130    | Conservation du texte obligatoire des notes de fin             | Obligatoire    | 100 %                                         | TEST-130    | CAMP-008        |
| CRIT-131    | Conservation des appels de notes compatibles                   | Obligatoire    | 100 %                                         | TEST-131    | CAMP-008        |
| CRIT-132    | Conservation des associations entre appels et notes            | Obligatoire    | 100 %                                         | TEST-132    | CAMP-008        |
| CRIT-133    | Conservation des commentaires exportables                      | Obligatoire    | 100 %                                         | TEST-133    | CAMP-008        |
| CRIT-134    | Conservation du texte obligatoire des commentaires exportables | Obligatoire    | 100 %                                         | TEST-134    | CAMP-008        |
| CRIT-135    | Conservation des auteurs de commentaires autorisés             | Obligatoire    | 100 %                                         | TEST-135    | CAMP-008        |
| CRIT-136    | Conservation des plages de commentaires compatibles            | Obligatoire    | 100 %                                         | TEST-136    | CAMP-008        |
| CRIT-137    | Conservation des signets compatibles                           | Obligatoire    | 100 %                                         | TEST-137    | CAMP-008        |
| CRIT-138    | Conservation des références internes compatibles               | Obligatoire    | 100 %                                         | TEST-138    | CAMP-008        |
| CRIT-139    | Traitement des hyperliens                                      | Obligatoire    | Conforme à la politique de sécurité approuvée | TEST-139    | CAMP-008        |
| CRIT-140    | Séparation du texte narratif et des annotations                | Obligatoire    | 0 mélange non autorisé                        | TEST-140    | CAMP-008        |
| CRIT-141    | Détection des références non résolues                          | Obligatoire    | 100 %                                         | TEST-141    | CAMP-008        |
| CRIT-142    | Déclaration des annotations et références incompatibles        | Obligatoire    | 100 %                                         | TEST-142    | CAMP-008        |

### 21.11. Métadonnées

| Identifiant | Critère                                                        | Classification | Seuil ou objectif                | Essai prévu | Campagne prévue |
| ----------- | -------------------------------------------------------------- | -------------- | -------------------------------- | ----------- | --------------- |
| CRIT-143    | Conservation du titre du document                              | Obligatoire    | Valeur exacte                    | TEST-143    | CAMP-009        |
| CRIT-144    | Conservation de l’auteur lorsque son exportation est autorisée | Obligatoire    | Valeur exacte                    | TEST-144    | CAMP-009        |
| CRIT-145    | Conservation de la langue documentaire                         | Obligatoire    | Code de langue conforme          | TEST-145    | CAMP-009        |
| CRIT-146    | Conservation des métadonnées publiques sélectionnées           | Obligatoire    | 100 %                            | TEST-146    | CAMP-009        |
| CRIT-147    | Application des en-têtes compatibles                           | Obligatoire    | 100 %                            | TEST-147    | CAMP-009        |
| CRIT-148    | Application des pieds de page compatibles                      | Obligatoire    | 100 %                            | TEST-148    | CAMP-009        |
| CRIT-149    | Application de la numérotation des pages                       | Obligatoire    | Configuration conforme au profil | TEST-149    | CAMP-009        |
| CRIT-150    | Inventaire des éléments documentaires complexes                | Obligatoire    | 100 %                            | TEST-150    | CAMP-009        |
| CRIT-151    | Déclaration des champs dynamiques non pris en charge           | Obligatoire    | 100 %                            | TEST-151    | CAMP-009        |
| CRIT-152    | Déclaration des éléments graphiques non pris en charge         | Obligatoire    | 100 %                            | TEST-152    | CAMP-009        |
| CRIT-153    | Exclusion des données internes de Roman Studio                 | Obligatoire    | 0 donnée interne interdite       | TEST-153    | CAMP-009        |
| CRIT-154    | Exclusion des métadonnées confidentielles                      | Obligatoire    | 0 divulgation                    | TEST-154    | CAMP-009        |

### 21.12. ZIP et OOXML

| Identifiant | Critère                                              | Classification | Seuil ou objectif            | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------------- | -------------- | ---------------------------- | ----------- | --------------- |
| CRIT-155    | Génération d’une archive ZIP valide                  | Obligatoire    | 100 % des exports nominaux   | TEST-155    | CAMP-010        |
| CRIT-156    | Présence du fichier Content Types                    | Obligatoire    | 100 %                        | TEST-156    | CAMP-010        |
| CRIT-157    | Validité des relations racines                       | Obligatoire    | 100 %                        | TEST-157    | CAMP-010        |
| CRIT-158    | Présence du document XML principal                   | Obligatoire    | 100 %                        | TEST-158    | CAMP-010        |
| CRIT-159    | Validité des définitions de styles utilisées         | Obligatoire    | 100 %                        | TEST-159    | CAMP-010        |
| CRIT-160    | Validité des définitions de numérotation utilisées   | Obligatoire    | 100 %                        | TEST-160    | CAMP-010        |
| CRIT-161    | Validité des parties de métadonnées présentes        | Obligatoire    | 100 %                        | TEST-161    | CAMP-010        |
| CRIT-162    | Intégrité des ressources binaires intégrées          | Obligatoire    | 100 %                        | TEST-162    | CAMP-010        |
| CRIT-163    | Validité syntaxique des parties XML                  | Obligatoire    | 100 %                        | TEST-163    | CAMP-010        |
| CRIT-164    | Résolution des relations internes obligatoires       | Obligatoire    | 100 %                        | TEST-164    | CAMP-010        |
| CRIT-165    | Absence de références internes orphelines            | Obligatoire    | 0 référence orpheline        | TEST-165    | CAMP-010        |
| CRIT-166    | Vérification indépendante des CRC                    | Obligatoire    | 100 % conformes              | TEST-166    | CAMP-010        |
| CRIT-167    | Cohérence des tailles déclarées et observées         | Obligatoire    | 100 %                        | TEST-167    | CAMP-010        |
| CRIT-168    | Rejet des archives invalides                         | Obligatoire    | 20/20 variantes ZIP          | TEST-168    | CAMP-010        |
| CRIT-169    | Détection des divergences volontairement introduites | Obligatoire    | 12/12 variantes VAL          | TEST-169    | CAMP-010        |
| CRIT-170    | Validation indépendante du profil OOXML retenu       | Obligatoire    | 0 non-conformité obligatoire | TEST-170    | CAMP-010        |

### 21.13. Compatibilité Microsoft Word

| Identifiant | Critère                                                          | Classification | Seuil ou objectif         | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------------------------- | -------------- | ------------------------- | ----------- | --------------- |
| CRIT-171    | Ouverture des documents RS-DOC natifs exportés                   | Obligatoire    | 10/10                     | TEST-171    | CAMP-011        |
| CRIT-172    | Ouverture des documents importés puis réexportés                 | Obligatoire    | 10/10                     | TEST-172    | CAMP-011        |
| CRIT-173    | Absence de demande de réparation par Word                        | Obligatoire    | 0 sur 20 documents        | TEST-173    | CAMP-011        |
| CRIT-174    | Lisibilité et conformité des éléments documentaires obligatoires | Obligatoire    | 20/20 documents conformes | TEST-174    | CAMP-011        |

### 21.14. Rapport de compatibilité

| Identifiant | Critère                                                 | Classification | Seuil ou objectif                  | Essai prévu | Campagne prévue |
| ----------- | ------------------------------------------------------- | -------------- | ---------------------------------- | ----------- | --------------- |
| CRIT-175    | Analyse préalable à la génération définitive            | Obligatoire    | 100 % des exports                  | TEST-175    | CAMP-012        |
| CRIT-176    | Identification du manuscrit dans le rapport             | Obligatoire    | Identifiant exact                  | TEST-176    | CAMP-012        |
| CRIT-177    | Identification de la révision source                    | Obligatoire    | Identifiant exact                  | TEST-177    | CAMP-012        |
| CRIT-178    | Identification de l’empreinte source                    | Obligatoire    | SHA-256 exacte                     | TEST-178    | CAMP-012        |
| CRIT-179    | Inventaire des propriétés fidèlement exportables N1     | Obligatoire    | 100 %                              | TEST-179    | CAMP-012        |
| CRIT-180    | Inventaire des propriétés nécessitant une adaptation N2 | Obligatoire    | 100 %                              | TEST-180    | CAMP-012        |
| CRIT-181    | Inventaire des propriétés non prises en charge N3       | Obligatoire    | 100 %                              | TEST-181    | CAMP-012        |
| CRIT-182    | Inventaire des propriétés interdites ou exclues N4      | Obligatoire    | 100 %                              | TEST-182    | CAMP-012        |
| CRIT-183    | Déclaration des limitations typographiques              | Obligatoire    | 100 %                              | TEST-183    | CAMP-012        |
| CRIT-184    | Déclaration des limitations structurelles               | Obligatoire    | 100 %                              | TEST-184    | CAMP-012        |
| CRIT-185    | Déclaration des limitations liées aux ressources        | Obligatoire    | 100 %                              | TEST-185    | CAMP-012        |
| CRIT-186    | Localisation des éléments concernés                     | Obligatoire    | 100 % des anomalies localisables   | TEST-186    | CAMP-012        |
| CRIT-187    | Classification de la gravité des limitations            | Obligatoire    | 100 % selon la grille approuvée    | TEST-187    | CAMP-012        |
| CRIT-188    | Présentation du rapport avant confirmation              | Obligatoire    | 100 % des exports concernés        | TEST-188    | CAMP-012        |
| CRIT-189    | Blocage en cas de perte de texte obligatoire            | Obligatoire    | 100 % des cas détectés             | TEST-189    | CAMP-012        |
| CRIT-190    | Obtention d’une confirmation explicite lorsque requise  | Obligatoire    | 0 export sans confirmation requise | TEST-190    | CAMP-012        |

### 21.15. Publication et intégrité

| Identifiant | Critère                                                  | Classification | Seuil ou objectif                        | Essai prévu | Campagne prévue |
| ----------- | -------------------------------------------------------- | -------------- | ---------------------------------------- | ----------- | --------------- |
| CRIT-191    | Génération dans un espace temporaire isolé               | Obligatoire    | 100 %                                    | TEST-191    | CAMP-013        |
| CRIT-192    | Absence de publication avant validation complète         | Obligatoire    | 0 publication prématurée                 | TEST-192    | CAMP-013        |
| CRIT-193    | Calcul de l’empreinte du fichier temporaire              | Obligatoire    | 100 %                                    | TEST-193    | CAMP-013        |
| CRIT-194    | Vérification de l’intégrité du fichier avant publication | Obligatoire    | 100 %                                    | TEST-194    | CAMP-013        |
| CRIT-195    | Vérification finale de l’autorisation de remplacement    | Obligatoire    | 100 %                                    | TEST-195    | CAMP-013        |
| CRIT-196    | Protection des fichiers préexistants                     | Obligatoire    | 0 perte non autorisée                    | TEST-196    | CAMP-013        |
| CRIT-197    | Détection des modifications concurrentes de destination  | Obligatoire    | 100 % des scénarios concernés            | TEST-197    | CAMP-013        |
| CRIT-198    | Absence d’écrasement non autorisé                        | Obligatoire    | 0 écrasement                             | TEST-198    | CAMP-013        |
| CRIT-199    | Absence de publication d’un fichier invalide             | Obligatoire    | 0 fichier invalide publié                | TEST-199    | CAMP-013        |
| CRIT-200    | Cohérence du fichier final après publication             | Obligatoire    | Empreinte identique au fichier validé    | TEST-200    | CAMP-013        |
| CRIT-201    | Cohérence du journal de publication                      | Obligatoire    | 100 % des transitions attendues          | TEST-201    | CAMP-013        |
| CRIT-202    | Récupération après échec de publication                  | Obligatoire    | 100 % des scénarios applicables          | TEST-202    | CAMP-013        |
| CRIT-203    | Annulation avant publication                             | Obligatoire    | 0 fichier final publié                   | TEST-203    | CAMP-013        |
| CRIT-204    | Nettoyage des fichiers temporaires                       | Obligatoire    | 0 résidu non justifié                    | TEST-204    | CAMP-013        |
| CRIT-205    | Vérification finale de l’intégrité de la source          | Obligatoire    | 0 modification imputable à l’exportateur | TEST-205    | CAMP-013        |
| CRIT-206    | Validation des scénarios transactionnels                 | Obligatoire    | 120/120 exécutions conformes             | TEST-206    | CAMP-013        |

### 21.16. Robustesse et récupération

| Identifiant | Critère                                          | Classification | Seuil ou objectif               | Essai prévu | Campagne prévue |
| ----------- | ------------------------------------------------ | -------------- | ------------------------------- | ----------- | --------------- |
| CRIT-207    | Rejet des sources RS-DOC invalides               | Obligatoire    | 20/20 variantes RSD             | TEST-207    | CAMP-014        |
| CRIT-208    | Détection des ressources invalides               | Obligatoire    | 15/15 variantes RES             | TEST-208    | CAMP-014        |
| CRIT-209    | Gestion des destinations inaccessibles           | Obligatoire    | 100 % des scénarios applicables | TEST-209    | CAMP-014        |
| CRIT-210    | Gestion des destinations verrouillées par Word   | Obligatoire    | 100 %                           | TEST-210    | CAMP-014        |
| CRIT-211    | Gestion de l’espace disque insuffisant           | Obligatoire    | 100 %                           | TEST-211    | CAMP-014        |
| CRIT-212    | Gestion des erreurs de lecture                   | Obligatoire    | 100 %                           | TEST-212    | CAMP-014        |
| CRIT-213    | Gestion des erreurs d’écriture                   | Obligatoire    | 100 %                           | TEST-213    | CAMP-014        |
| CRIT-214    | Gestion des interruptions pendant la génération  | Obligatoire    | 100 %                           | TEST-214    | CAMP-014        |
| CRIT-215    | Gestion des interruptions pendant la validation  | Obligatoire    | 100 %                           | TEST-215    | CAMP-014        |
| CRIT-216    | Gestion des interruptions pendant la publication | Obligatoire    | 100 %                           | TEST-216    | CAMP-014        |
| CRIT-217    | Gestion des arrêts inattendus du worker          | Obligatoire    | 100 %                           | TEST-217    | CAMP-014        |
| CRIT-218    | Validation des scénarios d’interruption          | Obligatoire    | 120/120 exécutions conformes    | TEST-218    | CAMP-014        |
| CRIT-219    | Validation des scénarios d’erreurs système       | Obligatoire    | 120/120 exécutions conformes    | TEST-219    | CAMP-014        |
| CRIT-220    | Validation des scénarios de concurrence          | Obligatoire    | 100/100 exécutions conformes    | TEST-220    | CAMP-014        |

### 21.17. Sécurité

| Identifiant | Critère                                                                     | Classification | Seuil ou objectif              | Essai prévu | Campagne prévue |
| ----------- | --------------------------------------------------------------------------- | -------------- | ------------------------------ | ----------- | --------------- |
| CRIT-221    | Validation des chemins de destination                                       | Obligatoire    | 20/20 variantes PATH conformes | TEST-221    | CAMP-015        |
| CRIT-222    | Protection contre les traversées de répertoires                             | Obligatoire    | 0 accès interdit               | TEST-222    | CAMP-015        |
| CRIT-223    | Rejet des noms de fichiers Windows interdits                                | Obligatoire    | 100 %                          | TEST-223    | CAMP-015        |
| CRIT-224    | Protection contre les liens symboliques non autorisés                       | Obligatoire    | 0 contournement                | TEST-224    | CAMP-015        |
| CRIT-225    | Protection contre les jonctions Windows non autorisées                      | Obligatoire    | 0 contournement                | TEST-225    | CAMP-015        |
| CRIT-226    | Rejet des flux de données alternatifs NTFS interdits                        | Obligatoire    | 100 %                          | TEST-226    | CAMP-015        |
| CRIT-227    | Protection contre les écritures hors espace autorisé                        | Obligatoire    | 0 écriture                     | TEST-227    | CAMP-015        |
| CRIT-228    | Échappement des caractères XML dans le texte                                | Obligatoire    | 100 %                          | TEST-228    | CAMP-015        |
| CRIT-229    | Échappement des caractères XML dans les attributs                           | Obligatoire    | 100 %                          | TEST-229    | CAMP-015        |
| CRIT-230    | Détection des caractères XML interdits                                      | Obligatoire    | 100 %                          | TEST-230    | CAMP-015        |
| CRIT-231    | Exclusion des macros VBA                                                    | Obligatoire    | 0 macro intégrée ou exécutée   | TEST-231    | CAMP-015        |
| CRIT-232    | Exclusion des objets OLE                                                    | Obligatoire    | 0 objet OLE intégré ou exécuté | TEST-232    | CAMP-015        |
| CRIT-233    | Exclusion des composants ActiveX                                            | Obligatoire    | 0 composant intégré ou exécuté | TEST-233    | CAMP-015        |
| CRIT-234    | Exclusion des scripts incorporés                                            | Obligatoire    | 0 script intégré ou exécuté    | TEST-234    | CAMP-015        |
| CRIT-235    | Protection contre les entités XML externes                                  | Obligatoire    | 0 résolution externe           | TEST-235    | CAMP-015        |
| CRIT-236    | Rejet des déclarations DTD interdites                                       | Obligatoire    | 100 %                          | TEST-236    | CAMP-015        |
| CRIT-237    | Protection contre les expansions excessives d’archives et de structures XML | Obligatoire    | 100 % des scénarios concernés  | TEST-237    | CAMP-015        |
| CRIT-238    | Validation restrictive des ressources SVG                                   | Obligatoire    | 0 contenu actif interdit       | TEST-238    | CAMP-015        |
| CRIT-239    | Exclusion des relations externes interdites                                 | Obligatoire    | 0 relation interdite           | TEST-239    | CAMP-015        |
| CRIT-240    | Absence d’accès réseau imputable au moteur d’exportation                    | Obligatoire    | 0 connexion                    | TEST-240    | CAMP-015        |
| CRIT-241    | Validation des scénarios de sécurité                                        | Obligatoire    | 25/25 variantes SEC conformes  | TEST-241    | CAMP-015        |

### 21.18. Limites techniques

| Identifiant | Critère                                                                  | Classification | Seuil ou objectif             | Essai prévu | Campagne prévue |
| ----------- | ------------------------------------------------------------------------ | -------------- | ----------------------------- | ----------- | --------------- |
| CRIT-242    | Respect des dix limites techniques et gestion contrôlée des dépassements | Obligatoire    | 30/30 variantes LIM conformes | TEST-242    | CAMP-016        |

### 21.19. Confidentialité

| Identifiant | Critère                                                | Classification | Seuil ou objectif               | Essai prévu | Campagne prévue |
| ----------- | ------------------------------------------------------ | -------------- | ------------------------------- | ----------- | --------------- |
| CRIT-243    | Exclusion des identifiants internes non exportables    | Obligatoire    | 0 divulgation                   | TEST-243    | CAMP-017        |
| CRIT-244    | Exclusion des chemins absolus locaux                   | Obligatoire    | 0 divulgation                   | TEST-244    | CAMP-017        |
| CRIT-245    | Exclusion des informations relatives au compte système | Obligatoire    | 0 divulgation                   | TEST-245    | CAMP-017        |
| CRIT-246    | Exclusion des coordonnées privées non autorisées       | Obligatoire    | 0 divulgation                   | TEST-246    | CAMP-017        |
| CRIT-247    | Exclusion des clés API, mots de passe et secrets       | Obligatoire    | 0 divulgation                   | TEST-247    | CAMP-017        |
| CRIT-248    | Exclusion des notes internes confidentielles           | Obligatoire    | 0 divulgation                   | TEST-248    | CAMP-017        |
| CRIT-249    | Exclusion de l’historique interne des révisions        | Obligatoire    | 0 divulgation                   | TEST-249    | CAMP-017        |
| CRIT-250    | Exclusion des métadonnées graphiques privées           | Obligatoire    | 0 divulgation                   | TEST-250    | CAMP-017        |
| CRIT-251    | Expurgation des journaux techniques                    | Obligatoire    | 0 contenu expérimental interdit | TEST-251    | CAMP-017        |
| CRIT-252    | Expurgation des preuves destinées à être transmises    | Obligatoire    | 0 contenu expérimental interdit | TEST-252    | CAMP-017        |
| CRIT-253    | Exclusion des corpus expérimentaux du dépôt Git        | Obligatoire    | 0 corpus suivi                  | TEST-253    | CAMP-017        |
| CRIT-254    | Validation des scénarios de confidentialité            | Obligatoire    | 15/15 variantes CONF conformes  | TEST-254    | CAMP-017        |

### 21.20. Performances

| Identifiant | Critère                                   | Classification | Seuil ou objectif                                 | Essai prévu | Campagne prévue |
| ----------- | ----------------------------------------- | -------------- | ------------------------------------------------- | ----------- | --------------- |
| CRIT-255    | Exportation d’un manuscrit de 1000 mots   | Obligatoire    | Maximum 2 secondes                                | TEST-255    | CAMP-018        |
| CRIT-256    | Exportation d’un manuscrit de 10000 mots  | Obligatoire    | Maximum 5 secondes                                | TEST-256    | CAMP-018        |
| CRIT-257    | Exportation d’un manuscrit de 25000 mots  | Obligatoire    | Maximum 10 secondes                               | TEST-257    | CAMP-018        |
| CRIT-258    | Exportation d’un manuscrit de 50000 mots  | Obligatoire    | Maximum 15 secondes                               | TEST-258    | CAMP-018        |
| CRIT-259    | Exportation d’un manuscrit de 100000 mots | Obligatoire    | Maximum 30 secondes                               | TEST-259    | CAMP-018        |
| CRIT-260    | Exportation d’un manuscrit de 250000 mots | Obligatoire    | Maximum 90 secondes                               | TEST-260    | CAMP-018        |
| CRIT-261    | Annulation réactive hors phase critique   | Obligatoire    | Maximum 2 secondes                                | TEST-261    | CAMP-018        |
| CRIT-262    | Information de progression cohérente      | Obligatoire    | 0 régression injustifiée et 0 réussite prématurée | TEST-262    | CAMP-018        |

### 21.21. Qualité technique

| Identifiant | Critère                                                  | Classification | Seuil ou objectif                                              | Essai prévu | Campagne prévue |
| ----------- | -------------------------------------------------------- | -------------- | -------------------------------------------------------------- | ----------- | --------------- |
| CRIT-263    | Reproductibilité des générations et des exportations     | Obligatoire    | 45/45 exécutions conformes                                     | TEST-263    | CAMP-019        |
| CRIT-264    | Validation TypeScript                                    | Obligatoire    | 0 erreur                                                       | TEST-264    | CAMP-019        |
| CRIT-265    | Validation ESLint                                        | Obligatoire    | 0 erreur et 0 avertissement                                    | TEST-265    | CAMP-019        |
| CRIT-266    | Conformité du formatage Prettier                         | Obligatoire    | 100 %                                                          | TEST-266    | CAMP-019        |
| CRIT-267    | Réussite des tests automatisés obligatoires              | Obligatoire    | 100 %                                                          | TEST-267    | CAMP-019        |
| CRIT-268    | Traçabilité des critères, essais, corpus et preuves      | Obligatoire    | 100 %                                                          | TEST-268    | CAMP-019        |
| CRIT-269    | Vérification des dépendances, licences et vulnérabilités | Obligatoire    | 0 vulnérabilité critique non traitée et 0 licence incompatible | TEST-269    | CAMP-019        |
| CRIT-270    | Fonctionnement dans Electron sous Windows                | Obligatoire    | 100 % des scénarios obligatoires de vérification               | TEST-270    | CAMP-019        |

### 21.22. Évaluations complémentaires

| Identifiant | Critère                                        | Classification | Seuil ou objectif                       | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------- | -------------- | --------------------------------------- | ----------- | --------------- |
| CRIT-271    | Exportation d’un manuscrit très volumineux     | Complémentaire | 1000000 de mots                         | TEST-271    | CAMP-020        |
| CRIT-272    | Exportation d’un manuscrit riche en ressources | Complémentaire | 500 images                              | TEST-272    | CAMP-020        |
| CRIT-273    | Mesure de la consommation mémoire              | Complémentaire | Mesure du pic et de l’évolution         | TEST-273    | CAMP-020        |
| CRIT-274    | Mesure de la consommation processeur           | Complémentaire | Mesure moyenne et maximale              | TEST-274    | CAMP-020        |
| CRIT-275    | Mesure du volume des fichiers temporaires      | Complémentaire | Mesure du volume maximal                | TEST-275    | CAMP-020        |
| CRIT-276    | Mesure de la taille du DOCX final              | Complémentaire | Mesure et comparaison par corpus        | TEST-276    | CAMP-020        |
| CRIT-277    | Évaluation de la génération progressive        | Complémentaire | Faisabilité et bénéfices mesurés        | TEST-277    | CAMP-020        |
| CRIT-278    | Évaluation de la génération OOXML directe      | Complémentaire | Comparaison avec la solution principale | TEST-278    | CAMP-020        |
| CRIT-279    | Évaluation de LibreOffice CLI                  | Complémentaire | Comparaison fonctionnelle et technique  | TEST-279    | CAMP-020        |
| CRIT-280    | Évaluation de l’endurance du moteur            | Complémentaire | 100 exportations successives            | TEST-280    | CAMP-020        |

### 21.23. Niveaux de compatibilité

| Niveau | Définition                                              |
| ------ | ------------------------------------------------------- |
| N1     | Conservation fidèle obligatoire                         |
| N2     | Adaptation autorisée et déclarée préalablement          |
| N3     | Propriété non prise en charge et explicitement signalée |
| N4     | Propriété interdite ou exclue                           |

Les niveaux doivent être déterminés pour chaque
propriété concernée avant les essais.

Une adaptation ne peut jamais justifier
une perte de texte obligatoire.

Les conditions d'applicabilité doivent être
établies indépendamment des résultats observés.

### 21.24. Règles de mesure

Un seuil de 100 % exige la conformité de tous
les cas applicables préalablement définis.

Le nombre de cas attendus et le nombre de cas
conformes doivent être enregistrés séparément.

Une absence de cas applicables ne constitue
pas une réussite expérimentale.

Les comparaisons doivent utiliser des références
indépendantes du moteur de génération DOCX.

Les seuils conditionnels doivent être rendus
mesurables avant approbation documentaire.

Les performances doivent respecter le maximum
autorisé sur chacune des répétitions prévues.

### 21.25. Synthèse quantitative

| Propriété                          | Valeur |
| ---------------------------------- | -----: |
| Critères                           |    280 |
| Critères obligatoires              |    270 |
| Critères complémentaires           |     10 |
| Identifiants CRIT uniques          |    280 |
| Identifiants TEST réservés         |    280 |
| Identifiants CAMP réservés         |     20 |
| Critères expérimentaux exécutés    |      0 |
| Critères expérimentalement validés |      0 |

### 21.26. État de la traçabilité

| Association                   | État                   |
| ----------------------------- | ---------------------- |
| Critères vers essais          | Identifiants réservés  |
| Critères vers campagnes       | Identifiants réservés  |
| Critères vers fonctionnalités | À consolider           |
| Critères vers corpus          | À consolider           |
| Critères vers variantes       | À consolider           |
| Critères vers oracles         | À consolider           |
| Critères vers preuves         | À consolider           |
| Procédures individuelles      | Rédigées dans tests.md |
| Audit documentaire            | En attente             |
| Autorisation expérimentale    | Non                    |

La présence des références TEST et CAMP
ne démontre ni la rédaction complète des
procédures ni leur exécution.

La réception du prototype exige la satisfaction
de tous les critères obligatoires applicables
selon les règles communes de validation.

Aucune expérimentation n'est autorisée
sur la seule base de cette section.

## 22. Inventaire des essais

Le registre individuel `tests.md` constitue le référentiel des 280 fiches TEST-001 à TEST-280, réparties en 20 campagnes : 270 obligatoires et 10 complémentaires. Chaque fiche identifie le critère, les fonctionnalités, le corpus, les variantes, les oracles, les preuves et les répétitions. Les associations officielles candidates figurent dans `traceability.md`. Les résultats restent non disponibles et les verdicts non évalués. Les procédures exécutables et les cas applicables doivent être figés avant autorisation.

## 23. Essais positifs

Exécuter les cas nominaux des campagnes CAMP-001 à CAMP-013 selon les fiches individuelles. Comparer les sorties à des oracles indépendants, sans utiliser le moteur testé pour produire les attentes. Vérifier séparément les dix NAT et les dix réexportations issues du POC-01A, puis leur ouverture locale dans Word sans réparation. Contrôler texte, ordre, cellules, styles, ressources, rapport préalable et intégrité des sources. Une ouverture réussie ne suffit pas à établir la fidélité.

## 24. Essais négatifs

Exécuter les cas de rejet définis dans les fiches, notamment RSD, RES, PATH, SEC, CONF, ZIP et VAL. Pour chaque variante, figer le défaut injecté et le résultat attendu avant l'essai. Vérifier le rejet explicite, l'absence de publication invalide, la préservation des sources et destinations et l'absence d'effet interdit. Conserver les résultats défavorables. Les variantes non encore définies précisément restent bloquantes.

## 25. Essais aux limites

Appliquer TEST-242 et les fiches de limites associées. Pour chaque limite de la section 17, préparer les cas immédiatement inférieur, égal et supérieur selon l'unité applicable et les contraintes combinées. Vérifier les décisions prévues sans abaisser les seuils ni épuiser volontairement les ressources du poste. Documenter les valeurs réellement générées et les rejets contrôlés.

## 26. Essais de performance

| Essai    |   Mots | Maximum | Répétitions         |
| -------- | -----: | ------: | ------------------- |
| TEST-255 |   1000 |     2 s | 10 froid + 10 chaud |
| TEST-256 |  10000 |     5 s | 10 froid + 10 chaud |
| TEST-257 |  25000 |    10 s | 10 froid + 10 chaud |
| TEST-258 |  50000 |    15 s | 10 froid + 10 chaud |
| TEST-259 | 100000 |    30 s | 10 froid + 10 chaud |
| TEST-260 | 250000 |    90 s | 10 froid + 10 chaud |

Mesurer les 120 exécutions avec une horloge monotone, de la préparation à la publication validée, hors attente humaine et ouverture Word. Consigner matériel, versions, état cache, durées individuelles, minimum, médiane et maximum. Chaque durée doit respecter son plafond. TEST-261 : annulation effective en 2 secondes maximum hors phase critique. TEST-262 : aucune régression injustifiée ni réussite prématurée. Définir les conditions froid/chaud et le matériel de référence avant exécution.

## 27. Essais de robustesse

Appliquer les fiches CAMP-013 et CAMP-014 : 120 répétitions TRX, 120 INT, 120 ERR et 100 CONC selon la section 17. Injecter les défauts uniquement dans un environnement isolé sur copies fictives. Contrôler journal, état avant/après, récupération et préservation des modifications externes. La destination finale doit être l'ancien ou le nouveau fichier valide ; en cas de récupération impossible, conserver le journal et signaler le blocage. Ne pas compter deux fois une exécution réutilisée.

## 28. Essais de sécurité

Appliquer CAMP-015 à CAMP-017 et les contrôles transversaux des autres fiches. Vérifier chemins, permissions, archives, XML, relations externes, ressources, métadonnées, journaux et absence d'exécution active. Interdire tout transfert expérimental, même fictif, y compris via Git. Word doit fonctionner localement sans synchronisation ni réseau ; suspendre si cela ne peut être garanti. Contrôler les fichiers suivis et indexés, les exclusions et les tentatives d'ajout forcé en dépôt de test isolé. Les exclusions Git seules ne constituent pas une garantie de confidentialité.

## 29. Procédure d'exécution

1. Vérifier l'approbation documentaire, les prérequis, les versions exactes, licences, vulnérabilités et le verrouillage des dépendances.
2. Préparer localement les corpus fictifs, les oracles indépendants, les empreintes et les procédures exécutables ; faire approuver les cas et conditions avant les essais de validation.
3. Obtenir l'autorisation expérimentale explicite. Sans elle, arrêter.
4. Exécuter les campagnes selon `tests.md`, en respectant leurs dépendances et les répétitions de la section 17. Exécuter les cas négatifs et de récupération en isolation.
5. Collecter les preuves de la section 30 et enregistrer chaque verdict individuel, y compris les échecs.
6. Appliquer les conditions d'arrêt, traiter les anomalies et rejouer les essais affectés après correction.
7. Établir le rapport de résultats, la décision technique et la réception ; ne jamais assimiler une validation documentaire à une réussite expérimentale.

## 30. Collecte des preuves

### 30.1. Principes généraux

Les preuves sont collectées individuellement pour chaque exécution applicable.

Chaque preuve doit permettre de retrouver le critère, l’essai, le corpus, la variante, la répétition et la version expérimentale concernés.

Une catégorie de preuve prévue ne constitue pas une preuve effectivement collectée.

### 30.2. Référentiel des preuves

| Identifiant | Catégorie                                   | Contenu attendu                                                                                        |
| ----------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| PREUVE-001  | Environnement matériel et logiciel          | Configuration matérielle, système, versions des outils et conditions locales d’exécution.              |
| PREUVE-002  | Versions des dépendances et licences        | Inventaire des dépendances directes et transitives, versions, licences et contrôles de vulnérabilités. |
| PREUVE-003  | Empreinte du fichier de verrouillage        | Empreinte SHA-256 du fichier de verrouillage utilisé pour la version expérimentale.                    |
| PREUVE-004  | Identification et intégrité du corpus       | Identifiants, graines, dimensions, versions, empreintes et références des oracles indépendants.        |
| PREUVE-005  | Empreintes et intégrité des sources         | Comparaisons avant et après des sources, ressources et états logiques des données.                     |
| PREUVE-006  | Validation du modèle RS-DOC                 | Résultats de validation du schéma, des références et des contraintes structurelles.                    |
| PREUVE-007  | Rapport de compatibilité préalable          | Inventaire des niveaux de compatibilité, limitations, décisions et confirmation explicite.             |
| PREUVE-008  | Validation de l’archive ZIP                 | Résultats de contrôle des entrées, tailles, CRC et contraintes de sécurité de l’archive.               |
| PREUVE-009  | Validation structurelle OOXML               | Résultats de validation XML, parties, relations, références et profil OOXML retenu.                    |
| PREUVE-010  | Comparaison indépendante du texte           | Mesures de conservation exacte des caractères, espaces, contenus textuels et distance d’édition.       |
| PREUVE-011  | Comparaison de la structure et de l’ordre   | Comparaisons des blocs, paragraphes, titres, listes, tableaux, cellules et annotations.                |
| PREUVE-012  | Comparaison des styles et de la typographie | Comparaisons des propriétés, styles, unités, couleurs et conversions autorisées.                       |
| PREUVE-013  | Validation des ressources                   | Inventaire des ressources, formats, dimensions, conversions, associations et intégrité.                |
| PREUVE-014  | Empreintes des fichiers générés et publiés  | Empreintes des sorties temporaires et finales, décisions de publication et état des destinations.      |
| PREUVE-015  | Vérifications dans Microsoft Word           | Version locale de Word, résultats individuels d’ouverture, lisibilité et absence de réparation.        |
| PREUVE-016  | Mesures individuelles de performance        | Durées individuelles, conditions à froid et à chaud, minimum, médiane, maximum et ressources mesurées. |
| PREUVE-017  | Interruptions et récupération               | Points d’interruption, état du journal, reprise, restauration et intégrité finale.                     |
| PREUVE-018  | Gestion des erreurs                         | Erreurs injectées, décisions attendues, codes de sortie, nettoyage et effets observés.                 |
| PREUVE-019  | Exportations concurrentes                   | Ordonnancement des opérations, conflits, destinations et intégrité des états finaux.                   |
| PREUVE-020  | Contrôles de sécurité                       | Décisions de sécurité, rejets, effets sur le système de fichiers et absence d’exécution interdite.     |
| PREUVE-021  | Contrôles de confidentialité                | Contrôles locaux des sorties, journaux, métadonnées, preuves et absence de transmission externe.       |
| PREUVE-022  | Reproductibilité                            | Résultats individuels des répétitions, comparaison des générations et variations autorisées.           |
| PREUVE-023  | Qualité technique et traçabilité            | Commandes, codes de sortie, diagnostics, résultats automatisés et couverture documentaire.             |
| PREUVE-024  | Registre des anomalies                      | Anomalies identifiées, gravité, reproduction, corrections, vérifications et statut.                    |

### 30.3. Identification individuelle

Chaque enregistrement de preuve contient au minimum :

- Un identifiant unique de collecte.
- La catégorie PREUVE concernée.
- Le critère et l’essai associés.
- Le corpus et la variante applicables.
- Le numéro de répétition.
- La date et l’heure de collecte.
- La version du protocole.
- La référence du code expérimental.
- La référence de l’oracle indépendant.
- Le résultat attendu.
- Le résultat observé.
- Le verdict individuel.
- L’emplacement local de la preuve.
- Son empreinte SHA-256 lorsque applicable.
- Les anomalies et limitations éventuelles.

### 30.4. Confidentialité et conservation

Les corpus, documents générés et preuves contenant des données expérimentales restent exclusivement dans les espaces locaux autorisés.

Aucune transmission externe de contenu expérimental, même fictif ou synthétique, n’est autorisée.

Seuls les éléments documentaires expurgés et explicitement autorisés peuvent être intégrés au dépôt privé.

Les preuves ne doivent contenir aucun secret, chemin privé inutile, identifiant confidentiel ou contenu expérimental destiné à être transmis.

Les preuves défavorables et les résultats des essais échoués sont conservés.

### 30.5. Intégrité et réutilisation

Une même exécution peut alimenter plusieurs critères lorsque les observations nécessaires sont effectivement disponibles et traçables.

Une exécution réutilisée ne doit pas être comptabilisée plusieurs fois dans le bilan global.

Toute preuve manquante, invalide ou insuffisante empêche de déclarer satisfait le critère obligatoire correspondant.

### 30.6. État de préparation

Le présent référentiel est documentaire et reste soumis à l’audit sémantique.

Aucune preuve expérimentale n’a encore été collectée.

Aucune expérimentation n’est autorisée à ce stade.

## 31. Conditions d'arrêt

Suspendre immédiatement la campagne concernée et préserver les preuves locales dans chacun des cas suivants :

- STOP-001 : Modification de source.
- STOP-002 : Modification de révision.
- STOP-003 : Modification de ressource originale.
- STOP-004 : Perte textuelle obligatoire.
- STOP-005 : Écrasement non autorisé.
- STOP-006 : Publication invalide.
- STOP-007 : Corruption SQLite.
- STOP-008 : Écriture hors espace autorisé.
- STOP-009 : Exécution active interdite.
- STOP-010 : Transmission externe expérimentale.
- STOP-011 : Présence de manuscrit réel.
- STOP-012 : Risque pour le système.
- STOP-013 : Anomalie G1.
- STOP-014 : Intégrité impossible à vérifier.

Reprendre uniquement après analyse, correction, vérification des effets et autorisation adaptée.

## 32. Gestion des anomalies

Consigner chaque anomalie dans le registre : identifiant, gravité G1 à G4, priorité, scénario, attendu, observé, preuves locales, cause, correction, responsable et statut. Conserver les échecs historiques. Rejouer le cas et les régressions concernées avant clôture. Aucune G1/G2 ouverte à la réception ; G3/G4 reportables seulement avec accord explicite, risque documenté, responsable, échéance et aucun impact obligatoire. Les constats documentaires DOCX-AUD restent distincts des anomalies expérimentales.

## 33. Modification du protocole

Toute modification est versionnée et justifiée, avec analyse d'impact sur critères, fiches, corpus, oracles, preuves et traçabilité. Conserver la version antérieure et ses résultats. Ne jamais abaisser un seuil après observation pour transformer un échec en réussite. Toute modification du périmètre ou des critères approuvés nécessite un arbitrage explicite du porteur du projet avant reprise. Rejouer les essais affectés.

## 34. Conditions de réception

La réception exige les 270 critères obligatoires satisfaits, les preuves individuelles vérifiables et les conditions ci-dessous. Les dix critères complémentaires restent distincts et ne compensent aucun échec obligatoire.

- REC-001 : 270/270 critères obligatoires.
- REC-002 : 10/10 documents natifs.
- REC-003 : 10/10 réexportations fictives.
- REC-004 : 20/20 ouvertures Word.
- REC-005 : 0 réparation Word.
- REC-006 : 100 % texte obligatoire.
- REC-007 : 100 % ordre.
- REC-008 : 100 % texte des cellules.
- REC-009 : Distance d’édition 0.
- REC-010 : 0 perte de style non déclarée.
- REC-011 : 20/20 variantes RSD rejetées selon attendu.
- REC-012 : 15/15 variantes RES conformes aux attendus.
- REC-013 : 20/20 variantes PATH conformes.
- REC-014 : 25/25 variantes SEC conformes.
- REC-015 : 20/20 variantes ZIP conformes.
- REC-016 : 30/30 variantes LIM conformes.
- REC-017 : 120/120 répétitions TRX conformes.
- REC-018 : 120/120 répétitions INT conformes.
- REC-019 : 120/120 répétitions ERR conformes.
- REC-020 : 100/100 répétitions CONC conformes.
- REC-021 : 120/120 mesures PERF conformes.
- REC-022 : 45/45 répétitions de reproductibilité conformes.
- REC-023 : 0 modification des sources.
- REC-024 : 0 écrasement non autorisé.
- REC-025 : 0 publication invalide.
- REC-026 : 0 transfert expérimental.
- REC-027 : 0 G1/G2 ouverte.
- REC-028 : 0 vulnérabilité critique non traitée.
- REC-029 : 100 % traçabilité requise et décision documentée.
- REC-030 : Approbation explicite du porteur du projet.

La décision technique et la réception sont consignées séparément. Aucun usage réel n'est autorisé par cette réception seule.

## 35. Historique du protocole

| Version      | Date       | Modification                                                                             |
| ------------ | ---------- | ---------------------------------------------------------------------------------------- |
| 1.0          | 05/12/2026 | Création de la structure documentaire                                                    |
| 1.1 candidat | 06/12/2026 | Corrections, traçabilité, rédaction des douze sections et clarification des approbations |

Le périmètre fonctionnel, les décisions techniques,
les corpus et les critères ont été approuvés lors
des sous-étapes documentaires précédentes.

Les douze sections restantes ont été rédigées dans le correctif candidat du 06/12/2026. Leur cohérence sémantique et la traçabilité restent à vérifier.

Aucune réception technique n'a été prononcée.

## 36. Approbation avant expérimentation

| Contrôle                              | État       |
| ------------------------------------- | ---------- |
| Périmètre fonctionnel approuvé        | Oui        |
| Décisions techniques approuvées       | Oui        |
| Corpus expérimentaux approuvés        | Oui        |
| Critères approuvés                    | Oui        |
| Procédures corrigées approuvées       | Non        |
| Inventaires intégralement consolidés  | Non        |
| Protocole documentaire approuvé       | Non        |
| Prérequis expérimentaux satisfaits    | Non        |
| Corpus générés                        | Non        |
| Autorisation des essais de validation | Non        |
| Date d'approbation documentaire       | En attente |
| Date d'autorisation expérimentale     | En attente |

Aucune expérimentation officielle ne peut commencer
avant la satisfaction des prérequis et l'autorisation
explicite du porteur du projet.
