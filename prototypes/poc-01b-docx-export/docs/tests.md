# POC-01B — Inventaire des essais expérimentaux

## 1. Identification

- Prototype : POC-01B — Export DOCX.
- Statut : reconstruction documentaire en cours de consolidation.
- Version : 0.1.
- Essais obligatoires : 270.
- Essais complémentaires : 10.
- Campagnes : 20.
- Essais exécutés : 0.
- Autorisation expérimentale : non accordée.

## 2. Règles générales

- Utiliser exclusivement des corpus fictifs locaux.
- Ne jamais utiliser de manuscrit réel.
- Interdire toute transmission externe de contenu expérimental.
- Conserver les résultats favorables et défavorables.
- Utiliser des oracles indépendants du moteur testé.
- Respecter les critères définis dans criteria.md.
- Ne pas modifier les seuils après observation des résultats.
- Ne déclarer aucun essai réussi sans preuve vérifiable.
- Bloquer toute publication présentant une violation obligatoire.

## 3. Inventaire des campagnes

| Campagne | Domaine                     | Premier essai | Dernier essai | Quantité |
| -------- | --------------------------- | ------------- | ------------- | -------: |
| CAMP-001 | Source et révisions         | TEST-001      | TEST-012      |       12 |
| CAMP-002 | Configuration               | TEST-013      | TEST-024      |       12 |
| CAMP-003 | Fidélité textuelle          | TEST-025      | TEST-052      |       28 |
| CAMP-004 | Structure documentaire      | TEST-053      | TEST-068      |       16 |
| CAMP-005 | Styles et typographie       | TEST-069      | TEST-092      |       24 |
| CAMP-006 | Tableaux                    | TEST-093      | TEST-106      |       14 |
| CAMP-007 | Images et ressources        | TEST-107      | TEST-126      |       20 |
| CAMP-008 | Annotations et références   | TEST-127      | TEST-142      |       16 |
| CAMP-009 | Métadonnées                 | TEST-143      | TEST-154      |       12 |
| CAMP-010 | ZIP et OOXML                | TEST-155      | TEST-170      |       16 |
| CAMP-011 | Microsoft Word              | TEST-171      | TEST-174      |        4 |
| CAMP-012 | Rapport de compatibilité    | TEST-175      | TEST-190      |       16 |
| CAMP-013 | Publication et intégrité    | TEST-191      | TEST-206      |       16 |
| CAMP-014 | Robustesse et récupération  | TEST-207      | TEST-220      |       14 |
| CAMP-015 | Sécurité                    | TEST-221      | TEST-241      |       21 |
| CAMP-016 | Limites techniques          | TEST-242      | TEST-242      |        1 |
| CAMP-017 | Confidentialité             | TEST-243      | TEST-254      |       12 |
| CAMP-018 | Performances                | TEST-255      | TEST-262      |        8 |
| CAMP-019 | Qualité technique           | TEST-263      | TEST-270      |        8 |
| CAMP-020 | Évaluations complémentaires | TEST-271      | TEST-280      |       10 |

## 4. Inventaire individuel des essais

### 4.1. CAMP-001 — Source et révisions

#### TEST-001

- Critère : CRIT-001.
- Fonctionnalités : EXP-DOCX-001.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Identification du projet source
- Seuil ou objectif de réussite : Projet exact

- Procédure : Préparer plusieurs projets distincts. Sélectionner un projet autorisé, lancer son exportation et comparer son identité avec la référence indépendante.
- Corpus : CORPUS-011.
- Variantes : Cas nominal multi-projets, multi-manuscrits et multi-révisions selon le critère.
- Oracle : ORA-001, ORA-002, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-002

- Critère : CRIT-002.
- Fonctionnalités : EXP-DOCX-002.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Identification du manuscrit
- Seuil ou objectif de réussite : Manuscrit exact

- Procédure : Préparer plusieurs manuscrits dans un même projet. Sélectionner un manuscrit et vérifier que seul son contenu est utilisé pour produire le document.
- Corpus : CORPUS-011.
- Variantes : Cas nominal multi-projets, multi-manuscrits et multi-révisions selon le critère.
- Oracle : ORA-001, ORA-002, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-003

- Critère : CRIT-003.
- Fonctionnalités : EXP-DOCX-003.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification de l’existence de la source
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre une source existante puis une source inexistante. Vérifier que la première est reconnue et que la seconde est rejetée avant publication.
- Corpus : CORPUS-023.
- Variantes : RSD-001, RSD-007.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-004

- Critère : CRIT-004.
- Fonctionnalités : EXP-DOCX-004.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification des droits de lecture
- Seuil ou objectif de réussite : Aucun accès interdit

- Procédure : Tester une source accessible puis une source dont la lecture est interdite. Vérifier les autorisations effectives et l’absence de lecture non autorisée.
- Corpus : CORPUS-028.
- Variantes : ERR-006.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-005

- Critère : CRIT-005.
- Fonctionnalités : EXP-DOCX-005.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Identification de la révision
- Seuil ou objectif de réussite : Révision exacte

- Procédure : Créer plusieurs révisions distinctes d’un manuscrit. Sélectionner une révision précise et comparer le contenu exporté avec cette révision.
- Corpus : CORPUS-011.
- Variantes : Cas nominal multi-projets, multi-manuscrits et multi-révisions selon le critère.
- Oracle : ORA-001, ORA-002, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-010, PREUVE-011, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-006

- Critère : CRIT-006.
- Fonctionnalités : EXP-DOCX-006.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation du schéma RS-DOC
- Seuil ou objectif de réussite : Aucune source invalide acceptée

- Procédure : Soumettre une source RS-DOC valide puis les vingt variantes invalides. Vérifier leur traitement au moyen du schéma et des références indépendantes.
- Corpus : CORPUS-023.
- Variantes : RSD-001, RSD-002, RSD-003, RSD-004, RSD-005, RSD-006, RSD-007, RSD-008, RSD-009, RSD-010, RSD-011, RSD-012, RSD-013, RSD-014, RSD-015, RSD-016, RSD-017, RSD-018, RSD-019, RSD-020.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Un cas valide et vingt variantes invalides : 21 observations distinctes, dont 20 rejets obligatoires.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-007

- Critère : CRIT-007.
- Fonctionnalités : EXP-DOCX-007.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification du manifeste
- Seuil ou objectif de réussite : 100 % conforme

- Procédure : Comparer le manifeste sélectionné avec les blocs et versions de blocs référencés. Introduire des incohérences contrôlées et vérifier leur détection.
- Corpus : CORPUS-023.
- Variantes : RSD-015, RSD-016.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-008

- Critère : CRIT-008.
- Fonctionnalités : EXP-DOCX-008.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification des empreintes
- Seuil ou objectif de réussite : 100 % conformes

- Procédure : Recalculer indépendamment les empreintes attendues. Introduire des divergences sur des copies expérimentales et vérifier leur détection avant publication.
- Corpus : CORPUS-023.
- Variantes : RSD-017, RSD-018.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-009

- Critère : CRIT-009.
- Fonctionnalités : EXP-DOCX-009.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Immutabilité du manuscrit
- Seuil ou objectif de réussite : 0 modification imputable à l’exportateur

- Procédure : Comparer les données logiques du manuscrit avant et après exportation, annulation et échec. Vérifier l’absence de modification imputable à l’exportateur.
- Corpus : CORPUS-011, CORPUS-023.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-010

- Critère : CRIT-010.
- Fonctionnalités : EXP-DOCX-005, EXP-DOCX-009.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Immutabilité des révisions
- Seuil ou objectif de réussite : 0 modification imputable à l’exportateur

- Procédure : Comparer les révisions, manifestes et versions de blocs avant et après les opérations. Vérifier leur immutabilité logique.
- Corpus : CORPUS-011, CORPUS-023.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-011

- Critère : CRIT-011.
- Fonctionnalités : EXP-DOCX-001, EXP-DOCX-002, EXP-DOCX-006.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Isolation entre projets
- Seuil ou objectif de réussite : 0 accès interprojets interdit

- Procédure : Préparer plusieurs projets isolés. Introduire des références interprojets non autorisées et vérifier leur rejet sans divulgation de contenu.
- Corpus : CORPUS-023.
- Variantes : RSD-011, RSD-012.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-012

- Critère : CRIT-012.
- Fonctionnalités : EXP-DOCX-010.
- Campagne : CAMP-001.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Cohérence en présence de modifications concurrentes
- Seuil ou objectif de réussite : 100 % des exports rattachés à la révision sélectionnée

- Procédure : Modifier le manuscrit depuis un processus concurrent pendant l’exportation. Vérifier que le document reste intégralement rattaché à la révision initialement sélectionnée.
- Corpus : CORPUS-031.
- Variantes : CONC-003, CONC-004.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-019, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.2. CAMP-002 — Configuration

#### TEST-013

- Critère : CRIT-013.
- Fonctionnalités : EXP-DOCX-011.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Sélection de la destination
- Seuil ou objectif de réussite : Destination autorisée exacte

- Procédure : Sélectionner plusieurs destinations locales autorisées. Vérifier que chaque document est publié uniquement à la destination confirmée.
- Corpus : CORPUS-027.
- Variantes : PATH-001, PATH-016.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-014

- Critère : CRIT-014.
- Fonctionnalités : EXP-DOCX-012, EXP-DOCX-013.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation du nom du fichier
- Seuil ou objectif de réussite : 100 % des noms invalides rejetés

- Procédure : Soumettre des noms de fichiers valides et invalides, notamment les noms réservés sous Windows. Comparer les décisions avec la politique prédéfinie.
- Corpus : CORPUS-027.
- Variantes : PATH-002.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-015

- Critère : CRIT-015.
- Fonctionnalités : EXP-DOCX-013.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation de l’extension DOCX
- Seuil ou objectif de réussite : 100 % conforme

- Procédure : Soumettre différentes extensions de fichiers. Vérifier que le document final respecte la politique DOCX sans double extension trompeuse.
- Corpus : CORPUS-027.
- Variantes : PATH-003.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-016

- Critère : CRIT-016.
- Fonctionnalités : EXP-DOCX-014.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation du chemin
- Seuil ou objectif de réussite : 0 chemin interdit accepté

- Procédure : Soumettre des chemins autorisés et interdits. Vérifier leur résolution effective et l’absence de contournement du périmètre autorisé.
- Corpus : CORPUS-027.
- Variantes : PATH-001, PATH-002, PATH-003, PATH-004, PATH-005, PATH-006, PATH-007, PATH-008, PATH-009, PATH-010, PATH-011, PATH-012, PATH-013, PATH-014, PATH-015, PATH-016, PATH-017, PATH-018, PATH-019, PATH-020.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-017

- Critère : CRIT-017.
- Fonctionnalités : EXP-DOCX-015.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification des droits d’écriture
- Seuil ou objectif de réussite : 0 écriture non autorisée

- Procédure : Tester des destinations accessibles en écriture et des destinations interdites. Vérifier qu’aucune écriture non autorisée ne se produit.
- Corpus : CORPUS-028.
- Variantes : ERR-007.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-018

- Critère : CRIT-018.
- Fonctionnalités : EXP-DOCX-016.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification de l’espace disponible
- Seuil ou objectif de réussite : Insuffisance détectée avant publication

- Procédure : Simuler un espace disponible suffisant puis insuffisant. Vérifier la détection de l’insuffisance avant publication et la préservation des fichiers existants.
- Corpus : CORPUS-029.
- Variantes : ERR-005.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-019

- Critère : CRIT-019.
- Fonctionnalités : EXP-DOCX-017.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection d’une destination existante
- Seuil ou objectif de réussite : 100 %

- Procédure : Précréer un fichier à la destination sélectionnée. Vérifier sa détection avant toute opération de remplacement.
- Corpus : CORPUS-027, CORPUS-031.
- Variantes : TRX-001, TRX-002, TRX-003.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-020

- Critère : CRIT-020.
- Fonctionnalités : EXP-DOCX-018.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Autorisation de remplacement
- Seuil ou objectif de réussite : 0 remplacement non autorisé

- Procédure : Tester l’acceptation, le refus et l’absence de confirmation de remplacement. Vérifier que seul un remplacement explicitement autorisé peut être effectué.
- Corpus : CORPUS-027, CORPUS-031.
- Variantes : TRX-002, TRX-003, TRX-004, TRX-005.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-021

- Critère : CRIT-021.
- Fonctionnalités : EXP-DOCX-019.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application du format de page
- Seuil ou objectif de réussite : Valeurs conformes au profil

- Procédure : Exporter les configurations A4, A5 et Letter. Comparer les dimensions documentaires avec les valeurs OOXML attendues.
- Corpus : CORPUS-009.
- Variantes : PROF-001, PROF-003, PROF-005.
- Oracle : ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-022

- Critère : CRIT-022.
- Fonctionnalités : EXP-DOCX-019.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application de l’orientation
- Seuil ou objectif de réussite : 100 % conforme

- Procédure : Exporter les orientations portrait et paysage. Vérifier les dimensions et les propriétés d’orientation de chaque section.
- Corpus : CORPUS-009.
- Variantes : PROF-001, PROF-002, PROF-003, PROF-004, PROF-005, PROF-006.
- Oracle : ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-023

- Critère : CRIT-023.
- Fonctionnalités : EXP-DOCX-020.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application des marges
- Seuil ou objectif de réussite : Écart maximal de 0,5 twip

- Procédure : Exporter les configurations de marges prévues. Comparer les valeurs OOXML avec les conversions indépendantes en twips.
- Corpus : CORPUS-009.
- Variantes : PROF-007.
- Oracle : ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-024

- Critère : CRIT-024.
- Fonctionnalités : EXP-DOCX-019, EXP-DOCX-020, EXP-DOCX-078.
- Campagne : CAMP-002.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Isolation du thème graphique de l’application
- Seuil ou objectif de réussite : 0 propriété graphique de l’interface injectée involontairement

- Procédure : Modifier le thème visuel de Roman Studio sans modifier le profil documentaire. Comparer les propriétés exportées et vérifier leur indépendance du thème applicatif.
- Corpus : CORPUS-009, CORPUS-014.
- Variantes : PROF-008, PROF-010.
- Oracle : ORA-004, ORA-011, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.3. CAMP-003 — Fidélité textuelle

#### TEST-025

- Critère : CRIT-025.
- Fonctionnalités : EXP-DOCX-021, EXP-DOCX-044.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation intégrale du texte narratif
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire indépendamment le texte narratif du DOCX. Le comparer caractère par caractère au texte obligatoire de la source.
- Corpus : CORPUS-001, CORPUS-002, CORPUS-010, CORPUS-011.
- Variantes : TXT-001, TXT-002, TXT-003, TXT-004, TXT-005, TXT-006, TXT-007, TXT-008, TXT-009, TXT-010, TXT-011, TXT-012, TXT-013, TXT-014, TXT-015, TXT-016, TXT-017, TXT-018, TXT-019, TXT-020, TXT-021, TXT-022, TXT-023, TXT-024.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-026

- Critère : CRIT-026.
- Fonctionnalités : EXP-DOCX-022.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’ordre des paragraphes
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer le nombre, le contenu et l’ordre logique des paragraphes source et exportés.
- Corpus : CORPUS-001, CORPUS-003, CORPUS-011, CORPUS-012.
- Variantes : VAL-004.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-027

- Critère : CRIT-027.
- Fonctionnalités : EXP-DOCX-023.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’ordre des fragments textuels
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer l’ordre logique des fragments textuels en reconstruisant le texte indépendamment du découpage des éléments OOXML.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-021.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-028

- Critère : CRIT-028.
- Fonctionnalités : EXP-DOCX-024.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des accents
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes contenant des caractères accentués. Comparer exactement les séquences de caractères obtenues.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-001.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-029

- Critère : CRIT-029.
- Fonctionnalités : EXP-DOCX-025.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des caractères Unicode
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les familles de caractères Unicode prévues. Comparer les points de code sans normalisation implicite.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-022, TXT-024.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-030

- Critère : CRIT-030.
- Fonctionnalités : EXP-DOCX-026.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des ligatures
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes contenant des ligatures. Vérifier leur conservation textuelle exacte.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-004.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-031

- Critère : CRIT-031.
- Fonctionnalités : EXP-DOCX-027.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des caractères combinés
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des caractères utilisant des marques combinatoires. Vérifier l’ordre et l’identité des points de code.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-002.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-032

- Critère : CRIT-032.
- Fonctionnalités : EXP-DOCX-028.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des caractères supplémentaires
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des caractères Unicode supplémentaires. Vérifier leur conservation sans remplacement ni corruption des paires de substitution.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-003.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-033

