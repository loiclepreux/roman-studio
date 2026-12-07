# POC-14A — Périmètre fonctionnel

- Projet : Roman Studio.
- Prototype : POC-14A.
- Objet : exportation PDF simple.
- Version cible : V0.1.
- Version documentaire : 0.1.
- Date : 06/12/2026.
- Périmètre fonctionnel : approuvé par l’auteur.
- Autorisation expérimentale : non.

## 1. Objet

Expérimenter la génération locale d’un PDF A5 lisible,
sans troncature ni perte obligatoire de texte,
en conservant l’ordre documentaire et l’intégrité des sources.

## 2. Classification

- O : fonctionnalité obligatoire.
- C : fonctionnalité complémentaire.

Une fonctionnalité complémentaire ne peut compromettre
un critère obligatoire.

## 3. Inventaire fonctionnel

### 3.1. Identification et validation des sources

| Identifiant | Fonctionnalité                           | Classe |
| ----------- | ---------------------------------------- | ------ |
| EXP-PDF-001 | Identification du projet                 | O      |
| EXP-PDF-002 | Identification du manuscrit              | O      |
| EXP-PDF-003 | Identification de la révision            | O      |
| EXP-PDF-004 | Vérification de l’appartenance au projet | O      |
| EXP-PDF-005 | Validation du modèle RS-DOC              | O      |
| EXP-PDF-006 | Vérification de l’intégrité des blocs    | O      |
| EXP-PDF-007 | Lecture cohérente de la révision         | O      |
| EXP-PDF-008 | Protection du manuscrit original         | O      |

### 3.2. Configuration de l’exportation

| Identifiant | Fonctionnalité                        | Classe |
| ----------- | ------------------------------------- | ------ |
| EXP-PDF-009 | Configuration du profil PDF simple    | O      |
| EXP-PDF-010 | Sélection du fichier de destination   | O      |
| EXP-PDF-011 | Validation du nom de fichier          | O      |
| EXP-PDF-012 | Validation des paramètres             | O      |
| EXP-PDF-013 | Détection d’une destination existante | O      |
| EXP-PDF-014 | Confirmation avant remplacement       | O      |
| EXP-PDF-015 | Annulation avant génération           | O      |
| EXP-PDF-016 | Prévisualisation avant exportation    | C      |

### 3.3. Conservation du contenu textuel

| Identifiant | Fonctionnalité                                   | Classe |
| ----------- | ------------------------------------------------ | ------ |
| EXP-PDF-017 | Conservation intégrale du texte                  | O      |
| EXP-PDF-018 | Conservation de l’ordre textuel                  | O      |
| EXP-PDF-019 | Conservation des paragraphes                     | O      |
| EXP-PDF-020 | Conservation des paragraphes vides significatifs | O      |
| EXP-PDF-021 | Conservation des retours à la ligne explicites   | O      |
| EXP-PDF-022 | Conservation des espaces significatifs           | O      |
| EXP-PDF-023 | Conservation des espaces insécables              | O      |
| EXP-PDF-024 | Conservation des dialogues                       | O      |
| EXP-PDF-025 | Conservation de la ponctuation                   | O      |
| EXP-PDF-026 | Absence de duplication textuelle involontaire    | O      |
| EXP-PDF-027 | Absence de suppression silencieuse               | O      |
| EXP-PDF-028 | Production de texte sélectionnable               | O      |

### 3.4. Structure des chapitres et scènes

| Identifiant | Fonctionnalité                         | Classe |
| ----------- | -------------------------------------- | ------ |
| EXP-PDF-029 | Conservation de l’ordre des chapitres  | O      |
| EXP-PDF-030 | Conservation des titres de chapitres   | O      |
| EXP-PDF-031 | Conservation de l’ordre des scènes     | O      |
| EXP-PDF-032 | Conservation des séparateurs de scènes | O      |
| EXP-PDF-033 | Conservation des sous-titres           | O      |
| EXP-PDF-034 | Respect de la hiérarchie documentaire  | O      |
| EXP-PDF-035 | Gestion des chapitres vides            | O      |
| EXP-PDF-036 | Génération de signets PDF              | C      |

### 3.5. Typographie et caractères Unicode

| Identifiant | Fonctionnalité                                     | Classe |
| ----------- | -------------------------------------------------- | ------ |
| EXP-PDF-037 | Conservation des caractères accentués              | O      |
| EXP-PDF-038 | Conservation des caractères Unicode pris en charge | O      |
| EXP-PDF-039 | Conservation des apostrophes typographiques        | O      |
| EXP-PDF-040 | Conservation des guillemets français               | O      |
| EXP-PDF-041 | Conservation des tirets typographiques             | O      |
| EXP-PDF-042 | Gestion des caractères combinés                    | O      |
| EXP-PDF-043 | Gestion des polices indisponibles                  | O      |
| EXP-PDF-044 | Détection des glyphes manquants                    | O      |
| EXP-PDF-045 | Incorporation des polices autorisées               | O      |
| EXP-PDF-046 | Vérification des restrictions d’incorporation      | O      |

