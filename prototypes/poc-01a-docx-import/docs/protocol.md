# POC-01A — Protocole expérimental

## 1. Identification

| Propriété                  | Valeur                               |
| -------------------------- | ------------------------------------ |
| Projet                     | Roman Studio                         |
| Prototype                  | POC-01A                              |
| Objet                      | Importation DOCX                     |
| Version                    | 1.0                                  |
| Statut                     | Approuvé — préparation expérimentale |
| Date de création           | 04/12/2026                           |
| Date de validation         | 05/12/2026                           |
| Lot                        | L02                                  |
| Version cible              | V0.1                                 |
| Autorisation expérimentale | Non                                  |

## 2. Objet du protocole

Évaluer la faisabilité technique d’une importation DOCX
locale, sécurisée, fidèle et non destructive.

Le prototype doit conserver intégralement le texte principal,
son ordre et le texte des cellules des tableaux.

Les incompatibilités doivent être identifiées et signalées
avant toute activation du manuscrit importé.

## 3. Problématique technique

Le format DOCX repose sur une archive ZIP contenant
des composants OOXML et des ressources associées.

La conversion doit distinguer la fidélité textuelle,
la fidélité structurelle et la fidélité graphique.

Une conversion visuellement imparfaite ne doit jamais
masquer une perte de texte ou une altération du document.

## 4. Références documentaires

- Cahier des charges Roman Studio V5.0.
- Plan de pilotage V0.3.
- Matrice de pilotage V0.3 revue.
- Conventions communes des prototypes.
- Règles communes de validation expérimentale.
- Périmètre fonctionnel approuvé : [scope.md](scope.md).

Empreinte SHA-256 du périmètre : `47f960e81354b42638106d8a594016b4fd1bb60f29851e08f492dee0636c130c`.

## 5. Exigences concernées

- REQ-FUN-031.01 : inventaire documentaire.
- REQ-FUN-031.02 : préparation isolée et annulation.
- REQ-FUN-031.03 : rapport des incompatibilités.

La couverture complète des exigences reste à vérifier
avant autorisation des essais de validation.

## 6. Hypothèses expérimentales

- Une approche hybride Mammoth et OOXML est envisageable.
- Le texte peut être contrôlé par un oracle indépendant.
- Les composants incompatibles peuvent être inventoriés.
- Le document original peut être préservé.
- Une activation transactionnelle peut être réalisée.

Ces hypothèses ne constituent pas des résultats expérimentaux.

## 7. Périmètre inclus

Le périmètre suivant reprend les 182 fonctionnalités
approuvées le 04/12/2026.

Il est issu de la reconstruction fonctionnelle approuvée
et conservée dans scope.md.

| Identifiant | Fonctionnalité                                              | Priorité       |
| ----------- | ----------------------------------------------------------- | -------------- |
| IMP-001     | Sélection du document source                                | Obligatoire    |
| IMP-002     | Vérification de son existence                               | Obligatoire    |
| IMP-003     | Vérification des permissions de lecture                     | Obligatoire    |
| IMP-004     | Identification du format réel                               | Obligatoire    |
| IMP-005     | Contrôle de l’extension du fichier                          | Obligatoire    |
| IMP-006     | Ouverture du document en lecture seule                      | Obligatoire    |
| IMP-007     | Calcul de son empreinte SHA-256 initiale                    | Obligatoire    |
| IMP-008     | Création d’une copie indépendante du document original      | Obligatoire    |
| IMP-009     | Vérification de l’empreinte du document après importation   | Obligatoire    |
| IMP-010     | Détection des modifications concurrentes du document source | Obligatoire    |
| IMP-011     | Lecture de l’archive ZIP                                    | Obligatoire    |
| IMP-012     | Analyse des types de contenus OOXML                         | Obligatoire    |
| IMP-013     | Analyse des relations OOXML                                 | Obligatoire    |
| IMP-014     | Identification du document principal                        | Obligatoire    |
| IMP-015     | Identification des définitions de styles                    | Obligatoire    |
| IMP-016     | Identification des propriétés documentaires                 | Obligatoire    |
| IMP-017     | Identification des définitions de numérotation              | Obligatoire    |
| IMP-018     | Identification des paramètres documentaires                 | Obligatoire    |
| IMP-019     | Inventaire des composants XML                               | Obligatoire    |
| IMP-020     | Détection des composants manquants                          | Obligatoire    |
| IMP-021     | Détection des relations invalides                           | Obligatoire    |
| IMP-022     | Inventaire des composants non pris en charge                | Obligatoire    |
| IMP-023     | Extraction exhaustive du texte principal                    | Obligatoire    |
| IMP-024     | Conservation de l’ordre des paragraphes                     | Obligatoire    |
| IMP-025     | Conservation de l’ordre des fragments textuels              | Obligatoire    |
| IMP-026     | Conservation des caractères accentués                       | Obligatoire    |
| IMP-027     | Conservation des caractères Unicode                         | Obligatoire    |
| IMP-028     | Conservation des espaces significatives                     | Obligatoire    |
| IMP-029     | Conservation des espaces insécables                         | Obligatoire    |
| IMP-030     | Conservation des tabulations                                | Obligatoire    |
| IMP-031     | Conservation des sauts de ligne                             | Obligatoire    |
| IMP-032     | Conservation des paragraphes vides                          | Obligatoire    |
| IMP-033     | Conservation de la ponctuation                              | Obligatoire    |
| IMP-034     | Conservation des caractères spéciaux                        | Obligatoire    |
| IMP-035     | Conservation de la structure des dialogues                  | Obligatoire    |
| IMP-036     | Absence de correction automatique du texte                  | Obligatoire    |
| IMP-037     | Absence de duplication du contenu                           | Obligatoire    |
| IMP-038     | Comparaison avec un oracle textuel indépendant              | Obligatoire    |
| IMP-039     | Identification des titres                                   | Obligatoire    |
| IMP-040     | Identification des niveaux de titres                        | Obligatoire    |
| IMP-041     | Identification des chapitres potentiels                     | Obligatoire    |
| IMP-042     | Identification des séparateurs de scènes                    | Obligatoire    |
| IMP-043     | Conservation de l’ordre des chapitres                       | Obligatoire    |
| IMP-044     | Conservation de l’ordre des scènes                          | Obligatoire    |
| IMP-045     | Identification des listes à puces                           | Obligatoire    |
| IMP-046     | Identification des listes numérotées                        | Obligatoire    |
| IMP-047     | Identification des listes imbriquées                        | Obligatoire    |
| IMP-048     | Identification des sauts de page                            | Obligatoire    |
| IMP-049     | Identification des sauts de section                         | Obligatoire    |
| IMP-050     | Signalement des structures ambiguës                         | Obligatoire    |
| IMP-051     | Conservation du gras                                        | Obligatoire    |
| IMP-052     | Conservation de l’italique                                  | Obligatoire    |
| IMP-053     | Conservation du soulignement                                | Obligatoire    |
| IMP-054     | Conservation du texte barré                                 | Obligatoire    |
| IMP-055     | Identification des exposants                                | Obligatoire    |
| IMP-056     | Identification des indices                                  | Obligatoire    |
| IMP-057     | Identification des familles de polices                      | Obligatoire    |
| IMP-058     | Identification des tailles de caractères                    | Obligatoire    |
| IMP-059     | Identification des couleurs de texte                        | Obligatoire    |
| IMP-060     | Identification du surlignage                                | Obligatoire    |
| IMP-061     | Identification des alignements                              | Obligatoire    |
| IMP-062     | Identification des retraits                                 | Obligatoire    |
| IMP-063     | Identification des espacements                              | Obligatoire    |
| IMP-064     | Identification des interlignes                              | Obligatoire    |
| IMP-065     | Identification des styles nommés                            | Obligatoire    |
| IMP-066     | Identification des styles hérités                           | Obligatoire    |
| IMP-067     | Conversion des styles compatibles avec RS-DOC               | Obligatoire    |
| IMP-068     | Signalement des styles non pris en charge                   | Obligatoire    |
| IMP-069     | Inventaire des tableaux                                     | Obligatoire    |
| IMP-070     | Extraction du texte des cellules                            | Obligatoire    |
| IMP-071     | Conservation de l’ordre des cellules                        | Obligatoire    |
| IMP-072     | Identification des lignes et colonnes                       | Obligatoire    |
| IMP-073     | Identification des cellules fusionnées                      | Obligatoire    |
| IMP-074     | Identification des tableaux imbriqués                       | Obligatoire    |
| IMP-075     | Identification des styles de tableaux                       | Obligatoire    |
| IMP-076     | Signalement des limitations de conversion des tableaux      | Obligatoire    |
| IMP-077     | Inventaire des images                                       | Obligatoire    |
| IMP-078     | Extraction des images compatibles                           | Obligatoire    |
| IMP-079     | Identification des formats des images                       | Obligatoire    |
| IMP-080     | Préservation des données binaires originales                | Obligatoire    |
| IMP-081     | Vérification des empreintes des images                      | Obligatoire    |
| IMP-082     | Identification des dimensions des images                    | Obligatoire    |
| IMP-083     | Identification de leur position documentaire                | Obligatoire    |
| IMP-084     | Extraction des textes alternatifs                           | Obligatoire    |
| IMP-085     | Identification des légendes                                 | Obligatoire    |
| IMP-086     | Détection des images manquantes                             | Obligatoire    |
| IMP-087     | Identification des ressources externes                      | Obligatoire    |
| IMP-088     | Signalement des ressources incompatibles                    | Obligatoire    |
| IMP-089     | Identification des notes de bas de page                     | Obligatoire    |
| IMP-090     | Extraction du texte des notes de bas de page                | Obligatoire    |
| IMP-091     | Identification des notes de fin                             | Obligatoire    |
| IMP-092     | Extraction du texte des notes de fin                        | Obligatoire    |
| IMP-093     | Identification des appels de notes                          | Obligatoire    |
| IMP-094     | Identification des commentaires                             | Obligatoire    |
| IMP-095     | Extraction du texte des commentaires                        | Obligatoire    |
| IMP-096     | Identification des auteurs des commentaires                 | Obligatoire    |
| IMP-097     | Identification des plages annotées                          | Obligatoire    |
| IMP-098     | Identification des signets                                  | Obligatoire    |
| IMP-099     | Identification des références internes                      | Obligatoire    |
| IMP-100     | Signalement des annotations incompatibles                   | Obligatoire    |
| IMP-101     | Identification des en-têtes                                 | Obligatoire    |
| IMP-102     | Identification des pieds de page                            | Obligatoire    |
| IMP-103     | Identification des numéros de page                          | Obligatoire    |
| IMP-104     | Identification des champs Word                              | Obligatoire    |
| IMP-105     | Identification des tables des matières                      | Obligatoire    |
| IMP-106     | Identification des liens hypertextes                        | Obligatoire    |
| IMP-107     | Identification des modifications suivies                    | Obligatoire    |
| IMP-108     | Identification des zones de texte                           | Obligatoire    |
| IMP-109     | Identification des objets OLE                               | Obligatoire    |
| IMP-110     | Identification des macros et contenus actifs                | Obligatoire    |
| IMP-111     | Identification des formes graphiques                        | Obligatoire    |
| IMP-112     | Identification des protections documentaires                | Obligatoire    |
| IMP-113     | Identification des équations                                | Obligatoire    |
| IMP-114     | Inventaire des autres éléments complexes incompatibles      | Obligatoire    |
| IMP-115     | Conversion vers le format documentaire RS-DOC               | Obligatoire    |
| IMP-116     | Validation du schéma documentaire                           | Obligatoire    |
| IMP-117     | Attribution des identifiants de blocs                       | Obligatoire    |
| IMP-118     | Conservation de l’ordre des blocs                           | Obligatoire    |
| IMP-119     | Association des ressources aux blocs                        | Obligatoire    |
| IMP-120     | Validation des références documentaires                     | Obligatoire    |
| IMP-121     | Conservation de la provenance des éléments                  | Obligatoire    |
| IMP-122     | Identification des incompatibilités de conversion           | Obligatoire    |
| IMP-123     | Interdiction des suppressions silencieuses                  | Obligatoire    |
| IMP-124     | Validation de la cohérence du document converti             | Obligatoire    |
| IMP-125     | Production d’un rapport structuré                           | Obligatoire    |
| IMP-126     | Identification du document source dans le rapport           | Obligatoire    |
| IMP-127     | Inventaire des éléments détectés                            | Obligatoire    |
| IMP-128     | Inventaire des éléments convertis                           | Obligatoire    |
| IMP-129     | Inventaire des éléments partiellement convertis             | Obligatoire    |
| IMP-130     | Inventaire des éléments non convertis                       | Obligatoire    |
| IMP-131     | Signalement des pertes de mise en forme                     | Obligatoire    |
| IMP-132     | Signalement des pertes structurelles                        | Obligatoire    |
| IMP-133     | Signalement des ressources incompatibles                    | Obligatoire    |
| IMP-134     | Localisation des anomalies documentaires                    | Obligatoire    |
| IMP-135     | Classification de leur gravité                              | Obligatoire    |
| IMP-136     | Présentation du rapport avant confirmation                  | Obligatoire    |
| IMP-137     | Création d’un espace de préparation isolé                   | Obligatoire    |
| IMP-138     | Préservation du manuscrit actif pendant la préparation      | Obligatoire    |
| IMP-139     | Validation du document préparé                              | Obligatoire    |
| IMP-140     | Confirmation explicite avant activation                     | Obligatoire    |
| IMP-141     | Annulation de l’importation                                 | Obligatoire    |
| IMP-142     | Nettoyage des données temporaires                           | Obligatoire    |
| IMP-143     | Création transactionnelle du manuscrit                      | Obligatoire    |
| IMP-144     | Création de la révision initiale                            | Obligatoire    |
| IMP-145     | Annulation transactionnelle en cas d’échec                  | Obligatoire    |
| IMP-146     | Préservation des manuscrits existants                       | Obligatoire    |
| IMP-147     | Protection contre les traversées de répertoires             | Obligatoire    |
| IMP-148     | Rejet des chemins dangereux                                 | Obligatoire    |
| IMP-149     | Protection contre les bombes ZIP                            | Obligatoire    |
| IMP-150     | Limitation du volume décompressé                            | Obligatoire    |
| IMP-151     | Limitation du nombre d’entrées ZIP                          | Obligatoire    |
| IMP-152     | Protection contre les entités XML externes                  | Obligatoire    |
| IMP-153     | Protection contre l’expansion excessive des entités XML     | Obligatoire    |
| IMP-154     | Interdiction d’exécuter les macros                          | Obligatoire    |
| IMP-155     | Interdiction d’exécuter les objets OLE                      | Obligatoire    |
| IMP-156     | Interdiction des téléchargements de ressources externes     | Obligatoire    |
| IMP-157     | Assainissement du HTML intermédiaire                        | Obligatoire    |
| IMP-158     | Interdiction d’exécuter les scripts                         | Obligatoire    |
| IMP-159     | Utilisation exclusive de documents fictifs                  | Obligatoire    |
| IMP-160     | Interdiction de transmettre les contenus expérimentaux      | Obligatoire    |
| IMP-161     | Exclusion des corpus expérimentaux de Git                   | Obligatoire    |
| IMP-162     | Production de journaux expurgés des contenus documentaires  | Obligatoire    |
| IMP-163     | Gestion des documents corrompus                             | Obligatoire    |
| IMP-164     | Gestion des documents tronqués                              | Obligatoire    |
| IMP-165     | Gestion des documents verrouillés                           | Obligatoire    |
| IMP-166     | Gestion des documents protégés par mot de passe             | Obligatoire    |
| IMP-167     | Gestion des interruptions pendant l’analyse                 | Obligatoire    |
| IMP-168     | Gestion des interruptions pendant la conversion             | Obligatoire    |
| IMP-169     | Gestion des interruptions pendant l’enregistrement          | Obligatoire    |
| IMP-170     | Gestion des espaces disque insuffisants                     | Obligatoire    |
| IMP-171     | Gestion des erreurs de lecture                              | Obligatoire    |
| IMP-172     | Gestion des erreurs d’écriture                              | Obligatoire    |
| IMP-173     | Mesure du temps d’inspection documentaire                   | Obligatoire    |
| IMP-174     | Mesure du temps d’extraction                                | Obligatoire    |
| IMP-175     | Mesure du temps de conversion                               | Obligatoire    |
| IMP-176     | Mesure du temps total d’importation                         | Obligatoire    |
| IMP-177     | Mesure du temps de production du rapport                    | Obligatoire    |
| IMP-178     | Suivi de la progression de l’importation                    | Obligatoire    |
| IMP-179     | Gestion de l’annulation pendant le traitement               | Obligatoire    |
| IMP-180     | Mesure de la consommation de mémoire vive                   | Complémentaire |
| IMP-181     | Mesure de la consommation du processeur                     | Complémentaire |
| IMP-182     | Essais de résistance sous charge importante                 | Complémentaire |

## 8. Périmètre exclu

- Exportation DOCX.
- Synchronisation bidirectionnelle avec Word.
- Fusion documentaire à trois versions.
- Importation DOC, ODT, RTF, PDF et EPUB.
- Reproduction graphique parfaite.
- Pagination éditoriale avancée.
- Déchiffrement des documents protégés.
- Exécution des contenus actifs.
- Interface utilisateur définitive.
- Utilisation de manuscrits réels.

## 9. Prérequis documentaires

- Périmètre fonctionnel approuvé : satisfait.
- Schéma RS-DOC définitif : à vérifier.
- Correspondance complète des exigences : à vérifier.
- Protocole expérimental complet : en construction.
- Approbation documentaire : en attente.

## 10. Prérequis techniques

- Versions exactes des dépendances : à déterminer.
- Compatibilité technique : à vérifier.
- Licences et vulnérabilités : à vérifier.
- Corpus expérimentaux : non générés.
- Oracles indépendants : non implémentés.
- Procédures exécutables : non implémentées.

## 11. Dépendances entre prototypes

| Prototype | Dépendance                               |
| --------- | ---------------------------------------- |
| POC-02    | Structure documentaire et éditeur        |
| POC-03A   | Transactions et intégrité SQLite         |
| POC-05    | Préservation et récupération des données |

Leur préparation documentaire ne vaut pas réception technique.

## 12. Environnement matériel

Le matériel de référence sera identifié avant les essais.

- Processeur : à renseigner.
- Mémoire vive : à renseigner.
- Stockage : à renseigner.
- Espace disponible : à renseigner.

## 13. Environnement logiciel

- Système cible : Windows.
- Node.js : 22.23.5.
- pnpm : 11.11.0.
- TypeScript : 6.0.3.
- Vitest : 5.1.2.
- Microsoft Word : version à renseigner.

Les versions seront vérifiées avant expérimentation.

## 14. Technologies évaluées

### 14.1. Décisions techniques

Les technologies suivantes constituent les solutions
candidates retenues pour la préparation expérimentale.

