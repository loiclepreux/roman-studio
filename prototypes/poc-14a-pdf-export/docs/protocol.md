# POC-14A — Protocole expérimental d’exportation PDF simple

## 1. Identification

| Propriété                  | Valeur                                       |
| -------------------------- | -------------------------------------------- |
| Projet                     | Roman Studio                                 |
| Prototype                  | POC-14A                                      |
| Intitulé                   | Exportation PDF A5 simple, locale et validée |
| Version cible              | V0.1                                         |
| Version du protocole       | 1.0                                          |
| Statut                     | Complété — en attente de réception           |
| Date de création           | 06/12/2026                                   |
| Date de complétion         | 08/12/2026                                   |
| Lot                        | L02                                          |
| Responsable                | Loïc Lepreux (auteur, décision de réception) |
| Autorisation expérimentale | Oui — accordée par l’auteur le 08/12/2026    |

## 2. Objet du protocole

Le présent protocole définit les conditions d’évaluation du moteur
d’exportation PDF de Roman Studio, profil PDF-A5-SIMPLE-V1.

Le prototype doit démontrer qu’une révision RS-DOC déterminée peut
être exportée en un PDF A5 lisible, fidèle au texte et à l’ordre de la
source, sans contenu actif, sans transmission externe, publié de façon
transactionnelle et contrôlé par un validateur indépendant du moteur de
rendu.

La décision technique attendue porte sur la chaîne retenue :
modèle intermédiaire typé, HTML et CSS paginés, rendu Chromium isolé
(Electron), réécriture des métadonnées (pdf-lib), validation
indépendante (pdf.js et pdf-lib).

La réception du prototype ne constitue pas une autorisation
d’intégration automatique en production.

## 3. Problématique technique

### 3.1. Problématique générale

Un PDF fixe la mise en page : le texte n’y est plus une suite de
paragraphes mais une suite de glyphes positionnés. Vérifier qu’aucun
mot n’a été perdu, dupliqué, déplacé ou remplacé impose de reconstruire
le texte depuis le PDF lui-même, sans faire confiance au générateur.

### 3.2. Difficultés techniques principales

- Rendu typographique fiable (A5, marges, pagination, veuves et orphelines).
- Conservation exacte des caractères Unicode, y compris hors BMP et bidirectionnels.
- Incorporation de polices sous licence compatible, glyphes manquants déclarés.
- Isolation complète du moteur de rendu (réseau, Node.js, navigation, IPC).
- Reconstruction indépendante du texte et de l’ordre depuis le PDF.
- Détection des PDF invalides, altérés, actifs ou confidentiels.
- Publication sans écrasement non autorisé ni perte du fichier préexistant.
- Récupération après interruption brutale à chaque étape.
- Respect des seuils de durée jusqu’à 250 000 mots.

### 3.3. Risques principaux

| Risque                                  | Conséquence                         |
| --------------------------------------- | ----------------------------------- |
| Texte perdu ou dupliqué à la pagination | Manuscrit altéré sans avertissement |
| Glyphe absent de la police              | Caractère invisible ou remplacé     |
| Requête réseau depuis le rendu          | Transmission externe de contenu     |
| Contenu actif dans le PDF               | Exécution de code chez le lecteur   |
| Métadonnée interne exportée             | Fuite d’identifiants ou de chemins  |
| Validation dépendante du générateur     | Erreur non détectée                 |
| Écrasement non autorisé                 | Perte du fichier de destination     |
| Interruption de publication             | État de destination incohérent      |

### 3.4. Principe de résolution

Le prototype sépare la lecture de la source figée, l’analyse de
compatibilité et sa confirmation, la construction du HTML, le rendu
isolé, la réécriture des métadonnées, la validation indépendante dans
un processus léger distinct (worker) et la publication contrôlée.

Une génération réussie ne constitue pas à elle seule une preuve de
conformité documentaire.

## 4. Références documentaires

| Référence | Document                                            |
| --------- | --------------------------------------------------- |
| REF-001   | Cahier des charges Roman Studio V5.0                |
| REF-002   | Plan de pilotage V0.3                               |
| REF-003   | Matrice de pilotage V0.3 revue                      |
| REF-004   | Conventions documentaires des prototypes            |
| REF-005   | Règles communes de validation EXP-001 à EXP-024     |
| REF-006   | Périmètre fonctionnel POC-14A (docs/scope.md)       |
| REF-007   | Critères de validation POC-14A (docs/criteria.md)   |
| REF-008   | Protocole et résultats POC-01B (modules réutilisés) |

## 5. Exigences concernées

Les 174 fonctionnalités de docs/scope.md sont rattachées aux 153
critères de docs/criteria.md :

| Section des critères | Domaine                                     | Critères            | Fonctionnalités (scope.md) | Criticité   |
| -------------------- | ------------------------------------------- | ------------------- | -------------------------- | ----------- |
| 15.1                 | Critères fonctionnels                       | CRIT-001 à CRIT-060 | EXP-PDF-001 à EXP-PDF-116  | Obligatoire |
| 15.2                 | Critères typographiques et graphiques       | CRIT-061 à CRIT-092 | EXP-PDF-037 à EXP-PDF-094  | Obligatoire |
| 15.3                 | Critères de pagination et de conformité PDF | CRIT-093 à CRIT-128 | EXP-PDF-047 à EXP-PDF-128  | Obligatoire |
| 15.4                 | Critères d’intégrité et de publication      | CRIT-129 à CRIT-138 | EXP-PDF-129 à EXP-PDF-138  | Obligatoire |
| 15.5                 | Critères de sécurité et de confidentialité  | CRIT-139 à CRIT-142 | EXP-PDF-139 à EXP-PDF-142  | Obligatoire |
| 15.6                 | Critères de robustesse et de récupération   | CRIT-143 à CRIT-150 | scope.md § 3.17, 3.18      | Obligatoire |
| 15.7                 | Critères de performance                     | CRIT-151 à CRIT-153 | scope.md § 3.17, 3.18      | Obligatoire |
| § 7                  | Seuils fondamentaux                         | BASE-001 à BASE-013 | Tous                       | Bloquante   |

La correspondance détaillée critère ↔ variante ↔ essai est tenue dans
docs/traceability.md, produite mécaniquement depuis les critères et les
essais.

## 6. Hypothèses expérimentales

| Identifiant | Hypothèse                                                                                 | Méthode de vérification                                         |
| ----------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| H-001       | Chromium (Electron 45) produit un PDF A5 fidèle depuis un HTML paginé par CSS             | NAT-001 à NAT-010, familles TXT, UNI, STY, PAG, TBL, IMG        |
| H-002       | Le texte et l’ordre peuvent être reconstruits indépendamment depuis les glyphes du PDF    | Oracle expected.ts, règles T1 à T7, mutations PDF-013 à PDF-016 |
| H-003       | Le rendu peut être isolé sans réseau, sans Node.js, sans JavaScript et sans IPC           | Famille SEC, HTML hostile écrit à la main                       |
| H-004       | Noto Serif (OFL) couvre le texte français ; les autres glyphes sont déclarés avant export | Famille FNT, NAT-004, NAT-010                                   |
| H-005       | Le cycle de vie et la récupération de POC-01B s’appliquent tels quels au PDF              | Familles TRX, INT, ERR, CONC                                    |
| H-006       | 250 000 mots sont exportés et validés en moins de 90 s sur le poste de référence          | PERF-001 à PERF-006 (scripts/benchmark.ts)                      |
| H-007       | Un lecteur PDF indépendant ouvre et rend toutes les pages                                 | EXP-PDF-127 : scripts/reader-check.ps1 (Windows.Data.Pdf)       |

Chaque hypothèse peut être vérifiée ou invalidée par les essais cités.

## 7. Périmètre inclus

Le périmètre fonctionnel comprend 174 fonctionnalités
réparties dans 18 domaines.

- Fonctionnalités obligatoires : 168.
- Fonctionnalités complémentaires : 6.
- Rectification approuvée le 06/12/2026.
- Référentiel fonctionnel : scope.md.

### 7.1. Identification et validation des sources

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

### 7.2. Configuration de l’exportation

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

### 7.3. Conservation du contenu textuel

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

### 7.4. Structure des chapitres et scènes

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

### 7.5. Typographie et caractères Unicode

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

### 7.6. Mise en page A5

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

### 7.7. Pagination simple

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

### 7.8. Styles et formatage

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

### 7.9. Listes et tableaux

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

### 7.10. Illustrations et ressources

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

### 7.11. En-têtes, pieds de page et numérotation

| Identifiant | Fonctionnalité                            | Classe |
| ----------- | ----------------------------------------- | ------ |
| EXP-PDF-095 | Génération d’un en-tête simple            | O      |
| EXP-PDF-096 | Génération d’un pied de page simple       | O      |
| EXP-PDF-097 | Numérotation automatique des pages        | O      |
| EXP-PDF-098 | Continuité de la numérotation             | O      |
| EXP-PDF-099 | Absence de chevauchement avec le texte    | O      |
| EXP-PDF-100 | Personnalisation élémentaire des en-têtes | C      |

### 7.12. Métadonnées PDF

| Identifiant | Fonctionnalité                                | Classe |
| ----------- | --------------------------------------------- | ------ |
| EXP-PDF-101 | Enregistrement du titre                       | O      |
| EXP-PDF-102 | Enregistrement de l’auteur autorisé           | O      |
| EXP-PDF-103 | Enregistrement de la langue                   | O      |
| EXP-PDF-104 | Enregistrement des informations de génération | O      |
| EXP-PDF-105 | Exclusion des métadonnées privées             | O      |
| EXP-PDF-106 | Vérification des métadonnées finales          | O      |

### 7.13. Rapport de compatibilité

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

### 7.14. Validation indépendante du PDF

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

### 7.15. Publication et protection des destinations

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

### 7.16. Sécurité et confidentialité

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

### 7.17. Robustesse et récupération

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

### 7.18. Performances et réactivité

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

## 8. Périmètre exclu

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

## 9. Prérequis documentaires

- Référentiel applicable identifié.
- Exigences concernées identifiées.
- Hypothèses définies.
- Critères de réussite définis.
- Arbitrages nécessaires validés.

## 10. Prérequis techniques

| Prérequis                                   | Version ou condition                           | Statut                                 |
| ------------------------------------------- | ---------------------------------------------- | -------------------------------------- |
| Node.js                                     | 22.23.5 (TypeScript par suppression des types) | Vérifié                                |
| Electron (Chromium isolé, rendu)            | 45.6.1, binaire installé (allowBuilds)         | Vérifié (Linux) ; à vérifier (Windows) |
| pdfjs-dist (extraction, rendu de contrôle)  | 5.6.205                                        | Vérifié                                |
| pdf-lib (métadonnées, structure)            | 1.17.1                                         | Vérifié                                |
| fontkit (inspection des polices)            | 2.0.4                                          | Vérifié                                |
| @napi-rs/canvas (rendu de contrôle, corpus) | 0.1.80                                         | Vérifié                                |
| @fontsource/noto-serif (OFL)                | 5.3.1                                          | Vérifié                                |
| zod                                         | 4.6.7                                          | Vérifié                                |
| Fenêtre non administrateur                  | Exécution sans élévation                       | À vérifier (Windows)                   |

Aucune expérimentation ne doit commencer si un prérequis obligatoire manque.

Écarts approuvés le 08/12/2026 : pas de Sharp (PNG et JPEG seulement,
autres formats déclarés) ; qpdf remplacé par les contrôles pdf.js et
pdf-lib (table de références, objets, flux, arbre de pages) ; pas de
Playwright (rendu de contrôle par pdf.js) ; glyphes absents de Noto Serif
rendus par une police de secours déclarée.

## 11. Dépendances entre prototypes

| Prototype | Résultat nécessaire                                                        | Statut            |
| --------- | -------------------------------------------------------------------------- | ----------------- |
| POC-03A   | Révisions immuables, blocs RS-DOC, lecture cohérente                       | Reçu              |
| POC-05    | Espace de travail, système de fichiers injectable (pannes simulées)        | Reçu              |
| POC-01A   | Annexe D14 (tableaux, illustrations, notes), générateurs de corpus         | Reçu              |
| POC-01B   | Source figée, cycle de vie, journal, récupération (indépendants du format) | Reçu (08/12/2026) |

## 12. Environnement matériel

| Élément           | Poste de référence (Windows) | Environnement de développement |
| ----------------- | ---------------------------- | ------------------------------ |
| Processeur        | 12 cœurs logiques            | 2 cœurs (conteneur Linux)      |
| Mémoire vive      | relevée par le banc          | 7,8 Gio                        |
| Carte graphique   | non utilisée (--disable-gpu) | non utilisée                   |
| Type de stockage  | SSD local                    | disque virtuel                 |
| Espace disponible | ≥ 2 Gio pour les campagnes   | ≥ 2 Gio                        |

Les mesures probantes sont celles du poste de référence ; les mesures
de l’environnement de développement sont indicatives.

## 13. Environnement logiciel

| Élément                | Version                                                                  |
| ---------------------- | ------------------------------------------------------------------------ |
| Système d'exploitation | Windows, version relevée par le banc (référence) ; Linux (développement) |
| Architecture           | x64                                                                      |
| Node.js                | 22.23.5                                                                  |
| pnpm                   | 11.11                                                                    |
| TypeScript             | 6.0.3                                                                    |
| Vitest                 | 5.1.2                                                                    |
| Autres outils          | Electron 45.6.1, pdfjs-dist 5.6.205, pdf-lib 1.17.1                      |

## 14. Technologies évaluées

### 14.1. Inventaire des technologies candidates