### 3.6. Mise en page A5

| Identifiant | Fonctionnalité                      | Classe |
| ----------- | ----------------------------------- | ------ |
| EXP-PDF-047 | Format A5 de 148 × 210 mm           | O      |
| EXP-PDF-048 | Orientation portrait                | O      |
| EXP-PDF-049 | Application de marges fixes         | O      |
| EXP-PDF-050 | Respect de la zone imprimable       | O      |
| EXP-PDF-051 | Application d’un fond blanc         | O      |
| EXP-PDF-052 | Respect des dimensions des éléments | O      |
| EXP-PDF-053 | Absence de débordement horizontal   | O      |
| EXP-PDF-054 | Absence de débordement vertical     | O      |

### 3.7. Pagination simple

| Identifiant | Fonctionnalité                               | Classe |
| ----------- | -------------------------------------------- | ------ |
| EXP-PDF-055 | Pagination automatique                       | O      |
| EXP-PDF-056 | Répartition des paragraphes entre les pages  | O      |
| EXP-PDF-057 | Respect des sauts de page explicites         | O      |
| EXP-PDF-058 | Début de chapitre sur une nouvelle page      | O      |
| EXP-PDF-059 | Gestion des paragraphes longs                | O      |
| EXP-PDF-060 | Gestion des mots exceptionnellement longs    | O      |
| EXP-PDF-061 | Absence de texte tronqué                     | O      |
| EXP-PDF-062 | Absence de chevauchement involontaire        | O      |
| EXP-PDF-063 | Absence de pages blanches involontaires      | O      |
| EXP-PDF-064 | Gestion élémentaire des veuves et orphelines | C      |

### 3.8. Styles et formatage

| Identifiant | Fonctionnalité                                    | Classe |
| ----------- | ------------------------------------------------- | ------ |
| EXP-PDF-065 | Conservation du gras                              | O      |
| EXP-PDF-066 | Conservation de l’italique                        | O      |
| EXP-PDF-067 | Conservation du soulignement                      | O      |
| EXP-PDF-068 | Conservation du texte barré                       | O      |
| EXP-PDF-069 | Conservation des alignements compatibles          | O      |
| EXP-PDF-070 | Application des tailles de caractères compatibles | O      |
| EXP-PDF-071 | Application des couleurs compatibles              | O      |
| EXP-PDF-072 | Application des espacements de paragraphes        | O      |
| EXP-PDF-073 | Application des retraits                          | O      |
| EXP-PDF-074 | Application de l’interligne                       | O      |
| EXP-PDF-075 | Conservation des styles combinés                  | O      |
| EXP-PDF-076 | Signalement des styles non compatibles            | O      |

### 3.9. Listes et tableaux

| Identifiant | Fonctionnalité                                  | Classe |
| ----------- | ----------------------------------------------- | ------ |
| EXP-PDF-077 | Exportation des listes à puces                  | O      |
| EXP-PDF-078 | Exportation des listes numérotées               | O      |
| EXP-PDF-079 | Conservation de l’ordre des éléments            | O      |
| EXP-PDF-080 | Exportation des tableaux simples                | O      |
| EXP-PDF-081 | Conservation du texte des cellules              | O      |
| EXP-PDF-082 | Conservation de l’ordre des cellules            | O      |
| EXP-PDF-083 | Adaptation des tableaux à la largeur disponible | O      |
| EXP-PDF-084 | Signalement des tableaux incompatibles          | O      |

### 3.10. Illustrations et ressources

| Identifiant | Fonctionnalité                               | Classe |
| ----------- | -------------------------------------------- | ------ |
| EXP-PDF-085 | Exportation des images PNG                   | O      |
| EXP-PDF-086 | Exportation des images JPEG                  | O      |
| EXP-PDF-087 | Conservation des proportions                 | O      |
| EXP-PDF-088 | Adaptation des dimensions à la page          | O      |
| EXP-PDF-089 | Conservation de l’ordre des illustrations    | O      |
| EXP-PDF-090 | Conservation des légendes                    | O      |
| EXP-PDF-091 | Détection des ressources manquantes          | O      |
| EXP-PDF-092 | Détection des ressources corrompues          | O      |
| EXP-PDF-093 | Protection des ressources originales         | O      |
| EXP-PDF-094 | Conversion locale de formats supplémentaires | C      |