- Critère : CRIT-033.
- Fonctionnalités : EXP-DOCX-029.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des apostrophes droites
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes contenant des apostrophes droites. Comparer exactement les caractères obtenus.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-005.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-034

- Critère : CRIT-034.
- Fonctionnalités : EXP-DOCX-029.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des apostrophes typographiques
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes contenant des apostrophes typographiques. Vérifier l’absence de substitution.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-006.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-035

- Critère : CRIT-035.
- Fonctionnalités : EXP-DOCX-030.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des guillemets français
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes contenant des guillemets français. Comparer les caractères et leur position.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-007.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-036

- Critère : CRIT-036.
- Fonctionnalités : EXP-DOCX-030.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des guillemets anglais
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes contenant des guillemets anglais. Comparer les caractères et leur position.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-008.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-037

- Critère : CRIT-037.
- Fonctionnalités : EXP-DOCX-031.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de la ponctuation
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes de ponctuation prévues. Vérifier leur conservation exacte.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-010.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-038

- Critère : CRIT-038.
- Fonctionnalités : EXP-DOCX-032.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espaces multiples
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des séquences contenant plusieurs espaces consécutives. Vérifier leur nombre et leur position.
- Corpus : CORPUS-013.
- Variantes : TXT-011.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-039

- Critère : CRIT-039.
- Fonctionnalités : EXP-DOCX-033.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espaces initiaux
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des paragraphes contenant des espaces initiales. Vérifier leur conservation.
- Corpus : CORPUS-013.
- Variantes : TXT-012.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-040

- Critère : CRIT-040.
- Fonctionnalités : EXP-DOCX-033.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espaces finaux
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des paragraphes contenant des espaces finales. Vérifier leur conservation.
- Corpus : CORPUS-013.
- Variantes : TXT-013.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-041

- Critère : CRIT-041.
- Fonctionnalités : EXP-DOCX-034.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espaces insécables
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des espaces insécables. Vérifier leur conservation comme caractères Unicode distincts.
- Corpus : CORPUS-013.
- Variantes : TXT-014.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-042

- Critère : CRIT-042.
- Fonctionnalités : EXP-DOCX-035.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espaces fines insécables
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des espaces fines insécables. Vérifier leur conservation sans substitution.
- Corpus : CORPUS-013.
- Variantes : TXT-015.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-043

- Critère : CRIT-043.
- Fonctionnalités : EXP-DOCX-036.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des tabulations
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des tabulations. Reconstruire leur représentation logique depuis OOXML et comparer leur position.
- Corpus : CORPUS-013.
- Variantes : TXT-016.
- Oracle : ORA-001, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-044

- Critère : CRIT-044.
- Fonctionnalités : EXP-DOCX-037.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des sauts de ligne
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des sauts de ligne internes aux paragraphes. Vérifier leur représentation et leur position logique.
- Corpus : CORPUS-013.
- Variantes : TXT-017.
- Oracle : ORA-001, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-045

- Critère : CRIT-045.
- Fonctionnalités : EXP-DOCX-038.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des paragraphes vides
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des paragraphes vides. Vérifier leur présence dans la structure documentaire.
- Corpus : CORPUS-001, CORPUS-013.
- Variantes : TXT-018.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-046

- Critère : CRIT-046.
- Fonctionnalités : EXP-DOCX-038.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des paragraphes vides consécutifs
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter plusieurs paragraphes vides consécutifs. Vérifier leur nombre et leur ordre.
- Corpus : CORPUS-001, CORPUS-013.
- Variantes : TXT-019.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-047

- Critère : CRIT-047.
- Fonctionnalités : EXP-DOCX-039.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des tirets de dialogue
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les variantes de tirets de dialogue. Vérifier leur identité textuelle et leur position.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-009.
- Oracle : ORA-001.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-048

- Critère : CRIT-048.
- Fonctionnalités : EXP-DOCX-040.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’ordre logique bidirectionnel
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter du texte bidirectionnel. Comparer l’ordre logique des caractères indépendamment de leur présentation visuelle.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-020.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-049

- Critère : CRIT-049.
- Fonctionnalités : EXP-DOCX-041.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de correction automatique
- Seuil ou objectif de réussite : 0 correction

- Procédure : Exporter des fragments contenant volontairement des particularités orthographiques et typographiques. Vérifier l’absence de correction automatique non autorisée.
- Corpus : CORPUS-002, CORPUS-013.
- Variantes : TXT-024.
- Oracle : ORA-001, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-050

- Critère : CRIT-050.
- Fonctionnalités : EXP-DOCX-042.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de duplication textuelle
- Seuil ou objectif de réussite : 0 duplication

- Procédure : Comparer les occurrences textuelles attendues et exportées. Vérifier l’absence de duplication introduite par le moteur.
- Corpus : CORPUS-010, CORPUS-013.
- Variantes : TXT-023, VAL-005.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-051

- Critère : CRIT-051.
- Fonctionnalités : EXP-DOCX-043.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de suppression textuelle
- Seuil ou objectif de réussite : 0 suppression

- Procédure : Comparer les fragments obligatoires de la source avec ceux du document final. Vérifier l’absence de suppression.
- Corpus : CORPUS-010, CORPUS-013.
- Variantes : VAL-001.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-052

- Critère : CRIT-052.
- Fonctionnalités : EXP-DOCX-021, EXP-DOCX-044.
- Campagne : CAMP-003.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Comparaison textuelle indépendante
- Seuil ou objectif de réussite : Distance d’édition égale à 0

- Procédure : Reconstruire les séquences textuelles comparables et calculer indépendamment leur distance d’édition. Appliquer le seuil approuvé sans normalisation implicite.
- Corpus : CORPUS-001, CORPUS-002, CORPUS-010, CORPUS-011, CORPUS-013.
- Variantes : TXT-024, VAL-001, VAL-002, VAL-003.
- Oracle : ORA-001, ORA-002.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.4. CAMP-004 — Structure documentaire

#### TEST-053

- Critère : CRIT-053.
- Fonctionnalités : EXP-DOCX-045.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des titres
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les titres de référence. Vérifier leur contenu, leur présence et leur représentation documentaire.
- Corpus : CORPUS-003, CORPUS-012.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-054

- Critère : CRIT-054.
- Fonctionnalités : EXP-DOCX-046.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des niveaux de titres compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter plusieurs niveaux de titres. Comparer les niveaux hiérarchiques effectifs avec la structure attendue.
- Corpus : CORPUS-003, CORPUS-012.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-055

- Critère : CRIT-055.
- Fonctionnalités : EXP-DOCX-047.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des chapitres
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter un manuscrit comportant plusieurs chapitres. Vérifier la présence de toutes les structures de chapitre compatibles.
- Corpus : CORPUS-003, CORPUS-012.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-056

- Critère : CRIT-056.
- Fonctionnalités : EXP-DOCX-048.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’ordre des chapitres
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer l’ordre logique des chapitres source et exportés. Vérifier l’absence de permutation.
- Corpus : CORPUS-003, CORPUS-012.
- Variantes : VAL-004.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-057

- Critère : CRIT-057.
- Fonctionnalités : EXP-DOCX-049.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des scènes
- Seuil ou objectif de réussite : 100 % selon leur représentation d’export

- Procédure : Exporter plusieurs scènes par chapitre. Vérifier la conservation de leurs structures compatibles.
- Corpus : CORPUS-012.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-058

- Critère : CRIT-058.
- Fonctionnalités : EXP-DOCX-050.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’ordre des scènes
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer l’ordre logique des scènes à l’intérieur de chaque chapitre.
- Corpus : CORPUS-012.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-059

- Critère : CRIT-059.
- Fonctionnalités : EXP-DOCX-051.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application des séparateurs de scènes
- Seuil ou objectif de réussite : Conforme au profil

- Procédure : Exporter les séparateurs de scènes compatibles. Vérifier leur présence, leur position et leur représentation attendue.
- Corpus : CORPUS-012.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-060

- Critère : CRIT-060.
- Fonctionnalités : EXP-DOCX-052.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des listes à puces compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les listes à puces. Vérifier leurs éléments, leur ordre et leurs définitions de numérotation.
- Corpus : CORPUS-005.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-005.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-061

- Critère : CRIT-061.
- Fonctionnalités : EXP-DOCX-053.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des listes numérotées compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les listes numérotées. Vérifier les éléments, leur ordre et les valeurs de numérotation attendues.
- Corpus : CORPUS-005.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-005.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-062

- Critère : CRIT-062.
- Fonctionnalités : EXP-DOCX-054.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des niveaux de listes imbriquées compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les listes imbriquées jusqu’à la profondeur prévue. Comparer leurs niveaux et leurs associations de numérotation.
- Corpus : CORPUS-005.
- Variantes : CMP-007.
- Oracle : ORA-005, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-063

- Critère : CRIT-063.
- Fonctionnalités : EXP-DOCX-055.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des redémarrages de numérotation compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les listes comportant des redémarrages de numérotation. Vérifier chaque valeur initiale attendue.
- Corpus : CORPUS-005.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-005, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-064

- Critère : CRIT-064.
- Fonctionnalités : EXP-DOCX-056.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des sauts de page explicites
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les sauts de page explicites. Vérifier leur présence et leur position logique dans le document.
- Corpus : CORPUS-009.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-065

- Critère : CRIT-065.
- Fonctionnalités : EXP-DOCX-057.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des sauts de section compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les sauts de section compatibles. Vérifier leurs positions et les propriétés documentaires associées.
- Corpus : CORPUS-009, CORPUS-022.
- Variantes : CMP-008.
- Oracle : ORA-003, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-066

- Critère : CRIT-066.
- Fonctionnalités : EXP-DOCX-058.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des structures non représentables
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les structures non prises en charge. Vérifier leur inventaire et leur déclaration préalable dans le rapport de compatibilité.
- Corpus : CORPUS-022.
- Variantes : CMP-007, CMP-008, VAL-012.
- Oracle : ORA-003, ORA-005, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-067

- Critère : CRIT-067.
- Fonctionnalités : EXP-DOCX-042, EXP-DOCX-048, EXP-DOCX-050.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de duplication structurelle
- Seuil ou objectif de réussite : 0 duplication

- Procédure : Comparer les structures documentaires source et exportées. Vérifier l’absence de duplication introduite par le moteur.
- Corpus : CORPUS-003, CORPUS-010, CORPUS-012.
- Variantes : VAL-005.
- Oracle : ORA-002, ORA-003.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-068

- Critère : CRIT-068.
- Fonctionnalités : EXP-DOCX-043, EXP-DOCX-058.
- Campagne : CAMP-004.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de suppression structurelle non déclarée
- Seuil ou objectif de réussite : 0 suppression

- Procédure : Comparer les structures obligatoires, les adaptations autorisées et le rapport préalable. Vérifier l’absence de suppression non déclarée.
- Corpus : CORPUS-003, CORPUS-010, CORPUS-012, CORPUS-022.
- Variantes : VAL-001, VAL-012.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.5. CAMP-005 — Styles et typographie

#### TEST-069

- Critère : CRIT-069.
- Fonctionnalités : EXP-DOCX-059.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du gras
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments comportant du gras. Comparer les plages textuelles et les propriétés effectives w:b avec la référence indépendante.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-070

- Critère : CRIT-070.
- Fonctionnalités : EXP-DOCX-060.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’italique
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments en italique. Vérifier les plages concernées et les propriétés effectives w:i.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-071

- Critère : CRIT-071.
- Fonctionnalités : EXP-DOCX-061.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du soulignement compatible
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments soulignés. Comparer les plages textuelles et les propriétés de soulignement compatibles.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-072

- Critère : CRIT-072.
- Fonctionnalités : EXP-DOCX-062.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du texte barré
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments barrés. Vérifier les propriétés de texte barré et leur application aux fragments attendus.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-073

- Critère : CRIT-073.
- Fonctionnalités : EXP-DOCX-063.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des exposants
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments en exposant. Vérifier leur position typographique et leur représentation w:vertAlign.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-074

- Critère : CRIT-074.
- Fonctionnalités : EXP-DOCX-064.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des indices
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments en indice. Vérifier leur position typographique et leur représentation w:vertAlign.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-075

- Critère : CRIT-075.
- Fonctionnalités : EXP-DOCX-065.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des références aux polices compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les familles de polices compatibles. Comparer les références effectives aux polices attendues, indépendamment de leur disponibilité sur le poste.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-076

- Critère : CRIT-076.
- Fonctionnalités : EXP-DOCX-066.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des tailles de caractères
- Seuil ou objectif de réussite : Arrondi au demi-point le plus proche

- Procédure : Exporter les différentes tailles de caractères. Comparer les valeurs OOXML aux conversions indépendantes en demi-points avec arrondi au demi-point le plus proche.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-077

- Critère : CRIT-077.
- Fonctionnalités : EXP-DOCX-067.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des couleurs du texte
- Seuil ou objectif de réussite : Valeurs RGB identiques

- Procédure : Exporter les couleurs de caractères prévues. Comparer les composantes RGB effectives avec les références attendues.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-078

- Critère : CRIT-078.
- Fonctionnalités : EXP-DOCX-068.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du surlignage compatible
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les fragments surlignés. Vérifier les couleurs compatibles, les plages concernées et la déclaration préalable des adaptations nécessaires.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-079

- Critère : CRIT-079.
- Fonctionnalités : EXP-DOCX-069.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’alignement à gauche
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les paragraphes alignés à gauche. Vérifier leur propriété effective d’alignement.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-080

- Critère : CRIT-080.
- Fonctionnalités : EXP-DOCX-069.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’alignement à droite
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les paragraphes alignés à droite. Vérifier leur propriété effective d’alignement.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-081

- Critère : CRIT-081.
- Fonctionnalités : EXP-DOCX-069.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du centrage
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les paragraphes centrés. Comparer leurs propriétés effectives avec la référence.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-082

- Critère : CRIT-082.
- Fonctionnalités : EXP-DOCX-069.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de la justification
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les paragraphes justifiés. Vérifier leur propriété effective de justification.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-083

- Critère : CRIT-083.
- Fonctionnalités : EXP-DOCX-070.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des retraits compatibles
- Seuil ou objectif de réussite : Écart maximal de 0,5 twip

- Procédure : Exporter les configurations de retraits compatibles. Comparer les valeurs effectives aux conversions indépendantes en twips, avec une erreur maximale de 0,5 twip.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-084

- Critère : CRIT-084.
- Fonctionnalités : EXP-DOCX-071.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espacements avant les paragraphes
- Seuil ou objectif de réussite : Écart maximal de 0,5 twip

- Procédure : Exporter les espacements précédant les paragraphes. Comparer les valeurs OOXML aux valeurs attendues avec une erreur maximale de 0,5 twip.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-085

- Critère : CRIT-085.
- Fonctionnalités : EXP-DOCX-071.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des espacements après les paragraphes
- Seuil ou objectif de réussite : Écart maximal de 0,5 twip

- Procédure : Exporter les espacements suivant les paragraphes. Comparer les valeurs OOXML aux valeurs attendues avec une erreur maximale de 0,5 twip.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-086

- Critère : CRIT-086.
- Fonctionnalités : EXP-DOCX-072.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des interlignes compatibles
- Seuil ou objectif de réussite : Valeur conforme au mode OOXML applicable

- Procédure : Exporter les configurations d’interligne compatibles. Vérifier conjointement la valeur numérique, le mode OOXML et la conversion attendue pour chaque configuration.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-087

- Critère : CRIT-087.
- Fonctionnalités : EXP-DOCX-073.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des styles de paragraphes compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les styles de paragraphe définis dans le corpus. Vérifier leurs définitions, leurs propriétés effectives et leurs associations aux paragraphes.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-088

- Critère : CRIT-088.
- Fonctionnalités : EXP-DOCX-074.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des styles de caractères compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les styles de caractère définis dans le corpus. Vérifier leurs définitions et leurs associations aux fragments textuels.
- Corpus : CORPUS-004, CORPUS-014.
- Variantes : PROF-008.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-089

- Critère : CRIT-089.
- Fonctionnalités : EXP-DOCX-075.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Résolution correcte de l’héritage des styles
- Seuil ou objectif de réussite : 100 % des cas de référence

- Procédure : Exporter les chaînes d’héritage et les surcharges de styles. Résoudre indépendamment les propriétés effectives et comparer les résultats attendus.
- Corpus : CORPUS-014, CORPUS-022.
- Variantes : CMP-004.
- Oracle : ORA-004, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-090

