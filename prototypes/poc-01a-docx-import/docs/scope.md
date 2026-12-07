# POC-01A — Périmètre fonctionnel

## Identification

| Propriété                  | Valeur                 |
| -------------------------- | ---------------------- |
| Projet                     | Roman Studio           |
| Prototype                  | POC-01A                |
| Objet                      | Importation DOCX       |
| Version                    | 1.0                    |
| Statut                     | Reconstruit — approuvé |
| Fonctionnalités            | 182                    |
| Obligatoires               | 179                    |
| Complémentaires            | 3                      |
| Autorisation expérimentale | Non                    |

## Provenance et limites

Cet inventaire est reconstruit à partir des décisions et synthèses
conservées dans les échanges de préparation du POC-01A.

Il ne constitue pas une reproduction certifiée mot pour mot
de l’inventaire initial.

Les fonctionnalités obligatoires peuvent imposer une identification,
une conversion, un signalement ou un blocage selon leur niveau
de compatibilité. Elles ne garantissent pas une fidélité graphique totale.

Aucun essai expérimental n’est autorisé par ce document.

## Inventaire fonctionnel

### Domaine 1 — Sélection et préservation du document source

| Identifiant | Fonctionnalité                                              | Priorité    |
| ----------- | ----------------------------------------------------------- | ----------- |
| IMP-001     | Sélection du document source                                | Obligatoire |
| IMP-002     | Vérification de son existence                               | Obligatoire |
| IMP-003     | Vérification des permissions de lecture                     | Obligatoire |
| IMP-004     | Identification du format réel                               | Obligatoire |
| IMP-005     | Contrôle de l’extension du fichier                          | Obligatoire |
| IMP-006     | Ouverture du document en lecture seule                      | Obligatoire |
| IMP-007     | Calcul de son empreinte SHA-256 initiale                    | Obligatoire |
| IMP-008     | Création d’une copie indépendante du document original      | Obligatoire |
| IMP-009     | Vérification de l’empreinte du document après importation   | Obligatoire |
| IMP-010     | Détection des modifications concurrentes du document source | Obligatoire |

### Domaine 2 — Inspection ZIP et OOXML

| Identifiant | Fonctionnalité                                 | Priorité    |
| ----------- | ---------------------------------------------- | ----------- |
| IMP-011     | Lecture de l’archive ZIP                       | Obligatoire |
| IMP-012     | Analyse des types de contenus OOXML            | Obligatoire |
| IMP-013     | Analyse des relations OOXML                    | Obligatoire |
| IMP-014     | Identification du document principal           | Obligatoire |
| IMP-015     | Identification des définitions de styles       | Obligatoire |
| IMP-016     | Identification des propriétés documentaires    | Obligatoire |
| IMP-017     | Identification des définitions de numérotation | Obligatoire |
| IMP-018     | Identification des paramètres documentaires    | Obligatoire |
| IMP-019     | Inventaire des composants XML                  | Obligatoire |
| IMP-020     | Détection des composants manquants             | Obligatoire |
| IMP-021     | Détection des relations invalides              | Obligatoire |
| IMP-022     | Inventaire des composants non pris en charge   | Obligatoire |

### Domaine 3 — Extraction et fidélité textuelle

| Identifiant | Fonctionnalité                                 | Priorité    |
| ----------- | ---------------------------------------------- | ----------- |
| IMP-023     | Extraction exhaustive du texte principal       | Obligatoire |
| IMP-024     | Conservation de l’ordre des paragraphes        | Obligatoire |
| IMP-025     | Conservation de l’ordre des fragments textuels | Obligatoire |
| IMP-026     | Conservation des caractères accentués          | Obligatoire |
| IMP-027     | Conservation des caractères Unicode            | Obligatoire |
| IMP-028     | Conservation des espaces significatives        | Obligatoire |
| IMP-029     | Conservation des espaces insécables            | Obligatoire |
| IMP-030     | Conservation des tabulations                   | Obligatoire |
| IMP-031     | Conservation des sauts de ligne                | Obligatoire |
| IMP-032     | Conservation des paragraphes vides             | Obligatoire |
| IMP-033     | Conservation de la ponctuation                 | Obligatoire |
| IMP-034     | Conservation des caractères spéciaux           | Obligatoire |
| IMP-035     | Conservation de la structure des dialogues     | Obligatoire |
| IMP-036     | Absence de correction automatique du texte     | Obligatoire |
| IMP-037     | Absence de duplication du contenu              | Obligatoire |
| IMP-038     | Comparaison avec un oracle textuel indépendant | Obligatoire |