| Identifiant | Décision                                 | Objectif                                                           |
| ----------- | ---------------------------------------- | ------------------------------------------------------------------ |
| TECH-001    | Importation exclusivement locale         | Aucun service distant ne traite les documents.                     |
| TECH-002    | Approche hybride Mammoth et OOXML        | Combiner conversion semantique et inspection documentaire.         |
| TECH-003    | Mammoth.js                               | Conversion semantique des documents DOCX.                          |
| TECH-004    | yauzl                                    | Lecture controlee des archives ZIP.                                |
| TECH-005    | saxes                                    | Analyse XML sous politique restrictive.                            |
| TECH-006    | parse5                                   | Analyse du HTML intermediaire sans execution.                      |
| TECH-007    | Analyse OOXML complementaire             | Extraire les informations non couvertes par Mammoth.               |
| TECH-008    | HTML intermediaire                       | Ne jamais utiliser le HTML comme format documentaire canonique.    |
| TECH-009    | Format RS-DOC                            | Produire une representation documentaire structuree.               |
| TECH-010    | Zod                                      | Valider les schemas et les donnees converties.                     |
| TECH-011    | SHA-256                                  | Verifier les documents et les ressources.                          |
| TECH-012    | Copie independante du document original  | Preserver le fichier source sans modification.                     |
| TECH-013    | Oracle textuel independant               | Comparer le resultat avec une reference distincte de Mammoth.      |
| TECH-014    | Inventaire documentaire                  | Identifier les composants dans le perimetre experimental.          |
| TECH-015    | Rapport JSON versionne                   | Produire un rapport structure et exploitable.                      |
| TECH-016    | Quatre niveaux de compatibilite          | Distinguer conversion complete, partielle, inventaire et blocage.  |
| TECH-017    | Separation des contenus annexes          | Distinguer texte principal, notes, commentaires et autres annexes. |
| TECH-018    | Modifications suivies                    | Interdire leur acceptation ou leur suppression silencieuse.        |
| TECH-019    | Espace de preparation isole              | Ne pas modifier le manuscrit actif pendant la conversion.          |
| TECH-020    | Activation explicite                     | Exiger une confirmation apres presentation du rapport.             |
| TECH-021    | Transactions SQLite                      | Garantir une activation coherente ou une annulation complete.      |
| TECH-022    | Worker Threads                           | Isoler les traitements documentaires couteux.                      |
| TECH-023    | Traitement par flux                      | Limiter les allocations lorsque les bibliotheques le permettent.   |
| TECH-024    | Cycle de vie et recuperation             | Identifier les interruptions et recuperer un etat coherent.        |
| TECH-025    | Politiques ZIP, XML et HTML restrictives | Rejeter les contenus et structures dangereux.                      |
| TECH-026    | Interdiction des contenus actifs         | Ne jamais executer les macros, scripts ou objets OLE.              |
| TECH-027    | Interdiction des ressources distantes    | Ne jamais telecharger automatiquement une ressource externe.       |
| TECH-028    | Adaptateurs techniques independants      | Permettre le remplacement des bibliotheques candidates.            |
| TECH-029    | Vitest                                   | Automatiser les essais reproductibles.                             |
| TECH-030    | Microsoft Word local                     | Verifier les documents de reference dans leur environnement cible. |

### 14.2. Technologies complémentaires

| Technologie         | Utilisation                               |
| ------------------- | ----------------------------------------- |
| Node.js             | Environnement d’exécution                 |
| TypeScript          | Typage et contrats techniques             |
| node:crypto         | Empreintes SHA-256                        |
| node:fs             | Accès local aux fichiers                  |
| node:stream         | Traitements par flux                      |
| node:worker_threads | Traitements isolés                        |
| node:child_process  | Processus de vérification isolés          |
| better-sqlite3      | Transactions SQLite candidates            |
| Electron            | Vérification de compatibilité applicative |

### 14.3. Architecture du traitement

1. Sélectionner le document source.
2. Vérifier son format et ses permissions.
3. Calculer son empreinte initiale.
4. Créer une copie indépendante.
5. Inspecter et valider son archive ZIP.
6. Analyser les composants OOXML.
7. Inventorier les éléments documentaires.
8. Extraire les ressources compatibles.
9. Effectuer la conversion sémantique.
10. Analyser et assainir le HTML intermédiaire.
11. Convertir les données vers RS-DOC.
12. Valider les données converties.
13. Comparer le résultat avec les oracles indépendants.
14. Produire le rapport d’importation.
15. Attendre une confirmation explicite.
16. Activer le manuscrit par transaction.
17. Vérifier son intégrité finale.

### 14.4. Règles impératives

- Mammoth ne constitue pas un oracle indépendant.
- Mammoth doit traiter uniquement une copie validée.
- parse5 ne constitue pas à lui seul un assainisseur HTML.
- Aucun script ni contenu actif ne doit être exécuté.
- Aucun téléchargement de ressource externe.
- Aucun contenu expérimental transmis à un tiers.
- Toute divergence textuelle non résolue bloque l’activation.
- Aucune normalisation ne doit masquer une perte de texte.
- Les notes et commentaires restent distincts du texte principal.
- Les modifications suivies exigent une politique explicite.
- Les identifiants de blocs restent indépendants des empreintes.
- Le rapport doit être disponible avant confirmation.

### 14.5. Niveaux de compatibilité

| Niveau | Définition                                   |
| ------ | -------------------------------------------- |
| N1     | Conversion complète dans le périmètre défini |
| N2     | Conversion partielle avec signalement        |
| N3     | Inventaire sans conversion complète          |
| N4     | Contenu ou comportement interdit             |

### 14.6. Compatibilité documentaire

| Élément                         | Niveau cible            |
| ------------------------------- | ----------------------- |
| Texte principal et ordre        | N1                      |
| Accents et caractères Unicode   | N1                      |
| Titres et paragraphes           | N1                      |
| Gras et italique                | N1                      |
| Listes                          | N1 ou N2 selon RS-DOC   |
| Tableaux                        | N1 ou N2                |
| Images compatibles              | N1 ou N2                |
| Notes et commentaires           | N1 ou N2                |
| Styles personnalisés            | N2                      |
| En-têtes et pieds de page       | N2 ou N3                |
| Champs et tables des matières   | N2 ou N3                |
| Modifications suivies           | N2 ou N3                |
| Équations et formes complexes   | N2 ou N3                |
| Macros et objets OLE            | N3, exécution interdite |
| Scripts et comportements actifs | N4                      |

Les niveaux N2 et N3 ne permettent jamais une perte
silencieuse du texte relevant des critères obligatoires.

### 14.7. Cycle de vie de l’importation

| État                  | Signification                   |
| --------------------- | ------------------------------- |
| PREPARING             | Préparation initiale            |
| INSPECTING            | Inspection documentaire         |
| EXTRACTING            | Extraction des composants       |
| CONVERTING            | Conversion documentaire         |
| VALIDATING            | Vérification du résultat        |
| AWAITING_CONFIRMATION | Attente de confirmation         |
| COMMITTING            | Activation transactionnelle     |
| COMPLETED             | Importation terminée            |
| FAILED                | Échec contrôlé                  |
| CANCELLED             | Importation annulée             |
| ROLLBACK              | Annulation transactionnelle     |
| RECOVERY              | Récupération après interruption |

Les transitions autorisées seront définies avant les essais.

### 14.8. Rapport d’importation

Le schéma JSON versionné devra notamment contenir :

- Version du schéma.
- Identifiant de l’importation.
- Empreinte du document source.
- Résultats des contrôles d’intégrité.
- Inventaire documentaire.
- Éléments convertis et incompatibles.
- Localisation et gravité des anomalies.
- Résultats des comparaisons textuelles.
- Indicateur activationAllowed.

La valeur activationAllowed reste fausse tant que
les contrôles bloquants ne sont pas satisfaits.

### 14.9. Dépendances et limites

Les versions exactes, licences, vulnérabilités et
compatibilités restent à vérifier avant installation.

La consommation mémoire de Mammoth devra être mesurée.

La prise en charge des variantes OOXML Strict et
Transitional reste à préciser avant validation.

## 15. Alternatives techniques

### 15.1. Solutions alternatives

| Solution              | Usage envisagé                         |
| --------------------- | -------------------------------------- |
| Analyse OOXML directe | Conversion sans Mammoth                |
| docx-preview          | Comparaison visuelle complémentaire    |
| LibreOffice CLI       | Conversion locale comparative          |
| Automatisation Word   | Diagnostic local contrôlé              |
| Pandoc                | Conversion alternative non prioritaire |
| fast-xml-parser       | Alternative pour l’analyse XML         |
| @xmldom/xmldom        | Alternative pour l’analyse XML         |

### 15.2. Critères de comparaison

- Fidélité textuelle.
- Fidélité structurelle.
- Préservation des ressources.
- Sécurité des traitements.
- Confidentialité.
- Consommation mémoire.
- Temps de traitement.
- Compatibilité Windows et Electron.
- Licences et maintenance.
- Facilité de remplacement.

### 15.3. Décision provisoire

L’approche hybride Mammoth et OOXML est prioritaire.

Elle ne constitue pas encore une décision technique
définitive issue de résultats expérimentaux.

Une alternative devra être évaluée si un critère
obligatoire ne peut pas être satisfait.

## 16. Variables expérimentales

### 16.1. Variables indépendantes

| Variable              | Valeurs étudiées                      |
| --------------------- | ------------------------------------- |
| Taille textuelle      | De 1 000 à 250 000 mots               |
| Charge complémentaire | Jusqu’à 1 000 000 de mots             |
| Structure             | Simple, hiérarchique, complexe        |
| Styles                | Standards, personnalisés, hérités     |
| Tableaux              | Simples, fusionnés, imbriqués         |
| Images                | Formats et volumes différents         |
| Notes                 | Absentes ou multiples                 |
| Commentaires          | Absents ou multiples                  |
| Modifications suivies | Absentes ou présentes                 |
| Origine               | Word, LibreOffice, générateurs locaux |
| Archive               | Valide, invalide, tronquée            |
| Ressources            | Internes, manquantes, externes        |
| Exécution             | À froid et à chaud                    |
| Interruption          | Différentes phases du traitement      |
| Stockage              | Normal, indisponible, insuffisant     |

### 16.2. Variables dépendantes

- Taux de conservation du texte.
- Taux de conservation de l’ordre.
- Distance d’édition textuelle.
- Nombre de composants détectés.
- Nombre de composants convertis.
- Nombre de composants incompatibles.
- Nombre de pertes silencieuses.
- Intégrité du document source.
- Intégrité des ressources.
- Durée de chaque phase.
- Durée totale de préparation.
- Consommation de mémoire vive.
- Consommation du processeur.
- Volume des données temporaires.
- Temps de réponse à une annulation.
- État final après interruption.

### 16.3. Variables contrôlées

- Matériel de référence.
- Version de Windows.
- Versions exactes des dépendances.
- Configuration des bibliothèques.
- Version du schéma RS-DOC.
- Version du schéma de rapport.
- Version du schéma SQLite.
- Corpus et empreintes de référence.
- Graines de génération.
- Politique de sécurité.
- Limites de décompression.
- Conditions de stockage.
- Nombre de répétitions.
- Méthodes de mesure.

### 16.4. Mesures expérimentales

Les mesures de performance obligatoires seront réalisées
sur dix exécutions à froid et dix exécutions à chaud
pour chaque scénario concerné.

Les résultats individuels, la médiane et le maximum
seront conservés.

Aucun résultat défavorable ne devra être supprimé.

Les conditions matérielles et logicielles seront
documentées avant le lancement des essais.

## 17. Corpus expérimental

### 17.1. Inventaire des corpus

Tous les corpus sont exclusivement fictifs ou synthétiques.

Les 30 familles suivantes comprennent 28 familles obligatoires
et 2 familles complémentaires.

| Identifiant | Corpus                       | Composition                                                                                                                                        | Priorité       |
| ----------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CORPUS-001  | Document minimal             | 1 paragraphe et 100 mots.                                                                                                                          | Obligatoire    |
| CORPUS-002  | Texte français et Unicode    | 50 paragraphes, 2 000 mots et 12 familles de caractères.                                                                                           | Obligatoire    |
| CORPUS-003  | Manuscrit structuré          | 10 chapitres, 50 scènes, 500 paragraphes, 20 000 mots et 3 niveaux de titres.                                                                      | Obligatoire    |
| CORPUS-004  | Typographie et mise en forme | 100 paragraphes, 4 000 mots, 12 styles de paragraphes, 8 styles de caractères, 6 polices et 10 tailles.                                            | Obligatoire    |
| CORPUS-005  | Listes                       | 10 listes à puces, 10 listes numérotées, 10 listes imbriquées, 300 éléments et profondeur maximale de 5.                                           | Obligatoire    |
| CORPUS-006  | Tableaux                     | 10 tableaux simples, 5 fusionnés, 5 imbriqués et 500 cellules physiques.                                                                           | Obligatoire    |
| CORPUS-007  | Images et illustrations      | 10 PNG, 10 JPEG, 5 GIF, 5 SVG, 20 légendes et 30 textes alternatifs.                                                                               | Obligatoire    |
| CORPUS-008  | Notes et annotations         | 30 notes de bas de page, 20 notes de fin, 30 commentaires, 5 auteurs, 20 signets et 20 références.                                                 | Obligatoire    |
| CORPUS-009  | Structures Word avancées     | 10 sections, 5 en-têtes, 5 pieds de page, 20 sauts de page, 30 champs, 20 liens et 1 table des matières.                                           | Obligatoire    |
| CORPUS-010  | Roman fictif complet         | 100 000 mots, 40 chapitres, 200 scènes, 5 000 paragraphes narratifs, 50 images, 20 tableaux, 100 notes, 50 commentaires, 30 styles et 10 sections. | Obligatoire    |
| CORPUS-011  | Variantes textuelles         | 20 variantes de conservation exacte du texte et de sa structure.                                                                                   | Obligatoire    |
| CORPUS-012  | Héritage des styles          | 5 documents, 50 styles, profondeur de 5, 30 mises en forme directes et 30 surcharges.                                                              | Obligatoire    |
| CORPUS-013  | Modifications suivies        | 10 variantes de révisions documentaires.                                                                                                           | Obligatoire    |
| CORPUS-014  | Éléments complexes           | 5 documents, 10 zones de texte, 20 formes, 20 équations, 5 objets OLE inertes, 10 contrôles de contenu et 20 champs complexes.                     | Obligatoire    |
| CORPUS-015  | Relations et ressources      | 5 documents, 50 ressources, 20 références multiples, 100 relations internes et 20 relations externes fictives.                                     | Obligatoire    |
| CORPUS-016  | Métadonnées                  | 5 documents, 10 types de propriétés principales, 20 propriétés personnalisées, 5 auteurs et 5 langues.                                             | Obligatoire    |
| CORPUS-017  | Détection structurelle       | 10 variantes de chapitres, titres et séparateurs de scènes.                                                                                        | Obligatoire    |
| CORPUS-018  | Origines documentaires       | 20 documents : 5 Word, 5 LibreOffice, 5 OOXML locaux et 5 issus d’une bibliothèque de génération.                                                  | Obligatoire    |
| CORPUS-019  | Archives ZIP invalides       | 15 variantes négatives.                                                                                                                            | Obligatoire    |
| CORPUS-020  | Composants XML invalides     | 20 variantes négatives.                                                                                                                            | Obligatoire    |
| CORPUS-021  | Sécurité documentaire        | 25 variantes de sécurité contrôlées et inertes.                                                                                                    | Obligatoire    |
| CORPUS-022  | Limites techniques           | 7 limites, chacune testée en dessous, à égalité et au-dessus : 21 cas.                                                                             | Obligatoire    |
| CORPUS-023  | Transactions                 | 10 scénarios répétés 10 fois : 100 exécutions.                                                                                                     | Obligatoire    |
| CORPUS-024  | Interruptions                | 10 scénarios répétés 10 fois : 100 exécutions.                                                                                                     | Obligatoire    |
| CORPUS-025  | Erreurs techniques           | 10 scénarios répétés 10 fois : 100 exécutions.                                                                                                     | Obligatoire    |
| CORPUS-026  | Performance progressive      | 1 000, 10 000, 25 000, 50 000, 100 000 et 250 000 mots ; 10 essais à froid et 10 à chaud par taille.                                               | Obligatoire    |
| CORPUS-027  | Très grand manuscrit         | 1 000 000 de mots, 500 chapitres, 2 500 scènes, 50 000 paragraphes, 200 images, 100 tableaux, 500 notes et 250 commentaires.                       | Complémentaire |
| CORPUS-028  | Forte densité de ressources  | 100 000 mots, 500 images, 100 tableaux, 500 notes, 250 commentaires, 100 styles et 128 Mio de ressources.                                          | Complémentaire |
| CORPUS-029  | Reproductibilité             | 5 graines, chacune générée 3 fois et importée 3 fois.                                                                                              | Obligatoire    |
| CORPUS-030  | Confidentialité              | 10 contrôles de confidentialité et de confinement local.                                                                                           | Obligatoire    |

### 17.2. Variantes textuelles

| Identifiant | Scénario                           |
| ----------- | ---------------------------------- |
| TXT-001     | Espaces simples                    |
| TXT-002     | Espaces multiples                  |
| TXT-003     | Espaces initiaux                   |
| TXT-004     | Espaces finaux                     |
| TXT-005     | Espaces insécables                 |
| TXT-006     | Espaces insécables fines           |
| TXT-007     | Tabulations simples                |
| TXT-008     | Tabulations multiples              |
| TXT-009     | Sauts de ligne manuels             |
| TXT-010     | Paragraphes vides                  |
| TXT-011     | Paragraphes vides consécutifs      |
| TXT-012     | Sauts de page                      |
| TXT-013     | Sauts de section                   |
| TXT-014     | Traits d’union conditionnels       |
| TXT-015     | Caractères Unicode combinés        |
| TXT-016     | Caractères Unicode supplémentaires |
| TXT-017     | Émojis composés                    |
| TXT-018     | Texte de droite à gauche           |
| TXT-019     | Directions textuelles mixtes       |
| TXT-020     | Fragments textuels multiples       |

### 17.3. Modifications suivies

| Identifiant | Scénario                      |
| ----------- | ----------------------------- |
| REV-001     | Insertion                     |
| REV-002     | Suppression                   |
| REV-003     | Remplacement                  |
| REV-004     | Modification de mise en forme |
| REV-005     | Déplacement                   |
| REV-006     | Auteurs multiples             |
| REV-007     | Révision dans un tableau      |
| REV-008     | Révision dans une note        |
| REV-009     | Révisions imbriquées          |
| REV-010     | Révisions combinées           |

### 17.4. Structures documentaires

| Identifiant | Scénario                            |
| ----------- | ----------------------------------- |
| STR-001     | Titre de niveau 1                   |
| STR-002     | Style de titre personnalisé         |
| STR-003     | Numérotation romaine                |
| STR-004     | Chapitre numéroté                   |
| STR-005     | Chapitre non numéroté               |
| STR-006     | Titre centré sans style             |
| STR-007     | Séparateur de scène par astérisques |
| STR-008     | Séparateur ornemental               |
| STR-009     | Structure ambiguë                   |
| STR-010     | Document sans chapitre identifiable |

### 17.5. Archives invalides

| Identifiant | Scénario                               |
| ----------- | -------------------------------------- |
| ZIP-001     | Fichier vide                           |
| ZIP-002     | Fichier texte renommé DOCX             |
| ZIP-003     | Image renommée DOCX                    |
| ZIP-004     | Archive ZIP non OOXML                  |
| ZIP-005     | Archive tronquée                       |
| ZIP-006     | En-tête ZIP invalide                   |
| ZIP-007     | Répertoire central invalide            |
| ZIP-008     | Données compressées corrompues         |
| ZIP-009     | CRC incorrect                          |
| ZIP-010     | Compression non prise en charge        |
| ZIP-011     | Entrées dupliquées                     |
| ZIP-012     | Taille déclarée incohérente            |
| ZIP-013     | Archive ZIP chiffrée                   |
| ZIP-014     | Document Word protégé par mot de passe |
| ZIP-015     | Nombre excessif d’entrées              |

