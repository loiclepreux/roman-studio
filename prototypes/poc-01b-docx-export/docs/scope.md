# POC-01B — Périmètre fonctionnel

## 1. Identification

| Propriété                  | Valeur                                    |
| -------------------------- | ----------------------------------------- |
| Projet                     | Roman Studio                              |
| Prototype                  | POC-01B                                   |
| Version documentaire       | 1.0                                       |
| Date                       | 05/12/2026                                |
| Statut                     | Reconstruit — à contrôler lors de l’audit |
| Reconstruction autorisée   | Oui                                       |
| Autorisation expérimentale | Non                                       |

## 2. Origine et statut du périmètre

Le présent inventaire constitue une reconstruction documentaire
autorisée par le porteur du projet.

Les formulations ne sont pas présentées comme une transcription
littérale de l’inventaire initial.

La reconstruction conserve les identifiants, les domaines,
les quantités et les objectifs fonctionnels approuvés.

La conformité sémantique et la traçabilité devront être
contrôlées lors de l’audit documentaire final.

## 3. Inventaire fonctionnel

### 3.1. Source et révisions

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

### 3.2. Configuration de l’exportation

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

### 3.3. Fidélité textuelle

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

### 3.4. Structure documentaire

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

### 3.5. Styles et typographie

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

### 3.6. Tableaux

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

### 3.7. Images et ressources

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

### 3.8. Annotations et références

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

### 3.9. Métadonnées et éléments documentaires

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

### 3.10. Génération et validation OOXML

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

### 3.11. Rapport de compatibilité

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

### 3.12. Publication et intégrité finale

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

### 3.13. Sécurité et confidentialité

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

### 3.14. Robustesse et récupération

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

### 3.15. Performance obligatoire

| Identifiant  | Fonctionnalité                                         | Classification |
| ------------ | ------------------------------------------------------ | -------------- |
| EXP-DOCX-207 | Mesurer la durée de préparation et d’analyse.          | Obligatoire    |
| EXP-DOCX-208 | Mesurer la durée de conversion et de génération.       | Obligatoire    |
| EXP-DOCX-209 | Mesurer la durée de validation indépendante.           | Obligatoire    |
| EXP-DOCX-210 | Mesurer la durée de publication.                       | Obligatoire    |
| EXP-DOCX-211 | Mesurer la durée totale de l’exportation.              | Obligatoire    |
| EXP-DOCX-212 | Fournir une progression cohérente de l’opération.      | Obligatoire    |
| EXP-DOCX-213 | Permettre une annulation réactive hors phase critique. | Obligatoire    |

### 3.16. Capacités complémentaires

| Identifiant  | Fonctionnalité                                             | Classification |
| ------------ | ---------------------------------------------------------- | -------------- |
| EXP-DOCX-214 | Mesurer la consommation mémoire maximale.                  | Complémentaire |
| EXP-DOCX-215 | Mesurer la consommation de ressources processeur.          | Complémentaire |
| EXP-DOCX-216 | Mesurer le volume maximal des fichiers temporaires.        | Complémentaire |
| EXP-DOCX-217 | Mesurer la taille du document DOCX final.                  | Complémentaire |
| EXP-DOCX-218 | Évaluer l’exportation de manuscrits de très grande taille. | Complémentaire |

## 4. Synthèse quantitative

| Classification                  | Quantité |
| ------------------------------- | -------: |
| Domaines fonctionnels           |       16 |
| Fonctionnalités obligatoires    |      213 |
| Fonctionnalités complémentaires |        5 |
| Total                           |      218 |

## 5. Conditions d’utilisation

- La classification obligatoire ne signifie pas que chaque
  propriété graphique doit être intégralement reproduite.
- Les limitations admissibles doivent être définies avant les essais.
- Aucune limitation ne peut autoriser une perte de texte obligatoire.
- Les contenus actifs interdits ne doivent jamais être générés.
- Les règles EXP-001 à EXP-024 restent applicables.
- Le présent inventaire ne constitue pas une autorisation expérimentale.
- Toute modification ultérieure doit être documentée et approuvée.
