# POC-01B — Critères de validation

## 1. Identification

| Propriété                 | Valeur                  |
| ------------------------- | ----------------------- |
| Prototype                 | POC-01B                 |
| Domaine                   | Exportation DOCX        |
| Version documentaire      | 0.1                     |
| Statut                    | Reconstruit — à auditer |
| Reconstruction autorisée  | Oui                     |
| Approbation expérimentale | Non                     |
| Critères obligatoires     | 270                     |
| Critères complémentaires  | 10                      |

## 2. Objet et provenance

Ce document constitue l'inventaire reconstruit
des critères de validation du POC-01B.

Il reprend les 280 critères consolidés au cours
de la préparation documentaire.

Les formulations reconstruites ne constituent pas
une reproduction littérale garantie des formulations
initiales.

Les références TEST et CAMP sont renseignées dans tests.md. Les associations et procédures sont documentées ; leur validation sémantique reste en cours. Aucun essai n’est exécuté.

## 3. Inventaire des critères

### 3.1. Source et révisions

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

### 3.2. Configuration de l’exportation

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

### 3.3. Fidélité textuelle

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

### 3.4. Structure documentaire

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

### 3.5. Styles et typographie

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

### 3.6. Tableaux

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

### 3.7. Images et ressources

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

### 3.8. Annotations et références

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

### 3.9. Métadonnées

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

### 3.10. ZIP et OOXML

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

### 3.11. Compatibilité Microsoft Word

| Identifiant | Critère                                                          | Classification | Seuil ou objectif         | Essai prévu | Campagne prévue |
| ----------- | ---------------------------------------------------------------- | -------------- | ------------------------- | ----------- | --------------- |
| CRIT-171    | Ouverture des documents RS-DOC natifs exportés                   | Obligatoire    | 10/10                     | TEST-171    | CAMP-011        |
| CRIT-172    | Ouverture des documents importés puis réexportés                 | Obligatoire    | 10/10                     | TEST-172    | CAMP-011        |
| CRIT-173    | Absence de demande de réparation par Word                        | Obligatoire    | 0 sur 20 documents        | TEST-173    | CAMP-011        |
| CRIT-174    | Lisibilité et conformité des éléments documentaires obligatoires | Obligatoire    | 20/20 documents conformes | TEST-174    | CAMP-011        |

### 3.12. Rapport de compatibilité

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

### 3.13. Publication et intégrité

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

### 3.14. Robustesse et récupération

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

### 3.15. Sécurité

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

### 3.16. Limites techniques

| Identifiant | Critère                                                                  | Classification | Seuil ou objectif             | Essai prévu | Campagne prévue |
| ----------- | ------------------------------------------------------------------------ | -------------- | ----------------------------- | ----------- | --------------- |
| CRIT-242    | Respect des dix limites techniques et gestion contrôlée des dépassements | Obligatoire    | 30/30 variantes LIM conformes | TEST-242    | CAMP-016        |

### 3.17. Confidentialité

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

### 3.18. Performances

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

### 3.19. Qualité technique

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

### 3.20. Évaluations complémentaires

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

## 4. Synthèse quantitative

| Campagne | Domaine                        | Critères            | Quantité |
| -------- | ------------------------------ | ------------------- | -------: |
| CAMP-001 | Source et révisions            | CRIT-001 à CRIT-012 |       12 |
| CAMP-002 | Configuration de l’exportation | CRIT-013 à CRIT-024 |       12 |
| CAMP-003 | Fidélité textuelle             | CRIT-025 à CRIT-052 |       28 |
| CAMP-004 | Structure documentaire         | CRIT-053 à CRIT-068 |       16 |
| CAMP-005 | Styles et typographie          | CRIT-069 à CRIT-092 |       24 |
| CAMP-006 | Tableaux                       | CRIT-093 à CRIT-106 |       14 |
| CAMP-007 | Images et ressources           | CRIT-107 à CRIT-126 |       20 |
| CAMP-008 | Annotations et références      | CRIT-127 à CRIT-142 |       16 |
| CAMP-009 | Métadonnées                    | CRIT-143 à CRIT-154 |       12 |
| CAMP-010 | ZIP et OOXML                   | CRIT-155 à CRIT-170 |       16 |
| CAMP-011 | Compatibilité Microsoft Word   | CRIT-171 à CRIT-174 |        4 |
| CAMP-012 | Rapport de compatibilité       | CRIT-175 à CRIT-190 |       16 |
| CAMP-013 | Publication et intégrité       | CRIT-191 à CRIT-206 |       16 |
| CAMP-014 | Robustesse et récupération     | CRIT-207 à CRIT-220 |       14 |
| CAMP-015 | Sécurité                       | CRIT-221 à CRIT-241 |       21 |
| CAMP-016 | Limites techniques             | CRIT-242 à CRIT-242 |        1 |
| CAMP-017 | Confidentialité                | CRIT-243 à CRIT-254 |       12 |
| CAMP-018 | Performances                   | CRIT-255 à CRIT-262 |        8 |
| CAMP-019 | Qualité technique              | CRIT-263 à CRIT-270 |        8 |
| CAMP-020 | Évaluations complémentaires    | CRIT-271 à CRIT-280 |       10 |
| Total    |                                |                     |      280 |

## 5. Règles de validation

- Les critères CRIT-001 à CRIT-270 sont obligatoires.
- Les critères CRIT-271 à CRIT-280 sont complémentaires.
- Les seuils conditionnels doivent être précisés avant expérimentation.
- Les critères non exécutés ne sont pas satisfaits.
- Les critères obligatoires ne peuvent pas être contournés.
- Les seuils ne peuvent pas être diminués silencieusement.
- La conservation du texte obligatoire est impérative.
- La comparaison textuelle ne doit appliquer aucune normalisation Unicode.
- Les niveaux N1, N2, N3 et N4 doivent être définis avant les essais.
- Les résultats attendus ne constituent pas des résultats observés.
- Les conventions EXP-001 à EXP-024 restent applicables.
- Aucun contenu expérimental ne peut être transmis à l'extérieur.
- Aucun manuscrit réel ne peut être utilisé.

## 6. État de la traçabilité

| Association                   | État                        |
| ----------------------------- | --------------------------- |
| Critères vers essais          | Renseignés                  |
| Critères vers campagnes       | Renseignés                  |
| Critères vers fonctionnalités | Renseignés — audit en cours |
| Critères vers corpus          | Renseignés — audit en cours |
| Critères vers variantes       | Renseignés — audit en cours |
| Critères vers oracles         | Renseignés — audit en cours |
| Critères vers preuves         | Renseignés — audit en cours |
| Procédures individuelles      | Rédigées — audit en cours   |
| Audit documentaire            | En attente                  |
| Autorisation expérimentale    | Non                         |

## 7. Conditions de modification

Toute modification d'un critère ou d'un seuil
doit être documentée et justifiée.

Les seuils qualitatifs et les conditions
d'applicabilité devront être rendus vérifiables
avant l'approbation documentaire définitive.

Aucune expérimentation n'est autorisée
sur la seule base de cet inventaire.