### 17.6. Composants XML invalides

| Identifiant | Scénario                            |
| ----------- | ----------------------------------- |
| XML-001     | Types de contenus absents           |
| XML-002     | Relations principales absentes      |
| XML-003     | Document principal absent           |
| XML-004     | Document principal mal formé        |
| XML-005     | Styles invalides                    |
| XML-006     | Numérotation invalide               |
| XML-007     | Commentaires invalides              |
| XML-008     | Notes invalides                     |
| XML-009     | Espace de noms incorrect            |
| XML-010     | Identifiant de relation dupliqué    |
| XML-011     | Cible interne manquante             |
| XML-012     | Image manquante                     |
| XML-013     | Style manquant                      |
| XML-014     | Note manquante                      |
| XML-015     | Commentaire manquant                |
| XML-016     | Identifiant documentaire incohérent |
| XML-017     | Encodage invalide                   |
| XML-018     | Caractère interdit                  |
| XML-019     | Structure de tableau incohérente    |
| XML-020     | Héritage cyclique des styles        |

### 17.7. Sécurité

| Identifiant | Scénario                                      |
| ----------- | --------------------------------------------- |
| SEC-001     | Traversée de répertoires                      |
| SEC-002     | Chemin absolu                                 |
| SEC-003     | Chemin Windows dangereux                      |
| SEC-004     | Chemin UNC                                    |
| SEC-005     | Nom réservé Windows                           |
| SEC-006     | Collision de casse                            |
| SEC-007     | Lien symbolique                               |
| SEC-008     | Volume décompressé excessif                   |
| SEC-009     | Ratio de compression excessif                 |
| SEC-010     | Profondeur XML excessive                      |
| SEC-011     | Nombre de nœuds excessif                      |
| SEC-012     | Déclaration DTD                               |
| SEC-013     | Entité XML externe                            |
| SEC-014     | Expansion excessive des entités               |
| SEC-015     | Référence à un fichier local externe          |
| SEC-016     | URL externe fictive                           |
| SEC-017     | Image externe fictive                         |
| SEC-018     | Marqueur de macro inerte                      |
| SEC-019     | Objet OLE inerte                              |
| SEC-020     | Marqueur de script HTML inerte                |
| SEC-021     | Attribut événementiel HTML                    |
| SEC-022     | URL HTML interdite                            |
| SEC-023     | SVG actif simulé                              |
| SEC-024     | Ressource incompatible déguisée               |
| SEC-025     | Tentative simulée d’écriture hors préparation |

### 17.8. Transactions

| Identifiant | Scénario                                  |
| ----------- | ----------------------------------------- |
| TRX-001     | Confirmation normale                      |
| TRX-002     | Annulation volontaire                     |
| TRX-003     | Refus après lecture du rapport            |
| TRX-004     | RS-DOC invalide                           |
| TRX-005     | Échec de création du manuscrit            |
| TRX-006     | Échec de création de la révision initiale |
| TRX-007     | Échec d’enregistrement des ressources     |
| TRX-008     | Échec SQLite                              |
| TRX-009     | Projet contenant des manuscrits existants |
| TRX-010     | Importation répétée                       |

### 17.9. Interruptions

| Identifiant | Scénario                                    |
| ----------- | ------------------------------------------- |
| INT-001     | Lecture du document source                  |
| INT-002     | Inspection ZIP                              |
| INT-003     | Analyse XML                                 |
| INT-004     | Extraction des ressources                   |
| INT-005     | Conversion Mammoth                          |
| INT-006     | Conversion RS-DOC                           |
| INT-007     | Production du rapport                       |
| INT-008     | Attente de confirmation                     |
| INT-009     | Avant validation transactionnelle           |
| INT-010     | Après validation transactionnelle confirmée |

### 17.10. Erreurs techniques

| Identifiant | Scénario                  |
| ----------- | ------------------------- |
| ERR-001     | Fichier absent            |
| ERR-002     | Lecture interdite         |
| ERR-003     | Fichier verrouillé        |
| ERR-004     | Modification concurrente  |
| ERR-005     | Erreur de lecture         |
| ERR-006     | Erreur d’écriture         |
| ERR-007     | Espace disque insuffisant |
| ERR-008     | Préparation inaccessible  |
| ERR-009     | Destination indisponible  |
| ERR-010     | Arrêt inattendu du worker |

### 17.11. Confidentialité

| Identifiant | Scénario                                             |
| ----------- | ---------------------------------------------------- |
| CONF-001    | Documents exclusivement fictifs                      |
| CONF-002    | Absence de données personnelles réelles              |
| CONF-003    | Absence de transmission externe                      |
| CONF-004    | Absence de téléchargement externe                    |
| CONF-005    | Absence de texte narratif dans les journaux          |
| CONF-006    | Absence de commentaires dans les journaux            |
| CONF-007    | Exclusion des corpus de Git                          |
| CONF-008    | Absence de fichiers temporaires hors espace autorisé |
| CONF-009    | Nettoyage des données temporaires                    |
| CONF-010    | Absence de transmission des diagnostics              |

### 17.12. Limites expérimentales candidates

| Limite                    | Seuil candidat |
| ------------------------- | -------------- |
| Taille du DOCX            | 256 Mio        |
| Volume total décompressé  | 1 Gio          |
| Nombre d’entrées ZIP      | 10 000         |
| Taille d’un composant XML | 128 Mio        |
| Profondeur XML            | 128            |
| Taille d’une ressource    | 64 Mio         |
| Ratio de compression      | 1 000:1        |

Chaque limite sera testée en dessous, à égalité
et au-dessus du seuil, soit 21 cas.

Les valeurs exactes des cas limites, leur méthode de calcul
et les comportements attendus devront être figés avant les essais.

Les essais de sécurité utiliseront des marqueurs inertes,
des simulations et des environnements isolés.

### 17.13. Répétitions obligatoires

| Campagne           | Répétitions     | Total |
| ------------------ | --------------- | ----- |
| Transactions       | 10 par scénario | 100   |
| Interruptions      | 10 par scénario | 100   |
| Erreurs techniques | 10 par scénario | 100   |
| Performance        | 20 par taille   | 120   |

### 17.14. Documents de référence

Les dix premiers corpus constituent les dix documents
DOCX fictifs principaux de référence.

Leur texte principal, leur ordre et le texte de leurs cellules
doivent être conservés intégralement.

Les autres familles complètent les essais de compatibilité,
de sécurité, de robustesse et de performance.

## 18. Génération des données

### 18.1. Principes de génération

- Génération exclusivement locale.
- Utilisation de contenus fictifs ou synthétiques.
- Interdiction d’utiliser un manuscrit réel.
- Interdiction d’utiliser des données personnelles réelles.
- Générateurs reproductibles et versionnés.
- Graines explicites pour les données pseudo-aléatoires.
- Aucune transmission externe des corpus.

### 18.2. Organisation locale

| Répertoire           | Utilisation                     |
| -------------------- | ------------------------------- |
| fixtures/generators/ | Générateurs de corpus           |
| fixtures/generated/  | Documents expérimentaux générés |
| fixtures/expected/   | Oracles et résultats attendus   |
| fixtures/evidence/   | Preuves expérimentales locales  |

Les répertoires contenant les corpus, les oracles et les
preuves contenant des données expérimentales devront être
exclus de Git avant toute génération.

Seuls les générateurs et documents techniques autorisés
ne contenant pas de corpus pourront être versionnés.

### 18.3. Métadonnées des corpus

Chaque document devra disposer des informations suivantes :

- Identifiant unique.
- Version du générateur.
- Graine de génération, si applicable.
- Origine documentaire.
- Format et variante OOXML.
- Taille en octets.
- Nombre de mots et de caractères.
- Nombre de paragraphes.
- Inventaire des composants.
- Empreinte SHA-256.
- Référence de son oracle indépendant.
- Comportement attendu.

### 18.4. Reproductibilité

Cinq graines distinctes seront utilisées.

Chaque graine donnera lieu à trois générations et
trois importations indépendantes.

La reproductibilité logique et la reproductibilité binaire
seront distinguées, notamment lorsque les métadonnées ZIP
ou les dates de création peuvent différer.

Les différences binaires non déterministes devront être
expliquées et ne devront pas masquer une différence logique.

### 18.5. Compatibilité des origines

Les documents issus de Word, LibreOffice, OOXML direct
et d’une bibliothèque locale seront distingués.

La disponibilité des logiciels et bibliothèques nécessaires
reste à vérifier avant génération.

Aucun corpus n’a été généré à ce stade.

## 19. Intégrité des données

### 19.1. Intégrité du document source

Le document source est ouvert en lecture seule.

Son empreinte SHA-256 est calculée avant traitement.
La copie indépendante doit présenter la même empreinte.

Une nouvelle vérification du document original est réalisée
après traitement et avant activation.

Toute modification concurrente détectée doit interrompre
ou bloquer l’activation selon la procédure définie.

### 19.2. Oracle textuel indépendant

L’oracle doit être établi indépendamment de Mammoth
et du convertisseur RS-DOC évalué.

Pour les documents générés, il est construit à partir
des données de référence utilisées lors de leur création.

Pour les documents créés avec Word ou LibreOffice,
une référence indépendante doit être établie et vérifiée.

### 19.3. Comparaisons obligatoires

| Élément                                 | Méthode                | Objectif |
| --------------------------------------- | ---------------------- | -------- |
| Texte principal                         | Comparaison exacte     | 100 %    |
| Ordre des paragraphes                   | Séquence de référence  | 100 %    |
| Ordre des fragments                     | Séquence textuelle     | 100 %    |
| Texte des cellules                      | Comparaison exacte     | 100 %    |
| Ordre des cellules                      | Structure de référence | 100 %    |
| Ressources binaires préservées          | SHA-256                | Identité |
| Document original                       | SHA-256                | Identité |
| Distance d’édition du texte obligatoire | Comparaison exacte     | 0        |
| Pertes silencieuses                     | Inventaire et rapport  | 0        |

### 19.4. Conservation Unicode

Les comparaisons ne doivent pas supprimer les accents,
modifier la casse, fusionner les espaces ou normaliser
silencieusement les caractères Unicode.

Les séparateurs structurels et les caractères textuels
doivent être représentés explicitement dans les oracles.

Aucun arrondi ne doit permettre de déclarer une conservation
de 100 % lorsqu’une différence existe.

### 19.5. Contenus annexes

Les cellules, notes, commentaires, en-têtes et pieds de page
sont comparés dans des ensembles documentaires distincts.

Les modifications suivies doivent distinguer les
représentations originales et finales.

Une politique de traitement explicite doit être définie.
Une ambiguïté textuelle non résolue bloque l’activation.

Les zones de texte doivent être inventoriées et extraites
lorsqu’elles relèvent de la fidélité textuelle obligatoire.

### 19.6. Intégrité RS-DOC

- Validation du schéma documentaire.
- Identifiants de blocs uniques.
- Conservation de l’ordre des blocs.
- Absence de références orphelines.
- Association correcte des ressources.
- Conservation de la provenance.
- Validation de la sérialisation.
- Absence d’activation de données invalides.

Le schéma RS-DOC et ses règles de compatibilité doivent
être figés avant les essais de validation.

### 19.7. Intégrité transactionnelle

La création du manuscrit, de sa révision initiale et
de ses références doit respecter les contraintes SQLite.

Les ressources externes à la base nécessitent une
procédure de récupération cohérente avec les transactions.

Une transaction SQLite seule ne garantit pas l’atomicité
des écritures réalisées dans le système de fichiers.

Aucun état partiel ne doit être présenté comme un
manuscrit importé avec succès.

## 20. Préparation de l'expérimentation

### 20.1. Contrôles préparatoires

| Contrôle                           | État initial    |
| ---------------------------------- | --------------- |
| Périmètre fonctionnel approuvé     | Satisfait       |
| Protocole documentaire complet     | En construction |
| Approbation du protocole           | En attente      |
| Exigences entièrement tracées      | À vérifier      |
| Schéma RS-DOC validé               | En attente      |
| Schéma SQLite applicable           | En attente      |
| Schéma du rapport JSON             | En attente      |
| Dépendances exactes identifiées    | En attente      |
| Licences vérifiées                 | En attente      |
| Vulnérabilités vérifiées           | En attente      |
| Matériel de référence identifié    | En attente      |
| Logiciels de référence identifiés  | En attente      |
| Limites techniques figées          | En attente      |
| Exclusions Git vérifiées           | En attente      |
| Générateurs implémentés            | Non             |
| Corpus générés                     | Non             |
| Oracles indépendants disponibles   | Non             |
| Procédures exécutables disponibles | Non             |
| Autorisation expérimentale         | Non             |

### 20.2. Ordre de préparation

1. Finaliser le protocole documentaire.
2. Obtenir son approbation.
3. Vérifier les dépendances entre prototypes.
4. Figer les schémas documentaires applicables.
5. Identifier les versions exactes des dépendances.
6. Vérifier les licences et vulnérabilités.
7. Préparer l’environnement local isolé.
8. Vérifier les exclusions Git.
9. Implémenter les générateurs et oracles.
10. Générer les corpus fictifs localement.
11. Vérifier les corpus et leurs empreintes.
12. Implémenter les procédures exécutables.
13. Figer les critères et comportements attendus.
14. Vérifier la traçabilité des essais.
15. Obtenir l’autorisation expérimentale explicite.

### 20.3. Conditions impératives

Aucun essai de validation ne doit être exécuté avant
satisfaction des prérequis applicables et autorisation.

Les éventuels essais exploratoires devront être distingués
des essais officiels et ne constitueront pas automatiquement
des preuves de réception.

Aucun document réel ne sera utilisé dans ce prototype.

Les essais seront réalisés sans transmission externe
des contenus expérimentaux, même fictifs.

### 20.4. Traçabilité

Les versions du code, des schémas, des dépendances,
des corpus et des procédures seront enregistrées.

Le commit de référence et l’empreinte du fichier de
verrouillage seront identifiés avant réception.

La préparation documentaire ne vaut pas réception technique.

## 21. Critères de validation

### 21.1. Principes de validation

Les critères suivants constituent la reconstruction
documentaire des décisions expérimentales retenues.

Ils comprennent 230 critères obligatoires et
10 critères complémentaires.

Les critères obligatoires doivent tous être satisfaits
avant réception du prototype.

Un résultat non mesuré ou non démontré ne constitue
pas un résultat conforme.

Les niveaux N1 à N4 définis en section 14 restent
applicables aux critères de compatibilité.

Aucune perte de texte obligatoire ne peut être
acceptée au titre d’une incompatibilité graphique.

### 21.2. Inventaire des critères