### Domaine 4 — Structure du manuscrit

| Identifiant | Fonctionnalité                           | Priorité    |
| ----------- | ---------------------------------------- | ----------- |
| IMP-039     | Identification des titres                | Obligatoire |
| IMP-040     | Identification des niveaux de titres     | Obligatoire |
| IMP-041     | Identification des chapitres potentiels  | Obligatoire |
| IMP-042     | Identification des séparateurs de scènes | Obligatoire |
| IMP-043     | Conservation de l’ordre des chapitres    | Obligatoire |
| IMP-044     | Conservation de l’ordre des scènes       | Obligatoire |
| IMP-045     | Identification des listes à puces        | Obligatoire |
| IMP-046     | Identification des listes numérotées     | Obligatoire |
| IMP-047     | Identification des listes imbriquées     | Obligatoire |
| IMP-048     | Identification des sauts de page         | Obligatoire |
| IMP-049     | Identification des sauts de section      | Obligatoire |
| IMP-050     | Signalement des structures ambiguës      | Obligatoire |

### Domaine 5 — Styles et mise en forme

| Identifiant | Fonctionnalité                                | Priorité    |
| ----------- | --------------------------------------------- | ----------- |
| IMP-051     | Conservation du gras                          | Obligatoire |
| IMP-052     | Conservation de l’italique                    | Obligatoire |
| IMP-053     | Conservation du soulignement                  | Obligatoire |
| IMP-054     | Conservation du texte barré                   | Obligatoire |
| IMP-055     | Identification des exposants                  | Obligatoire |
| IMP-056     | Identification des indices                    | Obligatoire |
| IMP-057     | Identification des familles de polices        | Obligatoire |
| IMP-058     | Identification des tailles de caractères      | Obligatoire |
| IMP-059     | Identification des couleurs de texte          | Obligatoire |
| IMP-060     | Identification du surlignage                  | Obligatoire |
| IMP-061     | Identification des alignements                | Obligatoire |
| IMP-062     | Identification des retraits                   | Obligatoire |
| IMP-063     | Identification des espacements                | Obligatoire |
| IMP-064     | Identification des interlignes                | Obligatoire |
| IMP-065     | Identification des styles nommés              | Obligatoire |
| IMP-066     | Identification des styles hérités             | Obligatoire |
| IMP-067     | Conversion des styles compatibles avec RS-DOC | Obligatoire |
| IMP-068     | Signalement des styles non pris en charge     | Obligatoire |

### Domaine 6 — Tableaux

| Identifiant | Fonctionnalité                                         | Priorité    |
| ----------- | ------------------------------------------------------ | ----------- |
| IMP-069     | Inventaire des tableaux                                | Obligatoire |
| IMP-070     | Extraction du texte des cellules                       | Obligatoire |
| IMP-071     | Conservation de l’ordre des cellules                   | Obligatoire |
| IMP-072     | Identification des lignes et colonnes                  | Obligatoire |
| IMP-073     | Identification des cellules fusionnées                 | Obligatoire |
| IMP-074     | Identification des tableaux imbriqués                  | Obligatoire |
| IMP-075     | Identification des styles de tableaux                  | Obligatoire |
| IMP-076     | Signalement des limitations de conversion des tableaux | Obligatoire |