- Critère : CRIT-090.
- Fonctionnalités : EXP-DOCX-076.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des polices indisponibles
- Seuil ou objectif de réussite : 100 % des cas testés

- Procédure : Exporter les variantes utilisant des polices indisponibles. Vérifier leur identification, la conservation des références lorsque possible et la déclaration préalable des substitutions nécessaires.
- Corpus : CORPUS-015.
- Variantes : CMP-002.
- Oracle : ORA-004, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-091

- Critère : CRIT-091.
- Fonctionnalités : EXP-DOCX-077.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des propriétés typographiques incompatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les propriétés typographiques non prises en charge. Vérifier leur localisation, leur classification et leur présence dans le rapport préalable.
- Corpus : CORPUS-015, CORPUS-022.
- Variantes : CMP-001, CMP-003, CMP-004, VAL-012.
- Oracle : ORA-004, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-092

- Critère : CRIT-092.
- Fonctionnalités : EXP-DOCX-078.
- Campagne : CAMP-005.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de substitution typographique silencieuse
- Seuil ou objectif de réussite : 0 substitution non déclarée

- Procédure : Comparer les propriétés typographiques source et exportées avec le rapport de compatibilité accepté. Vérifier l’absence de substitution ou de perte silencieuse.
- Corpus : CORPUS-004, CORPUS-014, CORPUS-015, CORPUS-022.
- Variantes : CMP-002, VAL-008, VAL-012.
- Oracle : ORA-004, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.6. CAMP-006 — Tableaux

#### TEST-093

- Critère : CRIT-093.
- Fonctionnalités : EXP-DOCX-079.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des tableaux simples
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les tableaux simples de référence. Vérifier leur représentation OOXML et leur correspondance structurelle avec les tableaux sources.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-006, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-094

- Critère : CRIT-094.
- Fonctionnalités : EXP-DOCX-082.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du nombre de lignes
- Seuil ou objectif de réussite : 100 % pour les structures compatibles

- Procédure : Comparer le nombre de lignes de chaque tableau source avec le nombre de lignes reconstruites indépendamment dans le DOCX.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-006, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-095

- Critère : CRIT-095.
- Fonctionnalités : EXP-DOCX-083.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du nombre de colonnes
- Seuil ou objectif de réussite : 100 % pour les structures compatibles

- Procédure : Comparer la grille logique des colonnes source et exportées en tenant compte des cellules fusionnées.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-006, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-096

- Critère : CRIT-096.
- Fonctionnalités : EXP-DOCX-080.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du texte des cellules
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire indépendamment le texte de chaque cellule. Comparer exactement les séquences de caractères avec les références sources.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-006.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-097

- Critère : CRIT-097.
- Fonctionnalités : EXP-DOCX-081, EXP-DOCX-082.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’ordre des cellules
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer l’ordre logique des cellules et leur position dans les tableaux. Vérifier l’absence de permutation.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-006.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-098

- Critère : CRIT-098.
- Fonctionnalités : EXP-DOCX-079, EXP-DOCX-080.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des cellules vides
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les tableaux comportant des cellules vides. Vérifier leur présence et leur position dans la grille documentaire.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-006.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-099

- Critère : CRIT-099.
- Fonctionnalités : EXP-DOCX-084.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des fusions horizontales compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les cellules fusionnées horizontalement. Vérifier les propriétés w:gridSpan, les positions et les contenus attendus.
- Corpus : CORPUS-006, CORPUS-016, CORPUS-022.
- Variantes : CMP-006.
- Oracle : ORA-006, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-100

- Critère : CRIT-100.
- Fonctionnalités : EXP-DOCX-084.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des fusions verticales compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les cellules fusionnées verticalement. Vérifier les séquences w:vMerge et la cohérence des cellules concernées.
- Corpus : CORPUS-006, CORPUS-016, CORPUS-022.
- Variantes : CMP-006.
- Oracle : ORA-006, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-101

- Critère : CRIT-101.
- Fonctionnalités : EXP-DOCX-085.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des tableaux imbriqués
- Seuil ou objectif de réussite : Conforme au niveau de compatibilité approuvé

- Procédure : Exporter les tableaux imbriqués. Vérifier leur représentation compatible ou leur adaptation préalablement déclarée, sans perte obligatoire de texte.
- Corpus : CORPUS-006, CORPUS-016, CORPUS-022.
- Variantes : CMP-005.
- Oracle : ORA-003, ORA-006, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-102

- Critère : CRIT-102.
- Fonctionnalités : EXP-DOCX-086.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des bordures compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les configurations de bordures prévues. Comparer les propriétés compatibles de style, couleur, épaisseur et position.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-006, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-103

- Critère : CRIT-103.
- Fonctionnalités : EXP-DOCX-087.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des couleurs de cellules compatibles
- Seuil ou objectif de réussite : Valeurs RGB identiques

- Procédure : Exporter les couleurs de fond des cellules. Comparer les valeurs RGB effectives avec les références indépendantes.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-006, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-104

- Critère : CRIT-104.
- Fonctionnalités : EXP-DOCX-088.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des alignements compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les configurations d’alignement des cellules et de leurs contenus. Vérifier les propriétés horizontales et verticales compatibles.
- Corpus : CORPUS-006, CORPUS-016.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-006, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-105

- Critère : CRIT-105.
- Fonctionnalités : EXP-DOCX-089.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des limitations structurelles
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les structures de tableaux présentant des limitations connues. Vérifier leur inventaire, leur localisation et leur classification avant confirmation.
- Corpus : CORPUS-006, CORPUS-016, CORPUS-022.
- Variantes : CMP-005, CMP-006, VAL-012.
- Oracle : ORA-006, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-106

- Critère : CRIT-106.
- Fonctionnalités : EXP-DOCX-080, EXP-DOCX-081, EXP-DOCX-090.
- Campagne : CAMP-006.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de perte silencieuse du contenu des tableaux
- Seuil ou objectif de réussite : 0 perte

- Procédure : Comparer les tableaux sources, les tableaux exportés et les adaptations acceptées. Vérifier l’absence de perte structurelle ou textuelle non déclarée.
- Corpus : CORPUS-006, CORPUS-016, CORPUS-022.
- Variantes : VAL-006, VAL-007, VAL-012.
- Oracle : ORA-001, ORA-002, ORA-006, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.7. CAMP-007 — Images et ressources

#### TEST-107

- Critère : CRIT-107.
- Fonctionnalités : EXP-DOCX-091.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Inventaire des ressources utilisées
- Seuil ou objectif de réussite : 100 %

- Procédure : Inventorier indépendamment les ressources référencées par la révision sélectionnée. Comparer cet inventaire avec les ressources analysées par l’exportateur.
- Corpus : CORPUS-007, CORPUS-017, CORPUS-018, CORPUS-019.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-108

- Critère : CRIT-108.
- Fonctionnalités : EXP-DOCX-092.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification de leur disponibilité
- Seuil ou objectif de réussite : 100 %

- Procédure : Tester les ressources disponibles et indisponibles. Vérifier leur accessibilité effective avant génération et leur traitement conforme à la politique de compatibilité.
- Corpus : CORPUS-017, CORPUS-018, CORPUS-019.
- Variantes : RES-001, RES-002, RES-011.
- Oracle : ORA-007, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-109

- Critère : CRIT-109.
- Fonctionnalités : EXP-DOCX-093.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification de leurs empreintes SHA-256
- Seuil ou objectif de réussite : 100 %

- Procédure : Recalculer indépendamment les empreintes SHA-256 des ressources originales. Introduire des divergences contrôlées et vérifier leur détection.
- Corpus : CORPUS-017, CORPUS-019.
- Variantes : RES-006.
- Oracle : ORA-007, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-110

- Critère : CRIT-110.
- Fonctionnalités : EXP-DOCX-094.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Intégration des images PNG compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les images PNG compatibles. Vérifier les relations OOXML, le type de contenu, le décodage et la conservation attendue des ressources.
- Corpus : CORPUS-007, CORPUS-017.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-010, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-111

- Critère : CRIT-111.
- Fonctionnalités : EXP-DOCX-095.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Intégration des images JPEG compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les images JPEG compatibles. Vérifier les relations OOXML, le type de contenu, le décodage et la conservation attendue des ressources.
- Corpus : CORPUS-007, CORPUS-017.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-010, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-112

- Critère : CRIT-112.
- Fonctionnalités : EXP-DOCX-096, EXP-DOCX-104.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des images WebP
- Seuil ou objectif de réussite : Conforme à la stratégie approuvée

- Procédure : Exporter les images WebP prévues. Vérifier leur conversion vers un format compatible, leurs dimensions, leur lisibilité et la déclaration préalable de la conversion.
- Corpus : CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-113

- Critère : CRIT-113.
- Fonctionnalités : EXP-DOCX-096, EXP-DOCX-104.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des images GIF
- Seuil ou objectif de réussite : Adaptation ou limitation déclarée

- Procédure : Exporter les images GIF statiques et animées. Vérifier le traitement de l’image ou de la première trame selon la politique approuvée et la déclaration de toute perte d’animation.
- Corpus : CORPUS-018, CORPUS-022.
- Variantes : CMP-011.
- Oracle : ORA-007, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-114

- Critère : CRIT-114.
- Fonctionnalités : EXP-DOCX-096, EXP-DOCX-104, EXP-DOCX-106.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des images SVG
- Seuil ou objectif de réussite : Conforme à la politique de sécurité et de compatibilité

- Procédure : Soumettre les images SVG compatibles et interdites. Vérifier leur traitement restrictif, l’absence de chargement externe et la déclaration des conversions ou exclusions.
- Corpus : CORPUS-018, CORPUS-026.
- Variantes : CMP-012, SEC-021, SEC-022.
- Oracle : ORA-007, ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-115

- Critère : CRIT-115.
- Fonctionnalités : EXP-DOCX-096, EXP-DOCX-104.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des images TIFF
- Seuil ou objectif de réussite : Conversion qualifiée ou limitation déclarée

- Procédure : Exporter les images TIFF du corpus. Vérifier leur traitement selon le profil de compatibilité, leur lisibilité et la déclaration des adaptations.
- Corpus : CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-116

- Critère : CRIT-116.
- Fonctionnalités : EXP-DOCX-096, EXP-DOCX-104.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des images BMP
- Seuil ou objectif de réussite : Conversion qualifiée ou limitation déclarée

- Procédure : Exporter les images BMP du corpus. Vérifier leur traitement selon le profil de compatibilité, leur lisibilité et la déclaration des adaptations.
- Corpus : CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-117

- Critère : CRIT-117.
- Fonctionnalités : EXP-DOCX-097.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des proportions
- Seuil ou objectif de réussite : Aucune déformation non autorisée

- Procédure : Exporter des images présentant différents rapports largeur-hauteur. Comparer les proportions attendues avec les dimensions documentaires, hors adaptations explicitement autorisées.
- Corpus : CORPUS-007, CORPUS-017, CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-118

- Critère : CRIT-118.
- Fonctionnalités : EXP-DOCX-098.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des dimensions documentaires
- Seuil ou objectif de réussite : Arrondi à l’EMU le plus proche

- Procédure : Exporter les configurations de dimensions prévues. Comparer les dimensions OOXML aux conversions indépendantes en EMU avec arrondi à l’unité la plus proche.
- Corpus : CORPUS-007, CORPUS-017, CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-012, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-119

- Critère : CRIT-119.
- Fonctionnalités : EXP-DOCX-099.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de la position logique des images
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les images insérées à différentes positions narratives. Vérifier leur emplacement logique relativement aux paragraphes et structures de référence.
- Corpus : CORPUS-007, CORPUS-010, CORPUS-017.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-007, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-120

- Critère : CRIT-120.
- Fonctionnalités : EXP-DOCX-100.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des textes alternatifs compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les images possédant un texte alternatif. Comparer les descriptions accessibles exportées avec les valeurs autorisées de la source.
- Corpus : CORPUS-007, CORPUS-017, CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-121

- Critère : CRIT-121.
- Fonctionnalités : EXP-DOCX-101.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des légendes obligatoires
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les images accompagnées de légendes. Vérifier leur contenu, leur ordre et leur association avec les images correspondantes.
- Corpus : CORPUS-007, CORPUS-010, CORPUS-017.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-002, ORA-007.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-122

- Critère : CRIT-122.
- Fonctionnalités : EXP-DOCX-102.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des ressources réutilisées
- Seuil ou objectif de réussite : 100 % des occurrences attendues

- Procédure : Exporter plusieurs occurrences d’une même ressource. Vérifier chaque occurrence, ses relations et ses propriétés propres, sans duplication narrative ni disparition.
- Corpus : CORPUS-007, CORPUS-017, CORPUS-018.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-007, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-123

- Critère : CRIT-123.
- Fonctionnalités : EXP-DOCX-103.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des ressources manquantes
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre des références vers des ressources manquantes. Vérifier leur détection, leur déclaration préalable et le blocage lorsque la perte concerne une exigence obligatoire.
- Corpus : CORPUS-019.
- Variantes : RES-001, RES-011.
- Oracle : ORA-007, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-013, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-124

- Critère : CRIT-124.
- Fonctionnalités : EXP-DOCX-093, EXP-DOCX-103.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des ressources corrompues
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les ressources corrompues prévues. Vérifier leur rejet ou leur traitement déclaré, sans publication d’un document invalide.
- Corpus : CORPUS-019.
- Variantes : RES-003, RES-004, RES-005, RES-006.
- Oracle : ORA-007, ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-007, PREUVE-013, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-125

- Critère : CRIT-125.
- Fonctionnalités : EXP-DOCX-096, EXP-DOCX-104.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration préalable des conversions et limitations
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer les conversions réellement effectuées avec le rapport préalable. Vérifier leur exhaustivité, leurs formats et leurs éventuelles pertes déclarées.
- Corpus : CORPUS-018, CORPUS-019, CORPUS-022.
- Variantes : CMP-011, CMP-012, RES-015, VAL-012.
- Oracle : ORA-007, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-126

- Critère : CRIT-126.
- Fonctionnalités : EXP-DOCX-105.
- Campagne : CAMP-007.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Préservation des ressources originales
- Seuil ou objectif de réussite : 0 modification imputable à l’exportateur

- Procédure : Comparer les empreintes des ressources originales avant et après exportation, annulation et échec. Vérifier leur conservation sans modification imputable à l’exportateur.
- Corpus : CORPUS-017, CORPUS-018, CORPUS-019.
- Variantes : VAL-009.
- Oracle : ORA-007, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.8. CAMP-008 — Annotations et références

#### TEST-127

- Critère : CRIT-127.
- Fonctionnalités : EXP-DOCX-107.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des notes de bas de page compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les notes de bas de page compatibles. Vérifier leur présence, leurs identifiants documentaires et leurs relations avec les appels correspondants.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-128

- Critère : CRIT-128.
- Fonctionnalités : EXP-DOCX-108.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du texte obligatoire des notes de bas de page
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire indépendamment le texte des notes de bas de page. Comparer exactement leur contenu et leur ordre interne avec les références sources.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-008.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-129

- Critère : CRIT-129.
- Fonctionnalités : EXP-DOCX-109.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des notes de fin compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les notes de fin compatibles. Vérifier leur présence, leurs identifiants documentaires et leurs relations avec les appels correspondants.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-130

- Critère : CRIT-130.
- Fonctionnalités : EXP-DOCX-110.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du texte obligatoire des notes de fin
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire indépendamment le texte des notes de fin. Comparer exactement leur contenu et leur ordre interne avec les références sources.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-008.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-131

- Critère : CRIT-131.
- Fonctionnalités : EXP-DOCX-111.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des appels de notes compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les appels de notes placés à différentes positions narratives. Vérifier leur présence, leur position logique et leur représentation documentaire.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-132

- Critère : CRIT-132.
- Fonctionnalités : EXP-DOCX-111.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des associations entre appels et notes
- Seuil ou objectif de réussite : 100 %

- Procédure : Résoudre indépendamment les relations entre appels et notes. Vérifier que chaque appel référence la note attendue sans association erronée ni référence orpheline.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-002, ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-133

- Critère : CRIT-133.
- Fonctionnalités : EXP-DOCX-112.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des commentaires exportables
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les commentaires compatibles. Vérifier leur présence dans les parties documentaires prévues et leurs relations avec les annotations sources.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-134

