# POC-14A — Matrice de traçabilité

- Projet : Roman Studio.
- Prototype : POC-14A.
- Objet : exportation PDF simple.
- Version documentaire : 1.0.
- Date : 08/12/2026.
- Statut : générée depuis `docs/criteria.md` et `tests/*.test.ts` ; à recevoir.

## 1. Méthode

La matrice est produite mécaniquement : pour chaque critère, les variantes de la ligne « Variantes » de `docs/criteria.md` ; pour chaque variante, les fichiers d’essai qui la nomment (identifiant ou plage « X-001 à X-005 »). Une variante couverte est exécutée par au moins un essai automatisé ; PERF par `scripts/benchmark.ts`.

## 2. Couverture des 338 variantes

| Famille | Variantes | Couvertes | Fichiers d’essai                      |
| ------- | --------: | --------: | ------------------------------------- |
| TXT     |        24 |        24 | `text.test.ts`                        |
| UNI     |        20 |        20 | `unicode.test.ts`, `unmapped.test.ts` |
| STY     |        16 |        16 | `style.test.ts`                       |
| PAG     |        24 |        24 | `pagination.test.ts`                  |
| FNT     |        15 |        15 | `fonts.test.ts`                       |
| TBL     |        16 |        16 | `tables.test.ts`                      |
| IMG     |        15 |        15 | `images.test.ts`                      |
| MET     |        10 |        10 | `metadata.test.ts`                    |
| CMP     |        16 |        16 | `compat.test.ts`                      |
| RSD     |        20 |        20 | `sources.test.ts`                     |
| PDF     |        20 |        20 | `pdfMutations.test.ts`                |
| PATH    |        20 |        20 | `paths.test.ts`                       |
| SEC     |        25 |        25 | `security.test.ts`                    |
| CONF    |        15 |        15 | `confidentiality.test.ts`             |
| LIM     |        30 |        30 | `limits.test.ts`                      |
| TRX     |        12 |        12 | `transactions.test.ts`                |
| INT     |        12 |        12 | `interruptions.test.ts`               |
| ERR     |        12 |        12 | `errors.test.ts`                      |
| CONC    |        10 |        10 | `concurrency.test.ts`                 |
| PERF    |         6 |         6 | `scripts/benchmark.ts`                |
| Total   |       338 |       338 |                                       |

Variantes sans essai automatisé : aucune.

## 3. Critères et essais

Critères rédigés : 153. Critères dont toutes les variantes sont couvertes : 150. Critères sans variante déclarée (scénarios dédiés) : 3, tous couverts par un essai nommant le critère : oui.