### Domaine 7 — Images et ressources

| Identifiant | Fonctionnalité                               | Priorité    |
| ----------- | -------------------------------------------- | ----------- |
| IMP-077     | Inventaire des images                        | Obligatoire |
| IMP-078     | Extraction des images compatibles            | Obligatoire |
| IMP-079     | Identification des formats des images        | Obligatoire |
| IMP-080     | Préservation des données binaires originales | Obligatoire |
| IMP-081     | Vérification des empreintes des images       | Obligatoire |
| IMP-082     | Identification des dimensions des images     | Obligatoire |
| IMP-083     | Identification de leur position documentaire | Obligatoire |
| IMP-084     | Extraction des textes alternatifs            | Obligatoire |
| IMP-085     | Identification des légendes                  | Obligatoire |
| IMP-086     | Détection des images manquantes              | Obligatoire |
| IMP-087     | Identification des ressources externes       | Obligatoire |
| IMP-088     | Signalement des ressources incompatibles     | Obligatoire |

### Domaine 8 — Notes, commentaires et références

| Identifiant | Fonctionnalité                               | Priorité    |
| ----------- | -------------------------------------------- | ----------- |
| IMP-089     | Identification des notes de bas de page      | Obligatoire |
| IMP-090     | Extraction du texte des notes de bas de page | Obligatoire |
| IMP-091     | Identification des notes de fin              | Obligatoire |
| IMP-092     | Extraction du texte des notes de fin         | Obligatoire |
| IMP-093     | Identification des appels de notes           | Obligatoire |
| IMP-094     | Identification des commentaires              | Obligatoire |
| IMP-095     | Extraction du texte des commentaires         | Obligatoire |
| IMP-096     | Identification des auteurs des commentaires  | Obligatoire |
| IMP-097     | Identification des plages annotées           | Obligatoire |
| IMP-098     | Identification des signets                   | Obligatoire |
| IMP-099     | Identification des références internes       | Obligatoire |
| IMP-100     | Signalement des annotations incompatibles    | Obligatoire |

### Domaine 9 — Éléments Word complexes

| Identifiant | Fonctionnalité                                         | Priorité    |
| ----------- | ------------------------------------------------------ | ----------- |
| IMP-101     | Identification des en-têtes                            | Obligatoire |
| IMP-102     | Identification des pieds de page                       | Obligatoire |
| IMP-103     | Identification des numéros de page                     | Obligatoire |
| IMP-104     | Identification des champs Word                         | Obligatoire |
| IMP-105     | Identification des tables des matières                 | Obligatoire |
| IMP-106     | Identification des liens hypertextes                   | Obligatoire |
| IMP-107     | Identification des modifications suivies               | Obligatoire |
| IMP-108     | Identification des zones de texte                      | Obligatoire |
| IMP-109     | Identification des objets OLE                          | Obligatoire |
| IMP-110     | Identification des macros et contenus actifs           | Obligatoire |
| IMP-111     | Identification des formes graphiques                   | Obligatoire |
| IMP-112     | Identification des protections documentaires           | Obligatoire |
| IMP-113     | Identification des équations                           | Obligatoire |
| IMP-114     | Inventaire des autres éléments complexes incompatibles | Obligatoire |

### Domaine 10 — Conversion vers RS-DOC

| Identifiant | Fonctionnalité                                    | Priorité    |
| ----------- | ------------------------------------------------- | ----------- |
| IMP-115     | Conversion vers le format documentaire RS-DOC     | Obligatoire |
| IMP-116     | Validation du schéma documentaire                 | Obligatoire |
| IMP-117     | Attribution des identifiants de blocs             | Obligatoire |
| IMP-118     | Conservation de l’ordre des blocs                 | Obligatoire |
| IMP-119     | Association des ressources aux blocs              | Obligatoire |
| IMP-120     | Validation des références documentaires           | Obligatoire |
| IMP-121     | Conservation de la provenance des éléments        | Obligatoire |
| IMP-122     | Identification des incompatibilités de conversion | Obligatoire |
| IMP-123     | Interdiction des suppressions silencieuses        | Obligatoire |
| IMP-124     | Validation de la cohérence du document converti   | Obligatoire |