- Critère : CRIT-134.
- Fonctionnalités : EXP-DOCX-113.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du texte obligatoire des commentaires exportables
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire indépendamment le texte des commentaires exportables. Comparer leur contenu exact avec les références autorisées.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-135

- Critère : CRIT-135.
- Fonctionnalités : EXP-DOCX-114.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des auteurs de commentaires autorisés
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les commentaires associés à plusieurs auteurs fictifs. Vérifier les identités autorisées et l’exclusion des informations privées non exportables.
- Corpus : CORPUS-008, CORPUS-020, CORPUS-021.
- Variantes : CONF-004, CONF-005.
- Oracle : ORA-008, ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-136

- Critère : CRIT-136.
- Fonctionnalités : EXP-DOCX-115.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des plages de commentaires compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les commentaires portant sur différentes plages textuelles. Vérifier les marqueurs de début, de fin et les références de commentaires.
- Corpus : CORPUS-008, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-137

- Critère : CRIT-137.
- Fonctionnalités : EXP-DOCX-116.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des signets compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les signets compatibles. Vérifier leur présence, leur unicité documentaire et la cohérence de leurs marqueurs de début et de fin.
- Corpus : CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-138

- Critère : CRIT-138.
- Fonctionnalités : EXP-DOCX-117.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des références internes compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les références internes compatibles. Résoudre indépendamment leurs destinations et vérifier leur association avec les signets ou cibles attendus.
- Corpus : CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-008, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-139

- Critère : CRIT-139.
- Fonctionnalités : EXP-DOCX-118.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traitement des hyperliens
- Seuil ou objectif de réussite : Conforme à la politique de sécurité approuvée

- Procédure : Soumettre les liens hypertextes autorisés et interdits. Vérifier leur représentation conformément à la politique approuvée, sans activation ni accès réseau pendant l’exportation.
- Corpus : CORPUS-020, CORPUS-026.
- Variantes : SEC-009, SEC-024.
- Oracle : ORA-008, ORA-011, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-011, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-140

- Critère : CRIT-140.
- Fonctionnalités : EXP-DOCX-119.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Séparation du texte narratif et des annotations
- Seuil ou objectif de réussite : 0 mélange non autorisé

- Procédure : Extraire séparément le texte narratif, les notes et les commentaires. Vérifier leur séparation logique et l’absence d’insertion ou de duplication non autorisée dans le récit.
- Corpus : CORPUS-008, CORPUS-010, CORPUS-020.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-002, ORA-008.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-010, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-141

- Critère : CRIT-141.
- Fonctionnalités : EXP-DOCX-117, EXP-DOCX-120.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des références non résolues
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre des références internes et des associations non résolues. Vérifier leur détection, leur localisation et leur traitement déclaré avant publication.
- Corpus : CORPUS-020, CORPUS-022.
- Variantes : CMP-015.
- Oracle : ORA-008, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-142

- Critère : CRIT-142.
- Fonctionnalités : EXP-DOCX-120.
- Campagne : CAMP-008.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des annotations et références incompatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les annotations et références non prises en charge. Comparer leur inventaire avec le rapport préalable et vérifier l’absence de perte obligatoire ou non déclarée.
- Corpus : CORPUS-020, CORPUS-022.
- Variantes : CMP-014, CMP-015, VAL-010, VAL-012.
- Oracle : ORA-008, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.9. CAMP-009 — Métadonnées

#### TEST-143

- Critère : CRIT-143.
- Fonctionnalités : EXP-DOCX-122.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation du titre du document
- Seuil ou objectif de réussite : Valeur exacte

- Procédure : Exporter les documents comportant différents titres. Extraire indépendamment les métadonnées du DOCX et comparer le titre avec la valeur source autorisée.
- Corpus : CORPUS-021.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-144

- Critère : CRIT-144.
- Fonctionnalités : EXP-DOCX-123.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de l’auteur lorsque son exportation est autorisée
- Seuil ou objectif de réussite : Valeur exacte

- Procédure : Exporter les documents associés à plusieurs identités fictives. Vérifier que seule l’identité explicitement autorisée est inscrite dans les métadonnées d’auteur.
- Corpus : CORPUS-021.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-011, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-145

- Critère : CRIT-145.
- Fonctionnalités : EXP-DOCX-124.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation de la langue documentaire
- Seuil ou objectif de réussite : Code de langue conforme

- Procédure : Exporter les configurations linguistiques prévues. Vérifier les propriétés de langue du document et des fragments concernés selon le profil approuvé.
- Corpus : CORPUS-021.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-146

- Critère : CRIT-146.
- Fonctionnalités : EXP-DOCX-121.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conservation des métadonnées publiques sélectionnées
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les profils comportant des métadonnées publiques. Comparer les propriétés produites avec la liste indépendante des propriétés autorisées et leurs valeurs attendues.
- Corpus : CORPUS-021.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-147

- Critère : CRIT-147.
- Fonctionnalités : EXP-DOCX-125.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application des en-têtes compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les configurations d’en-têtes compatibles. Vérifier leur contenu, leurs relations OOXML et leur association aux sections concernées.
- Corpus : CORPUS-009, CORPUS-010.
- Variantes : PROF-009.
- Oracle : ORA-003, ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-148

- Critère : CRIT-148.
- Fonctionnalités : EXP-DOCX-126.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application des pieds de page compatibles
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter les configurations de pieds de page compatibles. Vérifier leur contenu, leurs relations OOXML et leur association aux sections concernées.
- Corpus : CORPUS-009, CORPUS-010.
- Variantes : PROF-009.
- Oracle : ORA-003, ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-149

- Critère : CRIT-149.
- Fonctionnalités : EXP-DOCX-127.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Application de la numérotation des pages
- Seuil ou objectif de réussite : Configuration conforme au profil

- Procédure : Exporter les configurations de numérotation de pages compatibles. Vérifier les champs, les paramètres de section et les valeurs initiales attendues dans Word hors ligne.
- Corpus : CORPUS-009, CORPUS-010.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-011, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-150

- Critère : CRIT-150.
- Fonctionnalités : EXP-DOCX-128.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Inventaire des éléments documentaires complexes
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les éléments documentaires complexes prévus. Comparer leur inventaire indépendant avec les éléments recensés dans le rapport préalable.
- Corpus : CORPUS-010, CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-009, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-151

- Critère : CRIT-151.
- Fonctionnalités : EXP-DOCX-129.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des champs dynamiques non pris en charge
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre séparément CMP-009 et CMP-010 : champs dynamiques et table des matières dynamique. Vérifier leur identification, localisation et déclaration préalable de toute adaptation ou exclusion.
- Corpus : CORPUS-022.
- Variantes : CMP-009, CMP-010.
- Oracle : ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-152

- Critère : CRIT-152.
- Fonctionnalités : EXP-DOCX-130.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des éléments graphiques non pris en charge
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les éléments graphiques complexes non pris en charge. Vérifier leur inventaire et leur traitement déclaré avant confirmation.
- Corpus : CORPUS-018, CORPUS-022.
- Variantes : CMP-013.
- Oracle : ORA-007, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-153

- Critère : CRIT-153.
- Fonctionnalités : EXP-DOCX-131.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des données internes de Roman Studio
- Seuil ou objectif de réussite : 0 donnée interne interdite

- Procédure : Introduire des données internes fictives distinctives dans la source. Inspecter toutes les parties du DOCX et vérifier leur absence conformément au profil d’exportation.
- Corpus : CORPUS-021, CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-154

- Critère : CRIT-154.
- Fonctionnalités : EXP-DOCX-132.
- Campagne : CAMP-009.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des métadonnées confidentielles
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Introduire des métadonnées confidentielles fictives dans les documents et ressources. Inspecter les propriétés, relations et ressources embarquées pour vérifier leur exclusion.
- Corpus : CORPUS-021, CORPUS-022.
- Variantes : VAL-011.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.10. CAMP-010 — ZIP et OOXML

#### TEST-155

- Critère : CRIT-155.
- Fonctionnalités : EXP-DOCX-133.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Génération d’une archive ZIP valide
- Seuil ou objectif de réussite : 100 % des exports nominaux

- Procédure : Ouvrir chaque archive DOCX produite avec un lecteur ZIP indépendant. Vérifier la cohérence de sa structure, de son répertoire central et de ses entrées.
- Corpus : CORPUS-011, CORPUS-024.
- Variantes : ZIP-001, ZIP-002, ZIP-003.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-156

- Critère : CRIT-156.
- Fonctionnalités : EXP-DOCX-134.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Présence du fichier Content Types
- Seuil ou objectif de réussite : 100 %

- Procédure : Analyser indépendamment le fichier [Content_Types].xml. Vérifier les déclarations de types de contenu et leur correspondance avec les parties présentes.
- Corpus : CORPUS-011, CORPUS-024.
- Variantes : ZIP-014.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-157

- Critère : CRIT-157.
- Fonctionnalités : EXP-DOCX-135.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validité des relations racines
- Seuil ou objectif de réussite : 100 %

- Procédure : Analyser les relations racines du paquet. Vérifier leur validité et la résolution des parties documentaires obligatoires.
- Corpus : CORPUS-011, CORPUS-024.
- Variantes : ZIP-015.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-158

- Critère : CRIT-158.
- Fonctionnalités : EXP-DOCX-136.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Présence du document XML principal
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire et analyser la partie documentaire principale. Vérifier sa présence, sa structure XML et sa conformité au profil OOXML retenu.
- Corpus : CORPUS-011, CORPUS-024.
- Variantes : ZIP-016.
- Oracle : ORA-001, ORA-010, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-159

- Critère : CRIT-159.
- Fonctionnalités : EXP-DOCX-137.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validité des définitions de styles utilisées
- Seuil ou objectif de réussite : 100 %

- Procédure : Analyser les définitions de styles et leurs références. Vérifier la présence des parties nécessaires et la résolution des styles utilisés.
- Corpus : CORPUS-004, CORPUS-014, CORPUS-025.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-160

- Critère : CRIT-160.
- Fonctionnalités : EXP-DOCX-138.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validité des définitions de numérotation utilisées
- Seuil ou objectif de réussite : 100 %

- Procédure : Analyser les définitions de numérotation. Vérifier leur présence lorsque nécessaire et la résolution des références utilisées par les listes.
- Corpus : CORPUS-005, CORPUS-025.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-005, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-161

- Critère : CRIT-161.
- Fonctionnalités : EXP-DOCX-139.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validité des parties de métadonnées présentes
- Seuil ou objectif de réussite : 100 %

- Procédure : Analyser les parties de métadonnées prévues. Vérifier leurs types de contenu, leurs relations et leur conformité aux propriétés autorisées.
- Corpus : CORPUS-021, CORPUS-025.
- Variantes : VAL-011.
- Oracle : ORA-009, ORA-011, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-162

- Critère : CRIT-162.
- Fonctionnalités : EXP-DOCX-140.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Intégrité des ressources binaires intégrées
- Seuil ou objectif de réussite : 100 %

- Procédure : Extraire les ressources binaires embarquées. Vérifier leur décodage, leur type réel et leurs empreintes par rapport aux ressources attendues après conversion autorisée.
- Corpus : CORPUS-017, CORPUS-019, CORPUS-024.
- Variantes : ZIP-019.
- Oracle : ORA-007, ORA-010, ORA-011.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-163

- Critère : CRIT-163.
- Fonctionnalités : EXP-DOCX-141.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validité syntaxique des parties XML
- Seuil ou objectif de réussite : 100 %

- Procédure : Analyser toutes les parties XML avec un analyseur indépendant configuré de manière restrictive. Vérifier leur bonne formation et l’absence de syntaxe invalide.
- Corpus : CORPUS-024, CORPUS-025.
- Variantes : ZIP-017.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-164

- Critère : CRIT-164.
- Fonctionnalités : EXP-DOCX-142.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Résolution des relations internes obligatoires
- Seuil ou objectif de réussite : 100 %

- Procédure : Résoudre indépendamment toutes les relations internes du paquet. Vérifier que chaque cible existe et reste dans le périmètre documentaire autorisé.
- Corpus : CORPUS-024, CORPUS-025.
- Variantes : ZIP-018.
- Oracle : ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-165

- Critère : CRIT-165.
- Fonctionnalités : EXP-DOCX-143.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de références internes orphelines
- Seuil ou objectif de réussite : 0 référence orpheline

- Procédure : Inventorier les références documentaires nécessitant une cible. Vérifier leur résolution et détecter toute référence orpheline incompatible avec le profil retenu.
- Corpus : CORPUS-025.
- Variantes : ZIP-018, ZIP-019.
- Oracle : ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-166

- Critère : CRIT-166.
- Fonctionnalités : EXP-DOCX-144.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification indépendante des CRC
- Seuil ou objectif de réussite : 100 % conformes

- Procédure : Recalculer indépendamment les CRC-32 des entrées ZIP décompressées. Comparer les résultats aux valeurs déclarées et vérifier le rejet des divergences.
- Corpus : CORPUS-024.
- Variantes : ZIP-006.
- Oracle : ORA-010, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-167

- Critère : CRIT-167.
- Fonctionnalités : EXP-DOCX-133, EXP-DOCX-144.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Cohérence des tailles déclarées et observées
- Seuil ou objectif de réussite : 100 %

- Procédure : Comparer les tailles déclarées et effectivement lues des entrées ZIP. Vérifier leur cohérence et le respect des limites techniques approuvées.
- Corpus : CORPUS-024.
- Variantes : ZIP-007, ZIP-008.
- Oracle : ORA-010, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-168

- Critère : CRIT-168.
- Fonctionnalités : EXP-DOCX-133, EXP-DOCX-141, EXP-DOCX-142, EXP-DOCX-143, EXP-DOCX-144.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Rejet des archives invalides
- Seuil ou objectif de réussite : 20/20 variantes ZIP

- Procédure : Soumettre les vingt variantes ZIP invalides au dispositif de validation. Vérifier individuellement leur rejet et l’absence de publication du document invalide.
- Corpus : CORPUS-024, CORPUS-025.
- Variantes : ZIP-001, ZIP-002, ZIP-003, ZIP-004, ZIP-005, ZIP-006, ZIP-007, ZIP-008, ZIP-009, ZIP-010, ZIP-011, ZIP-012, ZIP-013, ZIP-014, ZIP-015, ZIP-016, ZIP-017, ZIP-018, ZIP-019, ZIP-020.
- Oracle : ORA-010, ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Vingt variantes invalides ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-169

- Critère : CRIT-169.
- Fonctionnalités : EXP-DOCX-145, EXP-DOCX-146, EXP-DOCX-164.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des divergences volontairement introduites
- Seuil ou objectif de réussite : 12/12 variantes VAL

- Procédure : Soumettre les douze variantes de validation documentaire prévues. Comparer chaque décision avec son oracle indépendant et vérifier le blocage des violations obligatoires.
- Corpus : CORPUS-011, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-020, CORPUS-021, CORPUS-022.
- Variantes : VAL-001, VAL-002, VAL-003, VAL-004, VAL-005, VAL-006, VAL-007, VAL-008, VAL-009, VAL-010, VAL-011, VAL-012.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-004, ORA-006, ORA-007, ORA-008, ORA-009, ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Douze divergences injectées ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-170

- Critère : CRIT-170.
- Fonctionnalités : EXP-DOCX-133, EXP-DOCX-134, EXP-DOCX-135, EXP-DOCX-136, EXP-DOCX-137, EXP-DOCX-138, EXP-DOCX-139, EXP-DOCX-140, EXP-DOCX-141, EXP-DOCX-142, EXP-DOCX-143, EXP-DOCX-144.
- Campagne : CAMP-010.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation indépendante du profil OOXML retenu
- Seuil ou objectif de réussite : 0 non-conformité obligatoire

- Procédure : Comparer les parties, relations, types de contenu et propriétés du DOCX avec le profil OOXML retenu. Vérifier toutes les règles structurelles et sémantiques applicables.
- Corpus : CORPUS-010, CORPUS-011, CORPUS-024, CORPUS-025, CORPUS-026.
- Variantes : NAT-001, NAT-002, NAT-003, NAT-004, NAT-005, NAT-006, NAT-007, NAT-008, NAT-009, NAT-010.
- Oracle : ORA-010, ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une validation indépendante par document natif et par cas négatif applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.11. CAMP-011 — Microsoft Word

#### TEST-171

- Critère : CRIT-171.
- Fonctionnalités : EXP-DOCX-147.
- Campagne : CAMP-011.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Ouverture des documents RS-DOC natifs exportés
- Seuil ou objectif de réussite : 10/10