Les 40 choix techniques ont été approuvés par l’auteur.
Leur aptitude effective reste à démontrer.

| Identifiant | Technologie ou mécanisme       | Utilisation                              |
| ----------- | ------------------------------ | ---------------------------------------- |
| TECH-001    | TypeScript                     | Typage strict du moteur                  |
| TECH-002    | Zod                            | Validation des données                   |
| TECH-003    | RS-DOC                         | Format documentaire source               |
| TECH-004    | SQLite                         | Lecture cohérente des révisions          |
| TECH-005    | Modèle intermédiaire typé      | Indépendance du moteur PDF               |
| TECH-006    | Node.js Crypto                 | Empreintes SHA-256                       |
| TECH-007    | Electron                       | Environnement d’exécution                |
| TECH-008    | Chromium                       | Moteur de rendu                          |
| TECH-009    | webContents.printToPDF()       | Génération du PDF                        |
| TECH-010    | BrowserWindow isolée           | Rendu hors interface principale          |
| TECH-011    | HTML5                          | Structure du document                    |
| TECH-012    | CSS3                           | Mise en forme                            |
| TECH-013    | CSS Paged Media                | Dimensions et règles de pages            |
| TECH-014    | CSS Print Media                | Styles spécifiques à l’exportation       |
| TECH-015    | Échappement HTML               | Protection contre les injections         |
| TECH-016    | Fontkit                        | Inspection des polices et glyphes        |
| TECH-017    | Polices locales                | Fonctionnement hors ligne                |
| TECH-018    | Sharp                          | Traitement des images                    |
| TECH-019    | PNG et JPEG                    | Formats d’images principaux              |
| TECH-020    | Unités CSS absolues            | Dimensions physiques du document         |
| TECH-021    | Inventaire des ressources      | Vérification des fichiers utilisés       |
| TECH-022    | PDF.js                         | Lecture, extraction et rendu indépendant |
| TECH-023    | pdf-lib                        | Inspection des pages et métadonnées      |
| TECH-024    | qpdf                           | Contrôle structurel complémentaire       |
| TECH-025    | Oracle textuel indépendant     | Comparaison du texte                     |
| TECH-026    | Analyse géométrique            | Détection des débordements               |
| TECH-027    | Comparaison visuelle           | Vérification de la lisibilité            |
| TECH-028    | Lecteur PDF externe hors ligne | Contrôle d’interopérabilité              |
| TECH-029    | Node.js fs/promises            | Gestion des fichiers                     |
| TECH-030    | Fichiers .partial              | Génération temporaire                    |
| TECH-031    | Publication contrôlée          | Protection de la destination             |
| TECH-032    | Journal persistant             | Récupération après interruption          |
| TECH-033    | Rapport JSON versionné         | Compatibilité et limitations             |
| TECH-034    | Content Security Policy        | Restriction des contenus                 |
| TECH-035    | Electron Session               | Isolation et blocage réseau              |
| TECH-036    | IPC sécurisé                   | Communication avec le moteur             |
| TECH-037    | Worker Threads                 | Traitements compatibles en arrière-plan  |
| TECH-038    | Node.js perf_hooks             | Mesures de performance                   |
| TECH-039    | Vitest                         | Tests unitaires et d’intégration         |
| TECH-040    | Playwright                     | Tests Electron et interface              |

### 14.2. Architecture candidate

1. Lecture cohérente de la révision RS-DOC.
2. Validation des sources et des ressources.
3. Construction du modèle intermédiaire.
4. Analyse préalable de compatibilité.
5. Confirmation des limitations acceptables.
6. Construction du document HTML et CSS.
7. Génération locale avec Electron et Chromium.
8. Validation indépendante du PDF temporaire.
9. Publication contrôlée.
10. Vérification finale et nettoyage.

### 14.3. Profil PDF-A5-SIMPLE-V1

| Paramètre        | Valeur de référence |
| ---------------- | ------------------- |
| Format           | A5, 148 × 210 mm    |
| Orientation      | Portrait            |
| Marge haute      | 18 mm               |
| Marge basse      | 20 mm               |
| Marge gauche     | 15 mm               |
| Marge droite     | 15 mm               |
| Zone principale  | 118 × 172 mm        |
| Police candidate | Noto Serif          |
| Corps du texte   | 11 pt               |
| Titres           | 18 pt               |
| Interligne       | 1,4                 |
| Retrait initial  | 5 mm                |
| Fond             | Blanc               |
| Texte            | Noir                |

Les zones d’en-tête et de pied de page sont distinctes
de la zone principale du texte.

### 14.4. Isolation du moteur de rendu

| Paramètre                                | Valeur                    |
| ---------------------------------------- | ------------------------- |
| nodeIntegration                          | false                     |
| contextIsolation                         | true                      |
| sandbox                                  | true                      |
| webSecurity                              | true                      |
| JavaScript du document                   | Désactivé                 |
| Ressources distantes                     | Interdites                |
| Navigation externe                       | Interdite                 |
| Fenêtres externes                        | Interdites                |
| Accès direct à SQLite depuis le renderer | Interdit                  |
| Session                                  | Isolée et non persistante |
| Fenêtre de génération                    | Masquée                   |

Les ressources locales sont fournies par un mécanisme
contrôlé sans accès général au système de fichiers.

Le blocage réseau doit être vérifié expérimentalement.
Une CSP seule ne constitue pas une preuve suffisante.

Les Worker Threads ne constituent pas une frontière
de sécurité et ne remplacent pas le processus principal Electron.

### 14.5. Validation indépendante

- Niveau 1 : structure et dimensions du PDF.
- Niveau 2 : contenu textuel et ordre documentaire.
- Niveau 3 : géométrie et débordements.
- Niveau 4 : rendu visuel et lisibilité.
- Niveau 5 : sécurité et confidentialité.

L’extraction textuelle seule ne démontre pas
l’absence de troncature ou de contenu masqué.

### 14.6. Gestion des dépendances

- Versions exactes à verrouiller avant expérimentation.
- Licences à vérifier.
- Vulnérabilités à analyser.
- Compatibilité Windows et Electron à démontrer.
- Empreinte du fichier de verrouillage à enregistrer.
- Aucune dépendance installée à cette étape.

### 14.7. Points techniques restant à démontrer

- Fidélité de l’extraction Unicode.
- Incorporation effective des polices.
- Respect des restrictions de licence.
- Disponibilité des glyphes.
- Pagination des tableaux et paragraphes longs.
- Gestion des en-têtes et pieds de page.
- Consommation mémoire.
- Fermeture et récupération après interruption.
- Compatibilité des dépendances.
- Absence de contenu actif dans le PDF final.

Les mécanismes de validation et les versions des outils
restent à préciser avant les essais.

## 15. Alternatives techniques

### 15.1. Solutions candidates approuvées

| Identifiant | Solution            | Position                             |
| ----------- | ------------------- | ------------------------------------ |
| SOL-001     | Electron printToPDF | Solution principale                  |
| SOL-002     | PDFKit              | Première alternative                 |
| SOL-003     | React-pdf           | Deuxième alternative                 |
| SOL-004     | Paged.js + Chromium | Évolution vers la pagination avancée |
| SOL-005     | Puppeteer           | Alternative Chromium indépendante    |
| SOL-006     | LibreOffice CLI     | Conversion bureautique alternative   |

### 15.2. Règles de sélection

La solution principale est Electron printToPDF.
Cette préférence ne constitue pas une décision technique définitive.

Les alternatives seront évaluées si la solution principale
ne satisfait pas les critères obligatoires.

La comparaison portera sur :

- La fidélité textuelle.
- La pagination.
- La lisibilité.
- La sécurité et la confidentialité.
- Les performances.
- La compatibilité avec Roman Studio.
- Les licences et la maintenabilité.

Aucune alternative ne peut être retenue en abaissant
silencieusement un seuil obligatoire.

Paged.js et la pagination avancée restent principalement
destinés aux expérimentations ultérieures de la V0.5.

LibreOffice CLI reste une alternative locale,
et non une dépendance obligatoire du prototype.

## 16. Variables expérimentales

### 16.1. Inventaire des variables expérimentales

| Identifiant | Variable                  | Valeurs ou conditions                 |
| ----------- | ------------------------- | ------------------------------------- |
| VAR-001     | Moteur PDF                | Solution principale ou alternative    |
| VAR-002     | Version Electron          | Version exacte à verrouiller          |
| VAR-003     | Version Chromium          | Version fournie par Electron          |
| VAR-004     | Version Node.js           | Version effective du moteur           |
| VAR-005     | Taille du manuscrit       | Selon les corpus approuvés            |
| VAR-006     | Nombre de chapitres       | Selon les corpus                      |
| VAR-007     | Nombre de scènes          | Selon les corpus                      |
| VAR-008     | Nombre de blocs           | Selon les corpus                      |
| VAR-009     | Profondeur documentaire   | Selon les limites approuvées          |
| VAR-010     | Longueur des paragraphes  | Normale et excessive                  |
| VAR-011     | Longueur des mots         | Normale et excessive                  |
| VAR-012     | Caractères Unicode        | Selon les variantes spécialisées      |
| VAR-013     | Police principale         | Noto Serif candidate                  |
| VAR-014     | Disponibilité des polices | Disponible ou indisponible            |
| VAR-015     | Disponibilité des glyphes | Complète ou incomplète                |
| VAR-016     | Styles documentaires      | Simples, combinés ou incompatibles    |
| VAR-017     | Format de page            | A5 portrait                           |
| VAR-018     | Marges                    | Profil PDF-A5-SIMPLE-V1               |
| VAR-019     | Nombre de pages           | Selon les corpus                      |
| VAR-020     | Nombre de tableaux        | Selon les corpus                      |
| VAR-021     | Dimensions des tableaux   | Normales et excessives                |
| VAR-022     | Nombre de ressources      | Selon les corpus                      |
| VAR-023     | Formats des images        | PNG, JPEG et alternatives             |
| VAR-024     | Résolution des images     | Selon les limites approuvées          |
| VAR-025     | État des ressources       | Valides, manquantes ou corrompues     |
| VAR-026     | État de la destination    | Absente, existante ou verrouillée     |
| VAR-027     | Permissions               | Autorisées ou refusées                |
| VAR-028     | Espace disque             | Suffisant ou insuffisant              |
| VAR-029     | Concurrence               | Exportations isolées ou simultanées   |
| VAR-030     | Phase d’interruption      | Selon les variantes INT               |
| VAR-031     | État des caches           | Essais à froid et à chaud             |
| VAR-032     | Consommation mémoire      | Plafond à fixer avant expérimentation |

### 16.2. Variables contrôlées

- Matériel de référence.
- Système Windows et configuration.
- Versions exactes des dépendances.
- Profil PDF de référence.
- Versions et empreintes des polices.
- Corpus et graines de génération.
- Configuration de sécurité.
- Conditions de mesure.

### 16.3. Variables mesurées

- Temps de préparation.
- Temps d’analyse.
- Temps de génération.
- Temps de validation.
- Temps de publication.
- Temps total.
- Consommation mémoire.
- Réactivité de l’interface.
- Nombre de pages.
- Taille du PDF final.
- Écarts textuels et géométriques.

### 16.4. Conditions de comparaison

Les essais à froid et à chaud sont distingués.
Les conditions exactes de réinitialisation des caches
seront fixées avant expérimentation.

Les résultats individuels sont conservés.
Aucun résultat défavorable ne doit être supprimé.

Le plafond mémoire et les règles précises de reconstruction
textuelle restent à définir avant autorisation expérimentale.

## 17. Corpus expérimental

### 17.1. Principes généraux

Tous les corpus sont fictifs ou synthétiques.
Aucun manuscrit réel ne peut être utilisé.

Les corpus expérimentaux et les preuves contenant
leur contenu restent exclusivement locaux.
Aucune transmission externe, y compris via Git,
n’est autorisée pour ces données.

Les générateurs et définitions sans contenu expérimental
peuvent être versionnés conformément aux conventions.

### 17.2. Inventaire des corpus

| Identifiant | Corpus                                                | Classe |
| ----------- | ----------------------------------------------------- | ------ |
| CORPUS-001  | Document minimal                                      | O      |
| CORPUS-002  | Document vide                                         | O      |
| CORPUS-003  | Chapitres multiples                                   | O      |
| CORPUS-004  | Scènes et sous-titres                                 | O      |
| CORPUS-005  | Dialogues et ponctuation                              | O      |
| CORPUS-006  | Espaces et retours significatifs                      | O      |
| CORPUS-007  | Caractères Unicode                                    | O      |
| CORPUS-008  | Mots et paragraphes longs                             | O      |
| CORPUS-009  | Styles simples et combinés                            | O      |
| CORPUS-010  | Polices, glyphes et licences                          | O      |
| CORPUS-011  | Alignements, retraits et espacements                  | O      |
| CORPUS-012  | Sauts de page et limites de pagination                | O      |
| CORPUS-013  | En-têtes, pieds de page et numérotation               | O      |
| CORPUS-014  | Listes à puces et numérotées                          | O      |
| CORPUS-015  | Tableaux simples et multipages                        | O      |
| CORPUS-016  | Tableaux incompatibles ou surdimensionnés             | O      |
| CORPUS-017  | Illustrations PNG et JPEG                             | O      |
| CORPUS-018  | Dimensions et proportions des images                  | O      |
| CORPUS-019  | Légendes des illustrations                            | O      |
| CORPUS-020  | Ressources manquantes ou corrompues                   | O      |
| CORPUS-021  | Formats graphiques supplémentaires                    | C      |
| CORPUS-022  | Métadonnées PDF                                       | O      |
| CORPUS-023  | Éléments documentaires incompatibles                  | O      |
| CORPUS-024  | Structures RS-DOC et révisions invalides              | O      |
| CORPUS-025  | Fichiers PDF invalides                                | O      |
| CORPUS-026  | Contenus actifs et injections                         | O      |
| CORPUS-027  | Annotations et données confidentielles                | O      |
| CORPUS-028  | Chemins de fichiers et permissions                    | O      |
| CORPUS-029  | Destinations existantes et modifications concurrentes | O      |
| CORPUS-030  | Erreurs de lecture, écriture et espace disque         | O      |
| CORPUS-031  | Interruptions et récupération                         | O      |
| CORPUS-032  | Exportations concurrentes                             | O      |
| CORPUS-033  | Progression et annulation                             | O      |
| CORPUS-034  | Manuscrits de tailles progressives                    | O      |
| CORPUS-035  | Manuscrits de taille extrême                          | C      |
| CORPUS-036  | Endurance et interopérabilité complémentaire          | C      |