| Critère  | Intitulé                                                           | Variantes | Essais                                                                   | Non couvertes |
| -------- | ------------------------------------------------------------------ | --------: | ------------------------------------------------------------------------ | ------------- |
| CRIT-001 | Identification du projet                                           |         1 | `sources`                                                                | —             |
| CRIT-002 | Identification du manuscrit                                        |         1 | `sources`                                                                | —             |
| CRIT-003 | Identification de la révision                                      |         2 | `sources`                                                                | —             |
| CRIT-004 | Appartenance au projet                                             |         4 | `confidentiality`, `sources`                                             | —             |
| CRIT-005 | Validation du modèle RS-DOC                                        |         6 | `sources`                                                                | —             |
| CRIT-006 | Intégrité des blocs                                                |         6 | `sources`                                                                | —             |
| CRIT-007 | Lecture cohérente de la révision                                   |         3 | `concurrency`, `sources`                                                 | —             |
| CRIT-008 | Protection du manuscrit original                                   |         9 | `concurrency`, `errors`, `interruptions`, `sources`, `transactions`      | —             |
| CRIT-009 | Configuration du profil PDF simple                                 |         2 | `compat`                                                                 | —             |
| CRIT-010 | Sélection du fichier de destination                                |        15 | `paths`                                                                  | —             |
| CRIT-011 | Validation du nom de fichier                                       |         6 | `paths`                                                                  | —             |
| CRIT-012 | Validation des paramètres                                          |         2 | `compat`                                                                 | —             |
| CRIT-013 | Détection d’une destination existante                              |         4 | `transactions`                                                           | —             |
| CRIT-014 | Confirmation avant remplacement                                    |         5 | `transactions`                                                           | —             |
| CRIT-015 | Annulation avant génération                                        |         1 | `transactions`                                                           | —             |
| CRIT-016 | Prévisualisation du PDF                                            |         2 | `compat`                                                                 | —             |
| CRIT-017 | Conservation intégrale du texte                                    |        42 | `text`, `unicode`, `unmapped`                                            | —             |
| CRIT-018 | Conservation de l’ordre logique                                    |         3 | `text`                                                                   | —             |
| CRIT-019 | Conservation des paragraphes                                       |         8 | `text`                                                                   | —             |
| CRIT-020 | Conservation des paragraphes vides significatifs                   |         2 | `text`                                                                   | —             |
| CRIT-021 | Conservation des retours à la ligne explicites                     |         3 | `text`                                                                   | —             |
| CRIT-022 | Conservation des espaces significatifs                             |         4 | `text`                                                                   | —             |
| CRIT-023 | Conservation des espaces insécables                                |         2 | `text`                                                                   | —             |
| CRIT-024 | Conservation des dialogues                                         |         6 | `text`, `unicode`                                                        | —             |
| CRIT-025 | Conservation de la ponctuation                                     |         5 | `text`                                                                   | —             |
| CRIT-026 | Absence de duplication involontaire                                |         2 | `text`                                                                   | —             |
| CRIT-027 | Absence de suppression silencieuse                                 |        24 | `text`                                                                   | —             |
| CRIT-028 | Texte sélectionnable et extractible                                |         1 | `text`                                                                   | —             |
| CRIT-029 | Conservation de l’ordre des chapitres                              |         4 | `pagination`                                                             | —             |
| CRIT-030 | Conservation des titres de chapitres                               |         4 | `pagination`                                                             | —             |
| CRIT-031 | Conservation de l’ordre des scènes                                 |         2 | `pagination`, `text`                                                     | —             |
| CRIT-032 | Conservation des séparateurs de scènes                             |         1 | `pagination`                                                             | —             |
| CRIT-033 | Conservation des sous-titres                                       |         1 | `pagination`                                                             | —             |
| CRIT-034 | Respect de la hiérarchie documentaire                              |         3 | `pagination`                                                             | —             |
| CRIT-035 | Gestion des chapitres vides                                        |         2 | `pagination`                                                             | —             |
| CRIT-036 | Génération de signets PDF                                          |         2 | `pagination`                                                             | —             |
| CRIT-037 | Exportation des listes à puces                                     |         0 | `lists`                                                                  | —             |
| CRIT-038 | Exportation des listes numérotées                                  |         0 | `lists`                                                                  | —             |
| CRIT-039 | Conservation de l’ordre des éléments                               |         0 | `lists`                                                                  | —             |
| CRIT-040 | Exportation des tableaux simples                                   |        12 | `tables`                                                                 | —             |
| CRIT-041 | Conservation du texte des cellules                                 |         5 | `tables`                                                                 | —             |
| CRIT-042 | Conservation de l’ordre des cellules                               |         3 | `tables`                                                                 | —             |
| CRIT-043 | Adaptation des tableaux à la largeur disponible                    |         6 | `tables`                                                                 | —             |
| CRIT-044 | Signalement des tableaux incompatibles                             |         4 | `tables`                                                                 | —             |
| CRIT-045 | Enregistrement du titre                                            |         4 | `metadata`                                                               | —             |
| CRIT-046 | Enregistrement de l’auteur autorisé                                |         4 | `metadata`                                                               | —             |
| CRIT-047 | Enregistrement de la langue                                        |         2 | `metadata`                                                               | —             |
| CRIT-048 | Enregistrement des informations de génération                      |         2 | `metadata`                                                               | —             |
| CRIT-049 | Exclusion des métadonnées privées                                  |         3 | `metadata`                                                               | —             |
| CRIT-050 | Vérification des métadonnées finales                               |        10 | `metadata`                                                               | —             |
| CRIT-051 | Analyse préalable de compatibilité                                 |        16 | `compat`                                                                 | —             |
| CRIT-052 | Inventaire des éléments compatibles                                |         2 | `compat`                                                                 | —             |
| CRIT-053 | Inventaire des éléments convertis                                  |         4 | `compat`                                                                 | —             |
| CRIT-054 | Inventaire des éléments dégradés                                   |         3 | `compat`                                                                 | —             |
| CRIT-055 | Inventaire des éléments non exportables                            |         2 | `compat`                                                                 | —             |
| CRIT-056 | Identification des pertes obligatoires                             |         4 | `compat`                                                                 | —             |
| CRIT-057 | Blocage en cas de perte obligatoire                                |         2 | `compat`                                                                 | —             |
| CRIT-058 | Confirmation des limitations acceptables                           |         3 | `compat`                                                                 | —             |
| CRIT-059 | Production d’un rapport structuré                                  |        16 | `compat`                                                                 | —             |
| CRIT-060 | Conservation locale du rapport                                     |         4 | `compat`                                                                 | —             |
| CRIT-061 | Conservation des caractères accentués                              |        20 | `unicode`, `unmapped`                                                    | —             |
| CRIT-062 | Conservation des caractères Unicode pris en charge                 |        20 | `unicode`, `unmapped`                                                    | —             |
| CRIT-063 | Conservation des apostrophes typographiques                        |        20 | `unicode`, `unmapped`                                                    | —             |
| CRIT-064 | Conservation des guillemets français                               |        20 | `unicode`, `unmapped`                                                    | —             |
| CRIT-065 | Conservation des tirets typographiques                             |        20 | `unicode`, `unmapped`                                                    | —             |
| CRIT-066 | Gestion des caractères combinés                                    |        20 | `unicode`, `unmapped`                                                    | —             |
| CRIT-067 | Gestion des polices indisponibles                                  |        15 | `fonts`                                                                  | —             |
| CRIT-068 | Détection des glyphes manquants                                    |        35 | `fonts`, `unicode`, `unmapped`                                           | —             |
| CRIT-069 | Incorporation des polices autorisées                               |        15 | `fonts`                                                                  | —             |
| CRIT-070 | Vérification des restrictions d’incorporation                      |        15 | `fonts`                                                                  | —             |
| CRIT-071 | Conservation du gras                                               |         3 | `style`                                                                  | —             |
| CRIT-072 | Conservation de l’italique                                         |         3 | `style`                                                                  | —             |
| CRIT-073 | Conservation du soulignement                                       |         2 | `style`                                                                  | —             |
| CRIT-074 | Conservation du texte barré                                        |         2 | `style`                                                                  | —             |
| CRIT-075 | Conservation des alignements compatibles                           |         4 | `style`                                                                  | —             |
| CRIT-076 | Application des tailles de caractères compatibles                  |         1 | `style`                                                                  | —             |
| CRIT-077 | Application des couleurs compatibles                               |         1 | `style`                                                                  | —             |
| CRIT-078 | Application des espacements de paragraphes                         |         1 | `style`                                                                  | —             |
| CRIT-079 | Application des retraits                                           |         1 | `style`                                                                  | —             |
| CRIT-080 | Application de l’interligne                                        |         1 | `style`                                                                  | —             |
| CRIT-081 | Conservation des styles combinés                                   |         2 | `style`                                                                  | —             |
| CRIT-082 | Signalement des styles non compatibles                             |         1 | `style`                                                                  | —             |
| CRIT-083 | Exportation des images PNG                                         |         2 | `images`                                                                 | —             |
| CRIT-084 | Exportation des images JPEG                                        |         1 | `images`                                                                 | —             |
| CRIT-085 | Conservation des proportions des images                            |         5 | `images`                                                                 | —             |
| CRIT-086 | Adaptation des images aux dimensions de la page                    |         3 | `images`                                                                 | —             |
| CRIT-087 | Conservation de l’ordre des images                                 |         1 | `images`                                                                 | —             |
| CRIT-088 | Conservation des légendes des images                               |         1 | `images`                                                                 | —             |
| CRIT-089 | Gestion des images manquantes                                      |         1 | `images`                                                                 | —             |
| CRIT-090 | Gestion des images corrompues                                      |         2 | `images`                                                                 | —             |
| CRIT-091 | Protection des ressources graphiques originales                    |        15 | `images`                                                                 | —             |
| CRIT-092 | Prise en charge des formats graphiques supplémentaires             |         1 | `images`                                                                 | —             |
| CRIT-093 | Respect du format A5 de 148 × 210 mm                               |         3 | `pagination`                                                             | —             |
| CRIT-094 | Respect de l’orientation portrait                                  |         3 | `pagination`                                                             | —             |
| CRIT-095 | Application des marges fixes                                       |         5 | `pagination`                                                             | —             |
| CRIT-096 | Respect de la zone de composition                                  |         6 | `pagination`                                                             | —             |
| CRIT-097 | Application du fond blanc                                          |         2 | `images`, `style`                                                        | —             |
| CRIT-098 | Respect des dimensions des éléments                                |         7 | `images`, `style`, `tables`                                              | —             |
| CRIT-099 | Absence de débordement horizontal                                  |         6 | `images`, `pagination`, `tables`                                         | —             |
| CRIT-100 | Absence de débordement vertical                                    |         8 | `images`, `pagination`, `tables`                                         | —             |
| CRIT-101 | Pagination automatique                                             |         5 | `pagination`                                                             | —             |
| CRIT-102 | Répartition des paragraphes entre les pages                        |         4 | `pagination`                                                             | —             |
| CRIT-103 | Respect des sauts de page explicites                               |         2 | `pagination`                                                             | —             |
| CRIT-104 | Début de chapitre sur une nouvelle page                            |         4 | `pagination`                                                             | —             |
| CRIT-105 | Gestion des paragraphes longs                                      |         2 | `pagination`                                                             | —             |
| CRIT-106 | Gestion des mots exceptionnellement longs                          |         3 | `pagination`                                                             | —             |
| CRIT-107 | Absence de texte tronqué                                           |         8 | `pagination`                                                             | —             |
| CRIT-108 | Absence de chevauchement involontaire                              |         8 | `pagination`                                                             | —             |
| CRIT-109 | Absence de pages blanches involontaires                            |         7 | `pagination`                                                             | —             |
| CRIT-110 | Gestion élémentaire des veuves et orphelines                       |         1 | `pagination`                                                             | —             |
| CRIT-111 | Génération d’un en-tête simple                                     |         1 | `pagination`                                                             | —             |
| CRIT-112 | Génération d’un pied de page simple                                |         1 | `pagination`                                                             | —             |
| CRIT-113 | Numérotation automatique des pages                                 |         1 | `pagination`                                                             | —             |
| CRIT-114 | Continuité de la numérotation                                      |         9 | `pagination`                                                             | —             |
| CRIT-115 | Absence de chevauchement avec le texte                             |         6 | `pagination`                                                             | —             |
| CRIT-116 | Personnalisation élémentaire des en-têtes                          |         1 | `pagination`                                                             | —             |
| CRIT-117 | Vérification de la signature du fichier PDF                        |         3 | `pdfMutations`                                                           | —             |
| CRIT-118 | Validation de la structure PDF                                     |         7 | `pdfMutations`                                                           | —             |
| CRIT-119 | Vérification du nombre de pages                                    |         2 | `pdfMutations`                                                           | —             |
| CRIT-120 | Vérification des dimensions des pages                              |         3 | `pdfMutations`                                                           | —             |
| CRIT-121 | Extraction indépendante du texte                                   |         2 | `pdfMutations`                                                           | —             |
| CRIT-122 | Comparaison du texte avec la source                                |         3 | `pdfMutations`                                                           | —             |
| CRIT-123 | Comparaison de l’ordre documentaire                                |         1 | `pdfMutations`                                                           | —             |
| CRIT-124 | Vérification de la lisibilité visuelle                             |         3 | `pdfMutations`                                                           | —             |
| CRIT-125 | Détection des contenus tronqués                                    |         3 | `pdfMutations`                                                           | —             |
| CRIT-126 | Vérification des polices incorporées                               |         2 | `pdfMutations`                                                           | —             |
| CRIT-127 | Ouverture dans un lecteur PDF de référence                         |         1 | `pdfMutations`                                                           | —             |
| CRIT-128 | Rejet des PDF invalides                                            |        20 | `pdfMutations`                                                           | —             |
| CRIT-129 | Génération dans un fichier temporaire                              |        11 | `interruptions`, `transactions`                                          | —             |
| CRIT-130 | Isolation des fichiers temporaires                                 |         9 | `interruptions`, `transactions`                                          | —             |
| CRIT-131 | Validation avant publication                                       |        31 | `compat`, `interruptions`, `pdfMutations`, `transactions`                | —             |
| CRIT-132 | Publication contrôlée sur le volume de destination                 |        17 | `concurrency`, `errors`, `interruptions`, `transactions`                 | —             |
| CRIT-133 | Protection des fichiers existants                                  |        26 | `concurrency`, `errors`, `interruptions`, `transactions`                 | —             |
| CRIT-134 | Détection des modifications concurrentes                           |        13 | `concurrency`, `interruptions`, `transactions`                           | —             |
| CRIT-135 | Calcul de l’empreinte SHA-256 finale                               |         5 | `concurrency`, `interruptions`, `transactions`                           | —             |
| CRIT-136 | Nettoyage des fichiers temporaires                                 |        21 | `concurrency`, `errors`, `interruptions`, `transactions`                 | —             |
| CRIT-137 | Vérification du fichier publié                                     |        33 | `concurrency`, `errors`, `interruptions`, `pdfMutations`, `transactions` | —             |
| CRIT-138 | Journalisation de l’état de publication                            |        46 | `concurrency`, `errors`, `interruptions`, `transactions`                 | —             |
| CRIT-139 | Validation des chemins de fichiers                                 |        20 | `paths`                                                                  | —             |
| CRIT-140 | Protection contre la traversée de répertoires                      |         6 | `paths`, `security`                                                      | —             |
| CRIT-141 | Contrôle des liens symboliques et jonctions                        |         4 | `paths`                                                                  | —             |
| CRIT-142 | Contrôle des permissions                                           |         5 | `paths`                                                                  | —             |
| CRIT-143 | Publication conforme à l’autorisation                              |         5 | `transactions`                                                           | —             |
| CRIT-144 | Annulation avant publication                                       |         3 | `concurrency`, `transactions`                                            | —             |
| CRIT-145 | Refus de publication d’un PDF non validé ou altéré                 |         3 | `transactions`                                                           | —             |
| CRIT-146 | Protection contre les modifications concurrentes de la destination |         5 | `concurrency`, `transactions`                                            | —             |
| CRIT-147 | Récupération après interruption brutale                            |        12 | `interruptions`                                                          | —             |
| CRIT-148 | Détection et traitement des erreurs techniques                     |        12 | `errors`                                                                 | —             |
| CRIT-149 | Isolation des exportations simultanées                             |         4 | `concurrency`                                                            | —             |
| CRIT-150 | Cohérence de la source pendant l’exportation                       |         3 | `concurrency`, `sources`                                                 | —             |
| CRIT-151 | Durée de bout en bout par taille de manuscrit                      |         6 | `scripts/benchmark.ts`                                                   | —             |
| CRIT-152 | Annulation en moins de deux secondes                               |         2 | `transactions`                                                           | —             |
| CRIT-153 | Fidélité des grands manuscrits de référence                        |         2 | `scripts/benchmark.ts`                                                   | —             |

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