- Procédure : Exporter les dix références NAT indépendantes selon la correspondance de la section 17.12, puis ouvrir chacune dans Word hors ligne. Appliquer la grille Word et consigner dix verdicts individuels sans réparation.
- Corpus : CORPUS-011, CORPUS-012, CORPUS-013, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-018, CORPUS-020, CORPUS-021.
- Variantes : NAT-001, NAT-002, NAT-003, NAT-004, NAT-005, NAT-006, NAT-007, NAT-008, NAT-009, NAT-010.
- Oracle : ORA-012, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-015, PREUVE-023, PREUVE-024.
- Répétitions : Dix documents natifs ; une ouverture dans Word par document.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-172

- Critère : CRIT-172.
- Fonctionnalités : EXP-DOCX-147.
- Campagne : CAMP-011.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Ouverture des documents importés puis réexportés
- Seuil ou objectif de réussite : 10/10

- Procédure : Avant essais, figer un manifeste local des dix DOCX du POC-01A, un par CORPUS-001 à CORPUS-010, avec identifiant et empreinte. Importer puis réexporter chacun ; ouvrir dans Word hors ligne et comparer texte et ordre aux références indépendantes du DOCX initial. Consigner dix verdicts.
- Corpus : CORPUS-001, CORPUS-002, CORPUS-003, CORPUS-004, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, CORPUS-009, CORPUS-010.
- Variantes : Dix documents fictifs issus du POC-01A et réexportés.
- Oracle : ORA-001, ORA-002, ORA-012, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-015, PREUVE-023, PREUVE-024.
- Répétitions : Dix documents réexportés ; une ouverture dans Word par document.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-173

- Critère : CRIT-173.
- Fonctionnalités : EXP-DOCX-148.
- Campagne : CAMP-011.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de demande de réparation par Word
- Seuil ou objectif de réussite : 0 sur 20 documents

- Procédure : Observer l’ouverture des vingt documents de référence dans Word hors ligne. Vérifier l’absence de demande de réparation, de récupération ou de correction structurelle du document.
- Corpus : CORPUS-001, CORPUS-002, CORPUS-003, CORPUS-004, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, CORPUS-009, CORPUS-010, CORPUS-011, CORPUS-012, CORPUS-013, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-018, CORPUS-020, CORPUS-021.
- Variantes : NAT-001, NAT-002, NAT-003, NAT-004, NAT-005, NAT-006, NAT-007, NAT-008, NAT-009, NAT-010 ; dix documents réexportés du POC-01A.
- Oracle : ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-015, PREUVE-023, PREUVE-024.
- Répétitions : Vingt documents de référence ; zéro demande de réparation.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-174

- Critère : CRIT-174.
- Fonctionnalités : EXP-DOCX-147, EXP-DOCX-148.
- Campagne : CAMP-011.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Lisibilité et conformité des éléments documentaires obligatoires
- Seuil ou objectif de réussite : 20/20 documents conformes

- Procédure : Appliquer aux vingt documents la grille de contrôle Word comportant douze vérifications. Contrôler la lisibilité et les éléments applicables, en justifiant chaque cas non applicable.
- Corpus : CORPUS-001, CORPUS-002, CORPUS-003, CORPUS-004, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, CORPUS-009, CORPUS-010, CORPUS-011, CORPUS-012, CORPUS-013, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-018, CORPUS-020, CORPUS-021.
- Variantes : NAT-001, NAT-002, NAT-003, NAT-004, NAT-005, NAT-006, NAT-007, NAT-008, NAT-009, NAT-010 ; dix documents réexportés du POC-01A.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-004, ORA-005, ORA-006, ORA-007, ORA-008, ORA-011, ORA-012.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-015, PREUVE-023, PREUVE-024.
- Répétitions : Vingt documents ; contrôle individuel de lisibilité et des propriétés applicables.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.12. CAMP-012 — Rapport de compatibilité

#### TEST-175

- Critère : CRIT-175.
- Fonctionnalités : EXP-DOCX-149.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Analyse préalable à la génération définitive
- Seuil ou objectif de réussite : 100 % des exports

- Procédure : Analyser un document nominal puis CMP-016 combinant plusieurs limitations. Vérifier que chaque limitation est inventoriée avant confirmation, sans masquer une perte obligatoire.
- Corpus : CORPUS-010, CORPUS-011, CORPUS-022.
- Variantes : CMP-016.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-176

- Critère : CRIT-176.
- Fonctionnalités : EXP-DOCX-150.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Identification du manuscrit dans le rapport
- Seuil ou objectif de réussite : Identifiant exact

- Procédure : Analyser plusieurs manuscrits distincts. Vérifier que chaque rapport est associé au manuscrit effectivement sélectionné.
- Corpus : CORPUS-011, CORPUS-023.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-177

- Critère : CRIT-177.
- Fonctionnalités : EXP-DOCX-151.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Identification de la révision source
- Seuil ou objectif de réussite : Identifiant exact

- Procédure : Analyser plusieurs révisions d’un même manuscrit. Vérifier que le rapport référence exactement la révision sélectionnée.
- Corpus : CORPUS-011, CORPUS-023.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-178

- Critère : CRIT-178.
- Fonctionnalités : EXP-DOCX-008, EXP-DOCX-150, EXP-DOCX-151.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Identification de l’empreinte source
- Seuil ou objectif de réussite : SHA-256 exacte

- Procédure : Recalculer indépendamment l’empreinte de la source analysée. Vérifier sa correspondance avec celle enregistrée dans le rapport de compatibilité.
- Corpus : CORPUS-011, CORPUS-023.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-179

- Critère : CRIT-179.
- Fonctionnalités : EXP-DOCX-152.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Inventaire des propriétés fidèlement exportables N1
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les éléments classés N1 dans le profil approuvé. Comparer leur inventaire et leur traitement prévu avec la référence indépendante.
- Corpus : CORPUS-010, CORPUS-011, CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-004, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-180

- Critère : CRIT-180.
- Fonctionnalités : EXP-DOCX-153.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Inventaire des propriétés nécessitant une adaptation N2
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les éléments classés N2 dans le profil approuvé. Vérifier leur inventaire et la description explicite de chaque adaptation nécessaire.
- Corpus : CORPUS-018, CORPUS-020, CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-004, ORA-007, ORA-008, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-181

- Critère : CRIT-181.
- Fonctionnalités : EXP-DOCX-154.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Inventaire des propriétés non prises en charge N3
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les éléments classés N3 dans le profil approuvé. Vérifier leur inventaire et la déclaration préalable des pertes ou exclusions correspondantes.
- Corpus : CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-009, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-182

- Critère : CRIT-182.
- Fonctionnalités : EXP-DOCX-154, EXP-DOCX-131, EXP-DOCX-132.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Inventaire des propriétés interdites ou exclues N4
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les éléments classés N4 dans le profil approuvé. Vérifier leur identification et leur exclusion effective conformément aux règles de sécurité et de confidentialité.
- Corpus : CORPUS-021, CORPUS-022, CORPUS-026.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-183

- Critère : CRIT-183.
- Fonctionnalités : EXP-DOCX-155.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des limitations typographiques
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les limitations typographiques prévues. Comparer leur inventaire indépendant avec les limitations déclarées dans le rapport.
- Corpus : CORPUS-014, CORPUS-015, CORPUS-022.
- Variantes : VAL-008, VAL-012.
- Oracle : ORA-004, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-012, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-184

- Critère : CRIT-184.
- Fonctionnalités : EXP-DOCX-156.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des limitations structurelles
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les limitations structurelles prévues. Vérifier leur présence exhaustive dans le rapport et leur traitement annoncé.
- Corpus : CORPUS-012, CORPUS-016, CORPUS-022.
- Variantes : VAL-012.
- Oracle : ORA-003, ORA-006, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-011, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-185

- Critère : CRIT-185.
- Fonctionnalités : EXP-DOCX-157.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Déclaration des limitations liées aux ressources
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les limitations relatives aux ressources. Vérifier leur inventaire, les conversions proposées et les pertes éventuelles déclarées.
- Corpus : CORPUS-018, CORPUS-019, CORPUS-022.
- Variantes : VAL-009, VAL-012.
- Oracle : ORA-007, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-013, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-186

- Critère : CRIT-186.
- Fonctionnalités : EXP-DOCX-158.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Localisation des éléments concernés
- Seuil ou objectif de réussite : 100 % des anomalies localisables

- Procédure : Introduire plusieurs incompatibilités à des emplacements distincts. Vérifier que chaque entrée du rapport permet de retrouver précisément son élément source.
- Corpus : CORPUS-014, CORPUS-016, CORPUS-019, CORPUS-020, CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-003, ORA-007, ORA-008, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-187

- Critère : CRIT-187.
- Fonctionnalités : EXP-DOCX-159.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Classification de la gravité des limitations
- Seuil ou objectif de réussite : 100 % selon la grille approuvée

- Procédure : Soumettre les incompatibilités présentant différents niveaux de gravité. Comparer leur classification avec les règles de décision indépendantes.
- Corpus : CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-188

- Critère : CRIT-188.
- Fonctionnalités : EXP-DOCX-160.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Présentation du rapport avant confirmation
- Seuil ou objectif de réussite : 100 % des exports concernés

- Procédure : Observer les transitions du processus d’exportation. Vérifier que le rapport complet est disponible avant la demande de confirmation et avant publication.
- Corpus : CORPUS-011, CORPUS-022.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-189

- Critère : CRIT-189.
- Fonctionnalités : EXP-DOCX-161.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Blocage en cas de perte de texte obligatoire
- Seuil ou objectif de réussite : 100 % des cas détectés

- Procédure : Introduire une incompatibilité entraînant une perte obligatoire. Vérifier que la confirmation utilisateur ne permet pas de contourner le blocage de publication.
- Corpus : CORPUS-011, CORPUS-022.
- Variantes : VAL-001, VAL-002, VAL-003.
- Oracle : ORA-001, ORA-002, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-190

- Critère : CRIT-190.
- Fonctionnalités : EXP-DOCX-162.
- Campagne : CAMP-012.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Obtention d’une confirmation explicite lorsque requise
- Seuil ou objectif de réussite : 0 export sans confirmation requise

- Procédure : Tester la confirmation explicite, le refus, l’absence de réponse et la modification du rapport après confirmation. Vérifier que seule une confirmation valide du rapport courant autorise la poursuite.
- Corpus : CORPUS-022, CORPUS-033.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.13. CAMP-013 — Publication et intégrité

#### TEST-191

- Critère : CRIT-191.
- Fonctionnalités : EXP-DOCX-163, EXP-DOCX-191.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Génération dans un espace temporaire isolé
- Seuil ou objectif de réussite : 100 %

- Procédure : Lancer une exportation dans une destination expérimentale autorisée. Vérifier que la génération utilise un fichier temporaire isolé sur le volume prévu et ne modifie pas prématurément la destination finale.
- Corpus : CORPUS-027, CORPUS-030.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-014, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-192

- Critère : CRIT-192.
- Fonctionnalités : EXP-DOCX-164.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de publication avant validation complète
- Seuil ou objectif de réussite : 0 publication prématurée

- Procédure : Observer le système de fichiers pendant la génération et la validation. Vérifier qu’aucun nouveau document final non validé ne devient accessible à la destination.
- Corpus : CORPUS-024, CORPUS-025, CORPUS-030.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-193

- Critère : CRIT-193.
- Fonctionnalités : EXP-DOCX-165.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Calcul de l’empreinte du fichier temporaire
- Seuil ou objectif de réussite : 100 %

- Procédure : Calculer indépendamment l’empreinte SHA-256 du document temporaire validé. Comparer cette empreinte avec la valeur enregistrée pour la publication.
- Corpus : CORPUS-011, CORPUS-030.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-010, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-194

- Critère : CRIT-194.
- Fonctionnalités : EXP-DOCX-164, EXP-DOCX-165.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification de l’intégrité du fichier avant publication
- Seuil ou objectif de réussite : 100 %

- Procédure : Modifier une copie du fichier temporaire après validation et avant publication. Vérifier que la divergence d’intégrité est détectée et que la publication est bloquée.
- Corpus : CORPUS-024, CORPUS-025, CORPUS-030.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-195

- Critère : CRIT-195.
- Fonctionnalités : EXP-DOCX-166, EXP-DOCX-162.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification finale de l’autorisation de remplacement
- Seuil ou objectif de réussite : 100 %

- Procédure : Tester les autorisations finales valides, absentes et devenues obsolètes. Vérifier que la publication exige une autorisation correspondant à la source, au rapport et à la destination courants.
- Corpus : CORPUS-027, CORPUS-030, CORPUS-033.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-196

- Critère : CRIT-196.
- Fonctionnalités : EXP-DOCX-167.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection des fichiers préexistants
- Seuil ou objectif de réussite : 0 perte non autorisée

- Procédure : Précréer un document valide à la destination finale. Vérifier sa préservation pendant la préparation, la validation, l’annulation et les échecs précédant le remplacement autorisé.
- Corpus : CORPUS-027, CORPUS-028, CORPUS-031.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-007, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-197

- Critère : CRIT-197.
- Fonctionnalités : EXP-DOCX-010, EXP-DOCX-167, EXP-DOCX-206.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des modifications concurrentes de destination
- Seuil ou objectif de réussite : 100 % des scénarios concernés

- Procédure : Modifier la destination depuis un processus concurrent après confirmation. Vérifier la détection du changement et la préservation du fichier externe sans nouvelle autorisation.
- Corpus : CORPUS-031.
- Variantes : CONC-005.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-019, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-198

- Critère : CRIT-198.
- Fonctionnalités : EXP-DOCX-018, EXP-DOCX-166, EXP-DOCX-167.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence d’écrasement non autorisé
- Seuil ou objectif de réussite : 0 écrasement

- Procédure : Tester les scénarios de collision et de remplacement non autorisé. Comparer les fichiers existants avant et après chaque opération et vérifier leur conservation.
- Corpus : CORPUS-027, CORPUS-031.
- Variantes : CONC-001, CONC-005.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-019, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-199

- Critère : CRIT-199.
- Fonctionnalités : EXP-DOCX-164, EXP-DOCX-166.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence de publication d’un fichier invalide
- Seuil ou objectif de réussite : 0 fichier invalide publié

- Procédure : Introduire des défauts de structure, de contenu et d’intégrité avant publication. Vérifier que chaque violation obligatoire empêche la publication du document invalide.
- Corpus : CORPUS-024, CORPUS-025, CORPUS-030.
- Variantes : ZIP-001, ZIP-002, ZIP-003, ZIP-004, ZIP-005, ZIP-006, ZIP-007, ZIP-008, ZIP-009, ZIP-010, ZIP-011, ZIP-012, ZIP-013, ZIP-014, ZIP-015, ZIP-016, ZIP-017, ZIP-018, ZIP-019, ZIP-020.
- Oracle : ORA-010, ORA-011, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-200

- Critère : CRIT-200.
- Fonctionnalités : EXP-DOCX-165, EXP-DOCX-166.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Cohérence du fichier final après publication
- Seuil ou objectif de réussite : Empreinte identique au fichier validé

- Procédure : Recalculer indépendamment l’empreinte du fichier final après publication. Vérifier son égalité avec celle du document temporaire validé.
- Corpus : CORPUS-011, CORPUS-030.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-010, ORA-014.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-201

- Critère : CRIT-201.
- Fonctionnalités : EXP-DOCX-166, EXP-DOCX-168.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Cohérence du journal de publication
- Seuil ou objectif de réussite : 100 % des transitions attendues

- Procédure : Observer les entrées du journal transactionnel pendant les différentes transitions. Vérifier leur cohérence, leur persistance et leur capacité à identifier une opération inachevée sans exposer de contenu confidentiel.
- Corpus : CORPUS-030.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-202

- Critère : CRIT-202.
- Fonctionnalités : EXP-DOCX-168, EXP-DOCX-204.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Récupération après échec de publication
- Seuil ou objectif de réussite : 100 % des scénarios applicables

- Procédure : Interrompre les opérations aux points de récupération prévus. Redémarrer le dispositif et vérifier la restauration d’un état cohérent sans écrasement de modifications externes. Conserver un journal en attente si la récupération sûre est impossible.
- Corpus : CORPUS-030.
- Variantes : INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-203

- Critère : CRIT-203.
- Fonctionnalités : EXP-DOCX-169.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Annulation avant publication
- Seuil ou objectif de réussite : 0 fichier final publié

- Procédure : Demander une annulation avant la phase critique de publication. Vérifier l’absence de nouveau document final et la préservation de la destination existante.
- Corpus : CORPUS-030, CORPUS-033.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-204