### 17.3. Manuscrits fictifs de référence

| Identifiant | Manuscrit                                  | Nombre de mots cible |
| ----------- | ------------------------------------------ | -------------------: |
| NAT-001     | Manuscrit minimal                          |                  100 |
| NAT-002     | Manuscrit court                            |                 1000 |
| NAT-003     | Manuscrit dialogué                         |                 2500 |
| NAT-004     | Manuscrit typographique                    |                 5000 |
| NAT-005     | Manuscrit illustré                         |                10000 |
| NAT-006     | Manuscrit avec listes et tableaux          |                10000 |
| NAT-007     | Manuscrit structuré en chapitres et scènes |                20000 |
| NAT-008     | Roman court                                |                50000 |
| NAT-009     | Roman standard                             |               100000 |
| NAT-010     | Roman composite volumineux                 |               250000 |

### 17.4. Synthèse des corpus

| Indicateur                 | Quantité |
| -------------------------- | -------: |
| Corpus                     |       36 |
| Corpus obligatoires        |       33 |
| Corpus complémentaires     |        3 |
| Manuscrits fictifs         |       10 |
| Nombre total de mots cible |   448600 |

Les dix manuscrits NAT sont obligatoires.
Les tailles annoncées constituent des cibles de génération.
Les nombres effectifs seront vérifiés avant les essais.

### 17.5. Variantes specialisees

Inventaire documentaire candidat.

Les quantites individuelles approuvees sont conservees.
Le decompte exact est de 338 variantes.
Les totaux precedents de 342 et 333 etaient errones.

Les definitions individuelles restent soumises
a la validation documentaire et semantique.

| Famille | Domaine                        | Variantes |
| ------- | ------------------------------ | --------: |
| TXT     | Fidelite textuelle             |        24 |
| UNI     | Unicode                        |        20 |
| STY     | Styles et formatage            |        16 |
| PAG     | Pagination                     |        24 |
| FNT     | Polices et glyphes             |        15 |
| TBL     | Tableaux                       |        16 |
| IMG     | Illustrations                  |        15 |
| MET     | Metadonnees                    |        10 |
| CMP     | Compatibilite                  |        16 |
| RSD     | Structures RS-DOC              |        20 |
| PDF     | Validation independante du PDF |        20 |
| PATH    | Chemins et permissions         |        20 |
| SEC     | Securite                       |        25 |
| CONF    | Confidentialite                |        15 |
| LIM     | Limites techniques             |        30 |
| TRX     | Publication transactionnelle   |        12 |
| INT     | Interruptions et recuperation  |        12 |
| ERR     | Erreurs techniques             |        12 |
| CONC    | Concurrence                    |        10 |
| PERF    | Performances                   |         6 |
| Total   | 20 familles                    |       338 |

#### 17.5.1. Fidelite textuelle

| Identifiant | Definition du scenario              |
| ----------- | ----------------------------------- |
| TXT-001     | Paragraphe simple                   |
| TXT-002     | Paragraphes multiples               |
| TXT-003     | Paragraphe vide significatif        |
| TXT-004     | Paragraphes vides consecutifs       |
| TXT-005     | Retour explicite dans un paragraphe |
| TXT-006     | Retours explicites consecutifs      |
| TXT-007     | Espace initial significatif         |
| TXT-008     | Espace final significatif           |
| TXT-009     | Espaces internes multiples          |
| TXT-010     | Espace insecable                    |
| TXT-011     | Espace fine insecable               |
| TXT-012     | Tabulation prise en charge          |
| TXT-013     | Dialogue avec tiret cadratin        |
| TXT-014     | Dialogue avec tiret demi-cadratin   |
| TXT-015     | Dialogue avec guillemets            |
| TXT-016     | Ponctuation simple                  |
| TXT-017     | Ponctuation multiple                |
| TXT-018     | Points de suspension                |
| TXT-019     | Apostrophes droites                 |
| TXT-020     | Apostrophes typographiques          |
| TXT-021     | Paragraphes identiques consecutifs  |
| TXT-022     | Texte reparti sur plusieurs pages   |
| TXT-023     | Dernier caractere du manuscrit      |
| TXT-024     | Selection et extraction du texte    |

#### 17.5.2. Unicode

| Identifiant | Definition du scenario                   |
| ----------- | ---------------------------------------- |
| UNI-001     | Accents aigus                            |
| UNI-002     | Accents graves                           |
| UNI-003     | Accents circonflexes                     |
| UNI-004     | Tremas                                   |
| UNI-005     | Cedilles                                 |
| UNI-006     | Majuscules accentuees                    |
| UNI-007     | Ligature oe                              |
| UNI-008     | Ligature ae                              |
| UNI-009     | Guillemets francais                      |
| UNI-010     | Guillemets typographiques anglais        |
| UNI-011     | Tirets Unicode                           |
| UNI-012     | Caracteres combines decomposes           |
| UNI-013     | Caracteres precomposes                   |
| UNI-014     | Combinaisons de plusieurs diacritiques   |
| UNI-015     | Symboles monetaires                      |
| UNI-016     | Symboles mathematiques                   |
| UNI-017     | Caracteres hors plan multilingue de base |
| UNI-018     | Sequences Unicode complexes              |
| UNI-019     | Caracteres de controle interdits         |
| UNI-020     | Sequence Unicode invalide                |

#### 17.5.3. Styles et formatage

| Identifiant | Definition du scenario               |
| ----------- | ------------------------------------ |
| STY-001     | Gras                                 |
| STY-002     | Italique                             |
| STY-003     | Soulignement                         |
| STY-004     | Texte barre                          |
| STY-005     | Gras et italique combines            |
| STY-006     | Combinaison de plusieurs styles      |
| STY-007     | Alignement gauche                    |
| STY-008     | Alignement centre                    |
| STY-009     | Alignement droite                    |
| STY-010     | Texte justifie                       |
| STY-011     | Taille de police compatible          |
| STY-012     | Couleur de texte compatible          |
| STY-013     | Espacement avant et apres paragraphe |
| STY-014     | Retrait de premiere ligne            |
| STY-015     | Interligne personnalise compatible   |
| STY-016     | Style incompatible a declarer        |

#### 17.5.4. Pagination

| Identifiant | Definition du scenario                      |
| ----------- | ------------------------------------------- |
| PAG-001     | Paragraphe partage entre deux pages         |
| PAG-002     | Mot exceptionnellement long                 |
| PAG-003     | Titre proche du bas de page                 |
| PAG-004     | Paragraphe occupant exactement une page     |
| PAG-005     | Paragraphe occupant plusieurs pages         |
| PAG-006     | Saut de page explicite                      |
| PAG-007     | Sauts de page consecutifs                   |
| PAG-008     | Debut de chapitre sur nouvelle page         |
| PAG-009     | Chapitre vide                               |
| PAG-010     | Chapitre tres court                         |
| PAG-011     | Chapitre tres long                          |
| PAG-012     | Separateur de scene en fin de page          |
| PAG-013     | Sous-titre proche du bas de page            |
| PAG-014     | Derniere ligne proche de la marge basse     |
| PAG-015     | Premier caractere proche de la marge gauche |
| PAG-016     | Dernier caractere proche de la marge droite |
| PAG-017     | Illustration proche du bas de page          |
| PAG-018     | Tableau partage entre plusieurs pages       |
| PAG-019     | Numerotation continue                       |
| PAG-020     | En-tete sur plusieurs pages                 |
| PAG-021     | Pied de page sur plusieurs pages            |
| PAG-022     | Detection de page blanche involontaire      |
| PAG-023     | Detection de chevauchement                  |
| PAG-024     | Veuves et orphelines                        |

#### 17.5.5. Polices et glyphes

| Identifiant | Definition du scenario                   |
| ----------- | ---------------------------------------- |
| FNT-001     | Police principale indisponible           |
| FNT-002     | Glyphe obligatoire manquant              |
| FNT-003     | Police principale disponible             |
| FNT-004     | Variante grasse disponible               |
| FNT-005     | Variante italique disponible             |
| FNT-006     | Variante grasse italique disponible      |
| FNT-007     | Variante de police manquante             |
| FNT-008     | Police de substitution autorisee         |
| FNT-009     | Substitution non autorisee               |
| FNT-010     | Police incorporable                      |
| FNT-011     | Police a incorporation restreinte        |
| FNT-012     | Police corrompue                         |
| FNT-013     | Fichier de police invalide               |
| FNT-014     | Verification du sous-ensemble incorpore  |
| FNT-015     | Verification des correspondances Unicode |

#### 17.5.6. Tableaux

| Identifiant | Definition du scenario                  |
| ----------- | --------------------------------------- |
| TBL-001     | Tableau simple a deux colonnes          |
| TBL-002     | Tableau a plusieurs lignes              |
| TBL-003     | Cellule vide                            |
| TBL-004     | Cellule contenant plusieurs paragraphes |
| TBL-005     | Cellule contenant du texte long         |
| TBL-006     | Cellule contenant des accents           |
| TBL-007     | Cellule contenant des styles            |
| TBL-008     | Ordre des lignes                        |
| TBL-009     | Ordre des colonnes                      |
| TBL-010     | Tableau occupant plusieurs pages        |
| TBL-011     | Tableau proche du bas de page           |
| TBL-012     | Tableau de largeur maximale compatible  |
| TBL-013     | Tableau trop large                      |
| TBL-014     | Ligne trop haute pour une page          |
| TBL-015     | Cellules fusionnees incompatibles       |
| TBL-016     | Tableau imbrique incompatible           |

#### 17.5.7. Illustrations

| Identifiant | Definition du scenario          |
| ----------- | ------------------------------- |
| IMG-001     | Image PNG valide                |
| IMG-002     | Image JPEG valide               |
| IMG-003     | Image PNG transparente          |
| IMG-004     | Image portrait                  |
| IMG-005     | Image paysage                   |
| IMG-006     | Image carree                    |
| IMG-007     | Image de grande largeur         |
| IMG-008     | Image de grande hauteur         |
| IMG-009     | Image proche du bas de page     |
| IMG-010     | Plusieurs images consecutives   |
| IMG-011     | Image avec legende              |
| IMG-012     | Image manquante                 |
| IMG-013     | Image corrompue                 |
| IMG-014     | Image avec extension trompeuse  |
| IMG-015     | Format graphique supplementaire |

#### 17.5.8. Metadonnees

| Identifiant | Definition du scenario           |
| ----------- | -------------------------------- |
| MET-001     | Titre autorise                   |
| MET-002     | Auteur autorise                  |
| MET-003     | Auteur non autorise              |
| MET-004     | Langue francaise                 |
| MET-005     | Informations de generation       |
| MET-006     | Titre avec caracteres Unicode    |
| MET-007     | Metadonnee vide                  |
| MET-008     | Metadonnee excessivement longue  |
| MET-009     | Metadonnee privee                |
| MET-010     | Controle des metadonnees finales |

#### 17.5.9. Compatibilite

| Identifiant | Definition du scenario            |
| ----------- | --------------------------------- |
| CMP-001     | Document integralement compatible |
| CMP-002     | Element compatible N1             |
| CMP-003     | Element convertible N2            |
| CMP-004     | Element degrade N3                |
| CMP-005     | Element interdit N4               |
| CMP-006     | Conversion de style               |
| CMP-007     | Conversion de dimensions          |
| CMP-008     | Conversion graphique autorisee    |
| CMP-009     | Style non pris en charge          |
| CMP-010     | Tableau non pris en charge        |
| CMP-011     | Ressource non exportable          |
| CMP-012     | Perte obligatoire detectee        |
| CMP-013     | Limitation acceptable confirmee   |
| CMP-014     | Limitation acceptable refusee     |
| CMP-015     | Confirmation absente              |
| CMP-016     | Rapport de compatibilite invalide |

#### 17.5.10. Structures RS-DOC

| Identifiant | Definition du scenario                         |
| ----------- | ---------------------------------------------- |
| RSD-001     | Projet inexistant                              |
| RSD-002     | Manuscrit inexistant                           |
| RSD-003     | Revision inexistante                           |
| RSD-004     | Revision appartenant a un autre projet         |
| RSD-005     | Manuscrit appartenant a un autre projet        |
| RSD-006     | Identifiant de bloc invalide                   |
| RSD-007     | Identifiant de bloc duplique                   |
| RSD-008     | Reference de bloc manquante                    |
| RSD-009     | Empreinte de bloc incorrecte                   |
| RSD-010     | Version RS-DOC non prise en charge             |
| RSD-011     | Document JSON invalide                         |
| RSD-012     | Champ obligatoire absent                       |
| RSD-013     | Type de champ incorrect                        |
| RSD-014     | Type de bloc inconnu                           |
| RSD-015     | Ordre de blocs incoherent                      |
| RSD-016     | Reference de ressource invalide                |
| RSD-017     | Reference de ressource interprojet             |
| RSD-018     | Structure cyclique                             |
| RSD-019     | Revision incoherente pendant la lecture        |
| RSD-020     | Tentative de modification de revision immuable |