| Identifiant | Critère                                               | Résultat attendu                                    | Méthode                                                              | Priorité       |
| ----------- | ----------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------- | -------------- |
| CRIT-001    | Selection valide du document source                   | Selection correcte                                  | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-002    | Verification de son existence                         | Existence verifiee                                  | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-003    | Verification des permissions de lecture               | Permissions verifiees                               | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-004    | Identification du format reel                         | Format correctement identifie                       | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-005    | Rejet des formats incompatibles                       | 100 % des formats incompatibles rejetes             | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-006    | Ouverture en lecture seule                            | Lecture seule                                       | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-007    | Calcul de l empreinte initiale                        | SHA-256 valide                                      | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-008    | Creation d une copie independante                     | Copie independante disponible                       | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-009    | Identite de l empreinte de la copie                   | Empreintes identiques                               | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-010    | Preservation de l empreinte du document original      | Empreintes identiques                               | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-011    | Detection des modifications concurrentes              | 100 % des modifications detectees                   | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-012    | Absence d ecriture dans le document source            | 0 ecriture                                          | Controle des fichiers, permissions et empreintes SHA-256.            | Obligatoire    |
| CRIT-013    | Lecture de l archive ZIP                              | Archive valide lisible                              | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-014    | Inventaire des entrees ZIP                            | Inventaire exact                                    | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-015    | Identification des types de contenus                  | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-016    | Identification des relations principales              | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-017    | Identification du document principal                  | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-018    | Identification des styles                             | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-019    | Identification de la numerotation                     | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-020    | Identification des parametres                         | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-021    | Identification des metadonnees                        | Identification exacte                               | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-022    | Inventaire des composants XML                         | Inventaire exact                                    | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-023    | Detection des composants manquants                    | 100 % detectes                                      | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-024    | Detection des relations invalides                     | 100 % detectees                                     | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-025    | Detection des incoherences ZIP                        | 100 % detectees                                     | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-026    | Traitement des 15 variantes ZIP invalides             | 15/15 conformes aux attentes                        | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-027    | Traitement des 20 variantes XML invalides             | 20/20 conformes aux attentes                        | Comparaison de l inventaire avec les composants attendus.            | Obligatoire    |
| CRIT-028    | Conservation du texte principal                       | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-029    | Conservation de l ordre des paragraphes               | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-030    | Conservation de l ordre des fragments                 | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-031    | Conservation des accents                              | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-032    | Conservation des ligatures                            | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-033    | Conservation des caracteres Unicode supplementaires   | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-034    | Conservation des caracteres combines                  | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-035    | Conservation des apostrophes et guillemets            | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-036    | Conservation de la ponctuation                        | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-037    | Conservation des espaces multiples                    | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-038    | Conservation des espaces initiaux et finaux           | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-039    | Conservation des espaces insecables                   | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-040    | Conservation des espaces insecables fines             | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-041    | Conservation des tabulations                          | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-042    | Conservation des sauts de ligne manuels               | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-043    | Conservation des paragraphes vides                    | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-044    | Conservation des dialogues                            | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-045    | Conservation de l ordre logique bidirectionnel        | 100 % de conservation                               | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-046    | Absence de correction automatique                     | 0 correction automatique                            | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-047    | Absence de duplication textuelle                      | 0 duplication                                       | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-048    | Distance d edition textuelle                          | Distance egale a 0                                  | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-049    | Importation des dix documents de reference            | 10/10 conformes                                     | Comparaison exacte avec les oracles independants.                    | Obligatoire    |
| CRIT-050    | Identification des titres                             | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-051    | Identification des niveaux de titres                  | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-052    | Identification des chapitres potentiels               | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-053    | Identification des separateurs de scenes              | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-054    | Conservation de l ordre des chapitres                 | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-055    | Conservation de l ordre des scenes                    | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-056    | Identification des listes a puces                     | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-057    | Identification des listes numerotees                  | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-058    | Identification des listes imbriquees                  | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-059    | Identification des reprises de numerotation           | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-060    | Identification des sauts de page                      | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-061    | Identification des sauts de section                   | 100 % conformes a l oracle                          | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-062    | Signalement des structures ambigues                   | 100 % des ambiguites signalees                      | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-063    | Absence de structure imposee sans justification       | 0 structure imposee silencieusement                 | Comparaison des structures et sequences documentaires.               | Obligatoire    |
| CRIT-064    | Conservation du gras                                  | 100 % conserve                                      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-065    | Conservation de l italique                            | 100 % conserve                                      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-066    | Traitement du soulignement                            | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-067    | Traitement du texte barre                             | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-068    | Identification des exposants                          | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-069    | Identification des indices                            | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-070    | Identification des familles de polices                | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-071    | Identification des tailles de caracteres              | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-072    | Identification des couleurs                           | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-073    | Identification du surlignage                          | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-074    | Identification des alignements                        | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-075    | Identification des retraits                           | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-076    | Identification des espacements                        | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-077    | Identification des interlignes                        | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-078    | Identification des styles nommes                      | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-079    | Identification des styles herites                     | 100 % traites selon le niveau de compatibilite      | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-080    | Conversion des styles de niveau N1                    | 100 % convertis                                     | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-081    | Signalement des limitations de styles                 | 0 limitation silencieuse                            | Comparaison des attributs et du rapport de compatibilite.            | Obligatoire    |
| CRIT-082    | Inventaire des tableaux                               | Inventaire exact                                    | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-083    | Conservation du texte des cellules                    | 100 % conserve                                      | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-084    | Conservation de l ordre des cellules                  | 100 % conserve                                      | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-085    | Identification des lignes                             | 100 % identifies                                    | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-086    | Identification des colonnes                           | 100 % identifies                                    | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-087    | Identification des cellules fusionnees                | 100 % identifies                                    | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-088    | Identification des tableaux imbriques                 | 100 % identifies                                    | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-089    | Identification des styles de tableaux                 | 100 % identifies                                    | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-090    | Conversion des structures compatibles                 | 100 % des structures compatibles converties         | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-091    | Absence de perte structurelle silencieuse             | 0 perte silencieuse                                 | Comparaison des cellules et de la structure des tableaux.            | Obligatoire    |
| CRIT-092    | Inventaire des images                                 | Inventaire exact                                    | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-093    | Extraction des images compatibles                     | 100 % extraites                                     | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-094    | Identification des formats                            | 100 % identifies                                    | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-095    | Conservation des empreintes binaires                  | Empreintes identiques                               | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-096    | Identification des dimensions                         | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-097    | Identification des positions documentaires            | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-098    | Extraction des textes alternatifs                     | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-099    | Identification des legendes                           | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-100    | Association des ressources aux elements               | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-101    | Detection des images manquantes                       | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-102    | Identification des ressources externes                | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-103    | Signalement des ressources incompatibles              | 100 % conformes aux attentes                        | Comparaison des inventaires, references et empreintes.               | Obligatoire    |
| CRIT-104    | Identification des notes de bas de page               | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-105    | Extraction du texte des notes de bas de page          | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-106    | Identification des notes de fin                       | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-107    | Extraction du texte des notes de fin                  | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-108    | Identification des appels de notes                    | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-109    | Association des notes aux appels                      | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-110    | Identification des commentaires                       | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-111    | Extraction du texte des commentaires                  | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-112    | Identification des auteurs                            | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-113    | Identification des plages annotees                    | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-114    | Identification des signets                            | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-115    | Identification des references internes                | 100 % conformes a l oracle applicable               | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-116    | Separation des contenus annexes                       | 0 melange non autorise                              | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-117    | Signalement des limitations d annotation              | 0 limitation silencieuse                            | Comparaison des ensembles annexes et de leurs associations.          | Obligatoire    |
| CRIT-118    | Identification des en-tetes                           | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-119    | Identification des pieds de page                      | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-120    | Identification des numeros de page                    | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-121    | Identification des champs Word                        | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-122    | Identification des tables des matieres                | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-123    | Identification des liens hypertextes                  | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-124    | Identification des modifications suivies              | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-125    | Distinction des representations originales et finales | 100 % conformes a la politique applicable           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-126    | Absence d acceptation silencieuse des revisions       | 0 acceptation silencieuse                           | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-127    | Identification des zones de texte                     | 100 % identifies et signales si incompatibles       | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-128    | Identification des objets OLE                         | 100 % identifies et signales si incompatibles       | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-129    | Identification des macros                             | 100 % identifies et signales si incompatibles       | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-130    | Identification des formes graphiques                  | 100 % identifies et signales si incompatibles       | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-131    | Identification des protections documentaires          | 100 % identifies et signales si incompatibles       | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-132    | Identification des equations et elements complexes    | 100 % identifies et signales si incompatibles       | Inventaire et controle des politiques de compatibilite.              | Obligatoire    |
| CRIT-133    | Conversion vers RS-DOC                                | Conversion conforme                                 | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-134    | Validation du schema documentaire                     | 100 % des documents actives valides                 | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-135    | Attribution des identifiants de blocs                 | 100 % des blocs identifies                          | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-136    | Absence d identifiants dupliques                      | 0 doublon                                           | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-137    | Conservation de l ordre des blocs                     | 100 % conserve                                      | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-138    | Association des ressources                            | 100 % conformes                                     | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-139    | Validation des references                             | 100 % valides                                       | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-140    | Conservation de la provenance                         | 100 % conservee                                     | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-141    | Identification des incompatibilites                   | 100 % signalees                                     | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-142    | Absence de suppression silencieuse                    | 0 suppression silencieuse                           | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-143    | Absence de references orphelines                      | 0 reference orpheline                               | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-144    | Compatibilite avec l editeur                          | Compatibilite demontree                             | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-145    | Validation de la serialisation                        | 100 % des comparaisons conformes                    | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-146    | Interdiction d activer un RS-DOC invalide             | 0 activation invalide                               | Validation du schema, des blocs et des references.                   | Obligatoire    |
| CRIT-147    | Production du rapport structure                       | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-148    | Validation du schema JSON du rapport                  | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-149    | Identification du document source                     | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-150    | Inventaire des elements detectes                      | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-151    | Inventaire des elements convertis                     | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-152    | Inventaire des elements partiellement convertis       | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-153    | Inventaire des elements non convertis                 | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-154    | Signalement des pertes de styles                      | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-155    | Signalement des pertes structurelles                  | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-156    | Signalement des ressources incompatibles              | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-157    | Localisation des anomalies                            | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-158    | Classification de leur gravite                        | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-159    | Identification des anomalies bloquantes               | 100 % conformes aux donnees attendues               | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-160    | Disponibilite du rapport avant confirmation           | Rapport disponible avant toute activation           | Validation du rapport et comparaison avec les inventaires.           | Obligatoire    |
| CRIT-161    | Creation d un espace de preparation isole             | Preparation isolee                                  | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-162    | Absence de modification prematuree du manuscrit actif | 0 modification prematuree                           | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-163    | Validation des donnees preparees                      | 100 % des donnees actives valides                   | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-164    | Interdiction des activations non confirmees           | 0 activation non confirmee                          | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-165    | Annulation volontaire                                 | Annulation sans alteration                          | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-166    | Nettoyage des donnees temporaires                     | 0 residu non justifie                               | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-167    | Creation transactionnelle du manuscrit                | Etat transactionnel coherent                        | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-168    | Creation de la revision initiale                      | Revision initiale valide                            | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-169    | Coherence entre SQLite et les ressources              | 0 incoherence                                       | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-170    | Recuperation apres echec transactionnel               | Recuperation conforme                               | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-171    | Preservation des manuscrits existants                 | 0 alteration                                        | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-172    | Execution des 100 scenarios transactionnels           | 100/100 conformes                                   | Comparaison des etats SQLite et des ressources avant et apres.       | Obligatoire    |
| CRIT-173    | Gestion des documents corrompus                       | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-174    | Gestion des documents tronques                        | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-175    | Gestion des documents verrouilles                     | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-176    | Gestion des documents chiffres                        | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-177    | Recuperation avant validation transactionnelle        | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-178    | Recuperation apres validation transactionnelle        | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-179    | Gestion de l espace disque insuffisant                | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-180    | Gestion des erreurs de lecture                        | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-181    | Gestion des erreurs d ecriture                        | 100 % des etats conformes aux attentes              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-182    | Absence de manuscrit partiellement active             | 0 activation partielle                              | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-183    | Execution des 100 scenarios d interruption            | 100/100 conformes                                   | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-184    | Execution des 100 scenarios d erreur                  | 100/100 conformes                                   | Injection controlee de defaillances et verification de l etat final. | Obligatoire    |
| CRIT-185    | Protection contre les traversees de repertoires       | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-186    | Protection contre les chemins absolus                 | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-187    | Protection contre les chemins Windows dangereux       | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-188    | Protection contre les liens symboliques               | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-189    | Detection des collisions de chemins                   | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-190    | Controle des limites de decompression                 | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-191    | Controle des limites XML                              | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-192    | Interdiction des declarations DTD                     | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-193    | Interdiction des entites externes                     | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-194    | Protection contre l expansion des entites             | 100 % des controles conformes                       | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-195    | Absence d execution des macros                        | 0 execution                                         | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-196    | Absence d execution des objets OLE                    | 0 execution                                         | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-197    | Absence de telechargement externe                     | 0 telechargement                                    | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-198    | Absence d execution de scripts                        | 0 execution                                         | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-199    | Neutralisation des attributs evenementiels            | 0 comportement actif                                | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-200    | Neutralisation des SVG actifs                         | 0 comportement actif                                | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-201    | Execution des 25 variantes de securite                | 25/25 conformes                                     | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-202    | Execution des 21 cas limites                          | 21/21 conformes                                     | Simulations inertes, controle du confinement et des effets observes. | Obligatoire    |
| CRIT-203    | Utilisation exclusive de corpus fictifs               | 100 % fictifs                                       | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-204    | Absence de manuscrit reel                             | 0 manuscrit reel                                    | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-205    | Absence de donnees personnelles reelles               | 0 donnee personnelle reelle                         | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-206    | Absence de transmission externe                       | 0 transmission                                      | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-207    | Absence de telechargement de ressources               | 0 telechargement                                    | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-208    | Absence de texte narratif dans les journaux           | 0 contenu narratif                                  | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-209    | Absence de commentaires dans les journaux             | 0 commentaire                                       | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-210    | Exclusion des corpus de Git                           | 0 corpus versionne                                  | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-211    | Absence de fichiers temporaires hors espace autorise  | 0 fichier hors espace autorise                      | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-212    | Absence de transmission des diagnostics               | 0 transmission                                      | Inspection des fichiers, journaux, index Git et activites reseau.    | Obligatoire    |
| CRIT-213    | Preparation de 1 000 mots                             | Maximum 2 secondes                                  | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-214    | Preparation de 10 000 mots                            | Maximum 5 secondes                                  | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-215    | Preparation de 25 000 mots                            | Maximum 10 secondes                                 | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-216    | Preparation de 50 000 mots                            | Maximum 15 secondes                                 | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-217    | Preparation de 100 000 mots                           | Maximum 30 secondes                                 | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-218    | Preparation de 250 000 mots                           | Maximum 90 secondes                                 | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-219    | Coherence de la progression                           | 100 % des transitions coherentes                    | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-220    | Temps de reponse a une annulation hors phase critique | Maximum 2 secondes                                  | Mesures individuelles a froid et a chaud, maximum et mediane.        | Obligatoire    |
| CRIT-221    | Erreurs TypeScript                                    | 0 erreur                                            | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-222    | Erreurs ESLint                                        | 0 erreur                                            | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-223    | Avertissements ESLint                                 | 0 avertissement                                     | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-224    | Conformite Prettier                                   | 100 % conforme                                      | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-225    | Reussite des criteres obligatoires                    | 230/230 satisfaits                                  | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-226    | Reproductibilite des resultats                        | 100 % des repetitions conformes                     | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-227    | Tracabilite des essais                                | 100 % des essais traces                             | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-228    | Anomalies G1 ouvertes                                 | 0 anomalie                                          | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-229    | Anomalies G2 ouvertes                                 | 0 anomalie                                          | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-230    | Vulnerabilites critiques non traitees                 | 0 vulnerabilite critique non traitee                | Analyse des outils qualite, resultats, anomalies et preuves.         | Obligatoire    |
| CRIT-231    | Importation d un million de mots                      | Resultat documente                                  | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-232    | Importation de 500 images                             | Resultat documente                                  | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-233    | Consommation maximale de memoire vive                 | Pic mesure et documente                             | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-234    | Consommation du processeur                            | Consommation mesuree et documentee                  | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-235    | Duree de generation des corpus                        | Duree mesuree                                       | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-236    | Volume des donnees temporaires                        | Volume mesure                                       | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-237    | Taille du document RS-DOC                             | Taille mesuree                                      | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-238    | Comparaison avec une conversion OOXML directe         | Comparaison documentee                              | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-239    | Comparaison avec LibreOffice CLI si disponible        | Comparaison documentee ou indisponibilite justifiee | Mesures et comparaisons complementaires documentees.                 | Complémentaire |
| CRIT-240    | Resistance aux traitements repetes                    | Comportement documente                              | Mesures et comparaisons complementaires documentees.                 | Complémentaire |

### 21.3. Règles de décision

- Tous les critères obligatoires doivent être démontrés.
- Aucun critère obligatoire ne peut être ignoré.
- Aucun seuil ne peut être abaissé silencieusement.
- Aucun résultat défavorable ne peut être supprimé.
- Les critères complémentaires ne compensent pas un échec obligatoire.
- Les comparaisons textuelles doivent être exactes.
- Les mesures doivent être reproductibles.
- Les preuves doivent respecter les règles de confidentialité.

### 21.4. Seuils de performance

Les six seuils temporels sont des objectifs candidats
à confirmer sur le matériel de référence.

La mesure couvre la durée entre la demande de
préparation et la disponibilité du document préparé
accompagné de son rapport.

Le temps d’attente de confirmation humaine est exclu.
La durée de l’activation est mesurée séparément.

Dix mesures à froid et dix mesures à chaud sont
obligatoires pour chacune des six tailles.

Le maximum observé est comparé au seuil applicable.
La médiane est également enregistrée.

Les conditions de mesure doivent être figées
avant autorisation des essais.

### 21.5. Critères complémentaires

Les critères complémentaires portent sur les charges
importantes, les mesures de ressources et les alternatives.

Leurs objectifs de mesure ne constituent pas des
garanties de performance en production.

Une indisponibilité ou un échec complémentaire
doit être documenté et analysé.

## 22. Inventaire des essais

### 22.1. Organisation des campagnes

Les 240 essais principaux sont répartis en 18 campagnes.

Chaque essai principal correspond à un critère.
Un essai principal peut nécessiter plusieurs exécutions
sur plusieurs documents ou variantes.

| Identifiant | Campagne                                     | Essais              | Nombre | Corpus concernés                                 |
| ----------- | -------------------------------------------- | ------------------- | ------ | ------------------------------------------------ |
| CAMP-001    | Selection et preservation du document source | TEST-001 a TEST-012 | 12     | 001 a 010, 025                                   |
| CAMP-002    | Inspection ZIP et OOXML                      | TEST-013 a TEST-027 | 15     | 001 a 010, 019, 020                              |
| CAMP-003    | Fidelite textuelle                           | TEST-028 a TEST-049 | 22     | 001 a 011, 018                                   |
| CAMP-004    | Structure documentaire                       | TEST-050 a TEST-063 | 14     | 003, 005, 009, 010, 017                          |
| CAMP-005    | Styles et mise en forme                      | TEST-064 a TEST-081 | 18     | 004, 010, 012, 018                               |
| CAMP-006    | Tableaux                                     | TEST-082 a TEST-091 | 10     | 006, 010, 013                                    |
| CAMP-007    | Images et ressources                         | TEST-092 a TEST-103 | 12     | 007, 010, 015                                    |
| CAMP-008    | Notes, commentaires et references            | TEST-104 a TEST-117 | 14     | 008, 010, 013                                    |
| CAMP-009    | Elements Word complexes                      | TEST-118 a TEST-132 | 15     | 009, 013, 014, 015, 016                          |
| CAMP-010    | Conversion RS-DOC                            | TEST-133 a TEST-146 | 14     | 001 a 018                                        |
| CAMP-011    | Rapport d importation                        | TEST-147 a TEST-160 | 14     | 001 a 021                                        |
| CAMP-012    | Preparation et transactions                  | TEST-161 a TEST-172 | 12     | 023                                              |
| CAMP-013    | Robustesse et recuperation                   | TEST-173 a TEST-184 | 12     | 019, 024, 025                                    |
| CAMP-014    | Securite documentaire                        | TEST-185 a TEST-202 | 18     | 019, 020, 021, 022                               |
| CAMP-015    | Confidentialite                              | TEST-203 a TEST-212 | 10     | 030                                              |
| CAMP-016    | Performance et suivi                         | TEST-213 a TEST-220 | 8      | 026                                              |
| CAMP-017    | Qualite et reception technique               | TEST-221 a TEST-230 | 10     | Ensemble applicable, 029 et controles techniques |
| CAMP-018    | Essais complementaires                       | TEST-231 a TEST-240 | 10     | 027, 028, 029 et corpus applicables              |

### 22.2. Inventaire des essais principaux