### 3.11. En-têtes, pieds de page et numérotation

| Identifiant | Fonctionnalité                            | Classe |
| ----------- | ----------------------------------------- | ------ |
| EXP-PDF-095 | Génération d’un en-tête simple            | O      |
| EXP-PDF-096 | Génération d’un pied de page simple       | O      |
| EXP-PDF-097 | Numérotation automatique des pages        | O      |
| EXP-PDF-098 | Continuité de la numérotation             | O      |
| EXP-PDF-099 | Absence de chevauchement avec le texte    | O      |
| EXP-PDF-100 | Personnalisation élémentaire des en-têtes | C      |

### 3.12. Métadonnées PDF

| Identifiant | Fonctionnalité                                | Classe |
| ----------- | --------------------------------------------- | ------ |
| EXP-PDF-101 | Enregistrement du titre                       | O      |
| EXP-PDF-102 | Enregistrement de l’auteur autorisé           | O      |
| EXP-PDF-103 | Enregistrement de la langue                   | O      |
| EXP-PDF-104 | Enregistrement des informations de génération | O      |
| EXP-PDF-105 | Exclusion des métadonnées privées             | O      |
| EXP-PDF-106 | Vérification des métadonnées finales          | O      |

### 3.13. Rapport de compatibilité

| Identifiant | Fonctionnalité                           | Classe |
| ----------- | ---------------------------------------- | ------ |
| EXP-PDF-107 | Analyse préalable de compatibilité       | O      |
| EXP-PDF-108 | Inventaire des éléments compatibles      | O      |
| EXP-PDF-109 | Inventaire des éléments convertis        | O      |
| EXP-PDF-110 | Inventaire des éléments dégradés         | O      |
| EXP-PDF-111 | Inventaire des éléments non exportables  | O      |
| EXP-PDF-112 | Identification des pertes obligatoires   | O      |
| EXP-PDF-113 | Blocage en cas de perte obligatoire      | O      |
| EXP-PDF-114 | Confirmation des limitations acceptables | O      |
| EXP-PDF-115 | Production d’un rapport structuré        | O      |
| EXP-PDF-116 | Conservation locale du rapport           | O      |

### 3.14. Validation indépendante du PDF

| Identifiant | Fonctionnalité                              | Classe |
| ----------- | ------------------------------------------- | ------ |
| EXP-PDF-117 | Vérification de la signature du fichier PDF | O      |
| EXP-PDF-118 | Validation de la structure PDF              | O      |
| EXP-PDF-119 | Vérification du nombre de pages             | O      |
| EXP-PDF-120 | Vérification des dimensions des pages       | O      |
| EXP-PDF-121 | Extraction indépendante du texte            | O      |
| EXP-PDF-122 | Comparaison du texte avec la source         | O      |
| EXP-PDF-123 | Comparaison de l’ordre documentaire         | O      |
| EXP-PDF-124 | Vérification de la lisibilité visuelle      | O      |
| EXP-PDF-125 | Détection des contenus tronqués             | O      |
| EXP-PDF-126 | Vérification des polices incorporées        | O      |
| EXP-PDF-127 | Ouverture dans un lecteur PDF de référence  | O      |
| EXP-PDF-128 | Rejet des PDF invalides                     | O      |

### 3.15. Publication et protection des destinations

| Identifiant | Fonctionnalité                                     | Classe |
| ----------- | -------------------------------------------------- | ------ |
| EXP-PDF-129 | Génération dans un fichier temporaire              | O      |
| EXP-PDF-130 | Isolation des fichiers temporaires                 | O      |
| EXP-PDF-131 | Validation avant publication                       | O      |
| EXP-PDF-132 | Publication contrôlée sur le volume de destination | O      |
| EXP-PDF-133 | Protection des fichiers existants                  | O      |
| EXP-PDF-134 | Détection des modifications concurrentes           | O      |
| EXP-PDF-135 | Calcul de l’empreinte SHA-256 finale               | O      |
| EXP-PDF-136 | Nettoyage des fichiers temporaires                 | O      |
| EXP-PDF-137 | Vérification du fichier publié                     | O      |
| EXP-PDF-138 | Journalisation de l’état de publication            | O      |

### 3.16. Sécurité et confidentialité