#### 17.5.11. Validation independante du PDF

| Identifiant | Definition du scenario            |
| ----------- | --------------------------------- |
| PDF-001     | PDF tronque                       |
| PDF-002     | PDF contenant du texte masque     |
| PDF-003     | Signature PDF absente             |
| PDF-004     | Fichier vide                      |
| PDF-005     | Fichier non PDF                   |
| PDF-006     | Table de references invalide      |
| PDF-007     | Objet PDF invalide                |
| PDF-008     | Flux PDF corrompu                 |
| PDF-009     | Arbre de pages incoherent         |
| PDF-010     | PDF sans page                     |
| PDF-011     | Dimensions de page incorrectes    |
| PDF-012     | Orientation incorrecte            |
| PDF-013     | Texte obligatoire manquant        |
| PDF-014     | Texte obligatoire duplique        |
| PDF-015     | Ordre documentaire incorrect      |
| PDF-016     | Correspondance Unicode incorrecte |
| PDF-017     | Police obligatoire non incorporee |
| PDF-018     | Contenu visible tronque           |
| PDF-019     | Contenu hors zone autorisee       |
| PDF-020     | PDF necessitant une reparation    |

#### 17.5.12. Chemins et permissions

| Identifiant | Definition du scenario                  |
| ----------- | --------------------------------------- |
| PATH-001    | Destination locale valide               |
| PATH-002    | Destination avec espaces                |
| PATH-003    | Destination avec accents                |
| PATH-004    | Nom de fichier vide                     |
| PATH-005    | Nom Windows reserve                     |
| PATH-006    | Caractere de nom interdit               |
| PATH-007    | Extension incorrecte                    |
| PATH-008    | Chemin relatif non autorise             |
| PATH-009    | Traversee de repertoire                 |
| PATH-010    | Chemin absolu hors perimetre            |
| PATH-011    | Lien symbolique de destination          |
| PATH-012    | Jonction de repertoire                  |
| PATH-013    | Lien symbolique dans un parent          |
| PATH-014    | Repertoire inexistant                   |
| PATH-015    | Repertoire sans permission              |
| PATH-016    | Fichier en lecture seule                |
| PATH-017    | Chemin excessivement long               |
| PATH-018    | Chemin reseau non autorise              |
| PATH-019    | Flux de donnees alternatif Windows      |
| PATH-020    | Modification du chemin apres validation |

#### 17.5.13. Securite

| Identifiant | Definition du scenario                   |
| ----------- | ---------------------------------------- |
| SEC-001     | Reference a une ressource distante       |
| SEC-002     | Balise script dans une source            |
| SEC-003     | Attribut HTML evenementiel               |
| SEC-004     | Injection de balise HTML                 |
| SEC-005     | Injection CSS                            |
| SEC-006     | URL JavaScript                           |
| SEC-007     | URL de fichier local non autorise        |
| SEC-008     | URL de donnees non autorisee             |
| SEC-009     | Redirection externe                      |
| SEC-010     | Ouverture de fenetre externe             |
| SEC-011     | Tentative de navigation externe          |
| SEC-012     | Requete reseau HTTP                      |
| SEC-013     | Requete reseau HTTPS                     |
| SEC-014     | Requete WebSocket                        |
| SEC-015     | Chargement de police distante            |
| SEC-016     | Chargement de feuille CSS distante       |
| SEC-017     | Chargement d image distante              |
| SEC-018     | Acces Node.js depuis le renderer         |
| SEC-019     | Acces direct a SQLite depuis le renderer |
| SEC-020     | Message IPC invalide                     |
| SEC-021     | Message IPC non autorise                 |
| SEC-022     | JavaScript embarque dans le PDF          |
| SEC-023     | Action automatique PDF interdite         |
| SEC-024     | Piece jointe PDF non autorisee           |
| SEC-025     | Tentative de transmission externe        |

#### 17.5.14. Confidentialite

| Identifiant | Definition du scenario                     |
| ----------- | ------------------------------------------ |
| CONF-001    | Annotation privee                          |
| CONF-002    | Note interne confidentielle                |
| CONF-003    | Metadonnee privee du projet                |
| CONF-004    | Identifiant interne confidentiel           |
| CONF-005    | Chemin personnel dans les metadonnees      |
| CONF-006    | Nom utilisateur dans les journaux          |
| CONF-007    | Contenu du manuscrit dans les journaux     |
| CONF-008    | Secret dans un message erreur              |
| CONF-009    | Ressource privee non selectionnee          |
| CONF-010    | Donnee provenant d un autre projet         |
| CONF-011    | Information privee dans le rapport         |
| CONF-012    | Corpus genere detecte par Git              |
| CONF-013    | PDF experimental detecte par Git           |
| CONF-014    | Preuve contenant du texte detectee par Git |
| CONF-015    | Tentative d utilisation de manuscrit reel  |

#### 17.5.15. Limites techniques

| Identifiant | Definition du scenario                   |
| ----------- | ---------------------------------------- |
| LIM-001     | RS-DOC juste sous 128 Mio                |
| LIM-002     | RS-DOC de 128 Mio                        |
| LIM-003     | RS-DOC au-dessus de 128 Mio              |
| LIM-004     | Nombre de blocs juste sous 100000        |
| LIM-005     | Nombre de blocs egal a 100000            |
| LIM-006     | Nombre de blocs superieur a 100000       |
| LIM-007     | Profondeur juste sous 128                |
| LIM-008     | Profondeur egale a 128                   |
| LIM-009     | Profondeur superieure a 128              |
| LIM-010     | Nombre de ressources juste sous 1000     |
| LIM-011     | Nombre de ressources egal a 1000         |
| LIM-012     | Nombre de ressources superieur a 1000    |
| LIM-013     | Ressource juste sous 64 Mio              |
| LIM-014     | Ressource de 64 Mio                      |
| LIM-015     | Ressource au-dessus de 64 Mio            |
| LIM-016     | Ressources cumulees juste sous 512 Mio   |
| LIM-017     | Ressources cumulees de 512 Mio           |
| LIM-018     | Ressources cumulees au-dessus de 512 Mio |
| LIM-019     | Image juste sous 50 megapixels           |
| LIM-020     | Image de 50 megapixels                   |
| LIM-021     | Image au-dessus de 50 megapixels         |
| LIM-022     | HTML juste sous 256 Mio                  |
| LIM-023     | HTML de 256 Mio                          |
| LIM-024     | HTML au-dessus de 256 Mio                |
| LIM-025     | PDF juste sous 512 Mio                   |
| LIM-026     | PDF de 512 Mio                           |
| LIM-027     | PDF au-dessus de 512 Mio                 |
| LIM-028     | Document de 9999 pages                   |
| LIM-029     | Document de 10000 pages                  |
| LIM-030     | Document de 10001 pages                  |

#### 17.5.16. Publication transactionnelle

| Identifiant | Definition du scenario                   |
| ----------- | ---------------------------------------- |
| TRX-001     | Destination existante sans autorisation  |
| TRX-002     | Publication vers destination absente     |
| TRX-003     | Remplacement explicitement autorise      |
| TRX-004     | Remplacement explicitement refuse        |
| TRX-005     | Annulation avant generation              |
| TRX-006     | Annulation avant publication             |
| TRX-007     | Validation du fichier temporaire refusee |
| TRX-008     | Destination modifiee apres confirmation  |
| TRX-009     | Destination creee pendant generation     |
| TRX-010     | Echec de publication                     |
| TRX-011     | Empreinte finale incorrecte              |
| TRX-012     | Nettoyage apres publication valide       |

#### 17.5.17. Interruptions et recuperation

| Identifiant | Definition du scenario                   |
| ----------- | ---------------------------------------- |
| INT-001     | Interruption brutale pendant generation  |
| INT-002     | Interruption pendant lecture             |
| INT-003     | Interruption pendant analyse             |
| INT-004     | Interruption pendant construction HTML   |
| INT-005     | Interruption pendant ecriture temporaire |
| INT-006     | Interruption pendant validation          |
| INT-007     | Interruption avant publication           |
| INT-008     | Interruption pendant publication         |
| INT-009     | Interruption apres publication           |
| INT-010     | Interruption pendant verification finale |
| INT-011     | Interruption pendant nettoyage           |
| INT-012     | Interruption pendant recuperation        |

#### 17.5.18. Erreurs techniques

| Identifiant | Definition du scenario           |
| ----------- | -------------------------------- |
| ERR-001     | Erreur de lecture SQLite         |
| ERR-002     | Erreur de lecture de ressource   |
| ERR-003     | Erreur de validation RS-DOC      |
| ERR-004     | Erreur de construction HTML      |
| ERR-005     | Erreur du moteur Chromium        |
| ERR-006     | Erreur de generation PDF         |
| ERR-007     | Erreur ecriture temporaire       |
| ERR-008     | Espace disque insuffisant        |
| ERR-009     | Destination verrouillee          |
| ERR-010     | Erreur du validateur independant |
| ERR-011     | Erreur de publication            |
| ERR-012     | Erreur de nettoyage              |

#### 17.5.19. Concurrence

| Identifiant | Definition du scenario                    |
| ----------- | ----------------------------------------- |
| CONC-001    | Deux exports vers destinations distinctes |
| CONC-002    | Deux exports vers une meme destination    |
| CONC-003    | Trois exports simultanes                  |
| CONC-004    | Modification du manuscrit pendant export  |
| CONC-005    | Modification de ressource pendant export  |
| CONC-006    | Suppression externe de destination        |
| CONC-007    | Creation externe de destination           |
| CONC-008    | Modification externe de destination       |
| CONC-009    | Annulation d un export parmi plusieurs    |
| CONC-010    | Echec d un export parmi plusieurs         |

#### 17.5.20. Performances

| Identifiant | Definition du scenario   |
| ----------- | ------------------------ |
| PERF-001    | Manuscrit de 1000 mots   |
| PERF-002    | Manuscrit de 10000 mots  |
| PERF-003    | Manuscrit de 25000 mots  |
| PERF-004    | Manuscrit de 50000 mots  |
| PERF-005    | Manuscrit de 100000 mots |
| PERF-006    | Manuscrit de 250000 mots |

Les variantes sont des definitions documentaires.
Les donnees physiques, oracles, conditions exactes,
resultats attendus et procedures restent a preparer.

Les scenarios negatifs doivent etre confines
dans un environnement local et isole.

Aucune execution experimentale autorisee.

### 17.6. État de préparation

- Corpus définis au niveau documentaire.
- Corpus physiques non générés.
- Empreintes expérimentales non calculées.
- Oracles indépendants non implémentés.
- Autorisation expérimentale : non.

## 18. Génération des données

### 18.1. Principes généraux

La génération des données expérimentales doit être locale,
reproductible, contrôlée et indépendante du moteur PDF.

Les règles EXP-001 à EXP-024 du référentiel commun
restent applicables.

Les 30 règles suivantes sont obligatoires
lorsqu’elles sont applicables au corpus concerné.

### 18.2. Origine et confidentialité

| Identifiant | Règle                           | Prescription                                                                                 |
| ----------- | ------------------------------- | -------------------------------------------------------------------------------------------- |
| GEN-001     | Données fictives                | Utiliser exclusivement des données fictives ou synthétiques.                                 |
| GEN-002     | Manuscrits réels interdits      | Ne jamais utiliser de manuscrit réel, même partiellement anonymisé.                          |
| GEN-003     | Données personnelles interdites | Ne pas incorporer de données personnelles réelles, secrets ou identifiants privés.           |
| GEN-004     | Génération locale               | Générer les corpus sans service distant ni API externe.                                      |
| GEN-005     | Transmission interdite          | Ne transmettre aucun contenu expérimental, même fictif, via Git ou un autre service externe. |

### 18.3. Reproductibilité

| Identifiant | Règle                            | Prescription                                                                                      |
| ----------- | -------------------------------- | ------------------------------------------------------------------------------------------------- |
| GEN-006     | Graine déterministe              | Attribuer une graine explicite à chaque génération pseudo-aléatoire.                              |
| GEN-007     | Version du générateur            | Enregistrer la version et l’empreinte du générateur utilisé.                                      |
| GEN-008     | Environnement identifié          | Enregistrer les versions effectives des outils et dépendances.                                    |
| GEN-009     | Paramètres explicites            | Conserver tous les paramètres nécessaires à la reproduction du corpus.                            |
| GEN-010     | Vérification de reproductibilité | Comparer les données canoniques et leurs empreintes après régénération dans les mêmes conditions. |

### 18.4. Construction des corpus

| Identifiant | Règle                    | Prescription                                                                                  |
| ----------- | ------------------------ | --------------------------------------------------------------------------------------------- |
| GEN-011     | Identifiant stable       | Associer chaque corpus, manuscrit et variante à son identifiant documentaire.                 |
| GEN-012     | Structure documentaire   | Construire les chapitres, scènes, paragraphes et autres blocs selon une définition explicite. |
| GEN-013     | Taille contrôlée         | Mesurer les mots, caractères, blocs, ressources et tailles binaires selon le scénario.        |
| GEN-014     | Ressources graphiques    | Utiliser des images synthétiques locales et des polices dont les droits sont vérifiés.        |
| GEN-015     | Couverture des variantes | Associer chaque variante à une définition de génération et à ses conditions particulières.    |

### 18.5. Références indépendantes