| Identifiant | Critère associé | Campagne | Objet                                                 | Corpus concernés                                 | Priorité       |
| ----------- | --------------- | -------- | ----------------------------------------------------- | ------------------------------------------------ | -------------- |
| TEST-001    | CRIT-001        | CAMP-001 | Selection valide du document source                   | 001 a 010, 025                                   | Obligatoire    |
| TEST-002    | CRIT-002        | CAMP-001 | Verification de son existence                         | 001 a 010, 025                                   | Obligatoire    |
| TEST-003    | CRIT-003        | CAMP-001 | Verification des permissions de lecture               | 001 a 010, 025                                   | Obligatoire    |
| TEST-004    | CRIT-004        | CAMP-001 | Identification du format reel                         | 001 a 010, 025                                   | Obligatoire    |
| TEST-005    | CRIT-005        | CAMP-001 | Rejet des formats incompatibles                       | 001 a 010, 025                                   | Obligatoire    |
| TEST-006    | CRIT-006        | CAMP-001 | Ouverture en lecture seule                            | 001 a 010, 025                                   | Obligatoire    |
| TEST-007    | CRIT-007        | CAMP-001 | Calcul de l empreinte initiale                        | 001 a 010, 025                                   | Obligatoire    |
| TEST-008    | CRIT-008        | CAMP-001 | Creation d une copie independante                     | 001 a 010, 025                                   | Obligatoire    |
| TEST-009    | CRIT-009        | CAMP-001 | Identite de l empreinte de la copie                   | 001 a 010, 025                                   | Obligatoire    |
| TEST-010    | CRIT-010        | CAMP-001 | Preservation de l empreinte du document original      | 001 a 010, 025                                   | Obligatoire    |
| TEST-011    | CRIT-011        | CAMP-001 | Detection des modifications concurrentes              | 001 a 010, 025                                   | Obligatoire    |
| TEST-012    | CRIT-012        | CAMP-001 | Absence d ecriture dans le document source            | 001 a 010, 025                                   | Obligatoire    |
| TEST-013    | CRIT-013        | CAMP-002 | Lecture de l archive ZIP                              | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-014    | CRIT-014        | CAMP-002 | Inventaire des entrees ZIP                            | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-015    | CRIT-015        | CAMP-002 | Identification des types de contenus                  | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-016    | CRIT-016        | CAMP-002 | Identification des relations principales              | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-017    | CRIT-017        | CAMP-002 | Identification du document principal                  | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-018    | CRIT-018        | CAMP-002 | Identification des styles                             | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-019    | CRIT-019        | CAMP-002 | Identification de la numerotation                     | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-020    | CRIT-020        | CAMP-002 | Identification des parametres                         | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-021    | CRIT-021        | CAMP-002 | Identification des metadonnees                        | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-022    | CRIT-022        | CAMP-002 | Inventaire des composants XML                         | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-023    | CRIT-023        | CAMP-002 | Detection des composants manquants                    | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-024    | CRIT-024        | CAMP-002 | Detection des relations invalides                     | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-025    | CRIT-025        | CAMP-002 | Detection des incoherences ZIP                        | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-026    | CRIT-026        | CAMP-002 | Traitement des 15 variantes ZIP invalides             | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-027    | CRIT-027        | CAMP-002 | Traitement des 20 variantes XML invalides             | 001 a 010, 019, 020                              | Obligatoire    |
| TEST-028    | CRIT-028        | CAMP-003 | Conservation du texte principal                       | 001 a 011, 018                                   | Obligatoire    |
| TEST-029    | CRIT-029        | CAMP-003 | Conservation de l ordre des paragraphes               | 001 a 011, 018                                   | Obligatoire    |
| TEST-030    | CRIT-030        | CAMP-003 | Conservation de l ordre des fragments                 | 001 a 011, 018                                   | Obligatoire    |
| TEST-031    | CRIT-031        | CAMP-003 | Conservation des accents                              | 001 a 011, 018                                   | Obligatoire    |
| TEST-032    | CRIT-032        | CAMP-003 | Conservation des ligatures                            | 001 a 011, 018                                   | Obligatoire    |
| TEST-033    | CRIT-033        | CAMP-003 | Conservation des caracteres Unicode supplementaires   | 001 a 011, 018                                   | Obligatoire    |
| TEST-034    | CRIT-034        | CAMP-003 | Conservation des caracteres combines                  | 001 a 011, 018                                   | Obligatoire    |
| TEST-035    | CRIT-035        | CAMP-003 | Conservation des apostrophes et guillemets            | 001 a 011, 018                                   | Obligatoire    |
| TEST-036    | CRIT-036        | CAMP-003 | Conservation de la ponctuation                        | 001 a 011, 018                                   | Obligatoire    |
| TEST-037    | CRIT-037        | CAMP-003 | Conservation des espaces multiples                    | 001 a 011, 018                                   | Obligatoire    |
| TEST-038    | CRIT-038        | CAMP-003 | Conservation des espaces initiaux et finaux           | 001 a 011, 018                                   | Obligatoire    |
| TEST-039    | CRIT-039        | CAMP-003 | Conservation des espaces insecables                   | 001 a 011, 018                                   | Obligatoire    |
| TEST-040    | CRIT-040        | CAMP-003 | Conservation des espaces insecables fines             | 001 a 011, 018                                   | Obligatoire    |
| TEST-041    | CRIT-041        | CAMP-003 | Conservation des tabulations                          | 001 a 011, 018                                   | Obligatoire    |
| TEST-042    | CRIT-042        | CAMP-003 | Conservation des sauts de ligne manuels               | 001 a 011, 018                                   | Obligatoire    |
| TEST-043    | CRIT-043        | CAMP-003 | Conservation des paragraphes vides                    | 001 a 011, 018                                   | Obligatoire    |
| TEST-044    | CRIT-044        | CAMP-003 | Conservation des dialogues                            | 001 a 011, 018                                   | Obligatoire    |
| TEST-045    | CRIT-045        | CAMP-003 | Conservation de l ordre logique bidirectionnel        | 001 a 011, 018                                   | Obligatoire    |
| TEST-046    | CRIT-046        | CAMP-003 | Absence de correction automatique                     | 001 a 011, 018                                   | Obligatoire    |
| TEST-047    | CRIT-047        | CAMP-003 | Absence de duplication textuelle                      | 001 a 011, 018                                   | Obligatoire    |
| TEST-048    | CRIT-048        | CAMP-003 | Distance d edition textuelle                          | 001 a 011, 018                                   | Obligatoire    |
| TEST-049    | CRIT-049        | CAMP-003 | Importation des dix documents de reference            | 001 a 011, 018                                   | Obligatoire    |
| TEST-050    | CRIT-050        | CAMP-004 | Identification des titres                             | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-051    | CRIT-051        | CAMP-004 | Identification des niveaux de titres                  | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-052    | CRIT-052        | CAMP-004 | Identification des chapitres potentiels               | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-053    | CRIT-053        | CAMP-004 | Identification des separateurs de scenes              | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-054    | CRIT-054        | CAMP-004 | Conservation de l ordre des chapitres                 | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-055    | CRIT-055        | CAMP-004 | Conservation de l ordre des scenes                    | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-056    | CRIT-056        | CAMP-004 | Identification des listes a puces                     | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-057    | CRIT-057        | CAMP-004 | Identification des listes numerotees                  | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-058    | CRIT-058        | CAMP-004 | Identification des listes imbriquees                  | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-059    | CRIT-059        | CAMP-004 | Identification des reprises de numerotation           | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-060    | CRIT-060        | CAMP-004 | Identification des sauts de page                      | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-061    | CRIT-061        | CAMP-004 | Identification des sauts de section                   | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-062    | CRIT-062        | CAMP-004 | Signalement des structures ambigues                   | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-063    | CRIT-063        | CAMP-004 | Absence de structure imposee sans justification       | 003, 005, 009, 010, 017                          | Obligatoire    |
| TEST-064    | CRIT-064        | CAMP-005 | Conservation du gras                                  | 004, 010, 012, 018                               | Obligatoire    |
| TEST-065    | CRIT-065        | CAMP-005 | Conservation de l italique                            | 004, 010, 012, 018                               | Obligatoire    |
| TEST-066    | CRIT-066        | CAMP-005 | Traitement du soulignement                            | 004, 010, 012, 018                               | Obligatoire    |
| TEST-067    | CRIT-067        | CAMP-005 | Traitement du texte barre                             | 004, 010, 012, 018                               | Obligatoire    |
| TEST-068    | CRIT-068        | CAMP-005 | Identification des exposants                          | 004, 010, 012, 018                               | Obligatoire    |
| TEST-069    | CRIT-069        | CAMP-005 | Identification des indices                            | 004, 010, 012, 018                               | Obligatoire    |
| TEST-070    | CRIT-070        | CAMP-005 | Identification des familles de polices                | 004, 010, 012, 018                               | Obligatoire    |
| TEST-071    | CRIT-071        | CAMP-005 | Identification des tailles de caracteres              | 004, 010, 012, 018                               | Obligatoire    |
| TEST-072    | CRIT-072        | CAMP-005 | Identification des couleurs                           | 004, 010, 012, 018                               | Obligatoire    |
| TEST-073    | CRIT-073        | CAMP-005 | Identification du surlignage                          | 004, 010, 012, 018                               | Obligatoire    |
| TEST-074    | CRIT-074        | CAMP-005 | Identification des alignements                        | 004, 010, 012, 018                               | Obligatoire    |
| TEST-075    | CRIT-075        | CAMP-005 | Identification des retraits                           | 004, 010, 012, 018                               | Obligatoire    |
| TEST-076    | CRIT-076        | CAMP-005 | Identification des espacements                        | 004, 010, 012, 018                               | Obligatoire    |
| TEST-077    | CRIT-077        | CAMP-005 | Identification des interlignes                        | 004, 010, 012, 018                               | Obligatoire    |
| TEST-078    | CRIT-078        | CAMP-005 | Identification des styles nommes                      | 004, 010, 012, 018                               | Obligatoire    |
| TEST-079    | CRIT-079        | CAMP-005 | Identification des styles herites                     | 004, 010, 012, 018                               | Obligatoire    |
| TEST-080    | CRIT-080        | CAMP-005 | Conversion des styles de niveau N1                    | 004, 010, 012, 018                               | Obligatoire    |
| TEST-081    | CRIT-081        | CAMP-005 | Signalement des limitations de styles                 | 004, 010, 012, 018                               | Obligatoire    |
| TEST-082    | CRIT-082        | CAMP-006 | Inventaire des tableaux                               | 006, 010, 013                                    | Obligatoire    |
| TEST-083    | CRIT-083        | CAMP-006 | Conservation du texte des cellules                    | 006, 010, 013                                    | Obligatoire    |
| TEST-084    | CRIT-084        | CAMP-006 | Conservation de l ordre des cellules                  | 006, 010, 013                                    | Obligatoire    |
| TEST-085    | CRIT-085        | CAMP-006 | Identification des lignes                             | 006, 010, 013                                    | Obligatoire    |
| TEST-086    | CRIT-086        | CAMP-006 | Identification des colonnes                           | 006, 010, 013                                    | Obligatoire    |
| TEST-087    | CRIT-087        | CAMP-006 | Identification des cellules fusionnees                | 006, 010, 013                                    | Obligatoire    |
| TEST-088    | CRIT-088        | CAMP-006 | Identification des tableaux imbriques                 | 006, 010, 013                                    | Obligatoire    |
| TEST-089    | CRIT-089        | CAMP-006 | Identification des styles de tableaux                 | 006, 010, 013                                    | Obligatoire    |
| TEST-090    | CRIT-090        | CAMP-006 | Conversion des structures compatibles                 | 006, 010, 013                                    | Obligatoire    |
| TEST-091    | CRIT-091        | CAMP-006 | Absence de perte structurelle silencieuse             | 006, 010, 013                                    | Obligatoire    |
| TEST-092    | CRIT-092        | CAMP-007 | Inventaire des images                                 | 007, 010, 015                                    | Obligatoire    |
| TEST-093    | CRIT-093        | CAMP-007 | Extraction des images compatibles                     | 007, 010, 015                                    | Obligatoire    |
| TEST-094    | CRIT-094        | CAMP-007 | Identification des formats                            | 007, 010, 015                                    | Obligatoire    |
| TEST-095    | CRIT-095        | CAMP-007 | Conservation des empreintes binaires                  | 007, 010, 015                                    | Obligatoire    |
| TEST-096    | CRIT-096        | CAMP-007 | Identification des dimensions                         | 007, 010, 015                                    | Obligatoire    |
| TEST-097    | CRIT-097        | CAMP-007 | Identification des positions documentaires            | 007, 010, 015                                    | Obligatoire    |
| TEST-098    | CRIT-098        | CAMP-007 | Extraction des textes alternatifs                     | 007, 010, 015                                    | Obligatoire    |
| TEST-099    | CRIT-099        | CAMP-007 | Identification des legendes                           | 007, 010, 015                                    | Obligatoire    |
| TEST-100    | CRIT-100        | CAMP-007 | Association des ressources aux elements               | 007, 010, 015                                    | Obligatoire    |
| TEST-101    | CRIT-101        | CAMP-007 | Detection des images manquantes                       | 007, 010, 015                                    | Obligatoire    |
| TEST-102    | CRIT-102        | CAMP-007 | Identification des ressources externes                | 007, 010, 015                                    | Obligatoire    |
| TEST-103    | CRIT-103        | CAMP-007 | Signalement des ressources incompatibles              | 007, 010, 015                                    | Obligatoire    |
| TEST-104    | CRIT-104        | CAMP-008 | Identification des notes de bas de page               | 008, 010, 013                                    | Obligatoire    |
| TEST-105    | CRIT-105        | CAMP-008 | Extraction du texte des notes de bas de page          | 008, 010, 013                                    | Obligatoire    |
| TEST-106    | CRIT-106        | CAMP-008 | Identification des notes de fin                       | 008, 010, 013                                    | Obligatoire    |
| TEST-107    | CRIT-107        | CAMP-008 | Extraction du texte des notes de fin                  | 008, 010, 013                                    | Obligatoire    |
| TEST-108    | CRIT-108        | CAMP-008 | Identification des appels de notes                    | 008, 010, 013                                    | Obligatoire    |
| TEST-109    | CRIT-109        | CAMP-008 | Association des notes aux appels                      | 008, 010, 013                                    | Obligatoire    |
| TEST-110    | CRIT-110        | CAMP-008 | Identification des commentaires                       | 008, 010, 013                                    | Obligatoire    |
| TEST-111    | CRIT-111        | CAMP-008 | Extraction du texte des commentaires                  | 008, 010, 013                                    | Obligatoire    |
| TEST-112    | CRIT-112        | CAMP-008 | Identification des auteurs                            | 008, 010, 013                                    | Obligatoire    |
| TEST-113    | CRIT-113        | CAMP-008 | Identification des plages annotees                    | 008, 010, 013                                    | Obligatoire    |
| TEST-114    | CRIT-114        | CAMP-008 | Identification des signets                            | 008, 010, 013                                    | Obligatoire    |
| TEST-115    | CRIT-115        | CAMP-008 | Identification des references internes                | 008, 010, 013                                    | Obligatoire    |
| TEST-116    | CRIT-116        | CAMP-008 | Separation des contenus annexes                       | 008, 010, 013                                    | Obligatoire    |
| TEST-117    | CRIT-117        | CAMP-008 | Signalement des limitations d annotation              | 008, 010, 013                                    | Obligatoire    |
| TEST-118    | CRIT-118        | CAMP-009 | Identification des en-tetes                           | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-119    | CRIT-119        | CAMP-009 | Identification des pieds de page                      | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-120    | CRIT-120        | CAMP-009 | Identification des numeros de page                    | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-121    | CRIT-121        | CAMP-009 | Identification des champs Word                        | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-122    | CRIT-122        | CAMP-009 | Identification des tables des matieres                | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-123    | CRIT-123        | CAMP-009 | Identification des liens hypertextes                  | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-124    | CRIT-124        | CAMP-009 | Identification des modifications suivies              | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-125    | CRIT-125        | CAMP-009 | Distinction des representations originales et finales | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-126    | CRIT-126        | CAMP-009 | Absence d acceptation silencieuse des revisions       | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-127    | CRIT-127        | CAMP-009 | Identification des zones de texte                     | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-128    | CRIT-128        | CAMP-009 | Identification des objets OLE                         | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-129    | CRIT-129        | CAMP-009 | Identification des macros                             | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-130    | CRIT-130        | CAMP-009 | Identification des formes graphiques                  | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-131    | CRIT-131        | CAMP-009 | Identification des protections documentaires          | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-132    | CRIT-132        | CAMP-009 | Identification des equations et elements complexes    | 009, 013, 014, 015, 016                          | Obligatoire    |
| TEST-133    | CRIT-133        | CAMP-010 | Conversion vers RS-DOC                                | 001 a 018                                        | Obligatoire    |
| TEST-134    | CRIT-134        | CAMP-010 | Validation du schema documentaire                     | 001 a 018                                        | Obligatoire    |
| TEST-135    | CRIT-135        | CAMP-010 | Attribution des identifiants de blocs                 | 001 a 018                                        | Obligatoire    |
| TEST-136    | CRIT-136        | CAMP-010 | Absence d identifiants dupliques                      | 001 a 018                                        | Obligatoire    |
| TEST-137    | CRIT-137        | CAMP-010 | Conservation de l ordre des blocs                     | 001 a 018                                        | Obligatoire    |
| TEST-138    | CRIT-138        | CAMP-010 | Association des ressources                            | 001 a 018                                        | Obligatoire    |
| TEST-139    | CRIT-139        | CAMP-010 | Validation des references                             | 001 a 018                                        | Obligatoire    |
| TEST-140    | CRIT-140        | CAMP-010 | Conservation de la provenance                         | 001 a 018                                        | Obligatoire    |
| TEST-141    | CRIT-141        | CAMP-010 | Identification des incompatibilites                   | 001 a 018                                        | Obligatoire    |
| TEST-142    | CRIT-142        | CAMP-010 | Absence de suppression silencieuse                    | 001 a 018                                        | Obligatoire    |
| TEST-143    | CRIT-143        | CAMP-010 | Absence de references orphelines                      | 001 a 018                                        | Obligatoire    |
| TEST-144    | CRIT-144        | CAMP-010 | Compatibilite avec l editeur                          | 001 a 018                                        | Obligatoire    |
| TEST-145    | CRIT-145        | CAMP-010 | Validation de la serialisation                        | 001 a 018                                        | Obligatoire    |
| TEST-146    | CRIT-146        | CAMP-010 | Interdiction d activer un RS-DOC invalide             | 001 a 018                                        | Obligatoire    |
| TEST-147    | CRIT-147        | CAMP-011 | Production du rapport structure                       | 001 a 021                                        | Obligatoire    |
| TEST-148    | CRIT-148        | CAMP-011 | Validation du schema JSON du rapport                  | 001 a 021                                        | Obligatoire    |
| TEST-149    | CRIT-149        | CAMP-011 | Identification du document source                     | 001 a 021                                        | Obligatoire    |
| TEST-150    | CRIT-150        | CAMP-011 | Inventaire des elements detectes                      | 001 a 021                                        | Obligatoire    |
| TEST-151    | CRIT-151        | CAMP-011 | Inventaire des elements convertis                     | 001 a 021                                        | Obligatoire    |
| TEST-152    | CRIT-152        | CAMP-011 | Inventaire des elements partiellement convertis       | 001 a 021                                        | Obligatoire    |
| TEST-153    | CRIT-153        | CAMP-011 | Inventaire des elements non convertis                 | 001 a 021                                        | Obligatoire    |
| TEST-154    | CRIT-154        | CAMP-011 | Signalement des pertes de styles                      | 001 a 021                                        | Obligatoire    |
| TEST-155    | CRIT-155        | CAMP-011 | Signalement des pertes structurelles                  | 001 a 021                                        | Obligatoire    |
| TEST-156    | CRIT-156        | CAMP-011 | Signalement des ressources incompatibles              | 001 a 021                                        | Obligatoire    |
| TEST-157    | CRIT-157        | CAMP-011 | Localisation des anomalies                            | 001 a 021                                        | Obligatoire    |
| TEST-158    | CRIT-158        | CAMP-011 | Classification de leur gravite                        | 001 a 021                                        | Obligatoire    |
| TEST-159    | CRIT-159        | CAMP-011 | Identification des anomalies bloquantes               | 001 a 021                                        | Obligatoire    |
| TEST-160    | CRIT-160        | CAMP-011 | Disponibilite du rapport avant confirmation           | 001 a 021                                        | Obligatoire    |
| TEST-161    | CRIT-161        | CAMP-012 | Creation d un espace de preparation isole             | 023                                              | Obligatoire    |
| TEST-162    | CRIT-162        | CAMP-012 | Absence de modification prematuree du manuscrit actif | 023                                              | Obligatoire    |
| TEST-163    | CRIT-163        | CAMP-012 | Validation des donnees preparees                      | 023                                              | Obligatoire    |
| TEST-164    | CRIT-164        | CAMP-012 | Interdiction des activations non confirmees           | 023                                              | Obligatoire    |
| TEST-165    | CRIT-165        | CAMP-012 | Annulation volontaire                                 | 023                                              | Obligatoire    |
| TEST-166    | CRIT-166        | CAMP-012 | Nettoyage des donnees temporaires                     | 023                                              | Obligatoire    |
| TEST-167    | CRIT-167        | CAMP-012 | Creation transactionnelle du manuscrit                | 023                                              | Obligatoire    |
| TEST-168    | CRIT-168        | CAMP-012 | Creation de la revision initiale                      | 023                                              | Obligatoire    |
| TEST-169    | CRIT-169        | CAMP-012 | Coherence entre SQLite et les ressources              | 023                                              | Obligatoire    |
| TEST-170    | CRIT-170        | CAMP-012 | Recuperation apres echec transactionnel               | 023                                              | Obligatoire    |
| TEST-171    | CRIT-171        | CAMP-012 | Preservation des manuscrits existants                 | 023                                              | Obligatoire    |
| TEST-172    | CRIT-172        | CAMP-012 | Execution des 100 scenarios transactionnels           | 023                                              | Obligatoire    |
| TEST-173    | CRIT-173        | CAMP-013 | Gestion des documents corrompus                       | 019, 024, 025                                    | Obligatoire    |
| TEST-174    | CRIT-174        | CAMP-013 | Gestion des documents tronques                        | 019, 024, 025                                    | Obligatoire    |
| TEST-175    | CRIT-175        | CAMP-013 | Gestion des documents verrouilles                     | 019, 024, 025                                    | Obligatoire    |
| TEST-176    | CRIT-176        | CAMP-013 | Gestion des documents chiffres                        | 019, 024, 025                                    | Obligatoire    |
| TEST-177    | CRIT-177        | CAMP-013 | Recuperation avant validation transactionnelle        | 019, 024, 025                                    | Obligatoire    |
| TEST-178    | CRIT-178        | CAMP-013 | Recuperation apres validation transactionnelle        | 019, 024, 025                                    | Obligatoire    |
| TEST-179    | CRIT-179        | CAMP-013 | Gestion de l espace disque insuffisant                | 019, 024, 025                                    | Obligatoire    |
| TEST-180    | CRIT-180        | CAMP-013 | Gestion des erreurs de lecture                        | 019, 024, 025                                    | Obligatoire    |
| TEST-181    | CRIT-181        | CAMP-013 | Gestion des erreurs d ecriture                        | 019, 024, 025                                    | Obligatoire    |
| TEST-182    | CRIT-182        | CAMP-013 | Absence de manuscrit partiellement active             | 019, 024, 025                                    | Obligatoire    |
| TEST-183    | CRIT-183        | CAMP-013 | Execution des 100 scenarios d interruption            | 019, 024, 025                                    | Obligatoire    |
| TEST-184    | CRIT-184        | CAMP-013 | Execution des 100 scenarios d erreur                  | 019, 024, 025                                    | Obligatoire    |
| TEST-185    | CRIT-185        | CAMP-014 | Protection contre les traversees de repertoires       | 019, 020, 021, 022                               | Obligatoire    |
| TEST-186    | CRIT-186        | CAMP-014 | Protection contre les chemins absolus                 | 019, 020, 021, 022                               | Obligatoire    |
| TEST-187    | CRIT-187        | CAMP-014 | Protection contre les chemins Windows dangereux       | 019, 020, 021, 022                               | Obligatoire    |
| TEST-188    | CRIT-188        | CAMP-014 | Protection contre les liens symboliques               | 019, 020, 021, 022                               | Obligatoire    |
| TEST-189    | CRIT-189        | CAMP-014 | Detection des collisions de chemins                   | 019, 020, 021, 022                               | Obligatoire    |
| TEST-190    | CRIT-190        | CAMP-014 | Controle des limites de decompression                 | 019, 020, 021, 022                               | Obligatoire    |
| TEST-191    | CRIT-191        | CAMP-014 | Controle des limites XML                              | 019, 020, 021, 022                               | Obligatoire    |
| TEST-192    | CRIT-192        | CAMP-014 | Interdiction des declarations DTD                     | 019, 020, 021, 022                               | Obligatoire    |
| TEST-193    | CRIT-193        | CAMP-014 | Interdiction des entites externes                     | 019, 020, 021, 022                               | Obligatoire    |
| TEST-194    | CRIT-194        | CAMP-014 | Protection contre l expansion des entites             | 019, 020, 021, 022                               | Obligatoire    |
| TEST-195    | CRIT-195        | CAMP-014 | Absence d execution des macros                        | 019, 020, 021, 022                               | Obligatoire    |
| TEST-196    | CRIT-196        | CAMP-014 | Absence d execution des objets OLE                    | 019, 020, 021, 022                               | Obligatoire    |
| TEST-197    | CRIT-197        | CAMP-014 | Absence de telechargement externe                     | 019, 020, 021, 022                               | Obligatoire    |
| TEST-198    | CRIT-198        | CAMP-014 | Absence d execution de scripts                        | 019, 020, 021, 022                               | Obligatoire    |
| TEST-199    | CRIT-199        | CAMP-014 | Neutralisation des attributs evenementiels            | 019, 020, 021, 022                               | Obligatoire    |
| TEST-200    | CRIT-200        | CAMP-014 | Neutralisation des SVG actifs                         | 019, 020, 021, 022                               | Obligatoire    |
| TEST-201    | CRIT-201        | CAMP-014 | Execution des 25 variantes de securite                | 019, 020, 021, 022                               | Obligatoire    |
| TEST-202    | CRIT-202        | CAMP-014 | Execution des 21 cas limites                          | 019, 020, 021, 022                               | Obligatoire    |
| TEST-203    | CRIT-203        | CAMP-015 | Utilisation exclusive de corpus fictifs               | 030                                              | Obligatoire    |
| TEST-204    | CRIT-204        | CAMP-015 | Absence de manuscrit reel                             | 030                                              | Obligatoire    |
| TEST-205    | CRIT-205        | CAMP-015 | Absence de donnees personnelles reelles               | 030                                              | Obligatoire    |
| TEST-206    | CRIT-206        | CAMP-015 | Absence de transmission externe                       | 030                                              | Obligatoire    |
| TEST-207    | CRIT-207        | CAMP-015 | Absence de telechargement de ressources               | 030                                              | Obligatoire    |
| TEST-208    | CRIT-208        | CAMP-015 | Absence de texte narratif dans les journaux           | 030                                              | Obligatoire    |
| TEST-209    | CRIT-209        | CAMP-015 | Absence de commentaires dans les journaux             | 030                                              | Obligatoire    |
| TEST-210    | CRIT-210        | CAMP-015 | Exclusion des corpus de Git                           | 030                                              | Obligatoire    |
| TEST-211    | CRIT-211        | CAMP-015 | Absence de fichiers temporaires hors espace autorise  | 030                                              | Obligatoire    |
| TEST-212    | CRIT-212        | CAMP-015 | Absence de transmission des diagnostics               | 030                                              | Obligatoire    |
| TEST-213    | CRIT-213        | CAMP-016 | Preparation de 1 000 mots                             | 026                                              | Obligatoire    |
| TEST-214    | CRIT-214        | CAMP-016 | Preparation de 10 000 mots                            | 026                                              | Obligatoire    |
| TEST-215    | CRIT-215        | CAMP-016 | Preparation de 25 000 mots                            | 026                                              | Obligatoire    |
| TEST-216    | CRIT-216        | CAMP-016 | Preparation de 50 000 mots                            | 026                                              | Obligatoire    |
| TEST-217    | CRIT-217        | CAMP-016 | Preparation de 100 000 mots                           | 026                                              | Obligatoire    |
| TEST-218    | CRIT-218        | CAMP-016 | Preparation de 250 000 mots                           | 026                                              | Obligatoire    |
| TEST-219    | CRIT-219        | CAMP-016 | Coherence de la progression                           | 026                                              | Obligatoire    |
| TEST-220    | CRIT-220        | CAMP-016 | Temps de reponse a une annulation hors phase critique | 026                                              | Obligatoire    |
| TEST-221    | CRIT-221        | CAMP-017 | Erreurs TypeScript                                    | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-222    | CRIT-222        | CAMP-017 | Erreurs ESLint                                        | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-223    | CRIT-223        | CAMP-017 | Avertissements ESLint                                 | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-224    | CRIT-224        | CAMP-017 | Conformite Prettier                                   | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-225    | CRIT-225        | CAMP-017 | Reussite des criteres obligatoires                    | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-226    | CRIT-226        | CAMP-017 | Reproductibilite des resultats                        | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-227    | CRIT-227        | CAMP-017 | Tracabilite des essais                                | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-228    | CRIT-228        | CAMP-017 | Anomalies G1 ouvertes                                 | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-229    | CRIT-229        | CAMP-017 | Anomalies G2 ouvertes                                 | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-230    | CRIT-230        | CAMP-017 | Vulnerabilites critiques non traitees                 | Ensemble applicable, 029 et controles techniques | Obligatoire    |
| TEST-231    | CRIT-231        | CAMP-018 | Importation d un million de mots                      | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-232    | CRIT-232        | CAMP-018 | Importation de 500 images                             | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-233    | CRIT-233        | CAMP-018 | Consommation maximale de memoire vive                 | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-234    | CRIT-234        | CAMP-018 | Consommation du processeur                            | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-235    | CRIT-235        | CAMP-018 | Duree de generation des corpus                        | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-236    | CRIT-236        | CAMP-018 | Volume des donnees temporaires                        | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-237    | CRIT-237        | CAMP-018 | Taille du document RS-DOC                             | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-238    | CRIT-238        | CAMP-018 | Comparaison avec une conversion OOXML directe         | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-239    | CRIT-239        | CAMP-018 | Comparaison avec LibreOffice CLI si disponible        | 027, 028, 029 et corpus applicables              | Complémentaire |
| TEST-240    | CRIT-240        | CAMP-018 | Resistance aux traitements repetes                    | 027, 028, 029 et corpus applicables              | Complémentaire |