| Identifiant | Fonctionnalité                                       | Classe |
| ----------- | ---------------------------------------------------- | ------ |
| EXP-PDF-139 | Validation des chemins de fichiers                   | O      |
| EXP-PDF-140 | Protection contre la traversée de répertoires        | O      |
| EXP-PDF-141 | Contrôle des liens symboliques et jonctions          | O      |
| EXP-PDF-142 | Contrôle des permissions                             | O      |
| EXP-PDF-143 | Neutralisation des contenus actifs                   | O      |
| EXP-PDF-144 | Interdiction du JavaScript embarqué dans le PDF      | O      |
| EXP-PDF-145 | Interdiction des pièces jointes non autorisées       | O      |
| EXP-PDF-146 | Interdiction des chargements de ressources distantes | O      |
| EXP-PDF-147 | Interdiction des transmissions externes              | O      |
| EXP-PDF-148 | Expurgation des journaux                             | O      |
| EXP-PDF-149 | Exclusion des annotations privées                    | O      |
| EXP-PDF-150 | Exclusion des données internes confidentielles       | O      |
| EXP-PDF-151 | Exclusion des corpus et résultats sensibles de Git   | O      |
| EXP-PDF-152 | Utilisation exclusive de données fictives            | O      |

### 3.17. Robustesse et récupération

| Identifiant | Fonctionnalité                                       | Classe |
| ----------- | ---------------------------------------------------- | ------ |
| EXP-PDF-153 | Gestion des erreurs de lecture                       | O      |
| EXP-PDF-154 | Gestion des erreurs de génération                    | O      |
| EXP-PDF-155 | Gestion des erreurs de validation                    | O      |
| EXP-PDF-156 | Gestion des erreurs de publication                   | O      |
| EXP-PDF-157 | Gestion d’un espace disque insuffisant               | O      |
| EXP-PDF-158 | Gestion des fichiers verrouillés                     | O      |
| EXP-PDF-159 | Gestion des interruptions brutales                   | O      |
| EXP-PDF-160 | Récupération après interruption                      | O      |
| EXP-PDF-161 | Gestion des annulations                              | O      |
| EXP-PDF-162 | Gestion des exportations concurrentes                | O      |
| EXP-PDF-163 | Conservation de la destination précédente            | O      |
| EXP-PDF-164 | Vérification de l’intégrité de la source après échec | O      |

### 3.18. Performances et réactivité

| Identifiant | Fonctionnalité                                    | Classe |
| ----------- | ------------------------------------------------- | ------ |
| EXP-PDF-165 | Mesure du temps de génération                     | O      |
| EXP-PDF-166 | Mesure du temps de validation                     | O      |
| EXP-PDF-167 | Mesure du temps total d’exportation               | O      |
| EXP-PDF-168 | Mesure de la consommation mémoire                 | O      |
| EXP-PDF-169 | Affichage de la progression                       | O      |
| EXP-PDF-170 | Maintien de la réactivité de l’interface          | O      |
| EXP-PDF-171 | Annulation réactive hors phase critique           | O      |
| EXP-PDF-172 | Gestion des limites de ressources                 | O      |
| EXP-PDF-173 | Exportation de manuscrits volumineux de référence | O      |
| EXP-PDF-174 | Essais d’endurance prolongés                      | C      |

## 4. Synthèse

| Indicateur      | Quantité |
| --------------- | -------: |
| Domaines        |       18 |
| Fonctionnalités |      174 |
| Obligatoires    |      168 |
| Complémentaires |        6 |

## 5. Rectification du décompte

L’inventaire approuvé contient effectivement 174 fonctionnalités,
dont 168 obligatoires et 6 complémentaires.
Le bilan initial annonçait par erreur 167 obligatoires et 7 complémentaires.
Les identifiants, intitulés et classifications individuels sont conservés.
La rectification du décompte a été approuvée par l’auteur le 06/12/2026.

## 6. Périmètre exclu

- PDF/X professionnel.
- Fonds perdus et traits de coupe.
- Marges miroir et reliure avancée.
- Couvertures complexes.
- Gestion colorimétrique professionnelle.
- Pagination éditoriale avancée.
- Exportation EPUB.
- Studio graphique complet.
- Utilisation de manuscrits réels.
- Services de conversion en ligne.

## 7. Principes de conception

- Séparation des moteurs de génération et de validation.
- Lecture non destructive des sources.
- Validation indépendante du texte et de son ordre.
- Distinction des retours explicites et des retours de mise en page.
- Validation préalable à toute publication.
- Fonctionnement entièrement local.
- Aucune perte obligatoire silencieuse.

## 8. Traçabilité

Les associations avec les exigences officielles, les critères
et les procédures seront documentées dans traceability.md.
La couverture sémantique reste à vérifier.

## 9. Statut expérimental

Aucune expérimentation autorisée.
Aucun corpus généré.
Aucun résultat expérimental acquis.