| Identifiant | Règle                  | Prescription                                                                          |
| ----------- | ---------------------- | ------------------------------------------------------------------------------------- |
| GEN-016     | Référence textuelle    | Produire le texte attendu indépendamment du convertisseur RS-DOC vers HTML.           |
| GEN-017     | Référence structurelle | Enregistrer l’ordre logique attendu des chapitres, scènes, blocs et cellules.         |
| GEN-018     | Référence graphique    | Définir les propriétés attendues des images, styles, polices et dimensions.           |
| GEN-019     | Référence de sécurité  | Définir les opérations interdites et les marqueurs confidentiels synthétiques.        |
| GEN-020     | Référence figée        | Calculer les empreintes des références attendues avant toute exécution de validation. |

### 18.6. Génération des anomalies

| Identifiant | Règle                     | Prescription                                                                            |
| ----------- | ------------------------- | --------------------------------------------------------------------------------------- |
| GEN-021     | Corpus négatifs distincts | Séparer les corpus valides des corpus volontairement invalides.                         |
| GEN-022     | Mutation contrôlée        | Documenter précisément chaque modification volontaire introduisant une anomalie.        |
| GEN-023     | Limites exactes           | Produire les cas immédiatement inférieurs, égaux et supérieurs aux limites applicables. |
| GEN-024     | Isolation des scénarios   | Exécuter les futurs scénarios dangereux dans un environnement local confiné.            |
| GEN-025     | Résultat négatif attendu  | Définir le comportement attendu avant toute exécution du scénario négatif.              |

### 18.7. Stockage et traçabilité

| Identifiant | Règle                     | Prescription                                                                                                        |
| ----------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| GEN-026     | Manifeste local           | Associer chaque corpus physique à un manifeste de génération versionné.                                             |
| GEN-027     | Empreintes SHA-256        | Calculer les empreintes des fichiers sources, ressources et références attendues.                                   |
| GEN-028     | Protection des références | Interdire leur modification silencieuse après validation du corpus.                                                 |
| GEN-029     | Exclusion Git             | Vérifier que les corpus physiques, sorties et preuves contenant du contenu expérimental ne sont pas suivis par Git. |
| GEN-030     | Contrôle préalable        | Interdire les essais de validation tant que les corpus et leurs références ne sont pas approuvés.                   |

### 18.8. Organisation des fichiers expérimentaux

Structure candidate :

```text
prototypes/poc-14a-pdf-export/
├── docs/
├── src/
├── tests/
├── fixtures/
│   ├── generators/
│   ├── definitions/
│   ├── generated/
│   ├── expected/
│   ├── invalid/
│   └── resources/
├── outputs/
└── evidence/
```

Les générateurs et définitions sans contenu expérimental
peuvent être versionnés après contrôle.

Les données physiques, ressources expérimentales,
références contenant du texte, PDF générés et preuves
contenant du contenu expérimental restent locaux.

Les exclusions Git devront être configurées et testées
avant toute génération physique.

Cette arborescence est documentaire à ce stade.

### 18.9. Manifeste de génération

Chaque corpus physique doit posséder un manifeste local.

| Champ            | Description                           |
| ---------------- | ------------------------------------- |
| schemaVersion    | Version du schéma du manifeste        |
| corpusId         | Identifiant du corpus                 |
| manuscriptId     | Identifiant NAT éventuel              |
| variantIds       | Identifiants des variantes associées  |
| generatorVersion | Version du générateur                 |
| generatorSha256  | Empreinte du générateur               |
| seed             | Graine déterministe, si applicable    |
| parameters       | Paramètres de génération              |
| environment      | Environnement logiciel et matériel    |
| createdAt        | Date de génération                    |
| classification   | Classification expérimentale          |
| expectedValidity | Validité attendue                     |
| expectedOutcome  | Comportement attendu                  |
| wordCount        | Nombre de mots                        |
| characterCount   | Nombre de caractères                  |
| blockCount       | Nombre de blocs                       |
| resourceCount    | Nombre de ressources                  |
| totalBytes       | Taille totale des données             |
| files            | Inventaire et empreintes des fichiers |
| oracleReferences | Références indépendantes associées    |

Le schéma JSON définitif et sa validation Zod
seront implémentés pendant la préparation technique.

Les champs non applicables doivent être explicitement
identifiés selon le schéma retenu.

Le manifeste ne contient aucun secret ni chemin
personnel absolu non nécessaire.

### 18.10. Comptage des données

- Définir la méthode de comptage des mots.
- Enregistrer la version de cette méthode.
- Distinguer mots, points de code et unités UTF-16.
- Mesurer les tailles binaires en octets.
- Utiliser 1 Mio = 1048576 octets.
- Mesurer les blocs selon le schéma RS-DOC.
- Mesurer les pixels par largeur multipliée par hauteur.
- Vérifier indépendamment les quantités annoncées.

Les nombres de mots NAT constituent des cibles.
Les écarts éventuels devront être documentés.

Les limites techniques exactes ne peuvent pas être
remplacées par des approximations de comptage.

### 18.11. Déroulement de la génération

1. Sélectionner la définition du corpus.
2. Vérifier les prérequis et exclusions Git.
3. Fixer les paramètres et la graine.
4. Générer les données sources locales.
5. Construire les références indépendantes.
6. Générer les variantes négatives séparément.
7. Vérifier les tailles et structures attendues.
8. Calculer les empreintes SHA-256.
9. Construire le manifeste de génération.
10. Vérifier la reproductibilité.
11. Contrôler la confidentialité.
12. Soumettre le corpus à validation.

### 18.12. Contrôles de reproductibilité

Les comparaisons doivent distinguer :

- Les données sources canoniques.
- Les références attendues.
- Les ressources binaires.
- Les métadonnées variables de génération.
- Les fichiers PDF produits ultérieurement.

Les métadonnées variables, notamment les dates,
doivent être identifiées séparément.

Toute exclusion de la comparaison canonique doit
être définie et justifiée avant les essais.

La reproductibilité sémantique et visuelle du PDF
ne suppose pas nécessairement une identité binaire.

### 18.13. État documentaire

- Règles de génération définies : 30.
- Domaines de génération : 6.
- Générateurs implémentés : 0.
- Corpus physiques générés : 0.
- Manifestes physiques créés : 0.
- Références indépendantes générées : 0.
- Autorisation expérimentale : non.

Les règles détaillées de génération de chaque variante
restent à compléter avant les essais.

## 19. Intégrité des données

### 19.1. Principes d independance

Les oracles ne doivent pas reproduire les erreurs
du moteur de generation.

Les resultats attendus sont etablis avant experimentation.
Le moteur PDF ne peut pas produire seul son propre oracle.

Une verification independante doit examiner les artefacts
effectivement produits et non uniquement les valeurs
retournees par le moteur.

### 19.2. Inventaire des oracles

| Identifiant | Oracle                 |
| ----------- | ---------------------- |
| ORA-001     | Fidelite textuelle     |
| ORA-002     | Ordre documentaire     |
| ORA-003     | Structure documentaire |
| ORA-004     | Unicode                |
| ORA-005     | Styles                 |
| ORA-006     | Dimensions             |
| ORA-007     | Geometrie              |
| ORA-008     | Pagination             |
| ORA-009     | Polices                |
| ORA-010     | Listes                 |
| ORA-011     | Tableaux               |
| ORA-012     | Illustrations          |
| ORA-013     | Metadonnees            |
| ORA-014     | Structure PDF          |
| ORA-015     | Rendu visuel           |
| ORA-016     | Integrite des sources  |
| ORA-017     | Publication            |
| ORA-018     | Securite               |
| ORA-019     | Confidentialite        |
| ORA-020     | Recuperation           |

### 19.3. Fiches des oracles independants

#### 19.3.1. ORA-001 — Fidelite textuelle

- Reference : Texte attendu produit independamment du moteur PDF.
- Methode : Extraction PDF.js et comparaison avec le texte de reference.
- Resultat attendu : 100 % du texte obligatoire conserve, sans ajout ni suppression involontaire.
- Independance : Ne pas reutiliser le convertisseur RS-DOC vers HTML pour produire le texte attendu.
- Etat : defini, non implemente, non execute.

#### 19.3.2. ORA-002 — Ordre documentaire

- Reference : Sequence attendue des blocs et fragments textuels.
- Methode : Reconstruction de l ordre logique puis comparaison des sequences.
- Resultat attendu : Aucune inversion, omission ou duplication involontaire.
- Independance : Sequence de reference construite avant generation du PDF.
- Etat : defini, non implemente, non execute.

#### 19.3.3. ORA-003 — Structure documentaire

- Reference : Inventaire attendu des chapitres, scenes, titres et paragraphes.
- Methode : Comparaison des structures observables, positions et limites de blocs.
- Resultat attendu : Toutes les structures obligatoires sont representees correctement.
- Independance : Ne pas utiliser uniquement le DOM genere par le moteur.
- Etat : defini, non implemente, non execute.

#### 19.3.4. ORA-004 — Unicode

- Reference : Sequences Unicode attendues et repertoire de caracteres.
- Methode : Comparaison des points de code et inspection des correspondances Unicode du PDF.
- Resultat attendu : Aucune substitution, disparition ou alteration obligatoire.
- Independance : Utiliser des sequences attendues definies avant exportation.
- Etat : defini, non implemente, non execute.

#### 19.3.5. ORA-005 — Styles

- Reference : Inventaire des styles compatibles et de leurs valeurs attendues.
- Methode : Inspection des operateurs PDF, polices, couleurs, geometrie et rendu.
- Resultat attendu : Tous les styles obligatoires compatibles sont restitues.
- Independance : Ne pas considerer la presence d une regle CSS comme une preuve de rendu.
- Etat : defini, non implemente, non execute.

#### 19.3.6. ORA-006 — Dimensions

- Reference : Profil PDF-A5-SIMPLE-V1.
- Methode : Lecture independante des dimensions, rotations et zones de page.
- Resultat attendu : Toutes les pages respectent le format A5 portrait et la tolerance approuvee.
- Independance : Mesurer les pages PDF et non les parametres transmis a Chromium.
- Etat : defini, non implemente, non execute.

#### 19.3.7. ORA-007 — Geometrie

- Reference : Zones autorisees pour le texte, les images et les elements repetes.
- Methode : Analyse des positions, transformations, limites de glyphes et zones de decoupage.
- Resultat attendu : Aucun debordement, chevauchement ou decoupage involontaire.
- Independance : Analyser le PDF produit et completer par le rendu rasterise.
- Etat : defini, non implemente, non execute.

#### 19.3.8. ORA-008 — Pagination

- Reference : Contraintes attendues de sauts, chapitres et numerotation.
- Methode : Analyse des pages, transitions, contenus et numeros.
- Resultat attendu : Sauts explicites respectes et aucune page blanche involontaire.
- Independance : Ne pas deduire le succes des seules regles CSS de pagination.
- Etat : defini, non implemente, non execute.

#### 19.3.9. ORA-009 — Polices

- Reference : Inventaire des polices autorisees, glyphes et restrictions de licence.
- Methode : Inspection Fontkit et analyse des ressources de police du PDF.
- Resultat attendu : Aucun glyphe obligatoire manquant ni incorporation interdite.
- Independance : Verifier les polices effectivement utilisees et incorporees.
- Etat : defini, non implemente, non execute.

#### 19.3.10. ORA-010 — Listes

- Reference : Sequence des elements, niveaux et marqueurs attendus.
- Methode : Comparaison textuelle, geometrique et visuelle des listes.
- Resultat attendu : Tous les elements obligatoires sont presents dans le bon ordre.
- Independance : Reference issue des definitions du corpus et non du HTML genere.
- Etat : defini, non implemente, non execute.

#### 19.3.11. ORA-011 — Tableaux

- Reference : Matrice attendue des lignes, colonnes et cellules.
- Methode : Extraction positionnelle et comparaison avec la matrice de reference.
- Resultat attendu : 100 % du texte obligatoire des cellules conserve dans le bon ordre.
- Independance : Matrice attendue construite sans le convertisseur PDF.
- Etat : defini, non implemente, non execute.

#### 19.3.12. ORA-012 — Illustrations

- Reference : Inventaire des ressources, proportions, ordre et legendes.
- Methode : Inspection des objets graphiques et comparaison du rendu.
- Resultat attendu : Images obligatoires visibles, non tronquees et correctement positionnees.
- Independance : Utiliser les ressources sources et les proportions attendues.
- Etat : defini, non implemente, non execute.

#### 19.3.13. ORA-013 — Metadonnees

- Reference : Liste explicite des champs autorises et valeurs attendues.
- Methode : Inspection du dictionnaire Info, des metadonnees XMP et autres objets pertinents.
- Resultat attendu : Champs autorises conformes et aucune donnee privee presente.
- Independance : Inspecter le fichier final plutot que les parametres du generateur.
- Etat : defini, non implemente, non execute.

#### 19.3.14. ORA-014 — Structure PDF

- Reference : Contraintes structurelles du format PDF et du profil experimental.
- Methode : Analyse avec qpdf et lecture independante avec PDF.js.
- Resultat attendu : Aucune erreur structurelle bloquante ni reparation necessaire.
- Independance : Validateurs distincts du moteur Electron printToPDF.
- Etat : defini, non implemente, non execute.

#### 19.3.15. ORA-015 — Rendu visuel

- Reference : Contraintes visuelles et references approuvees independamment.
- Methode : Rasterisation avec PDF.js et inspection dans un lecteur externe hors ligne.
- Resultat attendu : Texte visible, lisible, non masque et non tronque.
- Independance : Ne pas utiliser exclusivement une capture du renderer Chromium.
- Etat : defini, non implemente, non execute.