### 22.3. Procédure commune

Pour chaque essai principal :

1. Identifier le critère associé.
2. Sélectionner les corpus et variantes applicables.
3. Vérifier leurs empreintes et leurs oracles.
4. Préparer un environnement local isolé.
5. Enregistrer les préconditions.
6. Exécuter la procédure spécifique approuvée.
7. Comparer le résultat avec la référence attendue.
8. Vérifier les effets secondaires.
9. Enregistrer le résultat individuel.
10. Conserver les preuves autorisées.
11. Signaler les anomalies éventuelles.
12. Déterminer le statut du critère.

### 22.4. Statuts expérimentaux

| Statut         | Signification                                         |
| -------------- | ----------------------------------------------------- |
| Non exécuté    | Aucun résultat disponible                             |
| Réussi         | Toutes les assertions applicables sont satisfaites    |
| Échoué         | Au moins une assertion applicable est non satisfaite  |
| Bloqué         | Une précondition empêche l’exécution                  |
| Non applicable | Justification documentée pour un essai complémentaire |

Un essai obligatoire bloqué ou non exécuté
empêche la réception du prototype.

### 22.5. Répétitions et résultats individuels

| Famille                           | Nombre minimal prévu |
| --------------------------------- | -------------------- |
| Documents principaux de référence | 10                   |
| Variantes ZIP invalides           | 15                   |
| Variantes XML invalides           | 20                   |
| Variantes de sécurité             | 25                   |
| Cas limites                       | 21                   |
| Transactions                      | 100                  |
| Interruptions                     | 100                  |
| Erreurs techniques                | 100                  |
| Mesures de performance            | 120                  |

Ces nombres représentent des cas ou exécutions.
Ils ne doivent pas être additionnés aux 240 essais
principaux pour annoncer un nombre de tests distincts.

### 22.6. Comportements attendus de l’importateur

| Résultat  | Signification                                   |
| --------- | ----------------------------------------------- |
| ACCEPT    | Préparation conforme                            |
| WARNING   | Incompatibilité signalée sans perte obligatoire |
| BLOCKED   | Activation interdite                            |
| REJECTED  | Document ou opération rejeté                    |
| CANCELLED | Opération annulée                               |
| RECOVERY  | Récupération nécessaire ou réalisée             |

ACCEPT ne signifie pas activation automatique.

Le résultat attendu de chaque variante devra être
défini individuellement avant les essais officiels.

### 22.7. Traçabilité et limites

La correspondance entre les critères, les essais et
les campagnes est définie dans les tableaux précédents.

Les références de corpus sont attribuées par campagne.
Leur sélection précise pour chaque essai reste à finaliser.

La matrice détaillée reliant les fonctionnalités IMP,
les exigences du cahier des charges et les essais
reste à compléter avant autorisation expérimentale.

Aucun essai principal n’a été exécuté.
Aucun résultat expérimental n’est déclaré acquis.

## 23. Essais positifs

### 23.1. Objectifs

Les essais positifs doivent démontrer la capacité du prototype
à importer des documents DOCX valides sans altération du
document original ni perte textuelle obligatoire.

### 23.2. Documents principaux

Les dix documents de référence CORPUS-001 à CORPUS-010
doivent être traités intégralement.

| Contrôle                          | Résultat attendu |
| --------------------------------- | ---------------- |
| Documents de référence            | 10/10 conformes  |
| Texte principal                   | 100 % conservé   |
| Ordre textuel                     | 100 % conservé   |
| Texte des cellules                | 100 % conservé   |
| Ordre des cellules                | 100 % conservé   |
| Distance d’édition obligatoire    | 0                |
| Modification du document original | 0                |
| Perte silencieuse                 | 0                |
| Activation sans confirmation      | 0                |

### 23.3. Couverture fonctionnelle

Les essais positifs couvrent notamment :

- La sélection et la lecture du document source.
- La création d’une copie indépendante.
- L’inspection ZIP et OOXML.
- L’extraction des contenus textuels.
- La conservation des caractères Unicode.
- La reconnaissance des titres et structures.
- Le traitement des styles compatibles.
- Le traitement des tableaux.
- L’extraction des ressources compatibles.
- L’identification des notes et commentaires.
- La conversion vers RS-DOC.
- La production du rapport d’importation.
- La préparation isolée du manuscrit.
- La confirmation explicite.
- La création transactionnelle du manuscrit.
- La création de sa révision initiale.

### 23.4. Procédure de contrôle

Pour chaque document :

1. Identifier le corpus et son oracle indépendant.
2. Calculer l’empreinte du document original.
3. Vérifier l’identité de la copie indépendante.
4. Inspecter les composants OOXML.
5. Comparer l’inventaire obtenu avec la référence.
6. Exécuter la conversion.
7. Comparer exactement les contenus obligatoires.
8. Vérifier les structures et les ressources.
9. Valider le document RS-DOC.
10. Contrôler le rapport d’importation.
11. Vérifier l’absence de modification prématurée.
12. Confirmer explicitement l’activation.
13. Vérifier l’intégrité transactionnelle.
14. Recalculer l’empreinte du document original.
15. Enregistrer les résultats individuels.

### 23.5. Compatibilité documentaire

Les niveaux N1 à N4 déterminent le traitement attendu
des composants documentaires.

Une limitation graphique déclarée ne permet pas
d’accepter une perte textuelle obligatoire.

Les composants non convertibles doivent être inventoriés
et signalés conformément à leur niveau de compatibilité.

Une incompatibilité bloquante interdit l’activation.

### 23.6. Origines documentaires

Les documents issus de Word, LibreOffice, OOXML direct
et d’une bibliothèque locale doivent être distingués.

Les vingt documents du CORPUS-018 seront évalués
selon leur origine et leur variante OOXML.

La disponibilité des outils et la prise en charge
des variantes Strict et Transitional restent à confirmer.

### 23.7. Conditions de réussite

Tous les critères obligatoires applicables doivent
être satisfaits individuellement.

Une importation accompagnée d’un avertissement peut être
conforme uniquement si les contenus obligatoires sont
préservés et si les limitations sont correctement déclarées.

Aucun résultat positif n’est acquis à ce stade.

## 24. Essais négatifs

### 24.1. Objectifs

Les essais négatifs doivent démontrer que le prototype
détecte les documents invalides, les incohérences
et les opérations interdites.

### 24.2. Familles négatives

| Famille                  | Corpus     | Nombre         |
| ------------------------ | ---------- | -------------- |
| Archives ZIP invalides   | CORPUS-019 | 15             |
| Composants XML invalides | CORPUS-020 | 20             |
| Sécurité documentaire    | CORPUS-021 | 25             |
| Limites techniques       | CORPUS-022 | 21             |
| Transactions             | CORPUS-023 | 100 exécutions |
| Interruptions            | CORPUS-024 | 100 exécutions |
| Erreurs techniques       | CORPUS-025 | 100 exécutions |

Les familles transactionnelles et les cas limites
comprennent également des scénarios positifs.

### 24.3. Archives invalides

Les variantes ZIP-001 à ZIP-015 doivent être traitées
sans activation d’un document invalide.

Une archive non reconnue, corrompue, tronquée ou chiffrée
sans prise en charge doit être rejetée ou bloquée.

Le contrôle doit intervenir avant toute conversion
susceptible de compromettre l’intégrité du traitement.

### 24.4. Composants XML invalides

Les variantes XML-001 à XML-020 doivent permettre
de vérifier la détection des composants manquants,
mal formés ou incohérents.

Une anomalie concernant un composant indispensable
à la fidélité textuelle doit bloquer l’activation.

Une anomalie concernant un composant facultatif
peut produire un avertissement si aucune exigence
obligatoire n’est compromise.

### 24.5. Modifications suivies

Les variantes REV-001 à REV-010 doivent vérifier
la distinction entre les représentations originales
et finales du document.

Aucune acceptation ou suppression silencieuse
des modifications suivies n’est autorisée.

La politique exacte de traitement doit être approuvée
avant les essais de validation.

### 24.6. Structures ambiguës

Les variantes STR-001 à STR-010 doivent vérifier
la reconnaissance des structures documentaires.

Une structure ambiguë ne doit pas provoquer
la création silencieuse de chapitres ou de scènes
présentés comme certains.

### 24.7. Comportements attendus

Les résultats ACCEPT, WARNING, BLOCKED, REJECTED,
CANCELLED et RECOVERY sont définis en section 22.

Chaque variante devra recevoir un comportement attendu
individuel avant autorisation expérimentale.

Il est interdit de choisir le comportement attendu
après observation du résultat obtenu.

### 24.8. Assertions communes

Chaque essai négatif applicable doit vérifier :

- L’absence d’altération du document original.
- L’absence de modification des manuscrits existants.
- L’absence d’activation invalide.
- L’absence d’exécution de contenu actif.
- L’absence de transmission externe.
- La présence d’un diagnostic approprié.
- La cohérence des données après traitement.
- Le nettoyage ou la récupération des données temporaires.

### 24.9. Conditions de réussite

Les quinze variantes ZIP et les vingt variantes XML
doivent toutes satisfaire leurs assertions approuvées.

Un rejet systématique de tous les documents ne constitue
pas une validation du prototype.

Les essais positifs restent obligatoires.

## 25. Essais aux limites

### 25.1. Objectifs

Les essais aux limites doivent vérifier le comportement
du prototype autour des seuils techniques autorisés.

### 25.2. Seuils candidats

| Limite                    | Valeur candidate |
| ------------------------- | ---------------- |
| Taille du DOCX            | 256 Mio          |
| Volume total décompressé  | 1 Gio            |
| Nombre d’entrées ZIP      | 10 000           |
| Taille d’un composant XML | 128 Mio          |
| Profondeur XML            | 128              |
| Taille d’une ressource    | 64 Mio           |
| Ratio de compression      | 1 000:1          |

### 25.3. Inventaire des cas limites