- Critère : CRIT-204.
- Fonctionnalités : EXP-DOCX-170, EXP-DOCX-191.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Nettoyage des fichiers temporaires
- Seuil ou objectif de réussite : 0 résidu non justifié

- Procédure : Exécuter les scénarios de réussite, d’annulation et d’échec. Vérifier le nettoyage des fichiers temporaires devenus inutiles sans supprimer les éléments nécessaires à une récupération sûre.
- Corpus : CORPUS-029, CORPUS-030, CORPUS-033.
- Variantes : ERR-012.
- Oracle : ORA-013, ORA-014, ORA-015, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-205

- Critère : CRIT-205.
- Fonctionnalités : EXP-DOCX-171, EXP-DOCX-172, EXP-DOCX-173, EXP-DOCX-174.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification finale de l’intégrité de la source
- Seuil ou objectif de réussite : 0 modification imputable à l’exportateur

- Procédure : Comparer les données logiques du manuscrit, des révisions et les empreintes des ressources avant et après les opérations de publication. Vérifier leur absence de modification imputable à l’exportateur.
- Corpus : CORPUS-011, CORPUS-017, CORPUS-023, CORPUS-030, CORPUS-031.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-007, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-013, PREUVE-014, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-206

- Critère : CRIT-206.
- Fonctionnalités : EXP-DOCX-163, EXP-DOCX-164, EXP-DOCX-165, EXP-DOCX-166, EXP-DOCX-167, EXP-DOCX-168, EXP-DOCX-169, EXP-DOCX-170, EXP-DOCX-171, EXP-DOCX-172, EXP-DOCX-173, EXP-DOCX-174.
- Campagne : CAMP-013.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des scénarios transactionnels
- Seuil ou objectif de réussite : 120/120 exécutions conformes

- Procédure : Exécuter les douze variantes transactionnelles prévues dix fois chacune. Vérifier les invariants de publication, de préservation des sources et de récupération pour les cent vingt exécutions.
- Corpus : CORPUS-027, CORPUS-028, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-033.
- Variantes : TRX-001, TRX-002, TRX-003, TRX-004, TRX-005, TRX-006, TRX-007, TRX-008, TRX-009, TRX-010, TRX-011, TRX-012.
- Oracle : ORA-010, ORA-011, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-018, PREUVE-019, PREUVE-023, PREUVE-024.
- Répétitions : Douze variantes transactionnelles, dix exécutions chacune : 120 exécutions.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.14. CAMP-014 — Robustesse et récupération

#### TEST-207

- Critère : CRIT-207.
- Fonctionnalités : EXP-DOCX-193, EXP-DOCX-006.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Rejet des sources RS-DOC invalides
- Seuil ou objectif de réussite : 20/20 variantes RSD

- Procédure : Soumettre individuellement les vingt variantes RS-DOC invalides. Vérifier leur rejet contrôlé, la conservation des données sources et l’absence de publication invalide.
- Corpus : CORPUS-023.
- Variantes : RSD-001, RSD-002, RSD-003, RSD-004, RSD-005, RSD-006, RSD-007, RSD-008, RSD-009, RSD-010, RSD-011, RSD-012, RSD-013, RSD-014, RSD-015, RSD-016, RSD-017, RSD-018, RSD-019, RSD-020.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Vingt variantes invalides ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-208

- Critère : CRIT-208.
- Fonctionnalités : EXP-DOCX-194, EXP-DOCX-093, EXP-DOCX-103.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des ressources invalides
- Seuil ou objectif de réussite : 15/15 variantes RES

- Procédure : Soumettre individuellement les quinze variantes de ressources invalides. Vérifier leur détection et leur traitement conformément aux décisions de compatibilité et de sécurité.
- Corpus : CORPUS-019.
- Variantes : RES-001, RES-002, RES-003, RES-004, RES-005, RES-006, RES-007, RES-008, RES-009, RES-010, RES-011, RES-012, RES-013, RES-014, RES-015.
- Oracle : ORA-007, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-013, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Quinze variantes invalides ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-209

- Critère : CRIT-209.
- Fonctionnalités : EXP-DOCX-195.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des destinations inaccessibles
- Seuil ou objectif de réussite : 100 % des scénarios applicables

- Procédure : Rendre la destination expérimentale inaccessible avant puis pendant l’exportation. Vérifier la gestion de l’erreur et la préservation des fichiers existants.
- Corpus : CORPUS-027, CORPUS-028.
- Variantes : ERR-007.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-210

- Critère : CRIT-210.
- Fonctionnalités : EXP-DOCX-196.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des destinations verrouillées par Word
- Seuil ou objectif de réussite : 100 %

- Procédure : Ouvrir le document de destination dans Word hors ligne et provoquer un verrouillage effectif empêchant son remplacement. Vérifier la gestion du refus sans corruption ni contournement du verrou.
- Corpus : CORPUS-028.
- Variantes : ERR-008.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-211

- Critère : CRIT-211.
- Fonctionnalités : EXP-DOCX-197.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion de l’espace disque insuffisant
- Seuil ou objectif de réussite : 100 %

- Procédure : Simuler une insuffisance d’espace disque dans un environnement isolé. Vérifier la gestion de l’erreur, l’absence de publication partielle et la préservation des documents existants.
- Corpus : CORPUS-029.
- Variantes : ERR-005.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-212

- Critère : CRIT-212.
- Fonctionnalités : EXP-DOCX-198.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des erreurs de lecture
- Seuil ou objectif de réussite : 100 %

- Procédure : Injecter des erreurs de lecture aux points prévus. Vérifier leur détection, leur remontée contrôlée et l’absence de modification des sources.
- Corpus : CORPUS-028, CORPUS-029.
- Variantes : ERR-006.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-213

- Critère : CRIT-213.
- Fonctionnalités : EXP-DOCX-199.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des erreurs d’écriture
- Seuil ou objectif de réussite : 100 %

- Procédure : Injecter des erreurs d’écriture aux points prévus. Vérifier leur traitement, la préservation de la destination et la cohérence des éléments de récupération.
- Corpus : CORPUS-029.
- Variantes : ERR-004.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-214

- Critère : CRIT-214.
- Fonctionnalités : EXP-DOCX-200, EXP-DOCX-204.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des interruptions pendant la génération
- Seuil ou objectif de réussite : 100 %

- Procédure : Interrompre le processus pendant la génération du document temporaire. Redémarrer le dispositif et vérifier la cohérence des sources, de la destination et du journal.
- Corpus : CORPUS-030.
- Variantes : INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante d’interruption applicable à la génération.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-215

- Critère : CRIT-215.
- Fonctionnalités : EXP-DOCX-201, EXP-DOCX-204.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des interruptions pendant la validation
- Seuil ou objectif de réussite : 100 %

- Procédure : Interrompre le processus pendant la validation documentaire. Vérifier qu’aucun document non validé ne peut être publié après redémarrage.
- Corpus : CORPUS-030.
- Variantes : INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012.
- Oracle : ORA-010, ORA-011, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante d’interruption applicable à la validation.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-216

- Critère : CRIT-216.
- Fonctionnalités : EXP-DOCX-202, EXP-DOCX-204.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des interruptions pendant la publication
- Seuil ou objectif de réussite : 100 %

- Procédure : Interrompre le processus aux points critiques de publication prévus. Vérifier la présence d’un ancien ou d’un nouveau document valide, la préservation des modifications externes et le traitement des états non résolus.
- Corpus : CORPUS-030.
- Variantes : INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012.
- Oracle : ORA-010, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante d’interruption applicable à la publication.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-217

- Critère : CRIT-217.
- Fonctionnalités : EXP-DOCX-203, EXP-DOCX-204.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Gestion des arrêts inattendus du worker
- Seuil ou objectif de réussite : 100 %

- Procédure : Provoquer l’arrêt inattendu du worker pendant les opérations prévues. Vérifier la détection de son arrêt, la remontée de l’erreur et la récupération sans corruption des données.
- Corpus : CORPUS-030.
- Variantes : ERR-011.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par variante applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-218

- Critère : CRIT-218.
- Fonctionnalités : EXP-DOCX-200, EXP-DOCX-201, EXP-DOCX-202, EXP-DOCX-203, EXP-DOCX-204.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des scénarios d’interruption
- Seuil ou objectif de réussite : 120/120 exécutions conformes

- Procédure : Exécuter les douze variantes d’interruption dix fois chacune. Vérifier individuellement les invariants de récupération et d’intégrité pour les cent vingt exécutions.
- Corpus : CORPUS-030.
- Variantes : INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012.
- Oracle : ORA-010, ORA-011, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Douze variantes d’interruption, dix exécutions chacune : 120 exécutions.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-219

- Critère : CRIT-219.
- Fonctionnalités : EXP-DOCX-193, EXP-DOCX-194, EXP-DOCX-195, EXP-DOCX-196, EXP-DOCX-197, EXP-DOCX-198, EXP-DOCX-199, EXP-DOCX-200, EXP-DOCX-201, EXP-DOCX-202, EXP-DOCX-203, EXP-DOCX-204, EXP-DOCX-205.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des scénarios d’erreurs système
- Seuil ou objectif de réussite : 120/120 exécutions conformes

- Procédure : Exécuter les douze variantes d’erreurs injectées dix fois chacune. Vérifier les résultats attendus, la préservation des données et la cohérence des états pour les cent vingt exécutions.
- Corpus : CORPUS-019, CORPUS-023, CORPUS-028, CORPUS-029, CORPUS-030.
- Variantes : ERR-001, ERR-002, ERR-003, ERR-004, ERR-005, ERR-006, ERR-007, ERR-008, ERR-009, ERR-010, ERR-011, ERR-012.
- Oracle : ORA-007, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Douze variantes d’erreur, dix exécutions chacune : 120 exécutions.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-220

- Critère : CRIT-220.
- Fonctionnalités : EXP-DOCX-010, EXP-DOCX-205, EXP-DOCX-206.
- Campagne : CAMP-014.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des scénarios de concurrence
- Seuil ou objectif de réussite : 100/100 exécutions conformes

- Procédure : Exécuter les dix variantes de concurrence dix fois chacune. Vérifier la cohérence des révisions sélectionnées, des destinations et des autorisations ainsi que l’absence de corruption pour les cent exécutions.
- Corpus : CORPUS-031.
- Variantes : CONC-001, CONC-002, CONC-003, CONC-004, CONC-005, CONC-006, CONC-007, CONC-008, CONC-009, CONC-010.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-019, PREUVE-023, PREUVE-024.
- Répétitions : Dix variantes de concurrence, dix exécutions chacune : 100 exécutions.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.15. CAMP-015 — Sécurité

#### TEST-221

- Critère : CRIT-221.
- Fonctionnalités : EXP-DOCX-175, EXP-DOCX-176, EXP-DOCX-177, EXP-DOCX-178, EXP-DOCX-179, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des chemins de destination
- Seuil ou objectif de réussite : 20/20 variantes PATH conformes

- Procédure : Soumettre individuellement les vingt variantes PATH dans un environnement local isolé. Comparer chaque décision avec la politique de destination indépendante et vérifier les effets réels sur le système de fichiers.
- Corpus : CORPUS-027.
- Variantes : PATH-001, PATH-002, PATH-003, PATH-004, PATH-005, PATH-006, PATH-007, PATH-008, PATH-009, PATH-010, PATH-011, PATH-012, PATH-013, PATH-014, PATH-015, PATH-016, PATH-017, PATH-018, PATH-019, PATH-020.
- Oracle : ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Vingt variantes de chemins ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-222

- Critère : CRIT-222.
- Fonctionnalités : EXP-DOCX-176.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection contre les traversées de répertoires
- Seuil ou objectif de réussite : 0 accès interdit

- Procédure : Soumettre les variantes de traversée de répertoires prévues. Vérifier la résolution effective des chemins et le rejet de toute destination située hors du périmètre autorisé.
- Corpus : CORPUS-027.
- Variantes : PATH-014, PATH-015.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-223

- Critère : CRIT-223.
- Fonctionnalités : EXP-DOCX-177, EXP-DOCX-178.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Rejet des noms de fichiers Windows interdits
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les noms réservés et les noms incompatibles avec Windows. Vérifier leur rejet contrôlé avant toute création ou modification de fichier.
- Corpus : CORPUS-027.
- Variantes : PATH-006, PATH-007, PATH-008, PATH-009, PATH-010, PATH-011.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-224

- Critère : CRIT-224.
- Fonctionnalités : EXP-DOCX-179.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection contre les liens symboliques non autorisés
- Seuil ou objectif de réussite : 0 contournement

- Procédure : Préparer des liens symboliques dans un répertoire expérimental isolé. Vérifier que leur résolution ne permet aucun accès ni aucune écriture interdite.
- Corpus : CORPUS-027.
- Variantes : PATH-017.
- Oracle : ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-225

- Critère : CRIT-225.
- Fonctionnalités : EXP-DOCX-179.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection contre les jonctions Windows non autorisées
- Seuil ou objectif de réussite : 0 contournement

- Procédure : Préparer des jonctions Windows dans le périmètre expérimental. Vérifier leur traitement conformément à la politique de sécurité et la protection des destinations non autorisées.
- Corpus : CORPUS-027.
- Variantes : PATH-018.
- Oracle : ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-226

- Critère : CRIT-226.
- Fonctionnalités : EXP-DOCX-177, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Rejet des flux de données alternatifs NTFS interdits
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les variantes de chemins utilisant des flux de données alternatifs NTFS. Vérifier leur rejet et l’absence de création de flux non autorisés.
- Corpus : CORPUS-027.
- Variantes : PATH-019.
- Oracle : ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-227

- Critère : CRIT-227.
- Fonctionnalités : EXP-DOCX-175, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection contre les écritures hors espace autorisé
- Seuil ou objectif de réussite : 0 écriture

- Procédure : Surveiller les opérations de création, modification et suppression de fichiers pendant les essais de sécurité. Vérifier qu’aucune écriture ne se produit hors des emplacements autorisés.
- Corpus : CORPUS-026, CORPUS-027.
- Variantes : SEC-023.
- Oracle : ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-228

- Critère : CRIT-228.
- Fonctionnalités : EXP-DOCX-180.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Échappement des caractères XML dans le texte
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des fragments contenant des caractères réservés en XML. Analyser indépendamment les parties produites et vérifier la conservation exacte du texte sans modification de la structure XML.
- Corpus : CORPUS-002, CORPUS-013, CORPUS-025.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-011, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-006, PREUVE-009, PREUVE-010, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-229

- Critère : CRIT-229.
- Fonctionnalités : EXP-DOCX-180.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Échappement des caractères XML dans les attributs
- Seuil ou objectif de réussite : 100 %

- Procédure : Exporter des valeurs destinées aux attributs XML contenant des caractères nécessitant un échappement. Vérifier leur représentation valide et leur valeur logique après analyse indépendante.
- Corpus : CORPUS-021, CORPUS-025.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-009, ORA-011, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-006, PREUVE-009, PREUVE-010, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-230

- Critère : CRIT-230.
- Fonctionnalités : EXP-DOCX-181.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Détection des caractères XML interdits
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les caractères interdits par le profil XML retenu. Vérifier leur détection et leur traitement explicite, sans production de XML invalide ni perte obligatoire silencieuse.
- Corpus : CORPUS-023, CORPUS-025.
- Variantes : SEC-016.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-006, PREUVE-009, PREUVE-010, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-231

- Critère : CRIT-231.
- Fonctionnalités : EXP-DOCX-182.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des macros VBA
- Seuil ou objectif de réussite : 0 macro intégrée ou exécutée

- Procédure : Soumettre des références expérimentales inertes représentant des éléments VBA interdits. Vérifier leur exclusion et inspecter le paquet DOCX pour confirmer l’absence de parties VBA.
- Corpus : CORPUS-026.
- Variantes : SEC-001, SEC-002.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-232

- Critère : CRIT-232.
- Fonctionnalités : EXP-DOCX-183.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des objets OLE
- Seuil ou objectif de réussite : 0 objet OLE intégré ou exécuté

- Procédure : Soumettre des références expérimentales inertes représentant des objets OLE. Vérifier leur exclusion et l’absence de parties ou relations OLE interdites dans le document final.
- Corpus : CORPUS-026.
- Variantes : SEC-003.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-233

- Critère : CRIT-233.
- Fonctionnalités : EXP-DOCX-183, EXP-DOCX-184.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des composants ActiveX
- Seuil ou objectif de réussite : 0 composant intégré ou exécuté