#### 19.3.16. ORA-016 — Integrite des sources

- Reference : Empreintes initiales des revisions, blocs et ressources.
- Methode : Comparaison SHA-256 et verification des invariants SQLite.
- Resultat attendu : Aucune modification non autorisee des sources.
- Independance : Capturer les empreintes avant lancement du moteur PDF.
- Etat : defini, non implemente, non execute.

#### 19.3.17. ORA-017 — Publication

- Reference : Etat initial de la destination et autorisation de remplacement.
- Methode : Inspection du systeme de fichiers, des empreintes et du journal.
- Resultat attendu : Aucun remplacement non autorise ni fichier invalide publie.
- Independance : Observer les fichiers reels sans se limiter au statut retourne par le moteur.
- Etat : defini, non implemente, non execute.

#### 19.3.18. ORA-018 — Securite

- Reference : Liste des operations, ressources et comportements interdits.
- Methode : Observation des acces, tentatives reseau, IPC et objets actifs PDF.
- Resultat attendu : Aucune execution active interdite ni transmission externe.
- Independance : Instrumentation externe au composant controle et environnement isole.
- Etat : defini, non implemente, non execute.

#### 19.3.19. ORA-019 — Confidentialite

- Reference : Inventaire des donnees autorisees et marqueurs confidentiels synthetiques.
- Methode : Inspection des PDF, rapports, journaux, fichiers temporaires et etat Git.
- Resultat attendu : Aucune donnee confidentielle non autorisee dans les sorties controlees.
- Independance : Marqueurs definis avant exportation et recherches independantes.
- Etat : defini, non implemente, non execute.

#### 19.3.20. ORA-020 — Recuperation

- Reference : Etat initial valide et etats finaux autorises.
- Methode : Injection de pannes, redemarrage et inspection des fichiers et du journal.
- Resultat attendu : Etat coherent recupere sans perte de source ni destruction de destination valide.
- Independance : Verifier l etat persistant apres redemarrage et non uniquement les messages applicatifs.
- Etat : defini, non implemente, non execute.

### 19.4. Regles de comparaison textuelle

Principes (inchangés) : conserver les caractères significatifs, les
espaces insécables, les retours explicites et les paragraphes vides ;
distinguer retours de mise en page, en-têtes et pieds, marqueurs
générés et texte source ; ne masquer aucune omission par une
normalisation. Une ambiguïté non résolue ne constitue pas un succès.

Transformations de comparaison autorisées (validate.ts, expected.ts ; T8 ajoutée le 08/12/2026 après la campagne Windows),
chacune éprouvée par des essais positifs et négatifs :

| Règle | Transformation                                                                                                                                                                                                                 | Justification                                                                    | Essais                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------- |
| T1    | Ligatures U+FB00 à U+FB06 décomposées des deux côtés                                                                                                                                                                           | Une police peut produire une ligature d’un glyphe                                | UNI-007, NAT-004                   |
| T2    | Normalisation NFC ; caractère précomposé rendu en base + diacritiques accepté                                                                                                                                                  | Forme canonique identique                                                        | UNI-012 à UNI-014                  |
| T3    | Espace insécable, fine, U+202F ↔ espace ; U+2011 ↔ U+2010 ou « - » ; espace rendue par déplacement ou étirée par la justification                                                                                              | Glyphe d’espace ou simple avance selon le moteur                                 | TXT-009 à TXT-011, UNI-011         |
| T4    | Retours de mise en page ignorés ; une espace attendue peut être absorbée en fin de ligne                                                                                                                                       | Coupure de ligne propre au rendu                                                 | TXT-022, PAG-001                   |
| T5    | Tabulation ↔ écart sans glyphe d’au moins 0,2 em ; tabulation en fin de ligne absorbée                                                                                                                                         | La tabulation est une avance                                                     | TXT-012                            |
| T6    | Texte de droite à gauche comparé par segment visuel inversé, niveaux résolus par l’oracle (UAX 9 simplifié)                                                                                                                    | Ordre visuel ≠ ordre logique                                                     | UNI-018, NAT-004, NAT-010          |
| T8    | Glyphe sans correspondance Unicode (U+0000 ou vide) admis seulement pour une suite de graphèmes entièrement déclarés sans glyphe Noto Serif dans le rapport, au plus un glyphe par caractère déclaré ; compté (unmappedGlyphs) | Police de secours du système sans table ToUnicode (émojis composés sous Windows) | unmapped.test.ts, UNI-018, NAT-004 |
| T7    | Formes de présentation arabes normalisées NFKC                                                                                                                                                                                 | Formes contextuelles du rendu                                                    | UNI-018                            |

Contrôles complémentaires (ce que le texte seul ne prouve pas) :

- Retours explicites consécutifs : lignes vides déduites de l’interligne.
- Marques : graisse et italique par le nom de police, soulignement,
  rature et surlignage par les filets dessinés (STY).
- Géométrie G1 : étendue d’encre = avance − 0,75 pt, plus TOL-003
  (0,25 mm) ; zone imprimable, découpe, superposition de glyphes.
- Rendu visuel : page rendue par pdf.js (échelle 0,5) ; encre hors
  marges, page à contenu sans encre.
- Classification des écarts : duplication (PDF-014), ordre (PDF-015),
  absence (PDF-013), correspondance Unicode (PDF-016).

### 19.5. Validation des oracles

Chaque oracle doit lui-meme etre valide avant utilisation.

- Cas positifs connus.
- Cas negatifs connus.
- Cas aux limites.
- Detection des faux positifs.
- Detection des faux negatifs.
- Reproductibilite.
- Independance des donnees attendues.
- Tracabilite vers les criteres et procedures.

Les fichiers volontairement non conformes doivent
etre rejetes par les oracles concernes.

### 19.6. Combinaison des resultats

Un oracle peut retourner les etats suivants :

- Conforme.
- Non conforme.
- Indetermine.
- Non applicable, avec justification.
- Erreur technique.

Un resultat obligatoire non conforme, indetermine
ou en erreur technique bloque la validation.

Un resultat non applicable ne peut pas neutraliser
un critere obligatoire applicable au scenario.

Les resultats des oracles ne sont pas compenses
par une moyenne ou un score global.

### 19.7. Etat documentaire

- Oracles définis : 20.
- Oracles implémentés : 20 (validate.ts, expected.ts, extract.ts, pages.ts, essais).
- Oracles exécutés : 20 (campagne Linux du 08/12/2026 ; campagne Windows à exécuter).
- Tolérances numériques et règles T1 à T7, G1 : finalisées (§ 19.4).
- Autorisation expérimentale : oui (08/12/2026).

### 19.8. Invariants complémentaires

Les invariants suivants complètent les vingt oracles.
Ils sont obligatoires lorsqu’ils sont applicables.

Une violation obligatoire interdit la réception du scénario.

#### 19.8.1. Intégrité des sources

| Identifiant | Invariant             | Prescription                                                               |
| ----------- | --------------------- | -------------------------------------------------------------------------- |
| INV-001     | Révision immuable     | Ne jamais modifier la révision source pendant un export.                   |
| INV-002     | Blocs sources         | Préserver le contenu, les identifiants et les empreintes des blocs.        |
| INV-003     | Ressources originales | Ne jamais modifier les ressources graphiques ou typographiques originales. |
| INV-004     | Manuscrit actif       | Ne pas modifier le manuscrit actif ni sa sélection de révision.            |
| INV-005     | Lecture cohérente     | Exporter exclusivement depuis un état documentaire cohérent et identifié.  |

#### 19.8.2. Cohérence documentaire

| Identifiant | Invariant              | Prescription                                                                       |
| ----------- | ---------------------- | ---------------------------------------------------------------------------------- |
| INV-006     | Appartenance au projet | Vérifier les relations entre projet, manuscrit, révision et ressources.            |
| INV-007     | Validation RS-DOC      | Rejeter toute structure source invalide ou non prise en charge.                    |
| INV-008     | Identifiants uniques   | Détecter les identifiants dupliqués et références incohérentes.                    |
| INV-009     | Ordre des blocs        | Préserver la séquence documentaire de la révision sélectionnée.                    |
| INV-010     | Isolation interprojets | Interdire toute incorporation de données provenant d’un autre projet non autorisé. |

#### 19.8.3. Fidélité du contenu

| Identifiant | Invariant                | Prescription                                                                                           |
| ----------- | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| INV-011     | Texte intégral           | Préserver 100 % du texte obligatoire exportable.                                                       |
| INV-012     | Absence de duplication   | Interdire toute duplication involontaire du contenu source.                                            |
| INV-013     | Caractères significatifs | Préserver les caractères, espaces et retours significatifs selon les règles de comparaison approuvées. |
| INV-014     | Structures obligatoires  | Préserver les chapitres, scènes, paragraphes, listes et cellules compatibles.                          |
| INV-015     | Pertes déclarées         | Détecter toute perte et bloquer toute perte obligatoire avant publication.                             |

#### 19.8.4. Intégrité graphique

| Identifiant | Invariant                | Prescription                                                          |
| ----------- | ------------------------ | --------------------------------------------------------------------- |
| INV-016     | Dimensions des pages     | Respecter le profil A5 portrait sur toutes les pages.                 |
| INV-017     | Zone de composition      | Maintenir les éléments dans leurs zones autorisées.                   |
| INV-018     | Absence de troncature    | Ne tronquer aucun texte ni élément graphique obligatoire.             |
| INV-019     | Absence de chevauchement | Interdire les chevauchements involontaires affectant le contenu.      |
| INV-020     | Polices et illustrations | Préserver la lisibilité, les proportions et les glyphes obligatoires. |

#### 19.8.5. Validité du PDF

| Identifiant | Invariant                 | Prescription                                                                     |
| ----------- | ------------------------- | -------------------------------------------------------------------------------- |
| INV-021     | Structure PDF             | Vérifier la structure du PDF avec un validateur indépendant.                     |
| INV-022     | Ouverture sans réparation | Rejeter tout PDF nécessitant une réparation structurelle.                        |
| INV-023     | Pages valides             | Vérifier le nombre, les dimensions et les références des pages.                  |
| INV-024     | Contenu observable        | Contrôler le contenu extrait et son rendu visuel effectif.                       |
| INV-025     | Validation obligatoire    | Interdire la publication si un contrôle obligatoire échoue ou reste indéterminé. |

#### 19.8.6. Publication transactionnelle

| Identifiant | Invariant                   | Prescription                                                                         |
| ----------- | --------------------------- | ------------------------------------------------------------------------------------ |
| INV-026     | Fichier temporaire          | Générer le PDF dans un emplacement temporaire contrôlé.                              |
| INV-027     | Même volume                 | Préparer la publication sur le même volume que la destination finale.                |
| INV-028     | Protection des destinations | Ne remplacer aucun fichier existant sans autorisation explicite et toujours valable. |
| INV-029     | Contrôle de concurrence     | Détecter les changements de destination et empêcher tout remplacement non autorisé.  |
| INV-030     | Vérification finale         | Comparer l’empreinte du fichier publié à celle du fichier temporaire validé.         |

#### 19.8.7. Sécurité et confidentialité

| Identifiant | Invariant                | Prescription                                                                                                      |
| ----------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| INV-031     | Absence de transmission  | Interdire toute transmission externe de contenu expérimental.                                                     |
| INV-032     | Contenus actifs          | Interdire les scripts, actions automatiques et pièces jointes non autorisées dans le PDF.                         |
| INV-033     | Ressources distantes     | Interdire le chargement de ressources distantes pendant la génération.                                            |
| INV-034     | Données privées          | Exclure les annotations privées et informations confidentielles non autorisées.                                   |
| INV-035     | Protection des artefacts | Protéger les fichiers temporaires, rapports, journaux et preuves contre les accès et transmissions non autorisés. |

#### 19.8.8. Récupération et traçabilité

| Identifiant | Invariant              | Prescription                                                                                     |
| ----------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| INV-036     | Journal persistant     | Enregistrer les transitions nécessaires à la récupération des opérations.                        |
| INV-037     | Interruption brutale   | Préserver les sources et les destinations valides après interruption.                            |
| INV-038     | Récupération répétable | Permettre une récupération idempotente après plusieurs interruptions successives.                |
| INV-039     | Nettoyage contrôlé     | Supprimer uniquement les artefacts temporaires identifiés et devenus inutiles.                   |
| INV-040     | Traçabilité finale     | Conserver les résultats, anomalies, empreintes et décisions selon les règles de confidentialité. |

### 19.9. Limites techniques candidates

Les limites sont exprimées dans leurs unités exactes.
Elles devront être confirmées par les expérimentations.

| Identifiant | Ressource               |   Maximum | Unité      | Variantes         |
| ----------- | ----------------------- | --------: | ---------- | ----------------- |
| MAX-001     | Document RS-DOC         | 134217728 | octets     | LIM-001 à LIM-003 |
| MAX-002     | Nombre de blocs         |    100000 | blocs      | LIM-004 à LIM-006 |
| MAX-003     | Profondeur structurelle |       128 | niveaux    | LIM-007 à LIM-009 |
| MAX-004     | Nombre de ressources    |      1000 | ressources | LIM-010 à LIM-012 |
| MAX-005     | Ressource individuelle  |  67108864 | octets     | LIM-013 à LIM-015 |
| MAX-006     | Ressources cumulées     | 536870912 | octets     | LIM-016 à LIM-018 |
| MAX-007     | Pixels par image        |  50000000 | pixels     | LIM-019 à LIM-021 |
| MAX-008     | Document HTML           | 268435456 | octets     | LIM-022 à LIM-024 |
| MAX-009     | Fichier PDF             | 536870912 | octets     | LIM-025 à LIM-027 |
| MAX-010     | Nombre de pages         |     10000 | pages      | LIM-028 à LIM-030 |