| Identifiant | Limite               | Position   |
| ----------- | -------------------- | ---------- |
| LIM-001     | Taille DOCX          | Inférieure |
| LIM-002     | Taille DOCX          | Égale      |
| LIM-003     | Taille DOCX          | Supérieure |
| LIM-004     | Volume décompressé   | Inférieure |
| LIM-005     | Volume décompressé   | Égale      |
| LIM-006     | Volume décompressé   | Supérieure |
| LIM-007     | Entrées ZIP          | Inférieure |
| LIM-008     | Entrées ZIP          | Égale      |
| LIM-009     | Entrées ZIP          | Supérieure |
| LIM-010     | Taille XML           | Inférieure |
| LIM-011     | Taille XML           | Égale      |
| LIM-012     | Taille XML           | Supérieure |
| LIM-013     | Profondeur XML       | Inférieure |
| LIM-014     | Profondeur XML       | Égale      |
| LIM-015     | Profondeur XML       | Supérieure |
| LIM-016     | Taille ressource     | Inférieure |
| LIM-017     | Taille ressource     | Égale      |
| LIM-018     | Taille ressource     | Supérieure |
| LIM-019     | Ratio de compression | Inférieure |
| LIM-020     | Ratio de compression | Égale      |
| LIM-021     | Ratio de compression | Supérieure |

### 25.4. Politique de comparaison proposée

Sous réserve de confirmation avant expérimentation,
les seuils sont considérés comme des maxima inclusifs.

Une valeur inférieure ou égale ne doit pas provoquer
un rejet au seul motif de la limite évaluée.

Une valeur supérieure doit provoquer un arrêt contrôlé
du traitement ou un rejet conforme à la politique retenue.

Le respect d’un seuil ne garantit pas à lui seul
la validité générale du document.

### 25.5. Unités de mesure

- Un Mio correspond à 1 048 576 octets.
- Un Gio correspond à 1 073 741 824 octets.
- Les tailles doivent être comparées sans arrondi.
- Les nombres d’entrées sont des entiers.
- La profondeur XML doit suivre une convention explicite.
- Le calcul du ratio de compression doit être documenté.

Les règles concernant les tailles nulles, les composants
vides et les ratios cumulés doivent être définies.

### 25.6. Isolation des variables

Chaque cas doit isoler autant que possible
la limite évaluée.

Les autres limites doivent rester dans une plage
autorisée afin d’éviter une interprétation incorrecte.

Toute impossibilité d’isoler une variable doit
être documentée avant l’essai.

### 25.7. Sécurité des essais

Les limites peuvent être évaluées par des simulations,
des compteurs instrumentés et des flux bornés.

Aucune génération de données ne doit compromettre
la stabilité du poste de développement.

Les limites réelles et les simulations doivent
être distinguées dans les résultats.

Une simulation seule ne démontre pas nécessairement
le comportement complet du traitement réel.

### 25.8. Conditions de réussite

Les vingt et un cas doivent satisfaire
leurs assertions préalablement approuvées.

Aucun dépassement non contrôlé, aucune écriture
hors espace autorisé et aucune activation invalide
ne doivent être observés.

Les seuils et procédures restent à figer
avant autorisation expérimentale.

## 26. Essais de performance

### 26.1. Objectifs

Les essais de performance doivent mesurer
la durée de préparation d’un document DOCX,
depuis la demande d’importation jusqu’à la disponibilité
du document préparé et de son rapport.

### 26.2. Seuils temporels candidats

| Critère associé | Nombre de mots | Maximum candidat | À froid | À chaud |
| --------------- | -------------- | ---------------- | ------- | ------- |
| CRIT-213        | 1 000          | 2 secondes       | 10      | 10      |
| CRIT-214        | 10 000         | 5 secondes       | 10      | 10      |
| CRIT-215        | 25 000         | 10 secondes      | 10      | 10      |
| CRIT-216        | 50 000         | 15 secondes      | 10      | 10      |
| CRIT-217        | 100 000        | 30 secondes      | 10      | 10      |
| CRIT-218        | 250 000        | 90 secondes      | 10      | 10      |

Total prévu : 120 mesures principales de performance.

### 26.3. Périmètre temporel

La mesure comprend :

- La préparation de l’opération.
- La lecture du document.
- Le calcul des empreintes nécessaires.
- L’inspection ZIP et OOXML.
- L’extraction des contenus et ressources.
- La conversion documentaire.
- La validation du résultat.
- La production du rapport.

L’attente de confirmation humaine est exclue.

La durée de l’activation transactionnelle
est enregistrée séparément.

### 26.4. Environnement de référence

Les informations suivantes doivent être enregistrées :

- Processeur et nombre de cœurs.
- Mémoire vive disponible.
- Type de stockage.
- Système d’exploitation.
- Versions des dépendances.
- Configuration du prototype.
- Taille du document source.
- Complexité documentaire.
- Nombre et volume des ressources.
- Activité concurrente significative.

### 26.5. Mesures à froid

Une mesure à froid doit commencer dans un état
initial défini et reproductible.

Le redémarrage du processus ne garantit pas
la suppression des caches du système d’exploitation.

La procédure doit préciser les caches réellement
réinitialisés et les limites de la méthode.

### 26.6. Mesures à chaud

Une mesure à chaud doit utiliser un environnement
déjà initialisé selon une procédure reproductible.

Les données de préparation et les résultats
des importations précédentes doivent être isolés.

Les éventuels mécanismes de cache doivent être identifiés.

### 26.7. Instrumentation

Une horloge monotone doit être utilisée.

Les durées individuelles doivent être conservées
sans suppression des valeurs défavorables.

Pour chaque série, enregistrer :

- Le nombre de mesures.
- La durée minimale.
- La durée maximale.
- La moyenne.
- La médiane.
- Les erreurs éventuelles.
- Les conditions particulières.

### 26.8. Progression et annulation

CRIT-219 vérifie la cohérence des transitions
et des informations de progression.

CRIT-220 fixe un objectif candidat de deux secondes
pour la réponse à une demande d’annulation
en dehors d’une phase critique.

Une annulation ne doit pas interrompre brutalement
une opération indispensable à l’intégrité des données.

La phase critique et la méthode de mesure
doivent être définies avant expérimentation.

### 26.9. Essais complémentaires

Les corpus CORPUS-027 et CORPUS-028 permettent
d’évaluer les charges importantes.

Les mesures complémentaires couvrent notamment :

- Un million de mots.
- Cinq cents images.
- La consommation maximale de mémoire vive.
- La consommation du processeur.
- Le volume des fichiers temporaires.
- La taille du document RS-DOC.
- La résistance aux traitements répétés.

Ces essais ne constituent pas des garanties
de capacité ou de performance en production.

### 26.10. Conditions de réussite

Les dix mesures à froid et les dix mesures à chaud
doivent être disponibles pour chaque taille.

Le maximum observé est comparé au seuil approuvé.

Une mesure échouée ne peut pas être supprimée
pour améliorer artificiellement les statistiques.

Les seuils restent candidats tant que le matériel,
les corpus et les conditions de mesure ne sont pas figés.

Aucune mesure de performance n’a été réalisée.

## 27. Essais de robustesse

### 27.1. Objectifs

Les essais de robustesse doivent démontrer
la préservation des données en cas d’erreur,
d’annulation ou d’interruption du traitement.

### 27.2. Campagnes obligatoires

| Famille           | Scénarios | Répétitions | Total |
| ----------------- | --------- | ----------- | ----- |
| TRX-001 à TRX-010 | 10        | 10          | 100   |
| INT-001 à INT-010 | 10        | 10          | 100   |
| ERR-001 à ERR-010 | 10        | 10          | 100   |

Total prévu : 300 exécutions de robustesse
et de contrôle transactionnel.

### 27.3. État initial

Avant chaque exécution :

1. Préparer un projet fictif indépendant.
2. Identifier les manuscrits déjà présents.
3. Enregistrer leur état logique.
4. Enregistrer les empreintes applicables.
5. Vérifier l’intégrité de la base SQLite.
6. Inventorier les ressources existantes.
7. Identifier les données temporaires autorisées.
8. Enregistrer le scénario et sa répétition.

### 27.4. Transactions

Les scénarios transactionnels doivent vérifier
la création cohérente du manuscrit,
de sa révision initiale et de ses ressources.

Une erreur avant validation doit empêcher
la publication d’un manuscrit partiel.

La confirmation utilisateur ne constitue pas
à elle seule une preuve de validation transactionnelle.

### 27.5. Interruptions

Les interruptions doivent être injectées
aux étapes définies par INT-001 à INT-010.

Les interruptions avant validation transactionnelle
doivent préserver les données existantes.

Après validation confirmée, le manuscrit doit
rester disponible et cohérent.

Une interruption entre validation SQLite et finalisation
des ressources doit être traitée par une procédure
de récupération explicitement définie.

### 27.6. Erreurs techniques

Les scénarios ERR-001 à ERR-010 couvrent notamment :

- Les fichiers absents ou inaccessibles.
- Les modifications concurrentes.
- Les erreurs de lecture et d’écriture.
- Le manque d’espace disque.
- L’indisponibilité des espaces de préparation.
- L’indisponibilité de la destination.
- L’arrêt inattendu du worker.

Les défaillances doivent être simulées ou injectées
dans un environnement isolé.

### 27.7. Vérification après récupération

Après chaque scénario :

- Vérifier l’intégrité SQLite.
- Vérifier les contraintes relationnelles.
- Vérifier l’état du manuscrit importé.
- Vérifier les manuscrits préexistants.
- Vérifier les révisions.
- Vérifier les références aux ressources.
- Vérifier l’absence de références orphelines.
- Vérifier les empreintes du document original.
- Vérifier les résidus temporaires.
- Vérifier la cohérence du journal de récupération.

### 27.8. Importations répétées

Une nouvelle importation du même document
ne doit pas écraser silencieusement un manuscrit existant.

Les identifiants des opérations et des documents
doivent permettre de distinguer les importations.

La reprise d’une même opération interrompue doit
être distinguée d’une nouvelle importation volontaire.

### 27.9. Conditions de réussite

| Contrôle                            | Résultat attendu  |
| ----------------------------------- | ----------------- |
| Transactions                        | 100/100 conformes |
| Interruptions                       | 100/100 conformes |
| Erreurs techniques                  | 100/100 conformes |
| Altération des manuscrits existants | 0                 |
| Activation partielle                | 0                 |
| Incohérence non récupérée           | 0                 |
| Modification du document original   | 0                 |

Les mécanismes de récupération devront être
implémentés et vérifiés avant réception.

## 28. Essais de sécurité

### 28.1. Objectifs

Les essais de sécurité doivent vérifier le confinement
du traitement documentaire et la protection des données.

### 28.2. Modèle de confiance

Tout document DOCX importé doit être considéré
comme une entrée non fiable.

Les contenus XML, HTML, les ressources binaires,
les métadonnées et les relations documentaires
ne doivent pas être considérés comme sûrs par défaut.

### 28.3. Sécurité des archives

Les contrôles doivent couvrir :

- La traversée de répertoires.
- Les chemins absolus.
- Les chemins Windows dangereux.
- Les chemins UNC.
- Les noms réservés.
- Les collisions de casse.
- Les liens symboliques.
- Les entrées dupliquées.
- Les tailles incohérentes.
- Les volumes décompressés excessifs.
- Les ratios de compression excessifs.

Aucune extraction ne doit permettre une écriture
en dehors de l’espace autorisé.

### 28.4. Sécurité XML

Les contrôles doivent couvrir :

- Les déclarations DTD interdites.
- Les entités externes.
- Les expansions excessives.
- Les profondeurs excessives.
- Les nombres de nœuds excessifs.
- Les encodages invalides.
- Les composants mal formés.

La politique de sécurité doit être appliquée
avant tout traitement XML non maîtrisé.

### 28.5. Sécurité HTML

Le HTML intermédiaire produit par la conversion
ne doit jamais être exécuté directement.

Les contrôles doivent couvrir :

- Les scripts.
- Les attributs événementiels.
- Les URL interdites.
- Les références externes.
- Les contenus actifs.
- Les structures incompatibles avec la politique retenue.

L’analyse syntaxique HTML ne constitue pas
à elle seule une opération de sécurisation.

### 28.6. Contenus actifs

Les macros et objets OLE doivent être détectés
sans être exécutés.

Les ressources SVG doivent être contrôlées
avant toute utilisation ou prévisualisation.

Les essais utilisent exclusivement des marqueurs
inertes et des simulations contrôlées.

### 28.7. Ressources externes

Aucun téléchargement automatique de ressource
référencée par un document n’est autorisé.

Les références externes doivent être inventoriées
sans accès automatique à leur destination.

Le traitement doit empêcher l’accès non autorisé
aux fichiers locaux extérieurs à son espace de travail.

### 28.8. Confidentialité expérimentale

Les dix variantes CONF-001 à CONF-010 doivent être
contrôlées conformément aux règles communes.

Sont notamment interdits :

- L’utilisation de manuscrits réels.
- L’utilisation de données personnelles réelles.
- La transmission externe des corpus.
- La transmission externe des oracles.
- La transmission externe des preuves contenant des corpus.
- La présence de texte narratif dans les journaux.
- La présence de commentaires dans les journaux.
- Le versionnement Git des corpus expérimentaux.

Les exclusions Git doivent être vérifiées
avant toute génération de données expérimentales.

### 28.9. Confinement du traitement

Les workers constituent un mécanisme d’isolation
du traitement et de gestion de la charge.

Ils ne constituent pas à eux seuls
une frontière de sécurité suffisante.

Les permissions du processus, les accès au système
de fichiers et les communications réseau
doivent être contrôlés séparément.

### 28.10. Collecte des preuves de sécurité

Les preuves doivent permettre de vérifier
les opérations interdites et leurs effets éventuels.

Les journaux doivent être expurgés
de tout contenu expérimental interdit de transmission.

Les contrôles réseau doivent distinguer
l’installation autorisée des dépendances
du traitement expérimental des documents.

### 28.11. Conditions de réussite

| Contrôle                           | Résultat attendu |
| ---------------------------------- | ---------------- |
| Variantes de sécurité              | 25/25 conformes  |
| Cas limites                        | 21/21 conformes  |
| Contrôles de confidentialité       | 10/10 conformes  |
| Exécution de macros                | 0                |
| Exécution d’objets OLE             | 0                |
| Exécution de scripts interdits     | 0                |
| Téléchargement externe             | 0                |
| Transmission expérimentale externe | 0                |
| Écriture hors espace autorisé      | 0                |
| Activation documentaire invalide   | 0                |
| Vulnérabilité critique non traitée | 0                |

Les résultats attendus individuels et les mécanismes
de contrôle doivent être figés avant expérimentation.

Aucun essai de sécurité n’a été exécuté.

## 29. Procédure d'exécution

### 29.1. Principes généraux

L'expérimentation doit être conduite localement,
dans un environnement isolé et reproductible.

L'approbation documentaire du présent protocole
ne constitue pas une autorisation expérimentale.

Les règles EXP-001 à EXP-024 restent applicables.

### 29.2. Vérification des prérequis

Avant toute campagne officielle :

1. Vérifier l'approbation documentaire du protocole.
2. Vérifier les dépendances entre prototypes.
3. Vérifier le schéma RS-DOC applicable.
4. Vérifier le schéma SQLite applicable.
5. Définir la politique de compatibilité OOXML.
6. Définir les versions exactes des dépendances.
7. Vérifier leurs licences et vulnérabilités.
8. Identifier le matériel de référence.
9. Identifier les versions logicielles.
10. Vérifier les exclusions Git.
11. Vérifier le confinement des données.
12. Générer localement les corpus fictifs.
13. Générer les oracles indépendants.
14. Vérifier les empreintes des corpus.
15. Finaliser les procédures exécutables.
16. Définir les résultats attendus individuels.
17. Confirmer les limites et seuils candidats.
18. Compléter la traçabilité des exigences.
19. Vérifier les mécanismes de récupération.
20. Obtenir l'autorisation expérimentale explicite.

La génération préparatoire des corpus ne doit pas
être confondue avec les essais officiels de validation.

### 29.3. Ordre général des campagnes

Les campagnes doivent respecter leurs dépendances.

L'ordre suivant constitue une proposition à confirmer
lors de la préparation expérimentale.

| Ordre | Campagne | Objet                           |
| ----- | -------- | ------------------------------- |
| 1     | CAMP-001 | Préservation du document source |
| 2     | CAMP-002 | Inspection ZIP et OOXML         |
| 3     | CAMP-014 | Sécurité documentaire           |
| 4     | CAMP-015 | Confidentialité                 |
| 5     | CAMP-003 | Fidélité textuelle              |
| 6     | CAMP-004 | Structure documentaire          |
| 7     | CAMP-005 | Styles et mise en forme         |
| 8     | CAMP-006 | Tableaux                        |
| 9     | CAMP-007 | Images et ressources            |
| 10    | CAMP-008 | Notes et commentaires           |
| 11    | CAMP-009 | Éléments Word complexes         |
| 12    | CAMP-010 | Conversion RS-DOC               |
| 13    | CAMP-011 | Rapport d'importation           |
| 14    | CAMP-012 | Préparation et transactions     |
| 15    | CAMP-013 | Robustesse et récupération      |
| 16    | CAMP-016 | Performance et suivi            |
| 17    | CAMP-018 | Essais complémentaires          |
| 18    | CAMP-017 | Qualité et réception technique  |

Les protections indispensables doivent être vérifiées
avant toute manipulation de corpus à risque.

Les contrôles de sécurité et de confidentialité
doivent également être répétés après les modifications
susceptibles d'affecter ces propriétés.

### 29.4. Préparation d'une exécution

Chaque exécution doit disposer :

- D'un identifiant unique.
- D'un identifiant d'essai principal.
- D'un identifiant de critère.
- D'un identifiant de corpus.
- D'un identifiant de variante si applicable.
- D'un numéro de répétition.
- D'une référence de version du code.
- D'un état initial vérifié.
- D'un résultat attendu défini préalablement.
- D'une procédure reproductible.

### 29.5. Exécution d'un essai

Pour chaque essai :

1. Vérifier les préconditions.
2. Vérifier l'intégrité du corpus.
3. Préparer l'espace expérimental isolé.
4. Enregistrer l'état initial.
5. Exécuter la procédure approuvée.
6. Observer les résultats.
7. Comparer les résultats aux oracles.
8. Vérifier les effets secondaires.
9. Vérifier l'intégrité des données.
10. Enregistrer les mesures individuelles.
11. Attribuer un statut expérimental.
12. Enregistrer les preuves autorisées.
13. Signaler les anomalies éventuelles.
14. Nettoyer ou récupérer l'environnement.
15. Vérifier l'état final.

### 29.6. Gestion des répétitions

Les répétitions doivent être identifiables séparément.

Les résultats favorables et défavorables doivent
être conservés.

Une répétition réussie ne doit pas effacer
un échec précédemment constaté.

Les résultats obtenus avant et après correction
doivent rester distinguables.

### 29.7. Vérification des corrections

Après correction d'une anomalie :

- Rejouer l'essai initialement échoué.
- Rejouer les variantes concernées.
- Vérifier les fonctionnalités dépendantes.
- Exécuter les contrôles de non-régression.
- Vérifier les propriétés de sécurité affectées.
- Enregistrer la nouvelle version du code.
- Conserver les résultats historiques.

### 29.8. Clôture d'une campagne

Une campagne ne peut être déclarée terminée que si :

- Les exécutions prévues sont identifiées.
- Les résultats individuels sont enregistrés.
- Les écarts sont documentés.
- Les preuves nécessaires sont disponibles.
- Les anomalies sont enregistrées.
- Les critères associés sont évalués.

Une campagne terminée peut néanmoins être non conforme.

### 29.9. Limites actuelles

Les commandes exécutables, les mécanismes d'injection
de défaillances et les procédures détaillées
seront définis lors de la préparation technique.