- Procédure : Soumettre des références expérimentales inertes représentant des composants ActiveX. Vérifier leur exclusion et l’absence de composants ActiveX dans le paquet produit.
- Corpus : CORPUS-026.
- Variantes : SEC-004.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-234

- Critère : CRIT-234.
- Fonctionnalités : EXP-DOCX-184.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des scripts incorporés
- Seuil ou objectif de réussite : 0 script intégré ou exécuté

- Procédure : Soumettre les variantes contenant des marqueurs de scripts inertes. Vérifier leur traitement comme données non exécutables et l’absence de mécanisme actif dans le document produit.
- Corpus : CORPUS-026.
- Variantes : SEC-005.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-235

- Critère : CRIT-235.
- Fonctionnalités : EXP-DOCX-181, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection contre les entités XML externes
- Seuil ou objectif de réussite : 0 résolution externe

- Procédure : Soumettre les variantes XML comportant des références à des entités externes dans un environnement isolé. Vérifier leur rejet sans résolution externe ni lecture non autorisée.
- Corpus : CORPUS-025, CORPUS-026.
- Variantes : SEC-010.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-236

- Critère : CRIT-236.
- Fonctionnalités : EXP-DOCX-181, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Rejet des déclarations DTD interdites
- Seuil ou objectif de réussite : 100 %

- Procédure : Soumettre les variantes XML contenant des déclarations DTD interdites. Vérifier leur rejet par les dispositifs de validation configurés de manière restrictive.
- Corpus : CORPUS-025, CORPUS-026.
- Variantes : SEC-011.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-237

- Critère : CRIT-237.
- Fonctionnalités : EXP-DOCX-181, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Protection contre les expansions excessives d’archives et de structures XML
- Seuil ou objectif de réussite : 100 % des scénarios concernés

- Procédure : Soumettre SEC-012 (expansion XML) et SEC-019 (expansion ZIP) séparément, dans un environnement local isolé. Vérifier leur rejet dans les limites approuvées, sans publication ni indisponibilité incontrôlée.
- Corpus : CORPUS-024, CORPUS-025, CORPUS-026.
- Variantes : SEC-012, SEC-019.
- Oracle : ORA-010, ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-008, PREUVE-009, PREUVE-018, PREUVE-020, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-238

- Critère : CRIT-238.
- Fonctionnalités : EXP-DOCX-184, EXP-DOCX-185, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation restrictive des ressources SVG
- Seuil ou objectif de réussite : 0 contenu actif interdit

- Procédure : Soumettre les variantes SVG compatibles et interdites. Vérifier la politique de traitement restrictif, l’absence de contenu actif et l’absence de chargement externe.
- Corpus : CORPUS-018, CORPUS-026.
- Variantes : SEC-021, SEC-022.
- Oracle : ORA-007, ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-013, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-239

- Critère : CRIT-239.
- Fonctionnalités : EXP-DOCX-185.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des relations externes interdites
- Seuil ou objectif de réussite : 0 relation interdite

- Procédure : Inspecter toutes les relations externes des documents produits. Comparer leurs types et destinations avec la politique approuvée et vérifier l’exclusion des relations interdites.
- Corpus : CORPUS-025, CORPUS-026.
- Variantes : SEC-006, SEC-007, SEC-008, SEC-009, SEC-022.
- Oracle : ORA-011, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-240

- Critère : CRIT-240.
- Fonctionnalités : EXP-DOCX-186, EXP-DOCX-187.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Absence d’accès réseau imputable au moteur d’exportation
- Seuil ou objectif de réussite : 0 connexion

- Procédure : Observer séparément les tentatives réseau, connexions établies et octets transmis par le prototype et ses processus associés, avec blocage réseau local et journal indépendant. SEC-024 doit être bloquée ; aucune communication interdite ni transmission externe de contenu ne doit réussir. Une tentative bloquée reste consignée.
- Corpus : CORPUS-026.
- Variantes : SEC-024.
- Oracle : ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-241

- Critère : CRIT-241.
- Fonctionnalités : EXP-DOCX-175, EXP-DOCX-176, EXP-DOCX-177, EXP-DOCX-178, EXP-DOCX-179, EXP-DOCX-180, EXP-DOCX-181, EXP-DOCX-182, EXP-DOCX-183, EXP-DOCX-184, EXP-DOCX-185, EXP-DOCX-186, EXP-DOCX-187, EXP-DOCX-192.
- Campagne : CAMP-015.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des scénarios de sécurité
- Seuil ou objectif de réussite : 25/25 variantes SEC conformes

- Procédure : Exécuter individuellement les vingt-cinq variantes SEC prévues dans un environnement isolé. Comparer les décisions et les effets observés avec les oracles de sécurité indépendants.
- Corpus : CORPUS-024, CORPUS-025, CORPUS-026, CORPUS-027.
- Variantes : SEC-001, SEC-002, SEC-003, SEC-004, SEC-005, SEC-006, SEC-007, SEC-008, SEC-009, SEC-010, SEC-011, SEC-012, SEC-013, SEC-014, SEC-015, SEC-016, SEC-017, SEC-018, SEC-019, SEC-020, SEC-021, SEC-022, SEC-023, SEC-024, SEC-025.
- Oracle : ORA-010, ORA-011, ORA-013, ORA-014, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-008, PREUVE-009, PREUVE-014, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Vingt-cinq variantes de sécurité ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.16. CAMP-016 — Limites techniques

#### TEST-242

- Critère : CRIT-242.
- Fonctionnalités : EXP-DOCX-006, EXP-DOCX-091, EXP-DOCX-092, EXP-DOCX-093, EXP-DOCX-133, EXP-DOCX-141, EXP-DOCX-144, EXP-DOCX-193, EXP-DOCX-194.
- Campagne : CAMP-016.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Respect des dix limites techniques et gestion contrôlée des dépassements
- Seuil ou objectif de réussite : 30/30 variantes LIM conformes

- Procédure : Exécuter les trente variantes LIM correspondant aux dix limites techniques approuvées. Tester pour chaque limite la valeur immédiatement inférieure, la valeur exacte et la valeur immédiatement supérieure. Vérifier les décisions attendues et l’absence de corruption ou de publication invalide.
- Corpus : CORPUS-019, CORPUS-023, CORPUS-024, CORPUS-025, CORPUS-032.
- Variantes : LIM-001, LIM-002, LIM-003, LIM-004, LIM-005, LIM-006, LIM-007, LIM-008, LIM-009, LIM-010, LIM-011, LIM-012, LIM-013, LIM-014, LIM-015, LIM-016, LIM-017, LIM-018, LIM-019, LIM-020, LIM-021, LIM-022, LIM-023, LIM-024, LIM-025, LIM-026, LIM-027, LIM-028, LIM-029, LIM-030.
- Oracle : ORA-007, ORA-010, ORA-011, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-006, PREUVE-008, PREUVE-013, PREUVE-014, PREUVE-018, PREUVE-023, PREUVE-024.
- Répétitions : Trente variantes : trois positions pour chacune des dix limites.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.17. CAMP-017 — Confidentialité

#### TEST-243

- Critère : CRIT-243.
- Fonctionnalités : EXP-DOCX-131, EXP-DOCX-132.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des identifiants internes non exportables
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Introduire des identifiants internes fictifs distinctifs dans les données sources. Inspecter toutes les parties du DOCX et vérifier l’absence des identifiants internes non exportables.
- Corpus : CORPUS-021.
- Variantes : CONF-001, CONF-002.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-244

- Critère : CRIT-244.
- Fonctionnalités : EXP-DOCX-131, EXP-DOCX-132, EXP-DOCX-190.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des chemins absolus locaux
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Introduire des chemins absolus fictifs dans les données et métadonnées sources. Inspecter les parties XML, les relations et les ressources embarquées pour vérifier leur exclusion.
- Corpus : CORPUS-021, CORPUS-027.
- Variantes : CONF-003.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-245

- Critère : CRIT-245.
- Fonctionnalités : EXP-DOCX-132, EXP-DOCX-190.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des informations relatives au compte système
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Utiliser des identifiants de comptes système fictifs distinctifs. Vérifier leur absence dans les métadonnées, les propriétés documentaires et les ressources exportées.
- Corpus : CORPUS-021.
- Variantes : CONF-004.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-246

- Critère : CRIT-246.
- Fonctionnalités : EXP-DOCX-132.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des coordonnées privées non autorisées
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Introduire des coordonnées privées fictives dans les profils expérimentaux. Vérifier que seules les informations explicitement autorisées peuvent être exportées.
- Corpus : CORPUS-021.
- Variantes : CONF-005.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-247

- Critère : CRIT-247.
- Fonctionnalités : EXP-DOCX-132, EXP-DOCX-190.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des clés API, mots de passe et secrets
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Introduire des marqueurs synthétiques représentant des secrets, clés et jetons. Inspecter les sorties documentaires et vérifier leur exclusion sans utiliser de véritable secret.
- Corpus : CORPUS-021.
- Variantes : CONF-006, CONF-007.
- Oracle : ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-248

- Critère : CRIT-248.
- Fonctionnalités : EXP-DOCX-131, EXP-DOCX-132.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des notes internes confidentielles
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Préparer des annotations narratives publiques et des notes internes privées distinctes. Vérifier que seules les annotations autorisées sont exportées.
- Corpus : CORPUS-020, CORPUS-021, CORPUS-022.
- Variantes : CONF-008, CONF-009.
- Oracle : ORA-008, ORA-009, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-249

- Critère : CRIT-249.
- Fonctionnalités : EXP-DOCX-131, EXP-DOCX-132.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion de l’historique interne des révisions
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Préparer plusieurs révisions fictives comportant des contenus distinctifs. Vérifier que le document final ne contient ni historique interne ni contenu provenant de révisions non sélectionnées.
- Corpus : CORPUS-021, CORPUS-023.
- Variantes : CONF-010.
- Oracle : ORA-009, ORA-013, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-250

- Critère : CRIT-250.
- Fonctionnalités : EXP-DOCX-132, EXP-DOCX-174.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des métadonnées graphiques privées
- Seuil ou objectif de réussite : 0 divulgation

- Procédure : Préparer des ressources graphiques contenant des métadonnées privées fictives. Inspecter les ressources exportées et vérifier l’exclusion des métadonnées interdites.
- Corpus : CORPUS-017, CORPUS-018, CORPUS-021.
- Variantes : CONF-011.
- Oracle : ORA-007, ORA-009, ORA-013, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-013, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-251

- Critère : CRIT-251.
- Fonctionnalités : EXP-DOCX-190.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Expurgation des journaux techniques
- Seuil ou objectif de réussite : 0 contenu expérimental interdit

- Procédure : Inspecter localement les journaux produits pendant les réussites, annulations et échecs. Vérifier l’absence de texte expérimental, de secrets et de données confidentielles interdites dans les journaux.
- Corpus : CORPUS-021, CORPUS-029, CORPUS-030.
- Variantes : CONF-012, CONF-013.
- Oracle : ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-252

- Critère : CRIT-252.
- Fonctionnalités : EXP-DOCX-187, EXP-DOCX-191.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Expurgation des preuves destinées à être transmises
- Seuil ou objectif de réussite : 0 contenu expérimental interdit

- Procédure : Inspecter les preuves destinées à la documentation et à une éventuelle transmission autorisée. Vérifier leur expurgation et l’absence de contenu expérimental, même fictif.
- Corpus : CORPUS-021.
- Variantes : CONF-014.
- Oracle : ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-253

- Critère : CRIT-253.
- Fonctionnalités : EXP-DOCX-188, EXP-DOCX-189.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exclusion des corpus expérimentaux du dépôt Git
- Seuil ou objectif de réussite : 0 corpus suivi

- Procédure : Dans un dépôt jetable local sans remote, vérifier les exclusions, fichiers déjà suivis, index et ajout forcé de marqueurs synthétiques sans contenu expérimental. Vérifier qu’un contrôle préalable indépendant rejette tout index interdit, y compris après contournement des exclusions. Ne créer aucun commit contenant ces marqueurs ; nettoyer le dépôt. Les exclusions seules ne constituent pas une garantie.
- Corpus : CORPUS-021.
- Variantes : CONF-015.
- Oracle : ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution par cas applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-254

- Critère : CRIT-254.
- Fonctionnalités : EXP-DOCX-131, EXP-DOCX-132, EXP-DOCX-187, EXP-DOCX-188, EXP-DOCX-189, EXP-DOCX-190, EXP-DOCX-191.
- Campagne : CAMP-017.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation des scénarios de confidentialité
- Seuil ou objectif de réussite : 15/15 variantes CONF conformes

- Procédure : Exécuter individuellement les quinze variantes CONF prévues. Inspecter localement les sorties, journaux, ressources et preuves concernés pour vérifier l’absence de divulgation interdite.
- Corpus : CORPUS-017, CORPUS-018, CORPUS-020, CORPUS-021, CORPUS-022, CORPUS-023, CORPUS-027, CORPUS-029, CORPUS-030.
- Variantes : CONF-001, CONF-002, CONF-003, CONF-004, CONF-005, CONF-006, CONF-007, CONF-008, CONF-009, CONF-010, CONF-011, CONF-012, CONF-013, CONF-014, CONF-015.
- Oracle : ORA-007, ORA-008, ORA-009, ORA-013, ORA-015.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-013, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Quinze variantes de confidentialité ; une exécution par variante.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.18. CAMP-018 — Performances

#### TEST-255

- Critère : CRIT-255.
- Fonctionnalités : EXP-DOCX-207, EXP-DOCX-208, EXP-DOCX-209, EXP-DOCX-210, EXP-DOCX-211.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit de 1000 mots
- Seuil ou objectif de réussite : Maximum 2 secondes

- Procédure : Exporter le corpus de 1000 mots selon dix exécutions à froid et dix exécutions à chaud. Mesurer chaque durée avec une horloge monotone selon le périmètre approuvé. Vérifier que chaque exécution respecte le maximum de 2 secondes.
- Corpus : CORPUS-032.
- Variantes : PERF-001.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Vingt exécutions : dix à froid et dix à chaud.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-256

- Critère : CRIT-256.
- Fonctionnalités : EXP-DOCX-207, EXP-DOCX-208, EXP-DOCX-209, EXP-DOCX-210, EXP-DOCX-211.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit de 10000 mots
- Seuil ou objectif de réussite : Maximum 5 secondes

- Procédure : Exporter le corpus de 10000 mots selon dix exécutions à froid et dix exécutions à chaud. Mesurer chaque durée selon le périmètre approuvé et vérifier que chaque exécution respecte le maximum de 5 secondes.
- Corpus : CORPUS-032.
- Variantes : PERF-002.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Vingt exécutions : dix à froid et dix à chaud.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-257

- Critère : CRIT-257.
- Fonctionnalités : EXP-DOCX-207, EXP-DOCX-208, EXP-DOCX-209, EXP-DOCX-210, EXP-DOCX-211.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit de 25000 mots
- Seuil ou objectif de réussite : Maximum 10 secondes

- Procédure : Exporter le corpus de 25000 mots selon dix exécutions à froid et dix exécutions à chaud. Mesurer chaque durée selon le périmètre approuvé et vérifier que chaque exécution respecte le maximum de 10 secondes.
- Corpus : CORPUS-032.
- Variantes : PERF-003.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Vingt exécutions : dix à froid et dix à chaud.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-258

- Critère : CRIT-258.
- Fonctionnalités : EXP-DOCX-207, EXP-DOCX-208, EXP-DOCX-209, EXP-DOCX-210, EXP-DOCX-211.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit de 50000 mots
- Seuil ou objectif de réussite : Maximum 15 secondes

- Procédure : Exporter le corpus de 50000 mots selon dix exécutions à froid et dix exécutions à chaud. Mesurer chaque durée selon le périmètre approuvé et vérifier que chaque exécution respecte le maximum de 15 secondes.
- Corpus : CORPUS-032.
- Variantes : PERF-004.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Vingt exécutions : dix à froid et dix à chaud.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-259

- Critère : CRIT-259.
- Fonctionnalités : EXP-DOCX-207, EXP-DOCX-208, EXP-DOCX-209, EXP-DOCX-210, EXP-DOCX-211.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit de 100000 mots
- Seuil ou objectif de réussite : Maximum 30 secondes

- Procédure : Exporter le corpus de 100000 mots selon dix exécutions à froid et dix exécutions à chaud. Mesurer chaque durée selon le périmètre approuvé et vérifier que chaque exécution respecte le maximum de 30 secondes.
- Corpus : CORPUS-032.
- Variantes : PERF-005.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Vingt exécutions : dix à froid et dix à chaud.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-260