### Domaine 11 — Rapport d’importation

| Identifiant | Fonctionnalité                                    | Priorité    |
| ----------- | ------------------------------------------------- | ----------- |
| IMP-125     | Production d’un rapport structuré                 | Obligatoire |
| IMP-126     | Identification du document source dans le rapport | Obligatoire |
| IMP-127     | Inventaire des éléments détectés                  | Obligatoire |
| IMP-128     | Inventaire des éléments convertis                 | Obligatoire |
| IMP-129     | Inventaire des éléments partiellement convertis   | Obligatoire |
| IMP-130     | Inventaire des éléments non convertis             | Obligatoire |
| IMP-131     | Signalement des pertes de mise en forme           | Obligatoire |
| IMP-132     | Signalement des pertes structurelles              | Obligatoire |
| IMP-133     | Signalement des ressources incompatibles          | Obligatoire |
| IMP-134     | Localisation des anomalies documentaires          | Obligatoire |
| IMP-135     | Classification de leur gravité                    | Obligatoire |
| IMP-136     | Présentation du rapport avant confirmation        | Obligatoire |

### Domaine 12 — Préparation, transactions et activation

| Identifiant | Fonctionnalité                                         | Priorité    |
| ----------- | ------------------------------------------------------ | ----------- |
| IMP-137     | Création d’un espace de préparation isolé              | Obligatoire |
| IMP-138     | Préservation du manuscrit actif pendant la préparation | Obligatoire |
| IMP-139     | Validation du document préparé                         | Obligatoire |
| IMP-140     | Confirmation explicite avant activation                | Obligatoire |
| IMP-141     | Annulation de l’importation                            | Obligatoire |
| IMP-142     | Nettoyage des données temporaires                      | Obligatoire |
| IMP-143     | Création transactionnelle du manuscrit                 | Obligatoire |
| IMP-144     | Création de la révision initiale                       | Obligatoire |
| IMP-145     | Annulation transactionnelle en cas d’échec             | Obligatoire |
| IMP-146     | Préservation des manuscrits existants                  | Obligatoire |

### Domaine 13 — Sécurité et confidentialité

| Identifiant | Fonctionnalité                                             | Priorité    |
| ----------- | ---------------------------------------------------------- | ----------- |
| IMP-147     | Protection contre les traversées de répertoires            | Obligatoire |
| IMP-148     | Rejet des chemins dangereux                                | Obligatoire |
| IMP-149     | Protection contre les bombes ZIP                           | Obligatoire |
| IMP-150     | Limitation du volume décompressé                           | Obligatoire |
| IMP-151     | Limitation du nombre d’entrées ZIP                         | Obligatoire |
| IMP-152     | Protection contre les entités XML externes                 | Obligatoire |
| IMP-153     | Protection contre l’expansion excessive des entités XML    | Obligatoire |
| IMP-154     | Interdiction d’exécuter les macros                         | Obligatoire |
| IMP-155     | Interdiction d’exécuter les objets OLE                     | Obligatoire |
| IMP-156     | Interdiction des téléchargements de ressources externes    | Obligatoire |
| IMP-157     | Assainissement du HTML intermédiaire                       | Obligatoire |
| IMP-158     | Interdiction d’exécuter les scripts                        | Obligatoire |
| IMP-159     | Utilisation exclusive de documents fictifs                 | Obligatoire |
| IMP-160     | Interdiction de transmettre les contenus expérimentaux     | Obligatoire |
| IMP-161     | Exclusion des corpus expérimentaux de Git                  | Obligatoire |
| IMP-162     | Production de journaux expurgés des contenus documentaires | Obligatoire |