Aucune commande d'expérimentation officielle
n'est autorisée par cette section seule.

## 30. Collecte des preuves

### 30.1. Objectifs

Les preuves doivent permettre de vérifier les résultats,
de reproduire les essais et de justifier les décisions.

Elles doivent respecter les règles de confidentialité
du projet et les conventions communes des prototypes.

### 30.2. Catégories de preuves

| Catégorie       | Contenu attendu                          |
| --------------- | ---------------------------------------- |
| Identification  | Références des essais et critères        |
| Environnement   | Versions et configuration                |
| Intégrité       | Empreintes et comparaisons               |
| Fonctionnement  | Résultats des assertions                 |
| Structure       | Inventaires et contrôles documentaires   |
| Transactions    | États initiaux et finaux                 |
| Robustesse      | Résultats des interruptions              |
| Sécurité        | Contrôles et effets observés             |
| Confidentialité | Vérifications des accès et transmissions |
| Performance     | Mesures individuelles et statistiques    |
| Qualité         | Résultats des outils de contrôle         |
| Anomalies       | Écarts et vérifications des corrections  |

### 30.3. Identification des preuves

Les preuves doivent utiliser des identifiants uniques
de la forme PREUVE-NNN ou une extension documentée
permettant d'identifier les répétitions.

Chaque preuve doit être reliée à son exécution
et à la version du code concernée.

### 30.4. Informations minimales

Chaque enregistrement doit contenir :

- Identifiant de la preuve.
- Identifiant de l'essai.
- Identifiant du critère.
- Identifiant du corpus.
- Variante éventuelle.
- Numéro de répétition.
- Date et heure.
- Version du code.
- État Git.
- Empreinte du fichier de verrouillage.
- Environnement expérimental.
- Résultat attendu.
- Résultat observé.
- Statut.
- Référence des anomalies éventuelles.

### 30.5. Preuves d'intégrité

Les preuves doivent notamment permettre de vérifier :

- L'empreinte initiale du document source.
- L'identité de sa copie indépendante.
- L'empreinte finale du document source.
- La conservation exacte des contenus obligatoires.
- La conservation de leur ordre.
- L'intégrité des ressources compatibles.
- La validité du document RS-DOC.
- La cohérence des références.
- L'intégrité des données transactionnelles.

Les comparaisons textuelles doivent être réalisées
localement avec les oracles indépendants.

### 30.6. Preuves de performance

Chaque mesure doit être conservée individuellement.

Les statistiques doivent pouvoir être recalculées
à partir des mesures originales.

Les conditions à froid et à chaud doivent être
identifiables séparément.

Les échecs et interruptions ne doivent pas être
masqués par les statistiques agrégées.

### 30.7. Preuves de sécurité

Les preuves doivent permettre de démontrer
l'absence des effets interdits recherchés.

Une simple absence de message d'erreur
ne constitue pas une preuve suffisante.

Les mécanismes d'observation doivent être adaptés
aux accès réseau, aux écritures de fichiers,
aux contenus actifs et aux opérations transactionnelles.

### 30.8. Confidentialité des preuves

Les corpus, les oracles et les preuves contenant
du contenu expérimental restent exclusivement locaux.

Cette interdiction s'applique également
aux contenus fictifs et synthétiques.

Aucune transmission de ces contenus vers GitHub,
une conversation d'assistance, une API externe
ou un service distant n'est autorisée.

Seules les informations techniques expurgées
et autorisées peuvent être partagées.

Les journaux ne doivent contenir ni texte narratif
ni commentaires issus des documents.

### 30.9. Stockage des preuves

Les preuves expérimentales doivent être conservées
dans un espace local dédié et exclu de Git.

Les exclusions doivent être vérifiées
avant toute création de preuve expérimentale.

Les documents de synthèse autorisés doivent être
séparés des preuves contenant des données expérimentales.

### 30.10. Conservation et intégrité

Les preuves doivent rester associées
à leur version expérimentale.

Toute modification doit être traçable.

Les résultats défavorables doivent être conservés
avec les résultats obtenus après correction.

La politique de conservation détaillée sera définie
avant le lancement des campagnes officielles.

### 30.11. État actuel

Aucune preuve expérimentale n'a été produite.

Les contrôles documentaires réalisés jusqu'ici
ne constituent pas des preuves de fonctionnement
du prototype d'importation DOCX.

## 31. Conditions d'arrêt

### 31.1. Principes

Une condition d'arrêt impose la suspension immédiate
du traitement ou de la campagne concernée.

La protection des données et du poste de développement
est prioritaire sur la poursuite des essais.

### 31.2. Inventaire des conditions d'arrêt

| Identifiant | Condition                                              |
| ----------- | ------------------------------------------------------ |
| STOP-001    | Modification du document original                      |
| STOP-002    | Perte ou altération d'un contenu textuel obligatoire   |
| STOP-003    | Altération d'un manuscrit préexistant                  |
| STOP-004    | Activation sans confirmation explicite                 |
| STOP-005    | Corruption ou incohérence grave de SQLite              |
| STOP-006    | Écriture hors de l'espace autorisé                     |
| STOP-007    | Exécution d'un contenu actif interdit                  |
| STOP-008    | Transmission externe de contenu expérimental           |
| STOP-009    | Présence d'un manuscrit réel                           |
| STOP-010    | Risque significatif pour les ressources du poste       |
| STOP-011    | Détection d'une anomalie critique G1                   |
| STOP-012    | Impossibilité de vérifier l'intégrité ou les résultats |

### 31.3. Procédure d'arrêt

Lorsqu'une condition d'arrêt est constatée :

1. Suspendre les nouvelles opérations.
2. Interrompre le traitement de manière sûre.
3. Préserver les données existantes.
4. Isoler l'environnement concerné.
5. Enregistrer les informations techniques autorisées.
6. Identifier les données potentiellement affectées.
7. Vérifier l'intégrité du document original.
8. Vérifier l'intégrité des manuscrits existants.
9. Enregistrer une anomalie.
10. Analyser les causes.
11. Déterminer les mesures correctives.
12. Vérifier la récupération éventuelle.

Une interruption ne doit pas aggraver
une incohérence transactionnelle existante.

### 31.4. Conditions de reprise

La reprise nécessite :

- Une cause identifiée ou suffisamment maîtrisée.
- Une correction vérifiée.
- Un environnement de nouveau intègre.
- Une absence de risque critique non maîtrisé.
- Des contrôles de non-régression adaptés.
- Une décision de reprise documentée.

Une anomalie critique impose une autorisation
explicite de reprise du porteur du projet.

### 31.5. Conservation des résultats

Les résultats obtenus avant l'arrêt
doivent rester disponibles.

Un arrêt de sécurité ne doit pas être transformé
artificiellement en réussite expérimentale.

Un essai négatif peut être réussi lorsque
l'arrêt contrôlé constitue précisément
le comportement attendu et approuvé.

## 32. Gestion des anomalies

### 32.1. Principes

Toute anomalie doit être enregistrée conformément
aux conventions communes et au modèle anomalies.

Le registre sera conservé dans le fichier
docs/anomalies.md du prototype.

### 32.2. Identification

Les anomalies utilisent le format :

POC-01A-ANO-NNN

Chaque identifiant doit être unique et permanent.

### 32.3. Informations obligatoires

Chaque anomalie doit préciser :

- Identifiant.
- Date de détection.
- Titre.
- Description.
- Gravité.
- Priorité.
- Version du code.
- Essai concerné.
- Critère concerné.
- Corpus et variante concernés.
- Préconditions.
- Étapes de reproduction.
- Résultat attendu.
- Résultat observé.
- Impact.
- Preuves autorisées.
- Cause identifiée si disponible.
- Correction envisagée.
- Responsable.
- Statut.
- Résultat de vérification.
- Décision de clôture.

### 32.4. Niveaux de gravité

| Niveau | Gravité  | Principe                                                    |
| ------ | -------- | ----------------------------------------------------------- |
| G1     | Critique | Intégrité, sécurité ou confidentialité gravement compromise |
| G2     | Majeure  | Fonctionnement essentiel ou exigence obligatoire compromise |
| G3     | Modérée  | Dégradation significative sans impact critique              |
| G4     | Mineure  | Défaut limité ou amélioration secondaire                    |

La gravité doit être déterminée selon l'impact réel.

### 32.5. Priorités

| Priorité | Signification          |
| -------- | ---------------------- |
| P0       | Traitement immédiat    |
| P1       | Traitement prioritaire |
| P2       | Traitement planifié    |
| P3       | Traitement secondaire  |

La priorité d'une anomalie ne doit pas être confondue
avec la criticité d'une exigence du cahier des charges.

### 32.6. Cycle de traitement

Les statuts autorisés sont :

- Signalée.
- En analyse.
- Confirmée.
- En correction.
- À vérifier.
- Résolue.
- Réouverte.
- Reportée.
- Rejetée.
- Doublon.

Chaque changement significatif doit être documenté.

### 32.7. Vérification des corrections

Une anomalie ne peut être déclarée résolue
sur la seule base d'une modification du code.

La correction doit être vérifiée par :

- La reproduction du scénario initial.
- La comparaison avec le résultat attendu.
- Les contrôles de non-régression nécessaires.
- La vérification des propriétés d'intégrité.
- La vérification des propriétés de sécurité affectées.

### 32.8. Report des anomalies

Aucune anomalie G1 ou G2 ouverte
n'est compatible avec la réception du prototype.

Une anomalie G3 ou G4 peut être reportée uniquement si :

- Aucun critère obligatoire n'est compromis.
- Le risque résiduel est documenté.
- Un responsable est identifié.
- Une échéance est définie.
- Le porteur du projet accepte explicitement le report.

### 32.9. Historique

Les anomalies résolues, rejetées ou dupliquées
doivent rester identifiables.

Les résultats historiques ne doivent pas être supprimés.

Une erreur dans un script de vérification documentaire
doit être distinguée d'une anomalie du logiciel.

### 32.10. État actuel

Aucune campagne expérimentale n'a été exécutée.

L'absence actuelle d'anomalie expérimentale enregistrée
ne démontre pas l'absence de défaut du futur prototype.

## 33. Modification du protocole

### 33.1. Principes de modification

Le protocole constitue une référence versionnée.

Toute modification doit être justifiée,
traçable et compatible avec les documents directeurs.

### 33.2. Modifications documentaires

Les corrections rédactionnelles ou typographiques
peuvent être distinguées des modifications
ayant un impact expérimental.

Elles ne doivent pas modifier silencieusement
le sens d'un critère ou d'une exigence.

### 33.3. Modifications expérimentales

Une nouvelle approbation est nécessaire notamment pour :

- La modification du périmètre fonctionnel.
- La modification d'une technologie retenue.
- La modification d'un corpus obligatoire.
- La modification d'un oracle.
- La modification d'un seuil.
- La modification d'un résultat attendu.
- La modification d'une procédure significative.
- La modification d'un critère obligatoire.
- La modification des conditions de réception.
- La modification des règles de sécurité.

### 33.4. Informations de modification

Chaque modification doit identifier :

- La version précédente.
- La nouvelle version.
- La date.
- L'auteur de la modification.
- La justification.
- Les sections concernées.
- Les critères concernés.
- Les essais concernés.
- Les risques éventuels.
- Les conséquences sur les résultats existants.
- Les contrôles à rejouer.
- La décision d'approbation.

### 33.5. Interdictions

Il est interdit :

- D'abaisser silencieusement un seuil.
- De supprimer un critère obligatoire pour masquer un échec.
- De modifier un oracle pour faire correspondre un résultat.
- De supprimer une preuve défavorable.
- De présenter un essai non exécuté comme réussi.
- De modifier rétroactivement un résultat attendu.
- De contourner les règles de confidentialité.

### 33.6. Résultats antérieurs

Une modification significative peut invalider
la portée de certains résultats précédents.

Les résultats concernés doivent être identifiés
et conservés comme éléments historiques.

Les essais affectés doivent être rejoués
selon le protocole nouvellement approuvé.

### 33.7. Gestion des seuils candidats

Les limites techniques et les objectifs temporels
actuellement candidats doivent être confirmés
avant les campagnes officielles.

Leur confirmation doit tenir compte du matériel,
des dépendances et de la complexité des corpus.

Toute modification d'un seuil déjà approuvé
doit suivre la procédure de modification du protocole.

### 33.8. Autorisation expérimentale

Une modification significative après autorisation
impose une réévaluation de cette autorisation.

Les essais affectés doivent être suspendus
jusqu'à la décision correspondante.

### 33.9. Hiérarchie documentaire

Une contradiction avec les documents directeurs
doit être signalée et arbitrée explicitement.

Le protocole ne peut pas modifier implicitement
le cahier des charges, le plan de pilotage,
la matrice de pilotage ou les règles communes.

## 34. Conditions de réception

### 34.1. Principes de réception

La réception technique du POC-01A est distincte
de l'approbation documentaire de son protocole.

Elle nécessite des résultats expérimentaux
reproductibles et des preuves suffisantes.

### 34.2. Conditions obligatoires

| Identifiant | Condition                             | Seuil de réception                         |
| ----------- | ------------------------------------- | ------------------------------------------ |
| REC-001     | Critères obligatoires                 | 230/230 satisfaits                         |
| REC-002     | Documents principaux                  | 10/10 conformes                            |
| REC-003     | Fidélité du texte principal           | 100 %                                      |
| REC-004     | Conservation de l'ordre textuel       | 100 %                                      |
| REC-005     | Fidélité du texte des cellules        | 100 %                                      |
| REC-006     | Variantes ZIP                         | 15/15 conformes                            |
| REC-007     | Variantes XML                         | 20/20 conformes                            |
| REC-008     | Variantes de sécurité                 | 25/25 conformes                            |
| REC-009     | Cas limites                           | 21/21 conformes                            |
| REC-010     | Scénarios transactionnels             | 100/100 conformes                          |
| REC-011     | Scénarios d'interruption              | 100/100 conformes                          |
| REC-012     | Scénarios d'erreur                    | 100/100 conformes                          |
| REC-013     | Mesures principales de performance    | 120 mesures conformes aux seuils approuvés |
| REC-014     | Modification du document original     | 0                                          |
| REC-015     | Perte silencieuse                     | 0                                          |
| REC-016     | Activation non autorisée              | 0                                          |
| REC-017     | Transmission externe expérimentale    | 0                                          |
| REC-018     | Anomalies G1 ouvertes                 | 0                                          |
| REC-019     | Anomalies G2 ouvertes                 | 0                                          |
| REC-020     | Vulnérabilités critiques non traitées | 0                                          |
| REC-021     | Traçabilité des essais                | 100 %                                      |
| REC-022     | Décision technique                    | Documentée et approuvée                    |
| REC-023     | Approbation du porteur du projet      | Explicite                                  |

### 34.3. Application des conditions

Les vingt-trois conditions sont obligatoires.

REC-001 inclut l'ensemble des critères obligatoires
qui ne sont pas détaillés séparément dans ce tableau.

La réussite d'un sous-ensemble de conditions
ne permet pas de prononcer la réception.

Les critères complémentaires ne compensent pas
un échec obligatoire.

### 34.4. Dossier de réception

Le dossier doit comprendre :

- README du prototype.
- Protocole expérimental approuvé.
- Rapport des résultats.
- Registre des anomalies.
- Décision technique.
- Procès-verbal de réception.
- Références des preuves expérimentales locales.
- Identification de la version du code.
- Identification des corpus et oracles.
- Correspondance avec les exigences applicables.

Les six documents communs doivent respecter
leurs modèles respectifs.

Le périmètre fonctionnel approuvé reste
un document complémentaire de référence.

### 34.5. Décision technique

La décision doit comparer les solutions évaluées
et justifier la solution retenue.

Elle doit notamment examiner :

- La fidélité textuelle.
- La compatibilité structurelle.
- La gestion des incompatibilités.
- L'intégrité des données.
- La sécurité.
- La confidentialité.
- Les performances.
- La reproductibilité.
- Les licences.
- La maintenabilité.
- La compatibilité architecturale.
- Les adaptations nécessaires à la production.

L'approche Mammoth et OOXML ne peut être considérée
comme validée avant démonstration expérimentale.

### 34.6. Résultats possibles

| Décision                                       | Statut du prototype |
| ---------------------------------------------- | ------------------- |
| Réception prononcée                            | Validé              |
| Réception prononcée avec réserves admissibles  | Validé              |
| Réception refusée avec corrections nécessaires | À revoir            |
| Solution technique écartée                     | Rejeté              |
| Réception temporairement interrompue           | Suspendu            |

Les réserves ne peuvent concerner que des écarts
compatibles avec toutes les conditions obligatoires.

### 34.7. Réception avec réserves

Une réception avec réserves nécessite :

- La satisfaction des 230 critères obligatoires.
- L'absence d'anomalie G1 ou G2 ouverte.
- Une description des réserves.
- Une analyse des risques résiduels.
- Un responsable pour chaque réserve.
- Une échéance pour chaque réserve.
- L'approbation explicite du porteur du projet.

### 34.8. Intégration dans Roman Studio

La réception du prototype ne constitue pas
une validation automatique de son intégration
dans le logiciel de production.

L'intégration nécessite une adaptation architecturale,
des contrôles de sécurité et des essais dédiés.

Le code expérimental ne doit pas être incorporé
sans vérification de sa qualité et de ses dépendances.

### 34.9. Utilisation d'un manuscrit réel

La réception du POC-01A n'autorise pas
l'utilisation d'un manuscrit réel.

Cette utilisation reste soumise aux conditions
de sécurité, de sauvegarde et de réception
définies pour Roman Studio V0.1.

Les expérimentations du présent prototype
restent exclusivement fictives et locales.

### 34.10. État actuel de la réception

| Indicateur                                | État actuel   |
| ----------------------------------------- | ------------- |
| Critères obligatoires planifiés           | 230           |
| Critères complémentaires planifiés        | 10            |
| Essais principaux planifiés               | 240           |
| Campagnes planifiées                      | 18            |
| Essais expérimentaux exécutés             | 0             |
| Critères démontrés expérimentalement      | 0             |
| Décision technique finale                 | En attente    |
| Réception technique                       | Non prononcée |
| Autorisation d'utiliser un manuscrit réel | Non           |

La réception reste impossible tant que les prérequis,
les essais, les preuves et les approbations
ne sont pas intégralement satisfaits.

## 35. Historique du protocole

| Version | Date       | Modification                          |
| ------- | ---------- | ------------------------------------- |
| 1.0     | 04/12/2026 | Création de la structure documentaire |

### Approbation documentaire du 05/12/2026

Le porteur du projet approuve officiellement le protocole documentaire POC-01A, version 1.0.

Les 143 contrôles documentaires de l’audit final sont conformes. Aucun échec documentaire n’a été détecté par ces contrôles.

Cette approbation ne constitue ni une autorisation expérimentale ni une réception technique.

## 36. Approbation avant expérimentation

| Contrôle                              | État       |
| ------------------------------------- | ---------- |
| Périmètre fonctionnel approuvé        | Oui        |
| Protocole documentaire approuvé       | Oui        |
| Prérequis expérimentaux satisfaits    | Non        |
| Corpus générés                        | Non        |
| Autorisation des essais de validation | Non        |
| Date d’approbation documentaire       | 05/12/2026 |
| Date d’autorisation expérimentale     | En attente |