### 19.10. Comportements aux limites

| Situation                       | Comportement attendu         |
| ------------------------------- | ---------------------------- |
| Valeur maximale moins une unité | Admissible pour cette limite |
| Valeur maximale exacte          | Admissible pour cette limite |
| Valeur maximale plus une unité  | Rejet contrôlé               |
| Valeur négative ou incohérente  | Rejet contrôlé               |
| Mesure impossible               | Blocage et diagnostic        |

Une valeur admissible ne garantit pas la réussite globale.
Toutes les autres contraintes restent applicables.

Les essais aux limites peuvent être réalisés séparément
au niveau des validateurs lorsque les autres limites
empêchent de construire un document global admissible.

Les essais isolés ne remplacent pas les essais intégrés.

Le dépassement doit être détecté avant publication.
La détection doit intervenir le plus tôt possible.

Les ressources doivent être contrôlées avant décodage
complet lorsque leurs caractéristiques sont accessibles.

Les calculs de taille et de pixels doivent prévenir
les débordements numériques.

### 19.11. Profil géométrique de référence

| Paramètre        | Valeur | Unité |
| ---------------- | -----: | ----- |
| Largeur de page  |    148 | mm    |
| Hauteur de page  |    210 | mm    |
| Marge supérieure |     18 | mm    |
| Marge inférieure |     20 | mm    |
| Marge gauche     |     15 | mm    |
| Marge droite     |     15 | mm    |
| Largeur utile    |    118 | mm    |
| Hauteur utile    |    172 | mm    |

Profil : PDF-A5-SIMPLE-V1.

Orientation : portrait.

Conversion : 1 pouce = 25,4 mm = 72 points PDF.

### 19.12. Tolérances candidates

| Identifiant | Mesure                     | Tolérance    |
| ----------- | -------------------------- | ------------ |
| TOL-001     | Largeur de page            | ±0,5 mm      |
| TOL-002     | Hauteur de page            | ±0,5 mm      |
| TOL-003     | Mesure géométrique         | 0,25 mm      |
| TOL-004     | Texte obligatoire perdu    | 0 caractère  |
| TOL-005     | Duplication involontaire   | 0 occurrence |
| TOL-006     | Troncature réelle          | 0 occurrence |
| TOL-007     | Chevauchement involontaire | 0 occurrence |
| TOL-008     | Modification non autorisée | 0 occurrence |

Les tolérances géométriques concernent les mesures.
Elles ne constituent pas une autorisation de débordement.

Une troncature réelle reste interdite, quelle que soit
sa dimension mesurée.

Les en-têtes et pieds de page disposent de zones
distinctes de la zone principale de composition.
Leurs dimensions exactes restent à définir.

### 19.13. Vérification des empreintes

Avant exportation :

- Identifier la révision source.
- Calculer les empreintes des blocs et ressources concernés.
- Identifier la destination et son état initial.
- Enregistrer les autorisations applicables.

Avant publication :

- Vérifier la validité du PDF temporaire.
- Calculer son empreinte SHA-256.
- Vérifier la validité des autorisations.
- Contrôler les changements de destination.

Après publication :

- Vérifier l’empreinte du fichier final.
- Vérifier la préservation des sources.
- Contrôler le journal de publication.
- Nettoyer les artefacts devenus inutiles.

Les modifications techniques légitimes de SQLite,
notamment celles liées au WAL, doivent être distinguées
des modifications logiques des données sources.

Une comparaison binaire de la base active ne suffit pas
à établir son intégrité logique.

### 19.14. Publication et récupération

Les mécanismes de publication doivent être évalués
sur le système de fichiers Windows réellement utilisé.

Un simple contrôle d’existence suivi d’un renommage
ne constitue pas une protection suffisante contre
les modifications concurrentes de destination.

Le mécanisme retenu doit empêcher les remplacements
non autorisés, y compris entre contrôle et publication.

La récupération doit distinguer les opérations :

- Non commencées.
- En préparation.
- En génération.
- En validation.
- En publication.
- Publiées et non vérifiées.
- Terminées.
- Annulées.
- En échec.
- En récupération.

Le journal et les fichiers observés doivent permettre
de déterminer un état final autorisé.

Aucune garantie d’atomicité ou de durabilité ne sera
considérée acquise avant validation expérimentale.

### 19.15. État documentaire complémentaire

- Invariants définis : 40.
- Domaines : 8.
- Limites techniques : 10.
- Variantes aux limites associées : 30.
- Tolérances candidates : 8.
- Invariants implémentés : 0.
- Invariants vérifiés expérimentalement : 0.
- Autorisation expérimentale : non.

Les seuils et mécanismes candidats restent soumis
à approbation documentaire et validation expérimentale.

## 20. Préparation de l'expérimentation

### 20.1. Objet de la préparation

La préparation expérimentale garantit que les essais
sont exécutables, reproductibles, sûrs et traçables.

La validation documentaire du protocole ne constitue
pas une autorisation de lancer les essais de validation.

Les contrôles PREP sont obligatoires lorsqu’ils
sont applicables au scénario concerné.

Toute non-applicabilité doit être justifiée et approuvée.

### 20.2. Référentiels documentaires

| Identifiant | Contrôle              | Prescription                                                               | État       |
| ----------- | --------------------- | -------------------------------------------------------------------------- | ---------- |
| PREP-001    | Cahier des charges    | Identifier la version officielle applicable et les exigences concernées.   | À vérifier |
| PREP-002    | Plan de pilotage      | Identifier la version applicable et les objectifs du POC-14A.              | À vérifier |
| PREP-003    | Matrice de pilotage   | Vérifier les exigences, priorités, dépendances et conditions de réception. | À vérifier |
| PREP-004    | Conventions communes  | Vérifier la conformité aux conventions des prototypes.                     | À vérifier |
| PREP-005    | Règles expérimentales | Vérifier la conformité aux règles EXP-001 à EXP-024.                       | À vérifier |
| PREP-006    | Protocole approuvé    | Disposer des six documents complets, cohérents et approuvés.               | À vérifier |

### 20.3. Environnement matériel

| Identifiant | Contrôle               | Prescription                                                                 | État       |
| ----------- | ---------------------- | ---------------------------------------------------------------------------- | ---------- |
| PREP-007    | Processeur             | Identifier le modèle, l’architecture et les capacités du processeur.         | À vérifier |
| PREP-008    | Mémoire vive           | Mesurer la mémoire installée et disponible avant expérimentation.            | À vérifier |
| PREP-009    | Processeur graphique   | Identifier le GPU et le mode d’accélération graphique utilisé.               | À vérifier |
| PREP-010    | Stockage               | Identifier le support, le système de fichiers et le volume expérimental.     | À vérifier |
| PREP-011    | Espace disponible      | Vérifier la capacité nécessaire aux corpus, sorties et fichiers temporaires. | À vérifier |
| PREP-012    | Conditions matérielles | Documenter les conditions thermiques, énergétiques et la charge concurrente. | À vérifier |

### 20.4. Environnement logiciel

| Identifiant | Contrôle                | Prescription                                                                | État       |
| ----------- | ----------------------- | --------------------------------------------------------------------------- | ---------- |
| PREP-013    | Windows                 | Identifier la version, la compilation et l’architecture du système.         | À vérifier |
| PREP-014    | Node.js                 | Vérifier la version effective et sa compatibilité.                          | À vérifier |
| PREP-015    | pnpm                    | Vérifier la version exacte du gestionnaire de dépendances.                  | À vérifier |
| PREP-016    | Electron et Chromium    | Identifier les versions réellement utilisées par le prototype.              | À vérifier |
| PREP-017    | Configuration régionale | Identifier la langue, les paramètres régionaux et le fuseau horaire.        | À vérifier |
| PREP-018    | Lecteurs PDF            | Identifier les validateurs et lecteurs indépendants disponibles hors ligne. | À vérifier |

### 20.5. Dépendances techniques

| Identifiant | Contrôle                | Prescription                                                               | État       |
| ----------- | ----------------------- | -------------------------------------------------------------------------- | ---------- |
| PREP-019    | Versions exactes        | Figer les versions des dépendances directes retenues.                      | À vérifier |
| PREP-020    | Fichier de verrouillage | Vérifier et enregistrer l’empreinte du fichier pnpm-lock.yaml.             | À vérifier |
| PREP-021    | Compatibilité           | Vérifier la compatibilité des dépendances avec Node.js et Electron.        | À vérifier |
| PREP-022    | Licences                | Contrôler les licences des bibliothèques, outils et polices.               | À vérifier |
| PREP-023    | Vulnérabilités          | Contrôler les vulnérabilités et traiter les anomalies bloquantes.          | À vérifier |
| PREP-024    | Reproductibilité        | Vérifier une installation reproductible depuis le fichier de verrouillage. | À vérifier |

### 20.6. Sécurité et confidentialité

| Identifiant | Contrôle               | Prescription                                                                            | État       |
| ----------- | ---------------------- | --------------------------------------------------------------------------------------- | ---------- |
| PREP-025    | Isolation locale       | Préparer un environnement expérimental isolé des données réelles.                       | À vérifier |
| PREP-026    | Réseau                 | Vérifier le blocage des transmissions externes de contenu expérimental.                 | À vérifier |
| PREP-027    | Exclusions Git         | Vérifier les exclusions des corpus, sorties, ressources et preuves sensibles.           | À vérifier |
| PREP-028    | Permissions            | Vérifier les permissions des répertoires expérimentaux.                                 | À vérifier |
| PREP-029    | Configuration Electron | Vérifier le sandbox, contextIsolation, les IPC et la politique CSP.                     | À vérifier |
| PREP-030    | Contenus actifs        | Vérifier le confinement des scénarios contenant des données volontairement dangereuses. | À vérifier |

### 20.7. Corpus expérimentaux

| Identifiant | Contrôle                 | Prescription                                                       | État       |
| ----------- | ------------------------ | ------------------------------------------------------------------ | ---------- |
| PREP-031    | Inventaire               | Vérifier les 36 corpus et leurs classifications.                   | À vérifier |
| PREP-032    | Manuscrits fictifs       | Vérifier les dix manuscrits NAT et leurs tailles effectives.       | À vérifier |
| PREP-033    | Variantes spécialisées   | Vérifier les 338 variantes et leurs définitions exécutables.       | À vérifier |
| PREP-034    | Génération               | Vérifier la conformité aux trente règles GEN applicables.          | À vérifier |
| PREP-035    | Manifestes et empreintes | Vérifier les manifestes locaux et les empreintes SHA-256.          | À vérifier |
| PREP-036    | Références attendues     | Vérifier les références indépendantes et obtenir leur approbation. | À vérifier |

### 20.8. Oracles indépendants

| Identifiant | Contrôle               | Prescription                                                    | État       |
| ----------- | ---------------------- | --------------------------------------------------------------- | ---------- |
| PREP-037    | Implémentation         | Implémenter les vingt oracles et identifier leurs versions.     | À vérifier |
| PREP-038    | Indépendance           | Vérifier leur indépendance vis-à-vis du moteur de génération.   | À vérifier |
| PREP-039    | Cas positifs           | Qualifier les oracles sur des résultats connus conformes.       | À vérifier |
| PREP-040    | Cas négatifs           | Qualifier les oracles sur des résultats connus non conformes.   | À vérifier |
| PREP-041    | Cas aux limites        | Vérifier les tolérances et les comportements aux limites.       | À vérifier |
| PREP-042    | Résultats indéterminés | Vérifier le blocage des validations obligatoires indéterminées. | À vérifier |

### 20.9. Infrastructure expérimentale

| Identifiant | Contrôle                  | Prescription                                                          | État       |
| ----------- | ------------------------- | --------------------------------------------------------------------- | ---------- |
| PREP-043    | Répertoires               | Créer les répertoires expérimentaux et contrôler leur isolation.      | À vérifier |
| PREP-044    | Base expérimentale        | Préparer une base SQLite fictive et indépendante des données réelles. | À vérifier |
| PREP-045    | Moteur PDF                | Préparer le moteur de génération et son environnement isolé.          | À vérifier |
| PREP-046    | Publication               | Préparer les mécanismes candidats de publication et de récupération.  | À vérifier |
| PREP-047    | Injection de pannes       | Préparer les mécanismes contrôlés de simulation des erreurs.          | À vérifier |
| PREP-048    | Automatisation des essais | Préparer les commandes et procédures reproductibles des essais.       | À vérifier |

### 20.10. Mesures et preuves

| Identifiant | Contrôle                      | Prescription                                                                  | État       |
| ----------- | ----------------------------- | ----------------------------------------------------------------------------- | ---------- |
| PREP-049    | Mesure temporelle             | Vérifier les instruments de mesure des durées.                                | À vérifier |
| PREP-050    | Mesure mémoire                | Vérifier les instruments de mesure mémoire des processus concernés.           | À vérifier |
| PREP-051    | Conditions froides et chaudes | Définir les conditions initiales et les procédures de réinitialisation.       | À vérifier |
| PREP-052    | Répétitions                   | Vérifier les nombres de répétitions et les règles statistiques approuvées.    | À vérifier |
| PREP-053    | Collecte des preuves          | Préparer les identifiants, formats et emplacements des preuves.               | À vérifier |
| PREP-054    | Confidentialité des preuves   | Vérifier que seules les preuves expurgées autorisées peuvent être transmises. | À vérifier |

### 20.11. Autorisation expérimentale