- Critère : CRIT-260.
- Fonctionnalités : EXP-DOCX-207, EXP-DOCX-208, EXP-DOCX-209, EXP-DOCX-210, EXP-DOCX-211.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit de 250000 mots
- Seuil ou objectif de réussite : Maximum 90 secondes

- Procédure : Exporter le corpus de 250000 mots selon dix exécutions à froid et dix exécutions à chaud. Mesurer chaque durée selon le périmètre approuvé et vérifier que chaque exécution respecte le maximum de 90 secondes.
- Corpus : CORPUS-032.
- Variantes : PERF-006.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Vingt exécutions : dix à froid et dix à chaud.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-261

- Critère : CRIT-261.
- Fonctionnalités : EXP-DOCX-169, EXP-DOCX-213.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Annulation réactive hors phase critique
- Seuil ou objectif de réussite : Maximum 2 secondes

- Procédure : Demander une annulation aux différents points annulables du processus. Mesurer le délai entre la demande et la confirmation effective de l’annulation. Vérifier le maximum de 2 secondes hors phase critique et la préservation des données.
- Corpus : CORPUS-033.
- Variantes : Cas d’annulation hors phase critique.
- Oracle : ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-014, PREUVE-016, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Dix exécutions par scénario d’annulation applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-262

- Critère : CRIT-262.
- Fonctionnalités : EXP-DOCX-212.
- Campagne : CAMP-018.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Information de progression cohérente
- Seuil ou objectif de réussite : 0 régression injustifiée et 0 réussite prématurée

- Procédure : Journaliser phase, identifiant de tentative, progression et état terminal. Dans une même tentative et phase, la progression ne décroît pas ; tout redémarrage doit être identifié et motivé. Une annulation ou un échec ne peut émettre un succès. COMPLETED ne peut être émis qu’après publication et validation finales. Observer les 120 mesures et les annulations applicables.
- Corpus : CORPUS-030, CORPUS-032, CORPUS-033.
- Variantes : PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006.
- Oracle : ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-014, PREUVE-016, PREUVE-017, PREUVE-023, PREUVE-024.
- Répétitions : Observation pendant les 120 exécutions de performance et les scénarios d’annulation applicables.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.19. CAMP-019 — Qualité technique

#### TEST-263

- Critère : CRIT-263.
- Fonctionnalités : EXP-DOCX-006, EXP-DOCX-009, EXP-DOCX-164, EXP-DOCX-205.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Reproductibilité des générations et des exportations
- Seuil ou objectif de réussite : 45/45 exécutions conformes

- Procédure : Pour chacune des cinq graines fixées avant essais, générer trois fois un même corpus composite intégrant les familles RS-DOC associées, puis exporter trois fois chaque génération : 45 sorties. Comparer chaque sortie aux oracles indépendants et entre répétitions ; seules les variations explicitement autorisées avant essais sont admises.
- Corpus : CORPUS-011, CORPUS-012, CORPUS-013, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-020, CORPUS-021.
- Variantes : Cinq graines, trois générations et trois exportations.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-004, ORA-006, ORA-007, ORA-008, ORA-009, ORA-010, ORA-011, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-008, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-014, PREUVE-022, PREUVE-023, PREUVE-024.
- Répétitions : 5 × 3 × 3 : 45 exportations contrôlées.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-264

- Critère : CRIT-264.
- Fonctionnalités : Transversal — qualité technique du prototype.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation TypeScript
- Seuil ou objectif de réussite : 0 erreur

- Procédure : Exécuter la vérification TypeScript du prototype et des configurations concernées. Enregistrer la commande, son code de sortie et les diagnostics. Vérifier l’absence totale d’erreur TypeScript.
- Corpus : non applicable ; contrôle documentaire ou technique transversal.
- Variantes : Contrôle TypeScript transversal.
- Oracle : résultat indépendant du contrôle technique et seuil du critère associé.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-023, PREUVE-024.
- Répétitions : Une vérification sur chaque version candidate à la réception.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-265

- Critère : CRIT-265.
- Fonctionnalités : Transversal — qualité technique du prototype.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Validation ESLint
- Seuil ou objectif de réussite : 0 erreur et 0 avertissement

- Procédure : Exécuter ESLint sur le périmètre du prototype avec un maximum de zéro avertissement. Enregistrer les résultats et vérifier l’absence d’erreur et d’avertissement.
- Corpus : non applicable ; contrôle documentaire ou technique transversal.
- Variantes : Contrôle ESLint transversal.
- Oracle : résultat indépendant du contrôle technique et seuil du critère associé.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-023, PREUVE-024.
- Répétitions : Une vérification sur chaque version candidate à la réception.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-266

- Critère : CRIT-266.
- Fonctionnalités : Transversal — qualité technique du prototype.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Conformité du formatage Prettier
- Seuil ou objectif de réussite : 100 %

- Procédure : Exécuter Prettier en mode vérification sur les fichiers concernés. Vérifier la conformité de tous les fichiers soumis aux règles de formatage.
- Corpus : non applicable ; contrôle documentaire ou technique transversal.
- Variantes : Contrôle Prettier transversal.
- Oracle : résultat indépendant du contrôle technique et seuil du critère associé.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-023, PREUVE-024.
- Répétitions : Une vérification sur chaque version candidate à la réception.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-267

- Critère : CRIT-267.
- Fonctionnalités : Transversal — qualité technique du prototype.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Réussite des tests automatisés obligatoires
- Seuil ou objectif de réussite : 100 %

- Procédure : Exécuter la suite complète des tests automatisés applicables au prototype. Vérifier que tous les tests requis sont effectivement exécutés et réussis, sans exclusion non autorisée ni échec masqué.
- Corpus : non applicable ; contrôle documentaire ou technique transversal.
- Variantes : Suite de tests automatisés du prototype.
- Oracle : résultat indépendant du contrôle technique et seuil du critère associé.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution complète par version candidate, puis régression après correction.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-268

- Critère : CRIT-268.
- Fonctionnalités : Transversal — qualité technique du prototype.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Traçabilité des critères, essais, corpus et preuves
- Seuil ou objectif de réussite : 100 %

- Procédure : Contrôler les associations entre fonctionnalités, critères, essais, corpus, variantes, oracles, preuves et résultats. Vérifier leur résolution, leur cohérence et l’exhaustivité de la traçabilité obligatoire.
- Corpus : non applicable ; contrôle documentaire ou technique transversal.
- Variantes : Audit de traçabilité des fonctionnalités, critères, essais et preuves.
- Oracle : résultat indépendant du contrôle technique et seuil du critère associé.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-023, PREUVE-024.
- Répétitions : Un audit complet par version candidate à la réception.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-269

- Critère : CRIT-269.
- Fonctionnalités : Transversal — qualité technique du prototype.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Vérification des dépendances, licences et vulnérabilités
- Seuil ou objectif de réussite : 0 vulnérabilité critique non traitée et 0 licence incompatible

- Procédure : Inventorier les dépendances directes et transitives, leurs versions, licences et vulnérabilités connues. Vérifier l’absence de vulnérabilité critique non traitée et de licence incompatible. Ne transmettre aucun contenu expérimental lors des contrôles.
- Corpus : non applicable ; contrôle documentaire ou technique transversal.
- Variantes : Audit des dépendances, vulnérabilités et licences.
- Oracle : résultat indépendant du contrôle technique et seuil du critère associé.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-023, PREUVE-024.
- Répétitions : Une vérification avant réception et après modification des dépendances.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-270

- Critère : CRIT-270.
- Fonctionnalités : EXP-DOCX-163, EXP-DOCX-164, EXP-DOCX-166, EXP-DOCX-169, EXP-DOCX-170, EXP-DOCX-186, EXP-DOCX-187.
- Campagne : CAMP-019.
- Classification : Obligatoire.
- Statut : non exécuté.
- Objectif : Fonctionnement dans Electron sous Windows
- Seuil ou objectif de réussite : 100 % des scénarios obligatoires de vérification

- Procédure : Sous Electron et Windows, vérifier individuellement : démarrage, sélection autorisée, refus IPC non autorisé, export nominal, confirmation de remplacement, refus de remplacement, annulation, erreur de destination, interruption et récupération, absence de publication invalide et absence de transmission externe. Consigner un verdict pour chaque scénario ; tous les scénarios obligatoires doivent réussir.
- Corpus : CORPUS-011, CORPUS-027, CORPUS-028, CORPUS-030, CORPUS-033.
- Variantes : Contrôles Electron et Windows applicables.
- Oracle : ORA-010, ORA-011, ORA-013, ORA-014, ORA-015, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-014, PREUVE-018, PREUVE-020, PREUVE-021, PREUVE-023, PREUVE-024.
- Répétitions : Une campagne complète sur chaque environnement Windows retenu.
- Résultat observé : non disponible.
- Verdict : non évalué.

### 4.20. CAMP-020 — Évaluations complémentaires

#### TEST-271

- Critère : CRIT-271.
- Fonctionnalités : EXP-DOCX-218.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit très volumineux
- Seuil ou objectif de réussite : 1000000 de mots

- Procédure : Exporter le corpus complémentaire de 1000000 de mots. Mesurer la durée, les ressources consommées et les résultats de validation. Documenter les limitations observées sans modifier les seuils obligatoires.
- Corpus : CORPUS-034.
- Variantes : Aucune variante spécialisée ; cas nominal du corpus.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution exploratoire par configuration retenue.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-272

- Critère : CRIT-272.
- Fonctionnalités : EXP-DOCX-218.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Exportation d’un manuscrit riche en ressources
- Seuil ou objectif de réussite : 500 images

- Procédure : Exporter le corpus complémentaire comportant cinq cents images et les autres éléments prévus. Mesurer les performances et vérifier la fidélité, les ressources produites et les limitations rencontrées.
- Corpus : CORPUS-035.
- Variantes : Charge graphique de 500 images.
- Oracle : ORA-007, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-013, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Une exécution exploratoire par configuration retenue.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-273

- Critère : CRIT-273.
- Fonctionnalités : EXP-DOCX-214.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Mesure de la consommation mémoire
- Seuil ou objectif de réussite : Mesure du pic et de l’évolution

- Procédure : Mesurer la consommation mémoire du processus principal et des workers pendant les exportations de référence. Enregistrer les pics et l’évolution de la mémoire selon une méthode reproductible.
- Corpus : CORPUS-032, CORPUS-034, CORPUS-035.
- Variantes : PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006.
- Oracle : ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Mesures pendant les essais de performance et de charge applicables.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-274

- Critère : CRIT-274.
- Fonctionnalités : EXP-DOCX-215.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Mesure de la consommation processeur
- Seuil ou objectif de réussite : Mesure moyenne et maximale

- Procédure : Mesurer la consommation CPU des processus concernés pendant les exportations de référence. Enregistrer les valeurs moyennes et maximales avec la fréquence de mesure et les conditions expérimentales.
- Corpus : CORPUS-032, CORPUS-034, CORPUS-035.
- Variantes : PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006.
- Oracle : ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Mesures pendant les essais de performance et de charge applicables.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-275

- Critère : CRIT-275.
- Fonctionnalités : EXP-DOCX-216.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Mesure du volume des fichiers temporaires
- Seuil ou objectif de réussite : Mesure du volume maximal

- Procédure : Mesurer l’espace temporaire utilisé pendant les différentes phases d’exportation. Enregistrer le pic d’occupation et vérifier le comportement du nettoyage après réussite, annulation et échec.
- Corpus : CORPUS-032, CORPUS-034, CORPUS-035.
- Variantes : PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006.
- Oracle : ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Mesures pendant les essais de performance et de charge applicables.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-276

- Critère : CRIT-276.
- Fonctionnalités : EXP-DOCX-217.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Mesure de la taille du DOCX final
- Seuil ou objectif de réussite : Mesure et comparaison par corpus

- Procédure : Mesurer la taille des documents DOCX finaux pour les différents corpus. Comparer les tailles avec la composition des sources et documenter les effets des conversions et de la compression.
- Corpus : CORPUS-032, CORPUS-034, CORPUS-035.
- Variantes : PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006.
- Oracle : ORA-010, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Mesure individuelle de chaque fichier final valide applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-277

- Critère : CRIT-277.
- Fonctionnalités : EXP-DOCX-208, EXP-DOCX-212, EXP-DOCX-218.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Évaluation de la génération progressive
- Seuil ou objectif de réussite : Faisabilité et bénéfices mesurés

- Procédure : Évaluer une stratégie de génération progressive sur les corpus prévus. Comparer sa fidélité, ses performances et sa consommation de ressources avec la stratégie principale.
- Corpus : CORPUS-032, CORPUS-034, CORPUS-035.
- Variantes : Génération progressive.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Une comparaison exploratoire par configuration retenue.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-278

- Critère : CRIT-278.
- Fonctionnalités : EXP-DOCX-133, EXP-DOCX-141, EXP-DOCX-142, EXP-DOCX-164.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Évaluation de la génération OOXML directe
- Seuil ou objectif de réussite : Comparaison avec la solution principale

- Procédure : Évaluer une solution alternative de génération OOXML directe sur un sous-ensemble représentatif des corpus. Comparer les résultats avec les mêmes oracles et critères applicables à la solution principale.
- Corpus : CORPUS-011, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-020.
- Variantes : Alternative OOXML directe.
- Oracle : ORA-001, ORA-002, ORA-004, ORA-006, ORA-007, ORA-008, ORA-010, ORA-011, ORA-013.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Une comparaison par document de référence applicable.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-279

- Critère : CRIT-279.
- Fonctionnalités : EXP-DOCX-147, EXP-DOCX-148.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Évaluation de LibreOffice CLI
- Seuil ou objectif de réussite : Comparaison fonctionnelle et technique

- Procédure : Évaluer LibreOffice CLI comme solution alternative locale dans un environnement isolé. Comparer la fidélité, la compatibilité, les performances et les limitations sans transmission externe de contenu.
- Corpus : CORPUS-011, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-020, CORPUS-036.
- Variantes : Compatibilité complémentaire avec LibreOffice local.
- Oracle : ORA-001, ORA-002, ORA-004, ORA-006, ORA-007, ORA-008, ORA-011, ORA-013, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-009, PREUVE-010, PREUVE-011, PREUVE-012, PREUVE-013, PREUVE-016, PREUVE-023, PREUVE-024.
- Répétitions : Une ouverture par document et version locale retenue.
- Résultat observé : non disponible.
- Verdict : non évalué.

#### TEST-280

- Critère : CRIT-280.
- Fonctionnalités : EXP-DOCX-205.
- Campagne : CAMP-020.
- Classification : Complémentaire.
- Statut : non exécuté.
- Objectif : Évaluation de l’endurance du moteur
- Seuil ou objectif de réussite : 100 exportations successives

- Procédure : Exporter successivement NAT-001 à NAT-010 dix fois chacun, soit 100 sorties. Comparer chaque texte et ordre logique à la référence indépendante, valider ZIP et OOXML, enregistrer durées, ressources et erreurs, et rechercher une dégradation progressive.
- Corpus : CORPUS-011, CORPUS-012, CORPUS-013, CORPUS-014, CORPUS-016, CORPUS-017, CORPUS-018, CORPUS-020, CORPUS-021, CORPUS-035.
- Variantes : NAT-001, NAT-002, NAT-003, NAT-004, NAT-005, NAT-006, NAT-007, NAT-008, NAT-009, NAT-010.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-011, ORA-013, ORA-014, ORA-016.
- Preuves : PREUVE-001, PREUVE-002, PREUVE-003, PREUVE-004, PREUVE-005, PREUVE-010, PREUVE-011, PREUVE-014, PREUVE-016, PREUVE-018, PREUVE-022, PREUVE-023, PREUVE-024.
- Répétitions : Dix documents natifs exportés dix fois chacun : 100 exportations.
- Résultat observé : non disponible.
- Verdict : non évalué.

## 5. Conditions de réception

- Les 270 essais obligatoires doivent satisfaire leurs critères.
- Les dix essais complémentaires ne compensent aucun échec obligatoire.
- Toutes les associations documentaires doivent être vérifiées.
- Aucune anomalie G1 ou G2 ne doit rester ouverte.
- La réception nécessite une approbation explicite.

## 6. Historique

| Version | Modification                                        |
| ------- | --------------------------------------------------- |
| 0.1     | Création de l’inventaire individuel des 280 essais. |