### Domaine 14 — Robustesse et récupération

| Identifiant | Fonctionnalité                                     | Priorité    |
| ----------- | -------------------------------------------------- | ----------- |
| IMP-163     | Gestion des documents corrompus                    | Obligatoire |
| IMP-164     | Gestion des documents tronqués                     | Obligatoire |
| IMP-165     | Gestion des documents verrouillés                  | Obligatoire |
| IMP-166     | Gestion des documents protégés par mot de passe    | Obligatoire |
| IMP-167     | Gestion des interruptions pendant l’analyse        | Obligatoire |
| IMP-168     | Gestion des interruptions pendant la conversion    | Obligatoire |
| IMP-169     | Gestion des interruptions pendant l’enregistrement | Obligatoire |
| IMP-170     | Gestion des espaces disque insuffisants            | Obligatoire |
| IMP-171     | Gestion des erreurs de lecture                     | Obligatoire |
| IMP-172     | Gestion des erreurs d’écriture                     | Obligatoire |

### Domaine 15 — Performance et suivi expérimental

| Identifiant | Fonctionnalité                                | Priorité       |
| ----------- | --------------------------------------------- | -------------- |
| IMP-173     | Mesure du temps d’inspection documentaire     | Obligatoire    |
| IMP-174     | Mesure du temps d’extraction                  | Obligatoire    |
| IMP-175     | Mesure du temps de conversion                 | Obligatoire    |
| IMP-176     | Mesure du temps total d’importation           | Obligatoire    |
| IMP-177     | Mesure du temps de production du rapport      | Obligatoire    |
| IMP-178     | Suivi de la progression de l’importation      | Obligatoire    |
| IMP-179     | Gestion de l’annulation pendant le traitement | Obligatoire    |
| IMP-180     | Mesure de la consommation de mémoire vive     | Complémentaire |
| IMP-181     | Mesure de la consommation du processeur       | Complémentaire |
| IMP-182     | Essais de résistance sous charge importante   | Complémentaire |

## Niveaux de compatibilité

| Niveau | Signification                                      |
| ------ | -------------------------------------------------- |
| N1     | Conversion complète dans le périmètre défini       |
| N2     | Conversion partielle avec signalement              |
| N3     | Inventaire et signalement sans conversion complète |
| N4     | Contenu ou comportement interdit                   |

## Exclusions

- Exportation DOCX : POC-01B.
- Synchronisation bidirectionnelle avec Word.
- Fusion documentaire à trois versions.
- Importation des anciens fichiers DOC.
- Importation ODT, RTF, PDF et EPUB.
- Reproduction graphique parfaite de Word.
- Pagination éditoriale avancée.
- Déchiffrement des documents protégés.
- Exécution de contenus actifs.
- Interface utilisateur définitive.
- Utilisation d’un manuscrit réel.

## Objectifs fondamentaux

- Dix documents DOCX fictifs de référence.
- Conservation intégrale du texte principal.
- Conservation intégrale de son ordre.
- Conservation intégrale du texte des cellules.
- Aucune modification du document original.
- Aucune perte silencieuse.
- Aucune activation sans confirmation.
- Aucune exécution de contenu actif.
- Aucune transmission externe de contenu expérimental.

## Approbation

| Contrôle                              | État |
| ------------------------------------- | ---- |
| Inventaire reconstruit                | Oui  |
| Contrôle des identifiants             | Oui  |
| Approbation du périmètre reconstruit  | Oui  |
| Autorisation des essais expérimentaux | Non  |

## Historique des décisions

| Date       | Version | Décision                                                |
| ---------- | ------- | ------------------------------------------------------- |
| 04/12/2026 | 1.0     | Périmètre reconstruit approuvé par le porteur du projet |

Cette approbation concerne uniquement le périmètre fonctionnel.

Elle ne constitue ni une réception du prototype ni une autorisation
de lancement des essais expérimentaux.