| Identifiant | Contrôle                  | Prescription                                                             | État       |
| ----------- | ------------------------- | ------------------------------------------------------------------------ | ---------- |
| PREP-055    | Critères de validation    | Vérifier que tous les critères applicables sont mesurables et approuvés. | À vérifier |
| PREP-056    | Procédures expérimentales | Vérifier la présence des procédures exécutables et leur traçabilité.     | À vérifier |
| PREP-057    | Conditions d’arrêt        | Vérifier les mécanismes d’arrêt et de mise en sécurité.                  | À vérifier |
| PREP-058    | Anomalies bloquantes      | Vérifier l’absence d’anomalies bloquantes non résolues.                  | À vérifier |
| PREP-059    | Réception préparatoire    | Contrôler les résultats de préparation et les dépendances applicables.   | À vérifier |
| PREP-060    | Autorisation de l’auteur  | Obtenir une autorisation explicite avant les essais de validation.       | À vérifier |

### 20.12. États des contrôles préparatoires

| État           | Signification                             |
| -------------- | ----------------------------------------- |
| À vérifier     | Contrôle non effectué ou non documenté    |
| Conforme       | Contrôle satisfait avec preuve suffisante |
| Non conforme   | Contrôle effectué et non satisfait        |
| Indéterminé    | Résultat insuffisant pour conclure        |
| Non applicable | Exclusion justifiée et approuvée          |

Un contrôle obligatoire applicable doit être conforme.

Un contrôle non conforme, indéterminé ou non vérifié
interdit le lancement des essais auxquels il s’applique.

### 20.13. Séquence de préparation

1. Approuver les référentiels documentaires.
2. Identifier les environnements matériel et logiciel.
3. Installer et contrôler les dépendances autorisées.
4. Configurer les protections et exclusions Git.
5. Préparer les corpus fictifs et leurs références.
6. Implémenter les composants expérimentaux.
7. Qualifier les oracles indépendants.
8. Préparer les instruments de mesure.
9. Vérifier les procédures et conditions d’arrêt.
10. Contrôler les prérequis applicables.
11. Obtenir l’autorisation explicite de l’auteur.
12. Lancer les essais de validation autorisés.

Les étapes techniques peuvent être adaptées selon
leurs dépendances, sans contourner les contrôles.

Les essais exploratoires et de qualification doivent
être identifiés séparément des essais de réception.

Ils ne constituent pas des preuves de réception.

### 20.14. Conditions de mesure

- Identifier précisément les processus mesurés.
- Utiliser une horloge monotone pour les durées.
- Mesurer séparément préparation et génération.
- Mesurer séparément validation et publication.
- Mesurer la durée totale de bout en bout.
- Mesurer la consommation mémoire et son maximum observé.
- Documenter la charge concurrente du système.
- Distinguer les conditions froides et chaudes.
- Conserver les résultats individuels des répétitions.
- Ne pas supprimer les mesures défavorables.

Les seuils de performance et les procédures détaillées
seront définis dans les sections correspondantes.

### 20.15. Organisation des preuves préparatoires

Chaque contrôle PREP doit disposer des informations suivantes :

| Champ         | Description                        |
| ------------- | ---------------------------------- |
| preparationId | Identifiant PREP concerné          |
| status        | État du contrôle                   |
| applicability | Applicabilité et justification     |
| method        | Méthode de vérification            |
| environment   | Environnement concerné             |
| checkedAt     | Date du contrôle                   |
| evidenceIds   | Références des preuves locales     |
| result        | Résultat effectivement observé     |
| anomalyIds    | Anomalies éventuellement associées |
| reviewer      | Responsable de la vérification     |
| approval      | Approbation lorsque nécessaire     |

Les preuves contenant du contenu expérimental restent locales.

Les informations de synthèse expurgées peuvent être
versionnées conformément aux conventions communes.

### 20.16. Conditions de blocage

Le lancement des essais de validation est interdit si :

- Le protocole applicable n’est pas approuvé.
- Une dépendance obligatoire reste indisponible.
- Un corpus nécessaire reste non validé.
- Un oracle obligatoire reste non qualifié.
- Une protection de confidentialité reste non vérifiée.
- Une procédure applicable reste incomplète.
- Un critère obligatoire reste non mesurable.
- Une anomalie bloquante reste ouverte.
- Une condition de sécurité ne peut pas être garantie.
- L’autorisation explicite de l’auteur est absente.

Les blocages doivent être documentés et résolus
avant la reprise des essais concernés.

### 20.17. État documentaire

- Domaines de préparation définis : 10.
- Contrôles préparatoires définis : 60.
- Contrôles déclarés conformes dans cette section : 0.
- Contrôles restant à vérifier : 60.
- Corpus physiques générés : 0.
- Oracles implémentés : 0.
- Essais de validation exécutés : 0.
- Autorisation expérimentale : non.

La présente section définit uniquement les conditions
de préparation du futur prototype.

Aucune conformité expérimentale ne peut être déduite
de la seule présence de ces prescriptions.

## 21. Critères de validation

Les 153 critères individuels (CRIT-001 à CRIT-153) et les seuils
fondamentaux BASE-001 à BASE-013 sont définis dans docs/criteria.md.
Chaque critère obligatoire dispose d’un seuil mesurable ; les seuils de
performance ont été approuvés par l’auteur le 08/12/2026 :

| Palier     |    Mots | Seuil (préparation → publication validée) |
| ---------- | ------: | ----------------------------------------: |
| PERF-001   |   1 000 |                                       2 s |
| PERF-002   |  10 000 |                                       5 s |
| PERF-003   |  25 000 |                                      10 s |
| PERF-004   |  50 000 |                                      15 s |
| PERF-005   | 100 000 |                                      30 s |
| PERF-006   | 250 000 |                                      90 s |
| Annulation | 250 000 |                                       2 s |

## 22. Inventaire des essais

Les essais sont automatisés (Vitest) et regroupés par famille ;
docs/tests.md en donne l’inventaire, docs/traceability.md la
correspondance avec les critères. Les 338 variantes du § 17.5 sont
toutes couvertes par au moins un essai.

| Fichier                                                   | Familles                           |
| --------------------------------------------------------- | ---------------------------------- |
| native.test.ts                                            | NAT-001 à NAT-008                  |
| text, unicode, style                                      | TXT, UNI, STY                      |
| pagination, fonts, tables                                 | PAG, FNT, TBL                      |
| lists                                                     | CRIT-037 à CRIT-039                |
| images, metadata, compat                                  | IMG, MET, CMP                      |
| sources, pdfMutations                                     | RSD, PDF                           |
| paths, security, confidentiality, limits                  | PATH, SEC, CONF, LIM               |
| transactions, interruptions, errors, concurrency, service | TRX, INT, ERR, CONC                |
| scripts/benchmark.ts                                      | PERF, NAT-009, NAT-010, annulation |
| scripts/reader-check.ps1                                  | EXP-PDF-127 (lecteur externe)      |

## 23. Essais positifs

Exportations conformes : manuscrits NAT, variantes valides TXT, UNI,
STY, PAG, FNT, TBL, IMG, MET, CMP, listes, chemins valides. Pour chacune :
document fictif construit par le générateur, exportation, validation
indépendante sans aucun écart, contrôle ciblé (géométrie, marqueurs,
métadonnées, texte extrait). Preuve : résultat de l’essai et, pour les
campagnes, fixtures/evidence/.

## 24. Essais négatifs

- Sources invalides (RSD) : rejet avant analyse, journal FAILED.
- Caractères interdits, glyphes sans substitution : exportation bloquée.
- Ressources absentes, corrompues, trompeuses, hors espace : omises et déclarées.
- Polices restreintes, tronquées, invalides : refusées.
- PDF altérés (PDF-001 à PDF-020), contenus actifs (SEC-022 à 024),
  métadonnées interdites, fuites (CONF) : rejetés par le validateur.
- Destinations interdites (PATH) : refusées sans aucune écriture.

## 25. Essais aux limites

MAX-001 à MAX-010 essayés juste sous, à et au-dessus de la borne
(LIM-001 à LIM-030). Comptes, profondeur et pixels à leur valeur réelle ;
volumes et nombre de pages par une limite fixée à la taille exacte de
l’objet produit (même code de comparaison), valeurs de production
vérifiées. Contenus vides, paragraphes et chapitres vides, mots très
longs, tableaux trop larges ou trop hauts : TXT, PAG, TBL.

## 26. Essais de performance

| Mesure                            | Unité      | Seuil | Répétitions             |
| --------------------------------- | ---------- | ----- | ----------------------- |
| Préparation → publication validée | seconde    | § 21  | 10 à froid + 10 à chaud |
| Annulation pendant le rendu       | seconde    | 2     | 10                      |
| Annulation pendant la validation  | seconde    | 2     | 10                      |
| Fidélité NAT-009 et NAT-010       | conformité | 100 % | 1 par campagne          |

Horloge monotone (performance.now), hors attente humaine ; mesure à
froid dans un processus Node.js neuf. Mesures individuelles et agrégées
conservées dans fixtures/evidence/perf-protocole-<plateforme>.json.
Poste de référence : Windows, 12 cœurs (§ 12).

## 27. Essais de robustesse

Fermeture brutale à douze points (INT), erreurs injectées par un
système de fichiers défaillant ou des pannes simulées (ERR : lecture,
écriture, espace disque, verrou, Chromium, validateur, publication,
nettoyage), modifications concurrentes (CONC) ; dix répétitions par
variante. Les simulations opèrent dans des dossiers temporaires isolés.

## 28. Essais de sécurité

Validation des entrées (RSD, chemins), échappement HTML et CSS,
moteur de rendu isolé (JavaScript désactivé, requêtes annulées et
comptées, navigation et fenêtres refusées, tâche de rendu validée,
ni Node.js ni IPC), PDF sans contenu actif, aucune transmission externe
(garde réseau du validateur), fichiers temporaires dans un dossier
privé supprimé après usage, destinations dans le périmètre autorisé.

Aucune transmission de contenu expérimental vers un service externe,
y compris pour les données fictives. L’installation des dépendances
reste distincte de l’exécution des prototypes.

## 29. Procédure d’exécution

Depuis la racine du dépôt, fenêtre non administrateur :

1. `pnpm install` (télécharge le binaire Electron ; sinon
   `node node_modules/electron/install.js` dans le prototype).
2. `pnpm run check` — fichiers sensibles, format, analyse statique,
   typage, tous les essais (POC14A_REPETITIONS=10 par défaut).
3. `pnpm --filter @roman-studio/poc-14a-pdf-export bench` — PERF.
4. `pnpm --filter @roman-studio/poc-14a-pdf-export pdf:outputs` puis
   `powershell.exe -ExecutionPolicy Bypass -File prototypes/poc-14a-pdf-export/scripts/reader-check.ps1`
   — lecteur externe (Windows).
5. Contrôle visuel manuel facultatif : ouvrir trois PDF de
   fixtures/generated/sorties/ dans le lecteur habituel.

Étapes 2 à 4 automatisées ; étape 5 manuelle.

## 30. Collecte des preuves

- Résultats des essais (sortie Vitest, version du code = commit).
- fixtures/evidence/perf-*.json : durées, pages, mémoire.
- fixtures/evidence/lecteur-externe.json : pages lues et rendues.
- fixtures/generated/sorties/manifeste.json : pages, empreintes, validité.

Les preuves ne contiennent aucun texte de manuscrit (comptages, durées,
empreintes) ; corpus, PDF et preuves sont exclus de Git (CONF-012 à 014).

## 31. Conditions d’arrêt

Suspendre l’expérimentation en cas de risque de perte de données,
violation de confidentialité, prérequis absent, environnement non
conforme, critère obligatoire non défini, comportement destructif non
maîtrisé ou anomalie bloquante. Documenter la cause avant toute reprise.

## 32. Gestion des anomalies

Les anomalies sont consignées dans docs/results.md (section anomalies) ;
les résultats négatifs sont conservés ; toute correction est suivie de
la réexécution des familles concernées.

## 33. Modification du protocole

Toute modification ultérieure est justifiée, datée, versionnée,
identifie les critères et essais concernés et fait l’objet d’une
nouvelle validation. Il est interdit d’abaisser silencieusement un seuil
pour transformer un échec en réussite.

## 34. Conditions de réception

Le prototype peut être reçu lorsque : prérequis satisfaits ; essais
obligatoires exécutés sur le poste de référence Windows ; critères
obligatoires satisfaits ; preuves disponibles ; anomalies bloquantes
résolues ; limitations et écarts documentés (docs/results.md) ;
décision technique formalisée dans la matrice de pilotage et
approuvée explicitement par l’auteur.

Un essai non exécuté ne constitue pas un essai réussi.

## 35. Historique du protocole

| Version | Date       | Modification                                                                                            | Validation          |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------- | ------------------- |
| 0.x     | 06/12/2026 | Construction du périmètre, des corpus, variantes, oracles et prérequis                                  | Auteur              |
| 1.0     | 08/12/2026 | Sections 1 à 6 et 21 à 36, règles T1 à T7 et G1, seuils de performance, dépendances et écarts approuvés | Auteur (08/12/2026) |

## 36. Approbation avant expérimentation

| Contrôle                    | Statut  |
| --------------------------- | ------- |
| Périmètre défini            | Vérifié |
| Exigences identifiées       | Vérifié |
| Prérequis vérifiés          | Vérifié |
| Corpus défini               | Vérifié |
| Critères mesurables         | Vérifié |
| Essais définis              | Vérifié |
| Conditions d’arrêt définies | Vérifié |
| Protocole approuvé          | Oui     |

Date d’approbation : 08/12/2026 (approbation des propositions et
autorisation d’exécuter les essais, données par l’auteur).

Responsable de l’approbation : Loïc Lepreux.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
