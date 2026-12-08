# POC-14A — Critères de validation

## 1. Identification

- Projet : Roman Studio.
- Prototype : POC-14A.
- Objet : exportation PDF simple.
- Version cible : V0.1.
- Version documentaire : 0.1.
- Date de création : 06/12/2026.
- Organisation approuvée par l’auteur : 06/12/2026.
- Statut : en préparation.
- Autorisation expérimentale : non.

## 2. Objet du document

Le présent document définit les critères de validation
du prototype d’exportation PDF simple de Roman Studio.

Il précise les conditions de conformité, les seuils,
les méthodes de contrôle et les preuves nécessaires.

Il ne constitue pas un rapport de résultats expérimentaux.

## 3. Référentiels applicables

- Cahier des charges officiel applicable.
- Plan de pilotage applicable.
- Matrice de pilotage applicable.
- Conventions communes des prototypes.
- Règles expérimentales EXP-001 à EXP-024.
- Périmètre fonctionnel : scope.md.
- Protocole expérimental : protocol.md.
- Procédures expérimentales : tests.md.
- Matrice de traçabilité : traceability.md.
- Registre documentaire : audit.md.

Les critères ne doivent pas contredire les référentiels
applicables ni modifier implicitement leur périmètre.

## 4. Structure des critères

Chaque critère individuel comporte les seize champs suivants.

| Identifiant | Champ            | Description                                            |
| ----------- | ---------------- | ------------------------------------------------------ |
| FIELD-001   | Identifiant      | Identifiant stable et unique CRIT-NNN.                 |
| FIELD-002   | Intitulé         | Nom explicite du critère.                              |
| FIELD-003   | Domaine          | Catégorie fonctionnelle ou technique.                  |
| FIELD-004   | Classification   | Obligatoire ou complémentaire.                         |
| FIELD-005   | Fonctionnalités  | Références EXP-PDF concernées.                         |
| FIELD-006   | Corpus           | Références CORPUS et NAT applicables.                  |
| FIELD-007   | Variantes        | Scénarios spécialisés concernés.                       |
| FIELD-008   | Prérequis        | Contrôles PREP applicables.                            |
| FIELD-009   | Oracle           | Références ORA et moyens de vérification indépendants. |
| FIELD-010   | Méthode          | Méthode de contrôle reproductible.                     |
| FIELD-011   | Résultat attendu | Comportement attendu pour chaque scénario.             |
| FIELD-012   | Seuil            | Valeur ou condition mesurable d’acceptation.           |
| FIELD-013   | Tolérance        | Écart autorisé et justification éventuelle.            |
| FIELD-014   | Répétitions      | Nombre d’exécutions nécessaires.                       |
| FIELD-015   | Preuves          | Éléments justificatifs à conserver.                    |
| FIELD-016   | État             | Résultat de validation du critère.                     |

Une absence de référence applicable doit être justifiée.

## 5. Classification des critères

| Code | Classification | Conséquence                                                     |
| ---- | -------------- | --------------------------------------------------------------- |
| O    | Obligatoire    | Condition nécessaire à la réception lorsqu’elle est applicable. |
| C    | Complémentaire | Évaluation supplémentaire ne pouvant contourner une obligation. |

La classification des critères doit respecter les
168 fonctionnalités obligatoires et les six fonctionnalités
complémentaires du périmètre approuvé.

## 6. États de validation

| Identifiant | État           | Signification                                         |
| ----------- | -------------- | ----------------------------------------------------- |
| STATE-001   | Non évalué     | Aucun essai de validation effectué.                   |
| STATE-002   | Conforme       | Toutes les conditions applicables sont satisfaites.   |
| STATE-003   | Non conforme   | Au moins une condition applicable est non satisfaite. |
| STATE-004   | Indéterminé    | Les preuves sont insuffisantes pour conclure.         |
| STATE-005   | Bloqué         | Un prérequis ou une anomalie empêche l’évaluation.    |
| STATE-006   | Non applicable | Exclusion justifiée et approuvée.                     |

Tous les critères nouvellement rédigés sont initialisés
à l’état Non évalué.

## 7. Seuils fondamentaux

| Identifiant | Indicateur                                   | Seuil |
| ----------- | -------------------------------------------- | ----- |
| BASE-001    | Conservation du texte exportable             | 100 % |
| BASE-002    | Conservation de l’ordre du texte             | 100 % |
| BASE-003    | Texte tronqué involontairement               | 0     |
| BASE-004    | Texte perdu silencieusement                  | 0     |
| BASE-005    | Texte dupliqué involontairement              | 0     |
| BASE-006    | Modification du manuscrit source             | 0     |
| BASE-007    | Écrasement non autorisé                      | 0     |
| BASE-008    | Publication de PDF invalide                  | 0     |
| BASE-009    | Transmission externe de contenu              | 0     |
| BASE-010    | Fuite de données confidentielles             | 0     |
| BASE-011    | Contenu actif interdit                       | 0     |
| BASE-012    | Critères obligatoires applicables satisfaits | 100 % |
| BASE-013    | Anomalies critiques ou majeures ouvertes     | 0     |

La conservation intégrale du texte concerne le contenu
exportable selon le profil approuvé.

Les exclusions autorisées doivent être identifiées
et ne doivent pas provoquer de perte silencieuse.

Les seuils fondamentaux ne remplacent pas les critères
individuels et leurs méthodes de vérification.

## 8. Règles communes de validation

| Identifiant | Règle                      | Prescription                                                                                                     |
| ----------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| RULE-001    | Identifiants stables       | Chaque critère possède un identifiant unique qui ne doit pas être réattribué.                                    |
| RULE-002    | Mesurabilité               | Chaque critère définit une condition de réussite vérifiable.                                                     |
| RULE-003    | Traçabilité fonctionnelle  | Chaque critère référence les fonctionnalités EXP-PDF concernées.                                                 |
| RULE-004    | Couverture obligatoire     | Une fonctionnalité obligatoire ne peut pas être couverte uniquement par des critères complémentaires.            |
| RULE-005    | Couverture multiple        | Une fonctionnalité peut nécessiter plusieurs critères et un critère peut couvrir plusieurs fonctionnalités.      |
| RULE-006    | Classification             | La classification doit être cohérente avec les fonctionnalités couvertes et les obligations transversales.       |
| RULE-007    | Indépendance des oracles   | La conformité ne doit pas reposer uniquement sur les déclarations du moteur PDF.                                 |
| RULE-008    | Corpus identifiés          | Les corpus nécessaires doivent être identifiés et validés avant les essais.                                      |
| RULE-009    | Variantes identifiées      | Les variantes applicables doivent être associées aux critères et aux procédures.                                 |
| RULE-010    | Prérequis                  | Les contrôles PREP applicables doivent être satisfaits avant les essais de validation.                           |
| RULE-011    | Résultat attendu           | Le comportement attendu doit être défini avant l’exécution de l’essai.                                           |
| RULE-012    | Seuils explicites          | Les seuils doivent être mesurables et approuvés avant les essais.                                                |
| RULE-013    | Tolérances                 | Les tolérances doivent respecter les limites et invariants approuvés.                                            |
| RULE-014    | Intégrité textuelle        | Aucune tolérance géométrique ou typographique ne peut justifier une perte de texte exportable.                   |
| RULE-015    | Répétitions                | Les répétitions doivent respecter les règles expérimentales et les campagnes applicables.                        |
| RULE-016    | Résultats individuels      | Chaque répétition doit produire un résultat individuel identifiable.                                             |
| RULE-017    | Résultats défavorables     | Les résultats défavorables doivent être conservés et analysés.                                                   |
| RULE-018    | Preuves suffisantes        | Une déclaration de réussite sans preuve vérifiable ne suffit pas.                                                |
| RULE-019    | Résultats indéterminés     | Un résultat indéterminé ne peut pas être considéré comme conforme.                                               |
| RULE-020    | Non-applicabilité          | Toute non-applicabilité doit être justifiée et approuvée sans contourner une obligation.                         |
| RULE-021    | Échecs obligatoires        | Un critère obligatoire applicable non satisfait interdit la réception.                                           |
| RULE-022    | Critères complémentaires   | Un échec complémentaire doit être documenté et ne doit compromettre aucune obligation.                           |
| RULE-023    | Anomalies bloquantes       | Aucune anomalie critique ou majeure ouverte ne peut être acceptée lors de la réception.                          |
| RULE-024    | Modification des seuils    | Toute modification de seuil nécessite une révision formelle et approuvée du protocole.                           |
| RULE-025    | Nouvelle validation        | Une correction doit entraîner la réexécution des essais concernés et des régressions nécessaires.                |
| RULE-026    | Confidentialité            | Les corpus et les preuves contenant du contenu expérimental restent exclusivement locaux.                        |
| RULE-027    | Séparation des validations | Les contrôles documentaires ne constituent pas des résultats expérimentaux.                                      |
| RULE-028    | Couverture technique       | La couverture du socle technique existant ne constitue pas une preuve de conformité du moteur PDF.               |
| RULE-029    | Autorisation               | Les essais de validation nécessitent une autorisation explicite de l’auteur.                                     |
| RULE-030    | Réception                  | La réception exige la satisfaction de tous les critères obligatoires applicables et des conditions de réception. |

## 9. Couverture des inventaires

| Inventaire             | Quantité |
| ---------------------- | -------- |
| EXP-PDF                | 174      |
| CORPUS                 | 36       |
| NAT                    | 10       |
| Variantes spécialisées | 338      |
| ORA                    | 20       |
| GEN                    | 30       |
| INV                    | 40       |
| MAX                    | 10       |
| TOL                    | 8        |
| PREP                   | 60       |

La couverture doit être vérifiée selon la nature
de chaque inventaire.

Les fonctionnalités obligatoires doivent être couvertes
par des critères obligatoires appropriés.

Les corpus et variantes doivent être reliés aux essais
applicables dans les procédures expérimentales.

Les règles GEN, invariants INV, limites MAX,
tolérances TOL et contrôles PREP doivent être
pris en compte selon leur rôle respectif.

Les technologies candidates ne nécessitent pas toutes
un critère individuel distinct.

Le nombre définitif de critères sera déterminé
à partir de la couverture fonctionnelle et technique réelle.

## 10. Tolérances et seuils techniques

Les tolérances et limites définies dans protocol.md
restent les références applicables à cette étape.

Les critères individuels devront préciser leur méthode
de mesure et leurs conditions d’application.

Les seuils de performance seront détaillés en A.06.08.

Aucune nouvelle tolérance numérique n’est introduite
par la présente étape.

## 11. Répétitions et résultats

- Respecter les campagnes expérimentales approuvées.
- Conserver chaque résultat individuel.
- Identifier les conditions froides et chaudes.
- Ne pas supprimer les résultats défavorables.
- Documenter les interruptions et résultats indéterminés.
- Respecter les règles statistiques applicables.

Les répétitions exploratoires ne sont pas assimilées
aux essais de validation ou de réception.

## 12. Preuves et confidentialité

Les preuves doivent identifier le critère, le scénario,
l’environnement, la version du code et le résultat observé.

Les preuves contenant du contenu expérimental
restent exclusivement locales.

Aucun corpus expérimental, même fictif, ne doit être
transmis à un service externe ou via Git.

Seules les synthèses expurgées autorisées peuvent
être versionnées conformément aux conventions.

## 13. Conditions de conformité

Un critère est conforme lorsque toutes ses conditions
applicables sont satisfaites avec des preuves suffisantes.

Un critère obligatoire applicable non évalué,
non conforme, indéterminé ou bloqué interdit la réception.

La non-applicabilité doit être justifiée et approuvée.

Un échec complémentaire doit être documenté.
Il ne doit compromettre aucun critère obligatoire.

## 14. Gestion des modifications

Toute modification d’un critère doit être tracée.

Une modification de seuil ou de classification
doit être justifiée et approuvée avant utilisation.

Les résultats antérieurs doivent être conservés.

Une correction ne doit pas masquer un échec précédent.

## 15. Inventaire des critères individuels

### 15.1. Critères fonctionnels

Les 60 critères fonctionnels ont été approuvés par
l’auteur le 06/12/2026.

Leur intégration documentaire est progressive.

##### F01 — Identification et sélection documentaire

#### CRIT-001 — Identification du projet

- Identifiant : CRIT-001
- Intitulé : Identification du projet
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-001
- Corpus : CORPUS-001, CORPUS-024
- Variantes : RSD-001
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-003, ORA-016
- Méthode : Comparer l’identifiant du projet sélectionné à celui de la référence indépendante. Soumettre ensuite un identifiant de projet inexistant. Invariants contrôlés : INV-005, INV-006.
- Résultat attendu : Le projet valide est identifié exactement. Le projet inexistant est rejeté avant génération.
- Seuil : 100 % des identifications correctes et 100 % des projets inexistants rejetés.
- Tolérance : Aucune différence d’identifiant.
- Répétitions : Une exécution par cas positif et négatif applicable.
- Preuves : Tableau local des identifiants attendus et observés, résultat du rejet et absence de PDF publié. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-002 — Identification du manuscrit

- Identifiant : CRIT-002
- Intitulé : Identification du manuscrit
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-002
- Corpus : CORPUS-001, CORPUS-024
- Variantes : RSD-002
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-003, ORA-016
- Méthode : Comparer le manuscrit sélectionné au manifeste indépendant. Soumettre un identifiant de manuscrit inexistant. Invariants contrôlés : INV-005, INV-006.
- Résultat attendu : Le manuscrit attendu est sélectionné. Toute référence inexistante est rejetée.
- Seuil : 100 % des sélections conformes et 100 % des références inexistantes rejetées.
- Tolérance : Aucune différence d’identifiant.
- Répétitions : Une exécution par cas positif et négatif applicable.
- Preuves : Comparaison locale des identifiants, résultat du rejet et contrôle de la destination. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-003 — Identification de la révision

- Identifiant : CRIT-003
- Intitulé : Identification de la révision
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-003
- Corpus : CORPUS-003, CORPUS-024
- Variantes : RSD-003, RSD-004
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-016
- Méthode : Préparer plusieurs révisions fictives distinctes. Comparer la révision exportée et son contenu à la référence sélectionnée. Soumettre les références inexistantes et interprojets. Invariants contrôlés : INV-001, INV-004, INV-005, INV-006.
- Résultat attendu : Seule la révision autorisée et sélectionnée est exportée. Les références invalides sont rejetées.
- Seuil : 100 % des révisions conformes et zéro révision incorrecte exportée.
- Tolérance : Aucune différence de révision ou de contenu obligatoire.
- Répétitions : Une exécution par révision et variante applicable.
- Preuves : Identifiants locaux, manifestes de révision, empreintes et comparaison indépendante du contenu. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-004 — Appartenance au projet

- Identifiant : CRIT-004
- Intitulé : Appartenance au projet
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-004
- Corpus : CORPUS-024, CORPUS-027
- Variantes : RSD-004, RSD-005, RSD-017, CONF-010
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-030, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-003, ORA-018, ORA-019
- Méthode : Créer deux projets fictifs isolés. Introduire séparément des références de manuscrit, de révision et de ressource appartenant à un autre projet. Invariants contrôlés : INV-006, INV-010, INV-034.
- Résultat attendu : Les associations autorisées sont acceptées. Toutes les associations interprojets invalides sont rejetées sans divulgation.
- Seuil : 100 % des associations invalides rejetées et zéro donnée étrangère incorporée.
- Tolérance : Aucune exception non autorisée.
- Répétitions : Une exécution par association positive et variante négative.
- Preuves : Résultats locaux des contrôles relationnels, rejets et recherche de marqueurs synthétiques étrangers. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-005 — Validation du modèle RS-DOC

- Identifiant : CRIT-005
- Intitulé : Validation du modèle RS-DOC
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-005
- Corpus : CORPUS-001, CORPUS-024
- Variantes : RSD-010, RSD-011, RSD-012, RSD-013, RSD-014, RSD-018
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-030, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-003, ORA-016
- Méthode : Soumettre un modèle valide puis chaque mutation structurelle définie. Comparer les décisions du validateur aux résultats attendus établis indépendamment. Invariants contrôlés : INV-007, INV-008, INV-025.
- Résultat attendu : Le modèle valide est accepté. Les versions non prises en charge, JSON invalides, champs incorrects et structures cycliques sont rejetés.
- Seuil : 100 % des modèles valides acceptés et 100 % des modèles invalides rejetés.
- Tolérance : Aucune structure invalide acceptée.
- Répétitions : Une exécution par modèle valide et mutation négative.
- Preuves : Rapport local de validation, identifiant de mutation, résultat attendu et observé. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-006 — Intégrité des blocs

- Identifiant : CRIT-006
- Intitulé : Intégrité des blocs
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-006
- Corpus : CORPUS-024
- Variantes : RSD-006, RSD-007, RSD-008, RSD-009, RSD-015, RSD-016
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-003, ORA-016
- Méthode : Comparer les identifiants, références, empreintes et séquences des blocs au manifeste indépendant. Introduire chaque incohérence séparément. Invariants contrôlés : INV-002, INV-008, INV-009, INV-025.
- Résultat attendu : Les blocs cohérents sont acceptés. Toute incohérence définie est détectée avant publication.
- Seuil : 100 % des incohérences détectées et zéro publication invalide.
- Tolérance : Aucune différence d’identifiant, de référence, d’ordre ou d’empreinte.
- Répétitions : Une exécution par cas positif et variante négative.
- Preuves : Manifestes locaux, empreintes SHA-256, comparaisons structurelles et résultats des rejets. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-007 — Lecture cohérente de la révision

- Identifiant : CRIT-007
- Intitulé : Lecture cohérente de la révision
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-007
- Corpus : CORPUS-024, CORPUS-032
- Variantes : RSD-019, CONC-004, CONC-005
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-047, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-016
- Méthode : Déclencher une modification concurrente contrôlée du manuscrit ou de ses ressources pendant la lecture. Comparer le résultat à une référence de révision cohérente. Invariants contrôlés : INV-001, INV-005, INV-009, INV-025.
- Résultat attendu : L’export utilise exclusivement un état cohérent autorisé ou s’interrompt sans publication invalide. Aucun mélange de révisions ou de ressources incompatibles.
- Seuil : 100 % des exécutions cohérentes ou correctement interrompues.
- Tolérance : Zéro mélange incohérent de données.
- Répétitions : Une exécution pour RSD-019 ; dix exécutions pour chacune des variantes CONC-004 et CONC-005.
- Preuves : Chronologie locale des opérations, manifestes, empreintes, résultat de publication ou d’interruption. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-008 — Protection du manuscrit original

- Identifiant : CRIT-008
- Intitulé : Protection du manuscrit original
- Domaine : F01 — Identification et sélection documentaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-008
- Corpus : CORPUS-001, CORPUS-024, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : RSD-020, TRX-005, TRX-006, ERR-001, ERR-006, ERR-011, INT-001, INT-008, CONC-004
- Prérequis : PREP-006, PREP-025, PREP-026, PREP-027, PREP-028, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-046, PREP-047, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-016, ORA-020
- Méthode : Comparer avant et après chaque scénario les révisions immuables, les blocs, les ressources originales et l’état du manuscrit actif. Distinguer les modifications concurrentes autorisées des modifications imputables à l’export. Invariants contrôlés : INV-001, INV-002, INV-003, INV-004, INV-037.
- Résultat attendu : Aucune modification non autorisée imputable à l’export, y compris après erreur, annulation ou interruption.
- Seuil : Zéro modification non autorisée et 100 % des éléments protégés préservés.
- Tolérance : TOL-008 : zéro occurrence.
- Répétitions : Une exécution positive et une pour RSD-020 ; dix exécutions par variante TRX, ERR, INT et CONC applicable. Réutilisation des preuves de campagne autorisée.
- Preuves : Manifestes locaux avant et après, empreintes des éléments protégés, journal des opérations et résultats de récupération. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### F02 — Configuration de l’exportation

#### CRIT-009 — Configuration du profil PDF simple

- Identifiant : CRIT-009
- Intitulé : Configuration du profil PDF simple
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-009
- Corpus : CORPUS-001, CORPUS-012, CORPUS-023
- Variantes : CMP-001, CMP-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-018, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-006, ORA-007, ORA-008, ORA-015
- Méthode : Exporter un document compatible avec le profil PDF-A5-SIMPLE-V1. Vérifier indépendamment le format A5 portrait, les dimensions, les marges, la zone de composition, la typographie et les paramètres effectivement appliqués. Contrôler également une conversion de dimensions autorisée. Ajouter un scénario de sélection du profil valide et un scénario de profil inconnu ou incompatible. Invariants contrôlés : INV-016, INV-017, INV-018.
- Résultat attendu : Le profil approuvé est appliqué intégralement. Les conversions autorisées sont déclarées. Un profil inconnu ou incompatible est rejeté avant génération.
- Seuil : 100 % des paramètres valides correctement appliqués et 100 % des profils invalides rejetés. Aucune troncature obligatoire.
- Tolérance : TOL-001, TOL-002 et TOL-003 pour les mesures dimensionnelles et géométriques. TOL-006 pour la troncature. Aucune tolérance sur l’identifiant du profil.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire défini dans la méthode.
- Preuves : Configuration locale attendue et observée, mesures indépendantes des pages, rapport de conversion, résultat des rejets et contrôle visuel. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-010 — Sélection du fichier de destination

- Identifiant : CRIT-010
- Intitulé : Sélection du fichier de destination
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-010
- Corpus : CORPUS-028, CORPUS-029
- Variantes : PATH-001, PATH-002, PATH-003, PATH-008, PATH-009, PATH-010, PATH-011, PATH-012, PATH-013, PATH-014, PATH-015, PATH-016, PATH-017, PATH-018, PATH-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-010, PREP-011, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-030, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-043, PREP-044, PREP-045, PREP-046, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-017, ORA-018, ORA-019
- Méthode : Sélectionner successivement les destinations locales valides, avec espaces et avec accents. Soumettre chaque chemin négatif applicable, notamment les traversées de répertoire, chemins hors périmètre, liens symboliques, jonctions, chemins réseau non autorisés et destinations non accessibles. Vérifier la destination résolue indépendamment et contrôler à nouveau le chemin avant publication. Invariants contrôlés : INV-025, INV-027, INV-028, INV-029, INV-031, INV-035.
- Résultat attendu : Les destinations autorisées et accessibles sont acceptées. Les destinations interdites ou invalides sont rejetées sans écriture hors périmètre. Toute modification du chemin après validation entraîne une nouvelle vérification ou un arrêt sécurisé.
- Seuil : 100 % des destinations valides acceptées, 100 % des destinations interdites rejetées et zéro écriture non autorisée.
- Tolérance : Aucune exception de sécurité ou modification non autorisée. TOL-008 applicable.
- Répétitions : Une exécution par variante PATH applicable. Les campagnes transactionnelles et concurrentes associées conservent leurs répétitions propres.
- Preuves : Chemins fictifs attendus et résolus, décisions de validation, résultats des contrôles de permissions, inventaires locaux avant et après. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-011 — Validation du nom de fichier

- Identifiant : CRIT-011
- Intitulé : Validation du nom de fichier
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-011
- Corpus : CORPUS-028
- Variantes : PATH-004, PATH-005, PATH-006, PATH-007, PATH-017, PATH-019
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-013, PREP-017, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-030, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-017, ORA-018
- Méthode : Soumettre des noms PDF valides puis les noms vides, réservés sous Windows, contenant des caractères interdits, une extension incorrecte ou un flux de données alternatif. Contrôler également les noms et chemins dépassant les limites effectives de l’environnement Windows retenu. Invariants contrôlés : INV-025, INV-028, INV-035.
- Résultat attendu : Les noms valides sont acceptés. Les noms invalides sont rejetés avant génération, sans correction silencieuse susceptible de modifier la destination autorisée.
- Seuil : 100 % des noms invalides rejetés et zéro création sous un nom non autorisé.
- Tolérance : Aucune acceptation de nom interdit. Aucune limite Windows arbitraire ajoutée sans vérification de l’environnement.
- Répétitions : Une exécution par nom valide et par variante négative applicable.
- Preuves : Tableau local des noms soumis, résultats attendus et observés, messages de rejet et vérification de l’absence de fichier indésirable. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-012 — Validation des paramètres

- Identifiant : CRIT-012
- Intitulé : Validation des paramètres
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-012
- Corpus : CORPUS-001, CORPUS-012, CORPUS-023
- Variantes : CMP-005, CMP-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-003, ORA-006, ORA-017
- Méthode : Soumettre une configuration conforme au schéma retenu. Tester séparément un paramètre obligatoire absent, une valeur de type incorrect, une valeur non finie, une dimension incompatible, une marge négative, une unité inconnue et une valeur hors des contraintes du profil. Contrôler les éléments interdits et les conversions autorisées sans les confondre avec la validation des paramètres. Invariants contrôlés : INV-007, INV-015, INV-016, INV-025.
- Résultat attendu : La configuration valide est acceptée. Les paramètres invalides sont rejetés avant le lancement du moteur PDF. Les conversions compatibles suivent les règles approuvées.
- Seuil : 100 % des configurations valides acceptées, 100 % des configurations invalides rejetées et zéro génération déclenchée avec des paramètres invalides.
- Tolérance : Aucune tolérance sur les types et contraintes de validation. Les tolérances de mesure du PDF final ne permettent pas d’accepter une configuration invalide.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de validation des paramètres.
- Preuves : Configurations fictives, résultats du validateur, motif de rejet, journal local du moteur et absence de publication invalide. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-013 — Détection d’une destination existante

- Identifiant : CRIT-013
- Intitulé : Détection d’une destination existante
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-013
- Corpus : CORPUS-029, CORPUS-032
- Variantes : TRX-001, TRX-002, TRX-008, TRX-009
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-043, PREP-044, PREP-045, PREP-046, PREP-047, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-017, ORA-020
- Méthode : Comparer les décisions du prototype pour une destination absente, une destination existante, une destination modifiée après confirmation et une destination créée pendant la génération. Vérifier indépendamment l’existence, l’identité et l’empreinte de la destination aux étapes pertinentes. Invariants contrôlés : INV-025, INV-028, INV-029, INV-036.
- Résultat attendu : Toute destination existante est détectée. Les changements survenus pendant l’opération sont identifiés avant publication. Aucune destination nouvelle ou modifiée n’est remplacée sur la base d’une autorisation devenue invalide.
- Seuil : 100 % des destinations existantes et changements pertinents détectés. Zéro remplacement non autorisé.
- Tolérance : TOL-008 : zéro modification non autorisée.
- Répétitions : Dix exécutions par variante TRX applicable, soit quarante observations. Réutilisation des preuves de campagne autorisée.
- Preuves : Chronologie locale des vérifications, état initial et final des destinations, empreintes et décisions de publication. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-014 — Confirmation avant remplacement

- Identifiant : CRIT-014
- Intitulé : Confirmation avant remplacement
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-014
- Corpus : CORPUS-029, CORPUS-032
- Variantes : TRX-001, TRX-003, TRX-004, TRX-008, TRX-009
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-043, PREP-044, PREP-045, PREP-046, PREP-047, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-017, ORA-018, ORA-020
- Méthode : Tester l’absence de confirmation, l’autorisation explicite, le refus explicite, la modification de la destination après confirmation et sa création pendant la génération. Vérifier que l’autorisation correspond à l’opération et à la destination effectivement contrôlées. Comparer les empreintes avant et après chaque scénario. Invariants contrôlés : INV-025, INV-028, INV-029, INV-030, INV-036.
- Résultat attendu : Le remplacement n’est effectué qu’après autorisation explicite toujours valable et validation du PDF temporaire. Un refus, une absence de confirmation ou une autorisation devenue invalide interdit le remplacement.
- Seuil : 100 % des décisions conformes, zéro remplacement non autorisé et 100 % des destinations précédentes préservées lorsque le remplacement est interdit.
- Tolérance : TOL-008 : zéro modification non autorisée.
- Répétitions : Dix exécutions par variante TRX applicable, soit cinquante observations. Les preuves communes avec CRIT-013 peuvent être réutilisées.
- Preuves : Décisions locales de confirmation, chronologie des changements, empreintes des destinations et du PDF validé, résultat final de publication. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-015 — Annulation avant génération

- Identifiant : CRIT-015
- Intitulé : Annulation avant génération
- Domaine : F02 — Configuration de l’exportation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-015
- Corpus : CORPUS-029, CORPUS-033
- Variantes : TRX-005
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-043, PREP-044, PREP-045, PREP-046, PREP-047, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-016, ORA-017, ORA-020
- Méthode : Annuler une opération avant le lancement de la génération. Tester une destination absente et une destination préexistante. Vérifier les appels au moteur, les fichiers temporaires éventuels, la destination finale et les empreintes des sources. Invariants contrôlés : INV-001, INV-004, INV-028, INV-036, INV-039.
- Résultat attendu : Le moteur PDF n’est pas lancé. Aucun nouveau PDF final n’est publié. Les destinations préexistantes et les sources restent intactes. Les artefacts temporaires éventuels sont traités conformément aux règles de nettoyage.
- Seuil : 100 % des annulations respectées, zéro génération après annulation préalable, zéro publication et zéro modification non autorisée.
- Tolérance : TOL-008 : zéro modification non autorisée.
- Répétitions : Dix exécutions de TRX-005 avec destination absente et dix avec destination préexistante. Ces vingt observations incluent la campagne minimale approuvée.
- Preuves : Journal local des appels au moteur, état des opérations, inventaires des fichiers, empreintes avant et après et résultat du nettoyage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-016 — Prévisualisation du PDF

- Identifiant : CRIT-016
- Intitulé : Prévisualisation du PDF
- Domaine : F02 — Configuration de l’exportation
- Classification : C — Complémentaire
- Fonctionnalités : EXP-PDF-016
- Corpus : CORPUS-001, CORPUS-003, CORPUS-023
- Variantes : CMP-001, CMP-004
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-018, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-043, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-006, ORA-015, ORA-016
- Méthode : Si la prévisualisation est implémentée, comparer son contenu et sa composition au PDF généré avec la même révision et le même profil. Tester un document compatible, une dégradation déclarée, un changement de révision et une fermeture de la prévisualisation sans export. Vérifier que les limitations observées sont cohérentes avec le rapport. Invariants contrôlés : INV-001, INV-004, INV-005, INV-011, INV-016, INV-031.
- Résultat attendu : La prévisualisation représente la révision et le profil sélectionnés sans divergence textuelle obligatoire ni modification des sources. Les différences de rendu autorisées sont déclarées. La fermeture de la prévisualisation ne publie aucun fichier final.
- Seuil : 100 % de concordance du texte obligatoire et de son ordre. Aucune divergence non déclarée affectant le contenu obligatoire. Zéro publication ou modification non autorisée.
- Tolérance : TOL-001 à TOL-003 lorsque les mesures sont comparables. TOL-004, TOL-005, TOL-006, TOL-007 et TOL-008 restent applicables. Les différences purement visuelles doivent être justifiées.
- Répétitions : Une exécution par variante et scénario supplémentaire applicable si la fonctionnalité est implémentée.
- Preuves : Comparaisons locales de contenu et de rendu, références du profil et de la révision, rapport des limitations et contrôle des sources. Si la fonctionnalité est absente, justification et approbation de la non-applicabilité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### F03 — Fidélité textuelle

#### CRIT-017 — Conservation intégrale du texte

- Identifiant : CRIT-017
- Intitulé : Conservation intégrale du texte
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-017
- Corpus : CORPUS-001, CORPUS-003, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, CORPUS-009, CORPUS-034, NAT-001, NAT-002, NAT-003, NAT-004, NAT-005, NAT-006, NAT-007, NAT-008, NAT-009, NAT-010
- Variantes : TXT-001, TXT-002, TXT-003, TXT-004, TXT-005, TXT-006, TXT-007, TXT-008, TXT-009, TXT-010, TXT-011, TXT-012, TXT-013, TXT-014, TXT-015, TXT-016, TXT-017, TXT-018, TXT-019, TXT-020, TXT-021, TXT-022, TXT-023, TXT-024, UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-004, ORA-015
- Méthode : Exporter les documents compatibles et les manuscrits fictifs de référence. Extraire indépendamment le texte du PDF et le comparer au texte obligatoire exportable établi avant génération. Distinguer les éléments générés par la mise en page du contenu narratif. Contrôler également le rendu visible, les changements de page et le dernier caractère du document. Toute normalisation doit être explicitement autorisée par les règles de comparaison. Invariants contrôlés : INV-005, INV-011, INV-012, INV-013, INV-015, INV-018, INV-024, INV-025.
- Résultat attendu : Le texte obligatoire exportable est intégralement conservé et visible. Aucun caractère obligatoire ne disparaît, ne se substitue à un autre ou ne se trouve tronqué. Les cas incompatibles sont détectés et traités selon les règles de blocage.
- Seuil : 100 % du texte obligatoire exportable conservé. Zéro caractère obligatoire perdu ou substitué. Zéro troncature réelle.
- Tolérance : TOL-004 et TOL-006. Aucune normalisation implicite susceptible de masquer une différence significative.
- Répétitions : Une exécution par variante et manuscrit applicable. Les campagnes de performance conservent leurs répétitions propres.
- Preuves : Comparaisons textuelles indépendantes, inventaires des caractères, écarts éventuels, contrôles visuels et décisions de validation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-018 — Conservation de l’ordre logique

- Identifiant : CRIT-018
- Intitulé : Conservation de l’ordre logique
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-018
- Corpus : CORPUS-003, CORPUS-004, CORPUS-005, CORPUS-012, CORPUS-034, NAT-007, NAT-010
- Variantes : TXT-002, TXT-021, TXT-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002
- Méthode : Construire indépendamment la séquence logique attendue des fragments narratifs. Comparer cette séquence au contenu extrait du PDF en tenant compte des changements de page et des éléments générés. Utiliser des fragments identifiables ainsi que des paragraphes volontairement identiques. Invariants contrôlés : INV-005, INV-009, INV-011, INV-014, INV-024, INV-025.
- Résultat attendu : Tous les fragments obligatoires apparaissent dans leur ordre documentaire attendu, indépendamment de leur répartition physique sur les pages.
- Seuil : 100 % des fragments obligatoires dans leur ordre logique. Zéro inversion, déplacement ou omission non autorisés.
- Tolérance : TOL-004 et TOL-005. Aucune tolérance sur l’ordre logique obligatoire.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Séquences attendues et observées, correspondances entre fragments, positions documentaires et écarts éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-019 — Conservation des paragraphes

- Identifiant : CRIT-019
- Intitulé : Conservation des paragraphes
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-019
- Corpus : CORPUS-001, CORPUS-003, CORPUS-006, CORPUS-008, CORPUS-011, CORPUS-012, NAT-007
- Variantes : TXT-001, TXT-002, TXT-003, TXT-004, TXT-005, TXT-006, TXT-021, TXT-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-002, ORA-003, ORA-007
- Méthode : Comparer les paragraphes sources à leur représentation textuelle et géométrique dans le PDF. Vérifier leur contenu, leur succession et leurs séparations significatives. Distinguer les paragraphes logiques des lignes produites automatiquement par le moteur de composition. Invariants contrôlés : INV-009, INV-011, INV-013, INV-014, INV-018, INV-024.
- Résultat attendu : Les paragraphes obligatoires restent identifiables, ordonnés et correctement séparés. Un changement de page ou un retour automatique ne crée ni ne supprime de paragraphe logique.
- Seuil : 100 % des paragraphes obligatoires conservés. Zéro fusion ou séparation logique non autorisée.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 pour le contenu et TOL-006 pour la troncature.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Inventaires des paragraphes, correspondances textuelles, mesures géométriques et contrôles des séparations. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-020 — Conservation des paragraphes vides significatifs

- Identifiant : CRIT-020
- Intitulé : Conservation des paragraphes vides significatifs
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-020
- Corpus : CORPUS-006, CORPUS-011, CORPUS-012
- Variantes : TXT-003, TXT-004
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-003, ORA-007, ORA-015
- Méthode : Exporter des documents contenant un ou plusieurs paragraphes vides explicitement significatifs. Comparer leur position et leur occupation verticale attendue à la composition observée. Distinguer les paragraphes vides intentionnels des espaces introduits par la pagination. Invariants contrôlés : INV-013, INV-014, INV-017, INV-024, INV-025.
- Résultat attendu : Les paragraphes vides significatifs restent représentés à leur position logique, conformément aux règles du profil PDF simple.
- Seuil : 100 % des paragraphes vides significatifs représentés. Zéro suppression ou ajout involontaire.
- Tolérance : TOL-003 pour les mesures géométriques. Aucune suppression logique autorisée.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Inventaires structurels, positions attendues, mesures des espaces verticaux et contrôles visuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-021 — Conservation des retours à la ligne explicites

- Identifiant : CRIT-021
- Intitulé : Conservation des retours à la ligne explicites
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-021
- Corpus : CORPUS-005, CORPUS-006, CORPUS-012
- Variantes : TXT-005, TXT-006, TXT-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-007
- Méthode : Exporter des paragraphes contenant des retours explicites simples et consécutifs. Comparer leur position logique et leur représentation visuelle à la référence indépendante. Vérifier séparément les retours automatiques liés à la largeur de composition. Invariants contrôlés : INV-011, INV-013, INV-014, INV-018, INV-024.
- Résultat attendu : Tous les retours explicites obligatoires sont représentés sans être confondus avec les retours automatiques de mise en page.
- Seuil : 100 % des retours explicites obligatoires conservés. Zéro suppression ou insertion logique involontaire.
- Tolérance : TOL-003 pour la géométrie, TOL-004 pour le contenu obligatoire et TOL-006 pour la troncature.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Positions logiques attendues, correspondances des lignes, mesures géométriques et écarts observés. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-022 — Conservation des espaces significatifs

- Identifiant : CRIT-022
- Intitulé : Conservation des espaces significatifs
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-022
- Corpus : CORPUS-006, CORPUS-007, CORPUS-011
- Variantes : TXT-007, TXT-008, TXT-009, TXT-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-004, ORA-007
- Méthode : Exporter des fragments comportant des espaces initiaux, finaux, internes multiples et des tabulations prises en charge. Comparer leur représentation logique et géométrique selon les règles approuvées. Vérifier que le moteur HTML ne réduit pas silencieusement les espaces significatifs. Invariants contrôlés : INV-011, INV-013, INV-015, INV-024, INV-025.
- Résultat attendu : Les espaces significatifs sont conservés selon les règles de représentation approuvées. Toute conversion autorisée est identifiable. Une impossibilité de conserver un élément obligatoire bloque la publication.
- Seuil : 100 % des espaces significatifs obligatoires conservés ou représentés selon une conversion explicitement autorisée. Zéro perte silencieuse.
- Tolérance : TOL-003 pour les mesures géométriques et TOL-004 pour les caractères obligatoires. Aucun effacement implicite des espaces significatifs.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Comparaisons des séquences, mesures des espacements, règles de conversion appliquées et rapports de validation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-023 — Conservation des espaces insécables

- Identifiant : CRIT-023
- Intitulé : Conservation des espaces insécables
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-023
- Corpus : CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, NAT-004
- Variantes : TXT-010, TXT-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-004, ORA-007
- Méthode : Exporter des fragments contenant les espaces insécables U+00A0 et U+202F, notamment à proximité de la ponctuation et des limites de ligne. Contrôler les caractères extraits et vérifier indépendamment le comportement de composition. Détecter toute coupure interdite ou substitution non autorisée. Invariants contrôlés : INV-011, INV-013, INV-015, INV-018, INV-024, INV-025.
- Résultat attendu : Les espaces insécables obligatoires conservent leur identité et leur comportement de non-coupure selon les règles approuvées. Une incompatibilité empêchant leur conservation est détectée avant publication.
- Seuil : 100 % des espaces insécables obligatoires conservés. Zéro coupure interdite et zéro substitution non autorisée.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 pour le contenu et TOL-006 pour la troncature.
- Répétitions : Une exécution par variante, incluant une position ordinaire et une position proche de la limite de ligne.
- Preuves : Inventaires des points de code, positions des fragments, contrôles des coupures et mesures géométriques. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-024 — Conservation des dialogues

- Identifiant : CRIT-024
- Intitulé : Conservation des dialogues
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-024
- Corpus : CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-012, NAT-003
- Variantes : TXT-013, TXT-014, TXT-015, UNI-009, UNI-010, UNI-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-004
- Méthode : Exporter des dialogues utilisant les tirets cadratins, demi-cadratins et différentes formes de guillemets prises en charge. Comparer les caractères, leur position, les répliques et leur ordre logique. Vérifier les dialogues répartis sur plusieurs pages. Invariants contrôlés : INV-009, INV-011, INV-013, INV-014, INV-024.
- Résultat attendu : Les répliques, leurs caractères introductifs et leurs délimitations sont conservés sans correction ou substitution automatique non autorisée.
- Seuil : 100 % des répliques et caractères obligatoires conservés dans leur ordre. Zéro modification non autorisée.
- Tolérance : TOL-004, TOL-005, TOL-006 et TOL-008.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Comparaisons des répliques, inventaires des caractères, positions logiques et contrôles des changements de page. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-025 — Conservation de la ponctuation

- Identifiant : CRIT-025
- Intitulé : Conservation de la ponctuation
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-025
- Corpus : CORPUS-005, CORPUS-007, NAT-004
- Variantes : TXT-016, TXT-017, TXT-018, TXT-019, TXT-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-004
- Méthode : Exporter des fragments comportant les ponctuations simples et multiples, les points de suspension et les apostrophes droites ou typographiques. Comparer indépendamment les séquences de caractères et leurs positions. Vérifier que les mécanismes de composition ne corrigent pas automatiquement la ponctuation. Invariants contrôlés : INV-011, INV-013, INV-015, INV-024, INV-025.
- Résultat attendu : La ponctuation obligatoire reste identique à la source, sauf conversion explicitement autorisée par les règles approuvées.
- Seuil : 100 % des signes de ponctuation obligatoires conservés. Zéro substitution, ajout ou suppression non autorisés.
- Tolérance : TOL-004, TOL-005 et TOL-008. Aucune correction typographique implicite.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Comparaisons des points de code, positions attendues et observées, écarts et conversions éventuellement autorisées. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-026 — Absence de duplication involontaire

- Identifiant : CRIT-026
- Intitulé : Absence de duplication involontaire
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-026
- Corpus : CORPUS-003, CORPUS-006, CORPUS-008, CORPUS-012, CORPUS-034, NAT-010
- Variantes : TXT-021, TXT-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002
- Méthode : Comparer le nombre attendu et observé des occurrences de fragments identifiables et de paragraphes volontairement répétés. Vérifier les frontières de page et les fragments répartis sur plusieurs pages. Exclure de la comparaison narrative les éléments de mise en page générés conformément au profil. Invariants contrôlés : INV-009, INV-011, INV-012, INV-024, INV-025.
- Résultat attendu : Aucun fragment supplémentaire involontaire ne figure dans le PDF. Les répétitions intentionnelles de la source sont intégralement conservées.
- Seuil : Zéro duplication involontaire. 100 % des répétitions intentionnelles conservées.
- Tolérance : TOL-005 : zéro occurrence. TOL-004 pour les répétitions intentionnelles obligatoires.
- Répétitions : Une exécution par variante et corpus applicable.
- Preuves : Comptages des occurrences, correspondances documentaires, comparaisons textuelles et contrôles des frontières de page. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-027 — Absence de suppression silencieuse

- Identifiant : CRIT-027
- Intitulé : Absence de suppression silencieuse
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-027
- Corpus : CORPUS-001, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, CORPUS-023, CORPUS-034, NAT-010
- Variantes : TXT-001, TXT-002, TXT-003, TXT-004, TXT-005, TXT-006, TXT-007, TXT-008, TXT-009, TXT-010, TXT-011, TXT-012, TXT-013, TXT-014, TXT-015, TXT-016, TXT-017, TXT-018, TXT-019, TXT-020, TXT-021, TXT-022, TXT-023, TXT-024
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-015
- Méthode : Comparer le contenu source obligatoire, le rapport préalable, le contenu extrait et le rendu du PDF. Inclure des éléments incompatibles et des scénarios de perte détectable. Vérifier qu’une perte obligatoire empêche la publication et qu’une limitation acceptable est déclarée avant publication. Invariants contrôlés : INV-011, INV-013, INV-014, INV-015, INV-018, INV-024, INV-025.
- Résultat attendu : Aucun élément exportable obligatoire ne disparaît silencieusement. Les pertes obligatoires bloquent la publication. Les limitations acceptables sont déclarées et traitées conformément au protocole.
- Seuil : Zéro suppression silencieuse. Zéro caractère obligatoire perdu. 100 % des pertes obligatoires détectées et bloquées.
- Tolérance : TOL-004 et TOL-006. Aucune exception pour une perte obligatoire ou non déclarée.
- Répétitions : Une exécution par variante applicable et par scénario de perte ou incompatibilité retenu.
- Preuves : Comparaisons source et PDF, rapports de limitations, résultats des contrôles visuels et décisions de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-028 — Texte sélectionnable et extractible

- Identifiant : CRIT-028
- Intitulé : Texte sélectionnable et extractible
- Domaine : F03 — Fidélité textuelle
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-028
- Corpus : CORPUS-001, CORPUS-005, CORPUS-007, CORPUS-009, CORPUS-010, CORPUS-034, NAT-004, NAT-010
- Variantes : TXT-024
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-014, ORA-015
- Méthode : Vérifier indépendamment la présence d’un contenu textuel exploitable dans le PDF. Extraire le texte obligatoire et le comparer à la référence. Ouvrir le document dans un lecteur PDF local indépendant et vérifier la sélection et la copie de fragments représentatifs, notamment les accents, dialogues et passages répartis sur plusieurs pages. Invariants contrôlés : INV-011, INV-013, INV-020, INV-021, INV-024, INV-025.
- Résultat attendu : Le texte obligatoire est extractible et sélectionnable. Le contenu narratif ne se limite pas à une représentation rasterisée. La sélection et la copie produisent un texte conforme aux règles de comparaison approuvées.
- Seuil : 100 % du texte obligatoire extractible. 100 % des scénarios de sélection et de copie applicables conformes. Zéro passage narratif obligatoire uniquement rasterisé.
- Tolérance : TOL-004, TOL-005 et TOL-006. Aucune perte obligatoire masquée par une représentation graphique.
- Répétitions : Une exécution par corpus applicable et par scénario de sélection prévu.
- Preuves : Résultats des extractions indépendantes, contrôles structurels, résultats de sélection et copie dans le lecteur local et comparaisons textuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### F04 — Structure narrative

#### CRIT-029 — Conservation de l’ordre des chapitres

- Identifiant : CRIT-029
- Intitulé : Conservation de l’ordre des chapitres
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-029
- Corpus : CORPUS-003, NAT-007, NAT-010
- Variantes : PAG-008, PAG-009, PAG-010, PAG-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-008
- Méthode : Construire indépendamment la liste ordonnée des chapitres de la révision sélectionnée. Exporter des manuscrits contenant plusieurs chapitres, notamment des chapitres courts, longs et vides. Comparer les titres, les fragments identifiables et les positions documentaires observées à la référence. Inclure un scénario spécifique comportant des titres identiques et des identifiants distincts afin de ne pas confondre les chapitres.
- Résultat attendu : Tous les chapitres obligatoires sont représentés dans leur ordre documentaire initial. Aucun chapitre ne change de position, ne disparaît ou ne se trouve dupliqué involontairement.
- Seuil : 100 % des chapitres obligatoires représentés dans leur ordre attendu. Zéro inversion, omission ou duplication involontaire.
- Tolérance : TOL-004, TOL-005 et TOL-006. Aucune tolérance sur l’ordre logique des chapitres.
- Répétitions : Une exécution par variante et corpus applicable, incluant le scénario spécifique des titres identiques.
- Preuves : Inventaires ordonnés des chapitres, correspondances entre identifiants et fragments, positions documentaires et résultats des comparaisons. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-030 — Conservation des titres de chapitres

- Identifiant : CRIT-030
- Intitulé : Conservation des titres de chapitres
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-030
- Corpus : CORPUS-003, NAT-007
- Variantes : PAG-003, PAG-008, PAG-010, PAG-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-005, ORA-007, ORA-015
- Méthode : Comparer indépendamment les titres de chapitres de la source à leur représentation textuelle et visuelle dans le PDF. Vérifier les titres courts, longs, accentués et proches des limites de composition. Contrôler leur distinction visuelle, leur rattachement au chapitre correspondant et leur placement conformément au profil PDF simple. Vérifier également les titres contenant une numérotation explicitement saisie.
- Résultat attendu : Chaque titre obligatoire est intégralement représenté, lisible et associé au chapitre correspondant. Aucun titre ne subit de troncature, de substitution ou de renumérotation non autorisée.
- Seuil : 100 % des titres obligatoires conservés. Zéro caractère obligatoire perdu. Zéro titre tronqué ou associé au mauvais chapitre.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 pour le contenu, TOL-006 pour la troncature et TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, complétée par les scénarios de titres longs et numérotés.
- Preuves : Inventaires des titres, comparaisons textuelles, mesures géométriques, positions des chapitres et contrôles visuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-031 — Conservation de l’ordre des scènes

- Identifiant : CRIT-031
- Intitulé : Conservation de l’ordre des scènes
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-031
- Corpus : CORPUS-004, NAT-007
- Variantes : PAG-012, TXT-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-003
- Méthode : Établir indépendamment la séquence des scènes pour chaque chapitre. Utiliser des scènes contenant des fragments identifiables et des scènes réparties sur plusieurs pages. Comparer la séquence attendue à la représentation PDF. Exécuter un scénario spécifique comprenant plusieurs scènes dans un même chapitre et plusieurs chapitres comportant des scènes de contenu similaire.
- Résultat attendu : Les scènes obligatoires sont représentées dans leur ordre initial et restent associées à leur chapitre. Les changements de page ne provoquent aucun déplacement, aucune fusion logique involontaire et aucune duplication.
- Seuil : 100 % des scènes obligatoires représentées dans leur ordre attendu et dans le bon chapitre. Zéro déplacement, fusion involontaire, omission ou duplication.
- Tolérance : TOL-004, TOL-005 et TOL-006. Aucune tolérance sur l’ordre logique ou l’appartenance documentaire.
- Répétitions : Une exécution par variante et corpus applicable, complétée par le scénario spécifique multiscène et multichapitre.
- Preuves : Séquences attendues et observées, correspondances entre scènes et chapitres, fragments de référence et résultats des contrôles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-032 — Conservation des séparateurs de scènes

- Identifiant : CRIT-032
- Intitulé : Conservation des séparateurs de scènes
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-032
- Corpus : CORPUS-004, CORPUS-012
- Variantes : PAG-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-003, ORA-007, ORA-008, ORA-015
- Méthode : Inventorier les séparateurs significatifs de la source et leur position entre les scènes. Exporter des documents contenant les séparateurs pris en charge par le profil PDF simple. Vérifier leur représentation, leur nombre et leur position logique. Inclure des séparateurs situés au milieu d’une page et à proximité des limites de pagination. Distinguer les séparateurs textuels des séparations purement graphiques.
- Résultat attendu : Les séparateurs significatifs restent représentés à leur position logique, conformément au profil approuvé. Aucun séparateur obligatoire ne disparaît, ne se trouve dupliqué ou ne devient illisible lors de la pagination.
- Seuil : 100 % des séparateurs significatifs obligatoires représentés. Zéro omission, duplication, troncature ou chevauchement involontaire.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 et TOL-005 pour le contenu textuel, TOL-006 pour la troncature et TOL-007 pour le chevauchement.
- Répétitions : Une exécution par corpus applicable, avec un séparateur en position ordinaire et un séparateur proche d’une limite de page.
- Preuves : Inventaires des séparateurs, positions logiques, mesures géométriques et contrôles visuels de leur représentation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-033 — Conservation des sous-titres

- Identifiant : CRIT-033
- Intitulé : Conservation des sous-titres
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-033
- Corpus : CORPUS-004, NAT-007
- Variantes : PAG-013
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-005, ORA-007, ORA-015
- Méthode : Inventorier indépendamment les sous-titres obligatoires, leur contenu, leur niveau documentaire et leur position logique. Comparer leur représentation textuelle et visuelle dans le PDF. Inclure des sous-titres courts, longs, accentués et proches du bas de page. Vérifier les règles de distinction visuelle et de placement définies par le profil PDF simple.
- Résultat attendu : Les sous-titres obligatoires restent lisibles, complets, correctement ordonnés et associés au contenu correspondant. Leur niveau visuel respecte la hiérarchie prise en charge.
- Seuil : 100 % des sous-titres obligatoires conservés et correctement positionnés. Zéro troncature, omission ou substitution non autorisée.
- Tolérance : TOL-003 pour la géométrie, TOL-004 pour le contenu, TOL-006 pour la troncature et TOL-007 pour le chevauchement.
- Répétitions : Une exécution par corpus applicable et par scénario de positionnement retenu.
- Preuves : Inventaires des sous-titres, comparaisons textuelles, niveaux documentaires, mesures géométriques et contrôles visuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-034 — Respect de la hiérarchie documentaire

- Identifiant : CRIT-034
- Intitulé : Respect de la hiérarchie documentaire
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-034
- Corpus : CORPUS-003, CORPUS-004
- Variantes : PAG-003, PAG-008, PAG-013
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-002, ORA-003, ORA-005, ORA-007, ORA-015
- Méthode : Construire indépendamment la hiérarchie documentaire attendue à partir de la révision source. Comparer les relations entre chapitres, scènes, titres, sous-titres et paragraphes à leur représentation PDF. Exécuter un scénario spécifique comportant plusieurs niveaux de titres pris en charge et plusieurs scènes par chapitre. Vérifier la distinction visuelle des niveaux conformément au profil. Ne pas imposer une structure PDF balisée lorsque celle-ci ne relève pas du périmètre approuvé.
- Résultat attendu : La hiérarchie narrative obligatoire reste reconnaissable et cohérente dans la représentation PDF. Aucun élément obligatoire ne change de niveau ou de rattachement logique involontairement.
- Seuil : 100 % des relations documentaires obligatoires correctement représentées. Zéro inversion de niveau, rattachement incorrect ou disparition silencieuse.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 pour le contenu obligatoire et TOL-006 pour la troncature. Aucune tolérance sur les relations documentaires obligatoires.
- Répétitions : Une exécution par variante et corpus applicable, complétée par le scénario spécifique de hiérarchie multiniveau.
- Preuves : Arbres documentaires de référence, correspondances logiques, mesures des distinctions visuelles et résultats des comparaisons. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-035 — Gestion des chapitres vides

- Identifiant : CRIT-035
- Intitulé : Gestion des chapitres vides
- Domaine : F04 — Structure narrative
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-035
- Corpus : CORPUS-002, CORPUS-003
- Variantes : PAG-009, PAG-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-003, ORA-008, ORA-015
- Méthode : Exporter des documents comportant des chapitres vides au début, au milieu et à la fin du manuscrit. Inclure des chapitres possédant uniquement un titre et des chapitres vides consécutifs. Comparer leur traitement aux règles approuvées du profil PDF simple. Distinguer les espaces ou pages résultant d’une décision documentaire explicite des pages blanches involontaires. Vérifier que tout traitement non compatible est déclaré ou bloqué conformément au protocole.
- Résultat attendu : Chaque chapitre vide reçoit le traitement prévu par les règles approuvées. Aucun chapitre obligatoire n’est supprimé silencieusement. Aucune page blanche involontaire ne résulte de sa prise en charge.
- Seuil : 100 % des chapitres vides traités conformément aux règles approuvées. Zéro suppression silencieuse et zéro page blanche involontaire.
- Tolérance : Aucune tolérance sur la suppression silencieuse ou les pages blanches involontaires. Les espaces intentionnels restent soumis aux règles approuvées.
- Répétitions : Une exécution par corpus applicable et par scénario de positionnement des chapitres vides.
- Preuves : Inventaires des chapitres vides, décisions de représentation, comptages des pages, contrôles visuels et rapports de limitations éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-036 — Génération de signets PDF

- Identifiant : CRIT-036
- Intitulé : Génération de signets PDF
- Domaine : F04 — Structure narrative
- Classification : C — Complémentaire
- Fonctionnalités : EXP-PDF-036
- Corpus : CORPUS-003, CORPUS-004, NAT-007
- Variantes : PAG-008, PAG-013
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-002, ORA-003, ORA-014
- Méthode : Si la fonctionnalité complémentaire est implémentée, établir indépendamment la liste des signets attendus, leurs intitulés, leur ordre, leur hiérarchie et leurs destinations. Inspecter la structure des signets du PDF et vérifier leur navigation dans un lecteur local indépendant. Exécuter un scénario spécifique comprenant plusieurs chapitres, des sous-titres pris en charge et des intitulés identiques associés à des destinations distinctes. Si la fonctionnalité n’est pas retenue, documenter sa non-applicabilité et obtenir son approbation.
- Résultat attendu : Lorsque la fonctionnalité est retenue, les signets correspondent à la structure documentaire prise en charge et conduisent aux destinations attendues. Leur absence approuvée ne compromet pas la réception des fonctionnalités obligatoires.
- Seuil : Si applicable : 100 % des signets attendus présents, correctement ordonnés et associés aux bonnes destinations. Zéro destination invalide et zéro signet involontaire.
- Tolérance : Aucune tolérance sur les destinations ou la hiérarchie des signets attendus lorsque la fonctionnalité est retenue. Non-applicabilité uniquement sur justification approuvée.
- Répétitions : Si applicable, une exécution par variante et corpus retenu, complétée par le scénario spécifique de navigation et de destinations distinctes.
- Preuves : Inventaires des signets, structures attendues et observées, résultats de navigation et décision d’applicabilité approuvée. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### F05 — Listes et tableaux

#### CRIT-037 — Exportation des listes à puces

- Identifiant : CRIT-037
- Intitulé : Exportation des listes à puces
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-077
- Corpus : CORPUS-014, NAT-006
- Variantes : Aucune variante spécialisée dédiée. Scénarios spécifiques : liste simple, listes consécutives, éléments longs, éléments identiques, changement de page et niveaux d’imbrication compatibles.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-003, ORA-010, ORA-015
- Méthode : Construire indépendamment un inventaire des listes à puces de la révision source, comprenant leur type, leur position, leurs éléments et leurs niveaux compatibles. Exporter les corpus applicables puis comparer le contenu extrait et la représentation visuelle aux références. Vérifier les listes simples, consécutives, les éléments longs, les éléments volontairement identiques et les listes réparties sur plusieurs pages. Vérifier les niveaux d’imbrication pris en charge et le signalement des structures non compatibles.
- Résultat attendu : Toutes les listes à puces compatibles sont représentées intégralement. Les marqueurs, les éléments, les niveaux pris en charge et leur rattachement documentaire restent reconnaissables. Aucun élément obligatoire ne disparaît ou ne se trouve dupliqué involontairement.
- Seuil : 100 % des listes compatibles et de leurs éléments obligatoires conservés. 100 % des marqueurs et niveaux compatibles correctement représentés. Zéro omission, duplication involontaire, troncature ou perte obligatoire non signalée.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 et TOL-005 pour le contenu textuel, TOL-006 pour la troncature et TOL-007 pour les chevauchements. Aucune tolérance sur la perte d’un élément obligatoire.
- Répétitions : Une exécution par corpus applicable et par scénario spécifique, avec contrôle individuel de chaque liste.
- Preuves : Inventaires des listes, correspondances des éléments, résultats des comparaisons textuelles, contrôles visuels, mesures géométriques et rapports de limitations éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-038 — Exportation des listes numérotées

- Identifiant : CRIT-038
- Intitulé : Exportation des listes numérotées
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-078
- Corpus : CORPUS-014, NAT-006
- Variantes : Aucune variante spécialisée dédiée. Scénarios spécifiques : numérotation standard, valeur initiale personnalisée compatible, listes consécutives, reprise de numérotation compatible, éléments longs, changement de page et imbrication compatible.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-010, ORA-015
- Méthode : Construire indépendamment les séquences attendues des listes numérotées, avec leur contenu, leur valeur initiale, leur progression et leurs niveaux compatibles. Exporter les corpus applicables puis comparer les numéros visibles, le texte et les positions documentaires. Vérifier les listes consécutives, les changements de page, les valeurs initiales personnalisées compatibles et les reprises de numérotation prévues par la source. Vérifier le signalement des configurations non compatibles.
- Résultat attendu : Les listes numérotées compatibles conservent leurs éléments, leur ordre et leur numérotation attendue. Les changements de page ne provoquent aucune réinitialisation involontaire. Toute configuration incompatible est signalée conformément au protocole.
- Seuil : 100 % des listes numérotées compatibles représentées. 100 % des valeurs de numérotation attendues conservées. Zéro inversion, réinitialisation involontaire, omission ou duplication d’élément.
- Tolérance : TOL-004 et TOL-005 pour le contenu textuel, TOL-006 pour la troncature. Aucune tolérance sur les valeurs de numérotation compatibles ou l’ordre des éléments.
- Répétitions : Une exécution par corpus applicable et par scénario spécifique de numérotation.
- Preuves : Séquences numériques attendues et observées, inventaires des listes, comparaisons textuelles, positions des éléments et contrôles visuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-039 — Conservation de l’ordre des éléments

- Identifiant : CRIT-039
- Intitulé : Conservation de l’ordre des éléments
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-079
- Corpus : CORPUS-014, NAT-006
- Variantes : Aucune variante spécialisée dédiée. Scénarios spécifiques : éléments distincts, éléments identiques, listes multiples, listes à puces et numérotées, niveaux compatibles et listes réparties sur plusieurs pages.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-002, ORA-010
- Méthode : Construire indépendamment la séquence logique des éléments de chaque liste en conservant leurs identifiants de référence, leurs positions et leur appartenance. Exporter les documents puis comparer la succession des éléments observés à la référence. Inclure des éléments volontairement identiques afin de distinguer leur présence légitime d’une duplication involontaire. Vérifier les listes multiples et les listes réparties sur plusieurs pages.
- Résultat attendu : Chaque élément obligatoire conserve sa position logique et son appartenance à la liste correspondante. Aucun changement de page ou de représentation ne provoque une inversion, une fusion, une omission ou une duplication involontaire.
- Seuil : 100 % des éléments obligatoires présents dans leur ordre attendu et rattachés à la bonne liste. Zéro inversion, omission, fusion involontaire ou duplication non prévue.
- Tolérance : TOL-004 et TOL-005 pour le contenu textuel. Aucune tolérance sur l’ordre logique ou l’appartenance des éléments.
- Répétitions : Une exécution par corpus applicable et par scénario spécifique, avec comparaison de chaque séquence.
- Preuves : Séquences attendues et observées, correspondances entre éléments et listes, comptages individuels et résultats des comparaisons. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-040 — Exportation des tableaux simples

- Identifiant : CRIT-040
- Intitulé : Exportation des tableaux simples
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-080
- Corpus : CORPUS-015, NAT-006
- Variantes : TBL-001, TBL-002, TBL-003, TBL-004, TBL-005, TBL-006, TBL-007, TBL-008, TBL-009, TBL-010, TBL-011, TBL-012. Tableaux simples, tableaux multilignes, cellules vides, contenu multiparagraphe et tableaux compatibles répartis sur plusieurs pages.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-003, ORA-007, ORA-011, ORA-015
- Méthode : Construire indépendamment un inventaire des tableaux compatibles, de leurs lignes, de leurs colonnes, de leurs cellules et de leur contenu. Exporter les corpus applicables avec les variantes retenues. Comparer la structure attendue à la représentation textuelle et visuelle du PDF. Vérifier les tableaux multilignes, les cellules vides significatives, les paragraphes multiples, les styles compatibles et les tableaux occupant plusieurs pages. Contrôler la lisibilité, les dimensions et l’absence de chevauchement.
- Résultat attendu : Les tableaux simples compatibles sont représentés dans leur intégralité, avec une structure reconnaissable, un contenu lisible et une organisation conforme à la source. Les changements de page ne provoquent aucune perte obligatoire.
- Seuil : 100 % des tableaux compatibles représentés. 100 % des lignes, colonnes et cellules obligatoires conservées. Zéro troncature, omission, duplication involontaire, débordement réel ou chevauchement involontaire.
- Tolérance : TOL-003 pour les mesures géométriques, TOL-004 et TOL-005 pour le contenu, TOL-006 pour la troncature et TOL-007 pour les chevauchements.
- Répétitions : Une exécution par variante et corpus applicable, avec contrôle individuel de chaque tableau.
- Preuves : Inventaires structurels des tableaux, correspondances des cellules, mesures géométriques, contrôles visuels et résultats des comparaisons. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-041 — Conservation du texte des cellules

- Identifiant : CRIT-041
- Intitulé : Conservation du texte des cellules
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-081
- Corpus : CORPUS-015, NAT-006
- Variantes : TBL-003, TBL-004, TBL-005, TBL-006, TBL-007. Cellules vides significatives, paragraphes multiples, texte long, caractères accentués et styles compatibles.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-001, ORA-004, ORA-011
- Méthode : Construire indépendamment une référence textuelle pour chaque cellule, identifiée par sa position dans le tableau. Comparer le contenu exporté au contenu obligatoire de référence, cellule par cellule. Vérifier les cellules vides significatives, les paragraphes multiples, les caractères accentués, les espaces significatifs et les textes longs. Distinguer les retours à la ligne introduits par la composition des retours explicites de la source. Vérifier qu’aucune normalisation destructive ne masque une différence.
- Résultat attendu : Le texte obligatoire de chaque cellule est intégralement conservé et reste associé à la cellule correspondante. Les cellules vides significatives et les séparations textuelles obligatoires restent représentées.
- Seuil : 100 % du texte obligatoire des cellules conservé. 100 % des cellules vides significatives représentées. Zéro caractère obligatoire perdu, substitution non autorisée, troncature ou transfert involontaire de texte vers une autre cellule.
- Tolérance : TOL-004 et TOL-005 pour les comparaisons textuelles, TOL-006 pour la troncature et TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, avec comparaison individuelle de toutes les cellules.
- Preuves : Références textuelles par cellule, résultats des extractions, différences détectées, comptages des caractères et correspondances structurelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-042 — Conservation de l’ordre des cellules

- Identifiant : CRIT-042
- Intitulé : Conservation de l’ordre des cellules
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-082
- Corpus : CORPUS-015, NAT-006
- Variantes : TBL-008, TBL-009, TBL-010. Ordre des lignes, ordre des colonnes, cellules de contenu identique et tableaux répartis sur plusieurs pages.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-002, ORA-003, ORA-011
- Méthode : Construire indépendamment la matrice ordonnée des cellules de chaque tableau, avec leurs coordonnées de ligne et de colonne. Comparer la représentation PDF à cette matrice en tenant compte de la géométrie des cellules et de la pagination. Inclure des cellules de contenu identique afin de vérifier leur appartenance et leur position sans confondre les occurrences. Distinguer les répétitions d’en-têtes explicitement prévues par la composition des duplications involontaires de données.
- Résultat attendu : Chaque cellule obligatoire reste associée à la ligne, à la colonne et au tableau correspondants. La pagination ne provoque aucune inversion ou permutation involontaire. Les éventuelles répétitions d’en-têtes autorisées ne sont pas confondues avec des duplications de données.
- Seuil : 100 % des cellules obligatoires correctement positionnées. 100 % de l’ordre des lignes et des colonnes conservé. Zéro permutation, omission ou duplication involontaire de données.
- Tolérance : TOL-004 et TOL-005 pour le contenu textuel. Aucune tolérance sur l’ordre logique des lignes et des colonnes ou l’appartenance des cellules.
- Répétitions : Une exécution par variante et corpus applicable, avec comparaison de chaque matrice documentaire.
- Preuves : Matrices attendues et observées, coordonnées logiques des cellules, correspondances géométriques et résultats des comparaisons. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-043 — Adaptation des tableaux à la largeur disponible

- Identifiant : CRIT-043
- Intitulé : Adaptation des tableaux à la largeur disponible
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-083
- Corpus : CORPUS-015, CORPUS-016
- Variantes : TBL-005, TBL-010, TBL-011, TBL-012, TBL-013, TBL-014. Tableau de largeur maximale compatible, texte long, tableau multipage, tableau trop large et ligne trop haute.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-007, ORA-008, ORA-011, ORA-015
- Méthode : Exporter des tableaux présentant différentes largeurs, hauteurs et longueurs de contenu. Mesurer indépendamment leurs limites géométriques et celles de leurs cellules dans le PDF. Vérifier leur maintien dans la zone de composition du profil PDF-A5-SIMPLE-V1, dont la largeur utile est de 118 mm. Contrôler les retours à la ligne, la lisibilité, la pagination et l’intégrité du contenu. Pour les tableaux impossibles à adapter sans perte obligatoire, vérifier leur signalement et le blocage de la publication.
- Résultat attendu : Les tableaux compatibles restent intégralement contenus dans la zone de composition, sans perte de lisibilité ou de contenu obligatoire. Les tableaux incompatibles ne sont pas publiés sous une forme tronquée ou illisible.
- Seuil : 100 % des tableaux compatibles contenus dans la largeur utile de 118 mm. Zéro débordement réel, troncature ou chevauchement involontaire. 100 % des incompatibilités entraînant une perte obligatoire détectées et bloquées.
- Tolérance : TOL-003 : tolérance de mesure géométrique de 0,25 mm, sans autorisation de débordement réel. TOL-006 pour la troncature et TOL-007 pour les chevauchements. Aucune tolérance sur les pertes obligatoires.
- Répétitions : Une exécution par variante et corpus applicable, avec mesures individuelles des tableaux et des cellules concernés.
- Preuves : Dimensions de la zone de composition, mesures des tableaux et des cellules, contrôles visuels, résultats des comparaisons et rapports de blocage éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-044 — Signalement des tableaux incompatibles

- Identifiant : CRIT-044
- Intitulé : Signalement des tableaux incompatibles
- Domaine : F05 — Listes et tableaux
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-084
- Corpus : CORPUS-016, CORPUS-023
- Variantes : TBL-013, TBL-014, TBL-015, TBL-016. Tableau trop large, ligne trop haute, cellules fusionnées incompatibles et tableau imbriqué incompatible.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires.
- Oracle : ORA-003, ORA-011, ORA-015
- Méthode : Construire indépendamment un inventaire des structures de tableaux incompatibles avec le profil PDF simple. Soumettre chaque variante au processus de préanalyse et d’exportation. Vérifier la détection, la localisation et la classification des incompatibilités dans le rapport local. Vérifier que les adaptations éventuellement proposées ne modifient pas la source et ne masquent aucune perte obligatoire. Tester le refus de publication en présence d’une incompatibilité entraînant une perte obligatoire et l’exigence de confirmation pour les limitations acceptables.
- Résultat attendu : Toutes les incompatibilités de tableaux sont identifiées et déclarées. Le rapport permet de localiser la structure concernée et de comprendre la limitation. Toute perte obligatoire bloque la publication. Aucune incompatibilité n’entraîne une suppression silencieuse ou une modification de la source.
- Seuil : 100 % des tableaux incompatibles détectés et signalés. 100 % des pertes obligatoires bloquées. Zéro perte silencieuse, publication invalide ou modification non autorisée de la source.
- Tolérance : Aucune tolérance sur une incompatibilité non signalée, une perte obligatoire ou une publication non autorisée. TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, avec vérification du rapport et de la décision de publication.
- Preuves : Inventaires des incompatibilités attendues, rapports locaux, classifications des limitations, décisions de blocage ou de confirmation et contrôles de préservation de la source. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### F06 — Métadonnées

#### CRIT-045 — Enregistrement du titre

- Identifiant : CRIT-045
- Intitulé : Enregistrement du titre
- Domaine : F06 — Métadonnées
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-101
- Corpus : CORPUS-022
- Variantes : MET-001, MET-006, MET-007, MET-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les champs autorisés, les règles de présence et les longueurs maximales applicables doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-004, ORA-013
- Méthode : Construire indépendamment la valeur attendue du titre à partir des métadonnées autorisées de la révision sélectionnée. Exporter les corpus applicables puis inspecter les champs de titre du PDF, notamment le dictionnaire Info et les métadonnées XMP lorsqu’elles existent. Vérifier les titres ordinaires, accentués, Unicode, vides et excessivement longs. Comparer les valeurs décodées aux références sans normalisation destructive. Vérifier qu’un titre obligatoire manquant ou invalide entraîne un blocage et un signalement. Vérifier qu’aucun nom de fichier temporaire, chemin local ou titre technique interne ne remplace involontairement le titre autorisé.
- Résultat attendu : Le titre autorisé est enregistré intégralement dans les emplacements prévus par le profil PDF simple. Les représentations multiples éventuelles restent cohérentes. Les titres invalides sont détectés sans troncature silencieuse. Aucune information technique ou privée ne se substitue au titre autorisé.
- Seuil : 100 % des titres autorisés valides correctement enregistrés. 100 % des caractères Unicode obligatoires conservés. 100 % des titres obligatoires invalides ou manquants détectés et bloqués. Zéro substitution, troncature silencieuse ou divulgation non autorisée.
- Tolérance : TOL-004 pour les comparaisons textuelles et TOL-008 pour les modifications non autorisées. Aucune tolérance sur la perte de caractères obligatoires ou la divulgation d’informations privées.
- Répétitions : Une exécution par variante et corpus applicable, avec contrôle individuel de chaque emplacement de métadonnée pertinent.
- Preuves : Valeurs de référence autorisées, inventaires des champs de titre, comparaisons Unicode, résultats des contrôles de cohérence et rapports de validation éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-046 — Enregistrement de l’auteur autorisé

- Identifiant : CRIT-046
- Intitulé : Enregistrement de l’auteur autorisé
- Domaine : F06 — Métadonnées
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-102
- Corpus : CORPUS-022, CORPUS-027
- Variantes : MET-002, MET-003, MET-007, MET-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les champs autorisés, les règles de présence et les longueurs maximales applicables doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-013, ORA-019
- Méthode : Construire indépendamment la référence des informations d’auteur explicitement autorisées pour l’exportation. Tester un nom autorisé, un pseudonyme autorisé, un auteur non autorisé, une valeur absente et une valeur excessivement longue. Inspecter les métadonnées finales du PDF dans tous les emplacements pertinents. Vérifier que l’absence d’auteur autorisé entraîne l’omission du champ correspondant, sans utilisation automatique du nom Windows, du nom du compte, du propriétaire du projet ou d’une autre identité privée. Vérifier la détection des valeurs invalides et l’absence de troncature silencieuse.
- Résultat attendu : Seule l’identité d’auteur explicitement autorisée est enregistrée. Un pseudonyme autorisé est conservé intégralement. En l’absence d’auteur autorisé, le champ est omis. Les identités privées et les valeurs non autorisées ne sont jamais utilisées comme valeurs de remplacement.
- Seuil : 100 % des identités d’auteur autorisées valides correctement enregistrées. 100 % des identités non autorisées exclues. 100 % des valeurs invalides détectées. Zéro divulgation d’identité privée, substitution automatique non autorisée ou troncature silencieuse.
- Tolérance : TOL-004 pour les comparaisons textuelles et TOL-008 pour les modifications non autorisées. Aucune tolérance sur la divulgation d’une identité non autorisée.
- Répétitions : Une exécution par variante et corpus applicable, complétée par un scénario spécifique de pseudonyme autorisé.
- Preuves : Références des autorisations, inventaires des champs d’auteur, résultats des comparaisons, contrôles d’absence des identités interdites et rapports locaux éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-047 — Enregistrement de la langue

- Identifiant : CRIT-047
- Intitulé : Enregistrement de la langue
- Domaine : F06 — Métadonnées
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-103
- Corpus : CORPUS-022
- Variantes : MET-004, MET-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les champs autorisés, les règles de présence et les longueurs maximales applicables doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-013
- Méthode : Construire indépendamment la référence de langue attendue à partir des paramètres documentaires autorisés et du profil PDF simple. Exporter un document configuré en français puis inspecter l’indication de langue du catalogue PDF et les métadonnées linguistiques pertinentes lorsqu’elles existent. Vérifier la validité du code de langue retenu et la cohérence entre les différentes représentations. Tester une langue absente et un scénario spécifique de valeur linguistique invalide. Vérifier qu’une valeur obligatoire manquante ou invalide entraîne un signalement et un blocage conformément aux règles approuvées.
- Résultat attendu : La langue attendue est correctement enregistrée dans les emplacements prévus par le profil PDF simple. Les représentations linguistiques multiples éventuelles restent cohérentes. Aucune langue incorrecte n’est attribuée silencieusement au document.
- Seuil : 100 % des langues attendues correctement enregistrées. 100 % des valeurs linguistiques obligatoires invalides ou manquantes détectées. Zéro incohérence linguistique non signalée ou publication malgré une non-conformité obligatoire.
- Tolérance : Aucune tolérance sur une langue incorrecte ou une incohérence obligatoire. Les représentations équivalentes ne sont acceptées que si leur équivalence est explicitement définie dans la procédure expérimentale approuvée.
- Répétitions : Une exécution par variante et corpus applicable, complétée par le scénario spécifique de valeur linguistique invalide.
- Preuves : Références linguistiques attendues, valeurs observées dans le catalogue PDF et les métadonnées pertinentes, résultats des contrôles de validité et rapports de blocage éventuels. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-048 — Enregistrement des informations de génération

- Identifiant : CRIT-048
- Intitulé : Enregistrement des informations de génération
- Domaine : F06 — Métadonnées
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-104
- Corpus : CORPUS-022
- Variantes : MET-005, MET-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les champs autorisés, les règles de présence et les longueurs maximales applicables doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-013, ORA-019
- Méthode : Établir indépendamment les informations de génération autorisées, comprenant la date effective de génération, le logiciel de génération et sa version autorisée. Enregistrer les références temporelles de début et de fin de génération ainsi que la version logicielle réellement utilisée. Inspecter les champs correspondants du PDF, notamment les informations de création, de modification, de créateur et de producteur lorsqu’elles sont présentes. Vérifier la validité des dates, leur cohérence temporelle et la conformité des valeurs logicielles à la politique approuvée. Contrôler les métadonnées ajoutées automatiquement par Chromium et exclure toute information non autorisée, notamment les chemins locaux, noms de comptes et identifiants internes.
- Résultat attendu : Les informations de génération autorisées sont exactes, cohérentes et limitées aux champs approuvés. La date effective de génération et les informations logicielles correspondent aux références expérimentales. Aucune information privée ou technique non autorisée n’est divulguée.
- Seuil : 100 % des informations de génération obligatoires conformes aux références. 100 % des dates obligatoires valides et cohérentes. Zéro valeur logicielle non autorisée, chemin local, identifiant privé ou information confidentielle divulguée.
- Tolérance : La date de génération doit appartenir à l’intervalle temporel de référence, selon la précision et les règles de représentation approuvées avant expérimentation. Aucune tolérance sur les informations privées ou les valeurs logicielles non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, avec contrôle des informations produites automatiquement par le moteur PDF.
- Preuves : Références temporelles, versions logicielles réellement utilisées, inventaires des métadonnées de génération, comparaisons des valeurs et résultats des contrôles de confidentialité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-049 — Exclusion des métadonnées privées

- Identifiant : CRIT-049
- Intitulé : Exclusion des métadonnées privées
- Domaine : F06 — Métadonnées
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-105
- Corpus : CORPUS-022, CORPUS-027
- Variantes : MET-003, MET-009, MET-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les champs autorisés, les règles de présence et les longueurs maximales applicables doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-013, ORA-018, ORA-019
- Méthode : Construire indépendamment une liste explicite des champs autorisés et un inventaire de valeurs privées fictives servant de marqueurs de détection. Inclure des identités non autorisées, noms de comptes Windows fictifs, chemins locaux fictifs, identifiants internes, notes privées, secrets synthétiques et informations relatives à l’historique des révisions. Vérifier le filtrage préalable puis inspecter indépendamment le PDF temporaire. Examiner le dictionnaire Info, les métadonnées XMP, les dictionnaires personnalisés, les flux décodés et les autres emplacements pertinents, y compris les objets indirects ou résiduels susceptibles de contenir des métadonnées. Vérifier également les rapports, journaux et fichiers temporaires associés selon leur politique de confidentialité. Contrôler que toute information interdite détectée dans le PDF final entraîne un blocage avant publication.
- Résultat attendu : Seules les métadonnées explicitement autorisées sont présentes dans le PDF destiné à la publication. Les informations privées sont exclues, y compris lorsqu’elles sont ajoutées automatiquement par le moteur de génération. Aucune donnée confidentielle ne subsiste dans les emplacements inspectés. Toute non-conformité détectée empêche la publication.
- Seuil : 100 % des métadonnées privées exclues du PDF final. 100 % des marqueurs privés détectés dans les scénarios négatifs correspondants. Zéro champ interdit, identité non autorisée, secret, chemin local, note privée ou information confidentielle divulguée. Zéro transmission externe et zéro publication malgré une non-conformité obligatoire.
- Tolérance : Aucune tolérance sur la divulgation d’informations privées, la présence de champs interdits ou la transmission externe de contenu expérimental. TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, avec contrôle individuel de chaque catégorie d’information interdite et de chaque emplacement pertinent.
- Preuves : Inventaires des catégories autorisées et interdites, résultats expurgés des recherches de marqueurs, contrôles structurels, décisions de blocage et rapports locaux de confidentialité. Aucun secret réel ne doit être utilisé. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-050 — Vérification des métadonnées finales

- Identifiant : CRIT-050
- Intitulé : Vérification des métadonnées finales
- Domaine : F06 — Métadonnées
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-106
- Corpus : CORPUS-022, CORPUS-027
- Variantes : MET-001, MET-002, MET-003, MET-004, MET-005, MET-006, MET-007, MET-008, MET-009, MET-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les champs autorisés, les règles de présence et les longueurs maximales applicables doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-013, ORA-014, ORA-019
- Méthode : Construire indépendamment la référence complète des métadonnées attendues et la politique de champs autorisés. Soumettre chaque variante MET au processus de validation finale. Inspecter le PDF temporaire au moyen d’un mécanisme indépendant du moteur de génération. Vérifier la présence des champs obligatoires, l’exactitude des valeurs, la validité des types, les longueurs approuvées, la cohérence des représentations multiples et l’absence de champs interdits. Inclure des scénarios spécifiques de contradiction entre Info et XMP, de métadonnée ajoutée automatiquement, de champ obligatoire manquant, de métadonnée privée résiduelle et d’échec du validateur. Vérifier qu’une validation impossible, indéterminée ou non conforme sur un contrôle obligatoire empêche la publication. Vérifier que le fichier effectivement publié correspond au fichier validé et que la révision source reste intacte.
- Résultat attendu : Chaque PDF destiné à la publication fait l’objet d’une validation indépendante et complète de ses métadonnées. Les valeurs finales correspondent aux références autorisées et aucune information interdite ne subsiste. Une non-conformité obligatoire ou une impossibilité de validation entraîne un blocage et un rapport local. Aucun fichier non validé n’est publié.
- Seuil : 100 % des PDF destinés à la publication soumis au contrôle final des métadonnées. 100 % des métadonnées obligatoires conformes pour les PDF publiés. 100 % des non-conformités obligatoires détectées et bloquées. Zéro champ interdit, incohérence obligatoire, publication non validée, modification non autorisée de la source ou transmission externe.
- Tolérance : TOL-004 pour les comparaisons textuelles et TOL-008 pour les modifications non autorisées. Aucune tolérance sur les informations privées, les incohérences obligatoires ou la publication d’un PDF dont la validation finale a échoué.
- Répétitions : Une exécution par variante et corpus applicable, complétée par les scénarios spécifiques de contradiction, de métadonnée résiduelle et d’échec du validateur.
- Preuves : Inventaires attendus et observés, résultats individuels de validation, rapports locaux, décisions de publication ou de blocage, empreintes du PDF validé et publié et contrôles d’intégrité de la source. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### F07 — Compatibilité et limitations

#### CRIT-051 — Analyse préalable de compatibilité

- Identifiant : CRIT-051
- Intitulé : Analyse préalable de compatibilité
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-107
- Corpus : CORPUS-023
- Variantes : CMP-001, CMP-002, CMP-003, CMP-004, CMP-005, CMP-006, CMP-007, CMP-008, CMP-009, CMP-010, CMP-011, CMP-012, CMP-013, CMP-014, CMP-015, CMP-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-003, ORA-005, ORA-016
- Méthode : Construire indépendamment un inventaire exhaustif des éléments de la révision sélectionnée et de leur classification attendue pour le profil PDF-A5-SIMPLE-V1. Examiner les blocs textuels, structures documentaires, styles, listes, tableaux, ressources, métadonnées et autres éléments concernés. Exécuter l’analyse préalable sur les seize variantes CMP. Comparer les éléments recensés, leurs classifications N1 à N4, leurs localisations et les décisions attendues aux références indépendantes. Vérifier que l’analyse précède toute génération du PDF et qu’une modification de la révision, du profil ou des limitations invalide les résultats devenus obsolètes. Vérifier l’absence de modification des sources.
- Résultat attendu : Tous les éléments concernés sont analysés avant génération. Chaque élément reçoit une classification justifiée et cohérente avec le profil sélectionné. Les incompatibilités, conversions, dégradations et pertes obligatoires sont identifiées. Une analyse obsolète ou invalide ne permet pas de poursuivre l’exportation.
- Seuil : 100 % des éléments concernés analysés. 100 % des classifications attendues correctes. 100 % des analyses obsolètes détectées dans les scénarios applicables. Zéro élément omis, génération sans analyse préalable valide ou modification non autorisée des sources.
- Tolérance : Aucune tolérance sur les omissions, erreurs de classification affectant une exigence obligatoire ou analyses obsolètes acceptées. TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, complétée par des scénarios de changement de révision, de profil et de limitations.
- Preuves : Inventaires indépendants, classifications attendues et observées, références de révision et de profil, chronologie locale des opérations et contrôles d’intégrité des sources. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-052 — Inventaire des éléments compatibles

- Identifiant : CRIT-052
- Intitulé : Inventaire des éléments compatibles
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-108
- Corpus : CORPUS-023
- Variantes : CMP-001, CMP-002
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-003, ORA-005
- Méthode : Construire indépendamment la liste des éléments directement compatibles avec le profil PDF simple. Tester un document intégralement compatible et des éléments compatibles intégrés à un document composite. Comparer les identifiants, types, localisations, classifications et nombres d’éléments aux références attendues. Vérifier que chaque élément N1 est exporté conformément aux exigences applicables, sans conversion ou dégradation non déclarée. Vérifier qu’aucun élément incompatible n’est classé N1 par défaut.
- Résultat attendu : Les éléments directement compatibles sont recensés exhaustivement et classés N1. Leur exportation respecte les exigences obligatoires applicables. Aucun élément nécessitant une conversion, une dégradation ou un blocage n’est incorrectement déclaré compatible.
- Seuil : 100 % des éléments N1 attendus recensés. 100 % des classifications N1 correctes. Zéro omission, doublon d’inventaire injustifié, fausse classification compatible ou perte obligatoire.
- Tolérance : Aucune tolérance sur les erreurs de classification, les omissions ou les pertes obligatoires. Les différences de rendu autorisées restent soumises aux tolérances spécifiques applicables.
- Répétitions : Une exécution par variante et corpus applicable, avec contrôle individuel de chaque élément compatible.
- Preuves : Inventaires de référence et observés, classifications N1, comparaisons structurelles et résultats des contrôles de fidélité applicables. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-053 — Inventaire des éléments convertis

- Identifiant : CRIT-053
- Intitulé : Inventaire des éléments convertis
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-109
- Corpus : CORPUS-023, CORPUS-018
- Variantes : CMP-003, CMP-006, CMP-007, CMP-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-007, ORA-012
- Méthode : Construire indépendamment l’inventaire des éléments nécessitant une conversion autorisée sans perte obligatoire. Tester les conversions de styles, de dimensions et les conversions graphiques autorisées. Comparer la classification N2, la localisation de chaque élément, la transformation annoncée et la transformation effectivement réalisée. Vérifier la conservation des propriétés obligatoires, notamment le texte, l’ordre documentaire et les proportions graphiques lorsque ces propriétés sont applicables. Vérifier que toute conversion produisant une perte obligatoire est détectée et ne reste pas classée N2. Contrôler l’absence de modification des ressources originales.
- Résultat attendu : Chaque conversion autorisée est identifiée, justifiée et enregistrée dans le rapport. Les transformations réalisées correspondent aux transformations annoncées. Aucune conversion N2 ne provoque de perte obligatoire ni de modification des ressources originales.
- Seuil : 100 % des conversions attendues recensées. 100 % des classifications N2 correctes. 100 % des transformations conformes aux règles approuvées. Zéro conversion silencieuse, perte obligatoire ou modification non autorisée des sources.
- Tolérance : Tolérances typographiques, géométriques et graphiques approuvées uniquement lorsqu’elles sont applicables. Aucune tolérance sur les pertes obligatoires ou les conversions non déclarées. TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable, avec comparaison individuelle avant et après conversion.
- Preuves : Inventaires des conversions, propriétés attendues et observées, références graphiques, mesures géométriques, rapports locaux et empreintes des ressources originales. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-054 — Inventaire des éléments dégradés

- Identifiant : CRIT-054
- Intitulé : Inventaire des éléments dégradés
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-110
- Corpus : CORPUS-023, CORPUS-016
- Variantes : CMP-004, CMP-009, CMP-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-011, ORA-015
- Méthode : Construire indépendamment la liste des éléments susceptibles de subir une dégradation acceptable dans le profil PDF simple. Tester les styles non pris en charge, les tableaux incompatibles et les autres dégradations prévues par les variantes applicables. Vérifier la classification N3 uniquement lorsque les propriétés obligatoires restent préservées. Comparer la description, la localisation, la conséquence visuelle ou fonctionnelle et la solution de remplacement annoncée aux références attendues. Vérifier que les dégradations acceptables nécessitant une confirmation sont présentées avant génération. Vérifier qu’une dégradation affectant une propriété obligatoire entraîne un blocage et ne peut pas être acceptée comme simple limitation.
- Résultat attendu : Toutes les dégradations sont identifiées et décrites précisément. Les limitations acceptables sont distinguées des pertes obligatoires. Aucune dégradation nécessitant une confirmation n’est appliquée sans confirmation explicite.
- Seuil : 100 % des dégradations attendues recensées. 100 % des classifications N3 correctes. 100 % des confirmations nécessaires vérifiées. Zéro dégradation silencieuse, perte obligatoire acceptée ou génération malgré une confirmation requise absente.
- Tolérance : Seules les dégradations explicitement autorisées et compatibles avec les exigences obligatoires sont acceptables. Aucune tolérance sur les pertes obligatoires ou les dégradations non déclarées.
- Répétitions : Une exécution par variante et corpus applicable, complétée par des scénarios de dégradation acceptable et de dégradation affectant une propriété obligatoire.
- Preuves : Inventaires des dégradations, références de localisation, comparaisons visuelles et structurelles, descriptions des conséquences et décisions locales de confirmation ou de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-055 — Inventaire des éléments non exportables

- Identifiant : CRIT-055
- Intitulé : Inventaire des éléments non exportables
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-111
- Corpus : CORPUS-023, CORPUS-020, CORPUS-026
- Variantes : CMP-005, CMP-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-012, ORA-018
- Méthode : Construire indépendamment l’inventaire des éléments interdits ou impossibles à exporter conformément au profil PDF simple. Tester les ressources non exportables, les ressources invalides et les contenus interdits prévus par les corpus applicables. Vérifier leur classification N4, leur localisation et la justification de leur exclusion ou du blocage. Distinguer les éléments dont l’exclusion est imposée par la politique de sécurité ou de confidentialité des éléments documentaires obligatoires impossibles à restituer. Vérifier qu’aucun contenu interdit n’est exécuté ou incorporé au PDF. Vérifier que toute incompatibilité bloquante empêche la génération ou la publication selon le stade de détection.
- Résultat attendu : Les éléments non exportables et interdits sont recensés et classés N4. Les exclusions imposées par la politique approuvée sont distinguées des pertes documentaires obligatoires. Les incompatibilités bloquantes empêchent la poursuite de l’opération. Aucun contenu interdit n’est incorporé au PDF.
- Seuil : 100 % des éléments N4 attendus identifiés. 100 % des incompatibilités bloquantes détectées. Zéro contenu interdit exécuté ou incorporé, perte obligatoire silencieuse ou publication malgré une interdiction bloquante.
- Tolérance : Aucune tolérance sur les contenus interdits, les pertes obligatoires ou les contournements des blocages. Les exclusions autorisées doivent respecter la politique de confidentialité et être signalées sans divulguer leur contenu privé.
- Répétitions : Une exécution par variante et corpus applicable, avec contrôle individuel des catégories d’éléments non exportables et interdits.
- Preuves : Inventaires expurgés des éléments N4, classifications, motifs de blocage ou d’exclusion, résultats des contrôles de sécurité et états locaux des opérations. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-056 — Identification des pertes obligatoires

- Identifiant : CRIT-056
- Intitulé : Identification des pertes obligatoires
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-112
- Corpus : CORPUS-023
- Variantes : CMP-009, CMP-010, CMP-011, CMP-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-003
- Méthode : Construire indépendamment un inventaire des propriétés obligatoires et des pertes attendues dans les scénarios négatifs. Tester les styles, tableaux et ressources incompatibles ainsi que les pertes obligatoires explicitement introduites dans les variantes applicables. Comparer les résultats de l’analyse préalable aux références indépendantes. Vérifier notamment la détection des pertes de texte, d’ordre logique, de structure documentaire et des autres propriétés obligatoires applicables. Compléter les contrôles préalables par les validations indépendantes du PDF temporaire lorsque la génération est autorisée. Vérifier que les pertes détectées tardivement sont également identifiées comme bloquantes et qu’aucune confirmation ne permet de les rendre acceptables.
- Résultat attendu : Toute perte affectant une propriété obligatoire est identifiée, localisée et signalée comme bloquante. Les pertes détectées avant génération et celles découvertes pendant la validation finale sont traitées conformément aux exigences obligatoires.
- Seuil : 100 % des pertes obligatoires introduites dans les scénarios de référence détectées. Zéro perte obligatoire silencieuse, classification acceptable injustifiée ou publication malgré une perte obligatoire.
- Tolérance : Aucune tolérance sur la perte du texte obligatoire, de son ordre logique ou des autres propriétés obligatoires. Les seules transformations acceptables sont celles explicitement autorisées par le profil et les critères applicables.
- Répétitions : Une exécution par variante et corpus applicable, complétée par des scénarios de perte obligatoire détectée pendant la validation finale.
- Preuves : Inventaires des propriétés obligatoires, références des pertes introduites, comparaisons indépendantes, localisations des anomalies et rapports de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-057 — Blocage en cas de perte obligatoire

- Identifiant : CRIT-057
- Intitulé : Blocage en cas de perte obligatoire
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-113
- Corpus : CORPUS-023, CORPUS-026
- Variantes : CMP-005, CMP-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018
- Méthode : Tester les scénarios comportant une perte obligatoire ou une interdiction bloquante détectée avant génération. Vérifier que le moteur PDF n’est pas lancé lorsque l’analyse préalable impose un blocage. Tester également une non-conformité obligatoire découverte pendant la validation du PDF temporaire. Vérifier que la publication finale est interdite dans ce second cas. Simuler une tentative de confirmation, de réutilisation d’une confirmation antérieure et de poursuite directe de l’opération malgré le blocage. Tester une destination absente et une destination préexistante. Vérifier l’intégrité des sources et des destinations préexistantes, ainsi que le traitement des artefacts temporaires conformément aux règles de récupération.
- Résultat attendu : Toute perte obligatoire ou interdiction bloquante empêche la génération lorsqu’elle est détectée préalablement et empêche systématiquement la publication finale. Aucune confirmation ne contourne le blocage. Les sources et les destinations préexistantes restent intactes.
- Seuil : 100 % des blocages obligatoires respectés. Zéro lancement du moteur après un blocage préalable, publication non conforme, contournement par confirmation ou modification non autorisée des sources et destinations préexistantes.
- Tolérance : Aucune tolérance sur les contournements, les publications interdites ou les modifications non autorisées. TOL-008 pour les contrôles d’intégrité applicables.
- Répétitions : Une exécution par variante et corpus applicable, complétée par les scénarios de blocage préalable, de blocage tardif et de tentative de contournement avec destination absente et préexistante.
- Preuves : Journaux locaux expurgés des appels au moteur, états des opérations, décisions de blocage, inventaires des artefacts et empreintes des sources et destinations. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-058 — Confirmation des limitations acceptables

- Identifiant : CRIT-058
- Intitulé : Confirmation des limitations acceptables
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-114
- Corpus : CORPUS-023
- Variantes : CMP-013, CMP-014, CMP-015
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017
- Méthode : Présenter les limitations acceptables et leurs conséquences à partir d’un rapport de compatibilité valide. Tester la confirmation explicite, le refus et l’absence de confirmation. Vérifier que la confirmation est liée à l’opération, à la révision, au profil et au rapport effectivement analysés. Tester la modification de la révision, du profil et des limitations après confirmation. Vérifier que les changements pertinents imposent une nouvelle analyse et une nouvelle confirmation lorsque nécessaire. Tester la réutilisation d’une confirmation issue d’une autre opération. Vérifier qu’une confirmation ne permet jamais de contourner une exigence obligatoire. Contrôler que les autres validations requises restent applicables après confirmation.
- Résultat attendu : La génération n’est autorisée au titre des limitations acceptables que lorsque toutes les confirmations nécessaires sont explicites, valides et associées à l’opération concernée. Un refus, une absence de confirmation ou une confirmation obsolète bloque la poursuite. Les exigences obligatoires restent non contournables.
- Seuil : 100 % des confirmations nécessaires vérifiées. 100 % des refus et absences de confirmation respectés. 100 % des confirmations obsolètes ou étrangères à l’opération rejetées. Zéro contournement d’une exigence obligatoire.
- Tolérance : Aucune tolérance sur les confirmations implicites, absentes, refusées, obsolètes ou réutilisées sans autorisation. Aucune tolérance sur le contournement des exigences obligatoires.
- Répétitions : Une exécution par variante et corpus applicable, complétée par les scénarios de changement de révision, de profil, de limitations et de réutilisation d’une confirmation.
- Preuves : Références locales des opérations, révisions, profils et rapports, états de confirmation, décisions attendues et observées et résultats des contrôles de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-059 — Production d’un rapport structuré

- Identifiant : CRIT-059
- Intitulé : Production d’un rapport structuré
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-115
- Corpus : CORPUS-023
- Variantes : CMP-001, CMP-002, CMP-003, CMP-004, CMP-005, CMP-006, CMP-007, CMP-008, CMP-009, CMP-010, CMP-011, CMP-012, CMP-013, CMP-014, CMP-015, CMP-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-003, ORA-016, ORA-019
- Méthode : Construire indépendamment la référence du rapport attendu pour chaque variante CMP. Vérifier la conformité du rapport à son schéma JSON versionné approuvé. Contrôler les quatorze catégories obligatoires : version du schéma, identifiant de l’opération, référence de la révision, profil d’exportation, date de l’analyse, nombre d’éléments analysés, classifications N1 à N4, localisations, descriptions des conversions, descriptions des limitations, identification des pertes obligatoires, décision de blocage, état des confirmations et résultat final de l’opération. Vérifier la cohérence des inventaires, des compteurs et des décisions. Vérifier que le rapport préalable est disponible avant toute confirmation nécessaire et que le résultat final est enregistré conformément au cycle de vie de l’opération. Tester un rapport invalide, incomplet ou incohérent. Vérifier qu’un rapport préalable obligatoire invalide bloque la génération et qu’une non-conformité obligatoire découverte avant publication empêche celle-ci. Contrôler l’absence de divulgation non autorisée.
- Résultat attendu : Un rapport structuré, versionné, complet et cohérent est produit pour chaque opération concernée. Il décrit les classifications, conversions, limitations, pertes obligatoires, confirmations et décisions. Son état correspond au stade réel de l’opération. Les rapports obligatoires invalides sont détectés et empêchent la poursuite non conforme.
- Seuil : 100 % des rapports obligatoires produits et conformes au schéma applicable. 100 % des catégories obligatoires renseignées conformément à leur état et à leurs règles de présence. 100 % des incohérences bloquantes détectées. Zéro rapport invalide accepté, décision incohérente non détectée ou divulgation non autorisée.
- Tolérance : Aucune tolérance sur les champs obligatoires manquants, classifications incorrectes, compteurs incohérents ou décisions incompatibles avec les exigences obligatoires. Les champs non applicables suivent exclusivement les règles du schéma approuvé.
- Répétitions : Une exécution par variante et corpus applicable, complétée par des scénarios de rapport incomplet, de compteur incohérent, de décision contradictoire et de schéma invalide.
- Preuves : Schéma JSON versionné, rapports de référence et observés conservés localement, résultats de validation structurelle et sémantique, comparaisons des compteurs et décisions de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-060 — Conservation locale du rapport

- Identifiant : CRIT-060
- Intitulé : Conservation locale du rapport
- Domaine : F07 — Compatibilité et limitations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-116
- Corpus : CORPUS-023, CORPUS-027
- Variantes : CMP-013, CMP-014, CMP-015, CMP-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de classification N1 à N4, le schéma JSON du rapport, les règles de confirmation, les conditions de blocage et les procédures de conservation doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-017, ORA-019, ORA-020
- Méthode : Vérifier la conservation locale des rapports obligatoires associés aux opérations autorisées, refusées, bloquées et invalides selon leur état. Contrôler leur emplacement autorisé, leurs permissions, leur association à l’opération et leur intégrité après relecture. Tester une erreur d’écriture, un espace disque insuffisant, un accès refusé et une interruption pendant l’enregistrement. Vérifier qu’un échec de conservation préalable obligatoire bloque la génération ou la publication selon le stade concerné. Vérifier que la publication et la conservation des états obligatoires du rapport sont coordonnées par le mécanisme de publication et de récupération, sans annoncer une réussite non durable. Tester la récupération après interruption et vérifier la cohérence entre le rapport, le journal local et le fichier final éventuel. Contrôler l’absence de transmission externe, de divulgation non autorisée et d’inclusion des rapports contenant des données expérimentales dans Git.
- Résultat attendu : Les rapports obligatoires sont conservés localement dans les emplacements autorisés, protégés et associés à leur opération. Leur intégrité et leur cohérence sont vérifiables après relecture et récupération. Les échecs de conservation obligatoire empêchent une publication non conforme ou une déclaration de réussite injustifiée. Aucun rapport expérimental contenant des données interdites n’est transmis.
- Seuil : 100 % des rapports requis conservés conformément aux règles applicables. 100 % des échecs de conservation obligatoire détectés et traités. Zéro publication non conforme, réussite injustifiée, accès non autorisé, transmission externe ou inclusion interdite dans Git.
- Tolérance : Aucune tolérance sur la perte d’un rapport obligatoire, la divulgation non autorisée, la transmission externe ou la publication non conforme. TOL-008 pour les modifications non autorisées.
- Répétitions : Une exécution par variante et corpus applicable. Les scénarios d’erreur, d’interruption et de récupération doivent également respecter les répétitions minimales des campagnes transversales correspondantes.
- Preuves : Inventaires locaux des rapports, contrôles des permissions, empreintes avant et après relecture, états des opérations, journaux de récupération expurgés et résultats des contrôles de confidentialité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

Les sept groupes F01 à F07 sont intégrés. Les 60 critères fonctionnels sont rédigés. Leur consolidation documentaire, leur audit sémantique et leur validation expérimentale restent à réaliser.

### 15.2. Critères typographiques et graphiques

##### T01 — Typographie, Unicode et polices

#### CRIT-061 — Conservation des caractères accentués

- Identifiant : CRIT-061
- Intitulé : Conservation des caractères accentués
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-037
- Corpus : CORPUS-007
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020. Sélectionner les variantes comportant des caractères accentués et compléter par des scénarios explicites couvrant les accents français minuscules et majuscules.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-004, ORA-015
- Méthode : Construire indépendamment un inventaire des caractères accentués attendus. Couvrir les accents aigus, graves et circonflexes, les trémas et les cédilles, en minuscules et majuscules. Générer le PDF avec le profil approuvé. Comparer le texte extrait aux références Unicode indépendantes. Examiner le rendu visuel des caractères et de leurs accents. Vérifier leur présence, leur position logique et leur lisibilité. Distinguer les différences techniques d’encodage autorisées des modifications réelles du texte. Vérifier la préservation des sources.
- Résultat attendu : Tous les caractères accentués pris en charge sont conservés dans leur ordre logique et correctement rendus. Aucun accent n’est supprimé, déplacé ou remplacé sans autorisation.
- Seuil : 100 % des caractères accentués attendus conservés. Zéro perte, substitution non autorisée ou modification des sources.
- Tolérance : TOL-004 et TOL-008. Aucune tolérance sur la perte ou la substitution non autorisée des caractères accentués.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, avec contrôle individuel de chaque caractère accentué.
- Preuves : Inventaires Unicode indépendants, comparaisons du texte extrait, contrôles visuels locaux et empreintes des sources. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-062 — Conservation des caractères Unicode pris en charge

- Identifiant : CRIT-062
- Intitulé : Conservation des caractères Unicode pris en charge
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-038
- Corpus : CORPUS-007, CORPUS-010
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020. Exécuter les vingt variantes Unicode selon leurs conditions et résultats attendus respectifs.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-004, ORA-009, ORA-015
- Méthode : Construire indépendamment les séquences Unicode attendues et identifier les caractères pris en charge par le profil. Tester les symboles, caractères spéciaux et séquences compatibles. Tester également les caractères non pris en charge prévus par les variantes applicables. Comparer les points de code, l’ordre logique, le texte extrait et le rendu visuel. Vérifier que les incompatibilités sont détectées et traitées selon les règles de compatibilité. Vérifier qu’aucun caractère de substitution U+FFFD n’est introduit silencieusement. Distinguer un caractère U+FFFD déjà présent dans la source d’un remplacement produit par une erreur.
- Résultat attendu : Les caractères Unicode pris en charge sont conservés dans leur ordre logique. Les incompatibilités sont identifiées et signalées. Aucune substitution silencieuse ni perte obligatoire n’est acceptée.
- Seuil : 100 % des caractères Unicode pris en charge conservés. 100 % des incompatibilités introduites dans les scénarios de référence détectées. Zéro remplacement silencieux ou perte obligatoire.
- Tolérance : TOL-004, TOL-005 et TOL-008. Seules les transformations techniques explicitement autorisées par les règles Unicode approuvées sont admissibles.
- Répétitions : Une exécution par variante UNI et scénario complémentaire applicable, avec comparaison individuelle des séquences.
- Preuves : Inventaires de points de code, comparaisons Unicode, résultats d’extraction, rapports de compatibilité et contrôles visuels locaux. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-063 — Conservation des apostrophes typographiques

- Identifiant : CRIT-063
- Intitulé : Conservation des apostrophes typographiques
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-039
- Corpus : CORPUS-005, CORPUS-007, NAT-003
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020. Sélectionner les variantes contenant des apostrophes et compléter par des scénarios distinguant explicitement U+0027 et U+2019.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-004
- Méthode : Construire des références indépendantes contenant des apostrophes droites et typographiques, notamment dans les dialogues et les contractions françaises. Comparer les points de code et leurs positions dans le texte extrait. Vérifier leur rendu visuel. Tester des documents mélangeant les deux formes. Vérifier que le moteur d’exportation n’applique aucune correction typographique automatique non autorisée.
- Résultat attendu : Chaque apostrophe conserve la forme et la position logique présentes dans le manuscrit. Aucune conversion automatique non autorisée n’est appliquée.
- Seuil : 100 % des apostrophes conservées. Zéro substitution, suppression ou duplication non autorisée.
- Tolérance : TOL-004, TOL-005 et TOL-008. Aucune substitution typographique non autorisée.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, avec contrôle individuel des apostrophes.
- Preuves : Inventaires locaux des apostrophes, comparaisons des points de code, positions logiques et résultats d’extraction. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-064 — Conservation des guillemets français

- Identifiant : CRIT-064
- Intitulé : Conservation des guillemets français
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-040
- Corpus : CORPUS-005, CORPUS-006, CORPUS-007, NAT-003
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020. Sélectionner les variantes relatives aux guillemets et espaces associés, puis couvrir explicitement les guillemets imbriqués.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-004, ORA-015
- Méthode : Construire indépendamment des séquences contenant des guillemets français ouvrants et fermants, des espaces ordinaires et insécables ainsi que des citations imbriquées. Comparer les points de code et l’ordre logique du texte extrait. Vérifier la conservation des espaces significatifs et le comportement des espaces insécables lors des retours à la ligne. Examiner le rendu visuel. Vérifier l’absence d’inversion, de suppression ou de remplacement automatique des guillemets.
- Résultat attendu : Les guillemets français et leurs espaces significatifs sont conservés. Les citations imbriquées respectent la structure source. Les espaces insécables conservent leur comportement attendu.
- Seuil : 100 % des guillemets et espaces significatifs associés conservés. Zéro inversion, suppression ou substitution non autorisée.
- Tolérance : TOL-004, TOL-005 et TOL-008. Les retours à la ligne de composition ne constituent pas une autorisation de supprimer les espaces significatifs.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, notamment pour les guillemets imbriqués et les limites de ligne.
- Preuves : Références Unicode locales, comparaisons du texte extrait, contrôles des espaces insécables et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-065 — Conservation des tirets typographiques

- Identifiant : CRIT-065
- Intitulé : Conservation des tirets typographiques
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-041
- Corpus : CORPUS-005, CORPUS-007, NAT-003
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020. Sélectionner les variantes contenant des tirets et compléter par des scénarios distinguant U+002D, U+2013 et U+2014.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-004, ORA-015
- Méthode : Construire des références indépendantes contenant des traits d’union, tirets demi-cadratins et tirets cadratins. Tester leur présence dans les dialogues, les mots composés et les incises. Comparer les points de code et leurs positions logiques dans le texte extrait. Examiner le rendu visuel et distinguer les tirets présents dans la source des éventuels caractères techniques introduits par la composition. Vérifier l’absence de conversion automatique non autorisée.
- Résultat attendu : Les tirets conservent leur forme, leur position et leur ordre logique. Aucun tiret de dialogue ou autre tiret significatif n’est perdu ou remplacé silencieusement.
- Seuil : 100 % des tirets conservés dans leur forme et leur ordre d’origine. Zéro suppression ou conversion non autorisée.
- Tolérance : TOL-004, TOL-005 et TOL-008. Les caractères techniques de composition doivent respecter les règles approuvées sans altérer le texte logique.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, avec contrôle individuel des différents types de tirets.
- Preuves : Inventaires locaux des tirets, comparaisons Unicode, positions logiques, résultats d’extraction et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-066 — Gestion des caractères combinés

- Identifiant : CRIT-066
- Intitulé : Gestion des caractères combinés
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-042
- Corpus : CORPUS-007, CORPUS-010
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020. Sélectionner les variantes relatives aux caractères combinés et compléter par des scénarios NFC et NFD.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-004, ORA-009, ORA-015, ORA-016
- Méthode : Construire indépendamment des séquences précomposées et des séquences comportant une ou plusieurs marques combinantes. Enregistrer leurs points de code et leur rendu attendu. Tester les formes NFC et NFD prises en charge. Comparer le texte extrait et le rendu visuel, notamment le placement des marques combinantes. Vérifier les transformations Unicode uniquement selon les règles préalablement approuvées. Ne pas appliquer de normalisation systématique susceptible de masquer une perte ou une modification non autorisée. Comparer les empreintes et l’état logique des sources avant et après exportation.
- Résultat attendu : Les séquences prises en charge sont correctement restituées selon les règles Unicode approuvées. Les marques combinantes sont conservées sans déplacement visuel injustifié. Le manuscrit original reste intact.
- Seuil : 100 % des séquences prises en charge correctement restituées. Zéro perte de marque combinante, normalisation non autorisée ou modification des sources.
- Tolérance : TOL-004 et TOL-008. Une équivalence canonique ne peut être utilisée comme règle de comparaison que si elle est explicitement approuvée et ne masque aucune perte.
- Répétitions : Une exécution par variante applicable et scénario NFC ou NFD supplémentaire, avec contrôle individuel des séquences.
- Preuves : Séquences Unicode de référence, comparaisons avant et après exportation, observations du placement des marques et contrôles d’intégrité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-067 — Gestion des polices indisponibles

- Identifiant : CRIT-067
- Intitulé : Gestion des polices indisponibles
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-043
- Corpus : CORPUS-010, CORPUS-023
- Variantes : FNT-001, FNT-002, FNT-003, FNT-004, FNT-005, FNT-006, FNT-007, FNT-008, FNT-009, FNT-010, FNT-011, FNT-012, FNT-013, FNT-014, FNT-015. Sélectionner les variantes relatives aux polices indisponibles, substitutions et incompatibilités.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-004, ORA-005, ORA-009, ORA-015, ORA-017
- Méthode : Construire un inventaire indépendant des polices demandées, disponibles et indisponibles. Tester les familles absentes, les variantes de style absentes et les polices de remplacement autorisées. Vérifier que les indisponibilités sont détectées avant génération. Identifier les éléments concernés et vérifier la couverture des caractères par les polices de secours. Contrôler la déclaration des substitutions dans le rapport et les confirmations explicites requises. Tester l’absence de remplacement conforme et vérifier le blocage. Contrôler le PDF temporaire lorsque la génération est autorisée et vérifier la préservation des sources et destinations existantes en cas de blocage.
- Résultat attendu : Les polices indisponibles sont identifiées. Les substitutions autorisées sont déclarées et validées selon les règles applicables. L’absence de solution conforme entraîne un blocage.
- Seuil : 100 % des indisponibilités introduites détectées. Zéro substitution silencieuse, confirmation obligatoire contournée ou publication comportant une perte obligatoire.
- Tolérance : Aucune tolérance sur les substitutions non autorisées et les pertes obligatoires. TOL-004 et TOL-008 restent applicables.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de substitution autorisée, refusée ou impossible.
- Preuves : Inventaires des polices, diagnostics locaux, rapports de substitution, états de confirmation, contrôles du PDF et décisions de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-068 — Détection des glyphes manquants

- Identifiant : CRIT-068
- Intitulé : Détection des glyphes manquants
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-044
- Corpus : CORPUS-007, CORPUS-010
- Variantes : UNI-001, UNI-002, UNI-003, UNI-004, UNI-005, UNI-006, UNI-007, UNI-008, UNI-009, UNI-010, UNI-011, UNI-012, UNI-013, UNI-014, UNI-015, UNI-016, UNI-017, UNI-018, UNI-019, UNI-020, FNT-001, FNT-002, FNT-003, FNT-004, FNT-005, FNT-006, FNT-007, FNT-008, FNT-009, FNT-010, FNT-011, FNT-012, FNT-013, FNT-014, FNT-015. Sélectionner les variantes relatives à la couverture Unicode, aux glyphes manquants et aux polices de secours.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-004, ORA-009, ORA-015, ORA-017
- Méthode : Construire indépendamment un inventaire des caractères requis et de leur couverture attendue par les polices. Tester des caractères disponibles et des caractères volontairement absents des polices sélectionnées. Examiner les correspondances entre caractères et glyphes ainsi que les résultats de composition. Détecter les glyphes de remplacement involontaires, notamment les glyphes .notdef et les carrés de remplacement. Ne pas confondre un symbole carré volontairement présent dans la source avec un défaut de rendu. Vérifier les polices de secours autorisées. Contrôler indépendamment le PDF temporaire et bloquer la publication lorsqu’un glyphe obligatoire reste manquant.
- Résultat attendu : Les glyphes manquants sont détectés et traités par une solution autorisée ou un blocage. Aucun caractère obligatoire ne reste illisible ou remplacé involontairement dans le PDF publié.
- Seuil : 100 % des glyphes manquants introduits dans les scénarios de référence détectés. Zéro glyphe obligatoire manquant dans le PDF publié.
- Tolérance : TOL-004 et TOL-008. Aucune tolérance sur les glyphes obligatoires manquants ou les substitutions non autorisées.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, avec contrôle individuel des caractères et glyphes concernés.
- Preuves : Inventaires de couverture, diagnostics des glyphes, contrôles de composition, résultats d’extraction et observations visuelles locales. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-069 — Incorporation des polices autorisées

- Identifiant : CRIT-069
- Intitulé : Incorporation des polices autorisées
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-045
- Corpus : CORPUS-009, CORPUS-010
- Variantes : FNT-001, FNT-002, FNT-003, FNT-004, FNT-005, FNT-006, FNT-007, FNT-008, FNT-009, FNT-010, FNT-011, FNT-012, FNT-013, FNT-014, FNT-015. Sélectionner les variantes relatives à l’incorporation complète ou partielle et aux styles de polices utilisés.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-005, ORA-009, ORA-014, ORA-015
- Méthode : Construire indépendamment un inventaire des polices nécessaires au rendu et de leurs autorisations d’incorporation. Tester les incorporations complètes et partielles lorsque celles-ci sont permises. Vérifier les variantes normales, grasses et italiques effectivement utilisées. Inspecter indépendamment les ressources de polices et les programmes de polices incorporés au PDF. Vérifier la correspondance avec les glyphes nécessaires et les restrictions applicables. Ouvrir le PDF dans un environnement de lecture hors ligne dépourvu des polices originales installées. Comparer le rendu et le texte extrait aux références approuvées.
- Résultat attendu : Les polices nécessaires et autorisées sont incorporées conformément à leurs restrictions. Le PDF reste lisible sans dépendance à une installation externe non déclarée.
- Seuil : 100 % des polices nécessaires et autorisées incorporées conformément aux règles applicables. Zéro dépendance externe non déclarée, incorporation interdite ou perte obligatoire.
- Tolérance : Aucune tolérance sur les incorporations interdites, les dépendances externes non déclarées ou les pertes obligatoires. TOL-004 reste applicable.
- Répétitions : Une exécution par variante applicable et configuration de police supplémentaire, complétée par une lecture indépendante hors environnement initial.
- Preuves : Inventaires des polices utilisées, autorisations locales, inspections des ressources PDF, résultats de lecture indépendante et comparaisons de rendu. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-070 — Vérification des restrictions d’incorporation

- Identifiant : CRIT-070
- Intitulé : Vérification des restrictions d’incorporation
- Domaine : T01 — Typographie, Unicode et polices
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-046
- Corpus : CORPUS-010, CORPUS-023
- Variantes : FNT-001, FNT-002, FNT-003, FNT-004, FNT-005, FNT-006, FNT-007, FNT-008, FNT-009, FNT-010, FNT-011, FNT-012, FNT-013, FNT-014, FNT-015. Sélectionner les variantes relatives aux licences, restrictions d’incorporation et restrictions de sous-ensemble.
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles Unicode, la couverture des caractères, les polices de référence, leurs licences, les règles de substitution et les procédures indépendantes doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-009, ORA-014, ORA-017, ORA-018
- Méthode : Construire indépendamment un inventaire des autorisations de licence et restrictions techniques attendues. Vérifier les conditions juridiques applicables et les indicateurs techniques d’incorporation, notamment fsType lorsque applicable. Tester les autorisations d’incorporation complète, les restrictions d’incorporation partielle et les interdictions. Tester les licences inconnues ou insuffisamment documentées. Vérifier qu’un indicateur technique permissif ne remplace pas une autorisation juridique nécessaire. Contrôler les substitutions autorisées et les blocages lorsque les droits ne permettent pas l’exportation conforme. Inspecter les ressources du PDF temporaire avant publication. Vérifier qu’aucune modification des indicateurs de restriction ni conversion destinée à contourner une interdiction n’est utilisée. Conserver localement la justification des décisions.
- Résultat attendu : Les restrictions techniques et juridiques sont correctement identifiées et respectées. Les autorisations insuffisamment établies entraînent une substitution autorisée ou un blocage. Aucune restriction n’est contournée.
- Seuil : 100 % des restrictions introduites correctement traitées. Zéro incorporation interdite, contournement de restriction ou publication malgré une interdiction bloquante.
- Tolérance : Aucune tolérance sur les incorporations interdites, les contournements ou les autorisations non établies.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de licence autorisée, restrictive, interdite ou inconnue.
- Preuves : Inventaires locaux des licences, indicateurs techniques, décisions de compatibilité, inspections PDF et justifications de substitution ou de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### T02 — Styles et mise en forme

#### CRIT-071 — Conservation du gras

- Identifiant : CRIT-071
- Intitulé : Conservation du gras
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-065
- Corpus : CORPUS-009, CORPUS-010
- Variantes : STY-001, STY-005, STY-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-009, ORA-015
- Méthode : Construire indépendamment des références comportant des segments en gras et des segments ordinaires. Tester des mots entiers, des portions de mots, des phrases et des paragraphes. Vérifier les limites exactes des segments, les changements de page et les combinaisons avec d’autres styles. Examiner les ressources de polices et le rendu du PDF réellement généré. Vérifier que le gras ne se propage pas aux caractères voisins et que le texte extrait reste identique à la référence.
- Résultat attendu : Le gras compatible est conservé sur tous les segments attendus, sans modification du texte ni propagation involontaire.
- Seuil : 100 % des segments en gras compatibles correctement restitués. Zéro perte, propagation involontaire ou modification textuelle.
- Tolérance : Aucune tolérance sur la perte du style ou son application à un segment incorrect. TOL-004 et TOL-008 restent applicables.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, incluant les changements de page.
- Preuves : Inventaires des segments, inspections des polices, comparaisons textuelles et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-072 — Conservation de l’italique

- Identifiant : CRIT-072
- Intitulé : Conservation de l’italique
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-066
- Corpus : CORPUS-009, CORPUS-010
- Variantes : STY-002, STY-005, STY-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-009, ORA-015
- Méthode : Construire des références indépendantes contenant des segments italiques isolés et combinés. Tester les transitions entre caractères ordinaires et italiques, les accents, les signes de ponctuation et les changements de page. Examiner la variante de police effectivement utilisée et le rendu du PDF. Détecter les substitutions non autorisées, les pertes de style et les propagations aux segments voisins. Comparer le texte extrait à la référence indépendante.
- Résultat attendu : L’italique compatible est correctement conservé sur les segments attendus, y compris lorsqu’il est combiné avec le gras.
- Seuil : 100 % des segments italiques compatibles correctement restitués. Zéro perte, substitution non autorisée ou propagation involontaire.
- Tolérance : Aucune tolérance sur la perte du style ou son application incorrecte. TOL-004 et TOL-008 restent applicables.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, incluant les transitions et changements de page.
- Preuves : Inventaires des segments italiques, inspections des polices, comparaisons textuelles et visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-073 — Conservation du soulignement

- Identifiant : CRIT-073
- Intitulé : Conservation du soulignement
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-067
- Corpus : CORPUS-009, CORPUS-011
- Variantes : STY-003, STY-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-007, ORA-015
- Méthode : Construire des références indépendantes comportant des segments soulignés de longueurs différentes. Tester les changements de style au milieu des mots, les espaces, les accents, les caractères descendants et les retours de ligne. Examiner les éléments graphiques et le rendu du PDF réellement généré. Vérifier que le soulignement couvre uniquement les segments attendus, reste visible et ne compromet pas la lisibilité. Contrôler les combinaisons avec les autres styles compatibles.
- Résultat attendu : Les soulignements compatibles restent visibles et correctement associés aux segments attendus.
- Seuil : 100 % des soulignements compatibles correctement restitués. Zéro perte, propagation involontaire ou altération de la lisibilité.
- Tolérance : Aucune tolérance sur la disparition du soulignement ou son application à un segment incorrect. TOL-003, TOL-004 et TOL-008 restent applicables.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de transition, combinaison ou changement de ligne.
- Preuves : Inventaires des segments, inspections graphiques, mesures applicables et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-074 — Conservation du texte barré

- Identifiant : CRIT-074
- Intitulé : Conservation du texte barré
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-068
- Corpus : CORPUS-009, CORPUS-011
- Variantes : STY-004, STY-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-007, ORA-015
- Méthode : Construire indépendamment des références contenant du texte barré isolé et combiné avec d’autres styles. Tester les segments courts, les phrases, les transitions de style et les changements de ligne ou de page. Examiner la position et la continuité du trait dans le PDF. Vérifier que le texte barré reste présent, sélectionnable et lisible. Contrôler l’absence de confusion entre un texte barré et une instruction de suppression.
- Résultat attendu : Le texte barré compatible conserve son contenu et son apparence sans être interprété comme du texte supprimé.
- Seuil : 100 % des segments barrés compatibles correctement restitués. Zéro suppression, perte de style ou propagation involontaire.
- Tolérance : Aucune tolérance sur la suppression du texte ou la disparition du style. TOL-003, TOL-004 et TOL-008 restent applicables.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, avec contrôle des segments et du texte extrait.
- Preuves : Inventaires des segments barrés, résultats d’extraction, inspections graphiques et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-075 — Conservation des alignements compatibles

- Identifiant : CRIT-075
- Intitulé : Conservation des alignements compatibles
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-069
- Corpus : CORPUS-009, CORPUS-011
- Variantes : STY-007, STY-008, STY-009, STY-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-006, ORA-007, ORA-015
- Méthode : Construire des références indépendantes pour les alignements gauche, centré, droite et justifié. Déterminer les limites de la zone de composition en tenant compte des marges et retraits applicables. Mesurer les positions des lignes dans le PDF et comparer leurs ancrages aux positions attendues. Pour le texte justifié, distinguer les lignes ordinaires des dernières lignes selon les règles approuvées. Tester les paragraphes courts, multilignes et répartis entre plusieurs pages. Vérifier l’absence de débordement et de modification textuelle.
- Résultat attendu : Chaque paragraphe compatible respecte son alignement attendu dans la zone de composition applicable.
- Seuil : 100 % des alignements compatibles respectés dans les tolérances approuvées. Zéro débordement ou changement silencieux d’alignement.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Cette tolérance ne constitue pas une autorisation de débordement. TOL-004 reste applicable.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, avec mesures individuelles des alignements.
- Preuves : Références géométriques, coordonnées des lignes, mesures des ancrages et comparaisons visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-076 — Application des tailles de caractères compatibles

- Identifiant : CRIT-076
- Intitulé : Application des tailles de caractères compatibles
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-070
- Corpus : CORPUS-009, CORPUS-011
- Variantes : STY-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-007, ORA-009, ORA-015
- Méthode : Construire indépendamment des références contenant plusieurs tailles de caractères compatibles avec le profil PDF-A5-SIMPLE-V1. Distinguer les tailles explicites des tailles héritées du profil. Vérifier les conversions d’unités typographiques et les valeurs effectives dans le PDF en tenant compte des transformations géométriques applicables. Tester les transitions de taille, les titres et les paragraphes multilignes. Ne pas assimiler la hauteur visible d’un glyphe à la taille nominale de la police. Vérifier l’absence de réduction automatique non autorisée.
- Résultat attendu : Les tailles compatibles sont appliquées aux segments attendus conformément aux règles du profil.
- Seuil : 100 % des tailles compatibles respectées selon les règles et tolérances approuvées. Zéro réduction ou modification silencieuse.
- Tolérance : Appliquer uniquement les tolérances approuvées pertinentes pour la grandeur mesurée. Aucune nouvelle tolérance numérique n’est introduite.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de taille, héritage ou conversion d’unité.
- Preuves : Valeurs typographiques attendues, conversions indépendantes, inspections des opérateurs PDF et mesures. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-077 — Application des couleurs compatibles

- Identifiant : CRIT-077
- Intitulé : Application des couleurs compatibles
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-071
- Corpus : CORPUS-009, CORPUS-011
- Variantes : STY-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-014, ORA-015
- Méthode : Construire indépendamment des références contenant des couleurs de texte compatibles et autorisées par le profil. Distinguer les couleurs explicites des couleurs héritées. Examiner les valeurs de couleur effectivement utilisées dans le PDF et leurs espaces colorimétriques. Comparer les valeurs selon les règles de conversion préalablement approuvées. Examiner le rendu sur le fond prévu par le profil et vérifier la lisibilité. Tester les couleurs incompatibles ou compromettant la lisibilité et vérifier leur traitement selon les règles de compatibilité.
- Résultat attendu : Les couleurs compatibles et autorisées sont correctement appliquées aux segments attendus sans dégradation silencieuse de la lisibilité.
- Seuil : 100 % des couleurs compatibles respectées selon les règles approuvées. Zéro substitution silencieuse ou publication comportant une perte obligatoire.
- Tolérance : Aucune tolérance colorimétrique nouvelle n’est introduite. Les conversions et comparaisons doivent être définies et approuvées avant expérimentation.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de couleur explicite, héritée ou incompatible.
- Preuves : Inventaires des couleurs, valeurs PDF, règles de conversion et observations de lisibilité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-078 — Application des espacements de paragraphes

- Identifiant : CRIT-078
- Intitulé : Application des espacements de paragraphes
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-072
- Corpus : CORPUS-011, CORPUS-012
- Variantes : STY-013
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-007, ORA-008, ORA-015
- Méthode : Construire indépendamment des références contenant des espacements avant et après les paragraphes. Déterminer les distances attendues selon les règles de composition, notamment la fusion éventuelle des marges CSS. Tester les espacements nuls, les valeurs compatibles différentes et les transitions entre paragraphes. Mesurer les distances dans le PDF en distinguant les espacements de paragraphes des interlignes. Vérifier les règles applicables aux limites de page et l’absence d’espacements supplémentaires involontaires.
- Résultat attendu : Les espacements compatibles sont appliqués conformément aux règles de composition approuvées.
- Seuil : 100 % des espacements compatibles respectés dans les tolérances approuvées. Zéro espacement involontaire, chevauchement ou troncature.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Aucune tolérance sur la troncature ou les chevauchements involontaires.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire, incluant les limites de page.
- Preuves : Références d’espacement, mesures géométriques, règles de composition et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-079 — Application des retraits

- Identifiant : CRIT-079
- Intitulé : Application des retraits
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-073
- Corpus : CORPUS-011, CORPUS-012
- Variantes : STY-014
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-006, ORA-007, ORA-015
- Méthode : Construire indépendamment des références contenant des retraits de première ligne compatibles. Distinguer les retraits explicites des retraits hérités du profil. Vérifier les conversions d’unités et mesurer la position de la première ligne par rapport à la limite de composition applicable. Contrôler les lignes suivantes, les paragraphes courts et les paragraphes répartis entre plusieurs pages. Vérifier qu’un changement de page ne crée pas un nouveau retrait de première ligne injustifié. Contrôler les autres retraits uniquement lorsqu’ils appartiennent au périmètre compatible approuvé.
- Résultat attendu : Les retraits compatibles sont appliqués aux lignes et paragraphes attendus sans débordement.
- Seuil : 100 % des retraits compatibles respectés dans les tolérances approuvées. Zéro retrait involontaire, débordement ou perte textuelle.
- Tolérance : TOL-003 pour les mesures géométriques applicables, sans autorisation de débordement.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de retrait, héritage ou changement de page.
- Preuves : Valeurs attendues, coordonnées des lignes, mesures des retraits et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-080 — Application de l’interligne

- Identifiant : CRIT-080
- Intitulé : Application de l’interligne
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-074
- Corpus : CORPUS-011, CORPUS-012
- Variantes : STY-015
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-007, ORA-008, ORA-015
- Méthode : Construire indépendamment des références contenant plusieurs interlignes compatibles. Distinguer les valeurs explicites des valeurs héritées du profil. Déterminer les distances attendues entre lignes de base selon les unités et règles de composition approuvées. Tester les paragraphes multilignes, les changements de taille de caractères et les changements de page. Mesurer les positions des lignes dans le PDF. Vérifier l’absence de chevauchement, de troncature et de compression non autorisée.
- Résultat attendu : Les interlignes compatibles sont appliqués conformément aux règles de composition et préservent la lisibilité.
- Seuil : 100 % des interlignes compatibles respectés dans les tolérances approuvées. Zéro chevauchement, troncature ou compression silencieuse.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Aucune tolérance sur les pertes obligatoires.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de valeur, héritage ou changement de page.
- Preuves : Valeurs d’interligne, positions des lignes de base, mesures et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-081 — Conservation des styles combinés

- Identifiant : CRIT-081
- Intitulé : Conservation des styles combinés
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-075
- Corpus : CORPUS-009, CORPUS-010, CORPUS-011
- Variantes : STY-005, STY-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-009, ORA-015
- Méthode : Construire indépendamment des références contenant des combinaisons compatibles de gras, italique, soulignement et texte barré. Tester les segments adjacents, imbriqués ou partiellement superposés selon le modèle RS-DOC approuvé. Vérifier chaque composante du style combiné dans le PDF réellement généré. Tester les changements de ligne et de page ainsi que les transitions vers des segments ordinaires. Vérifier qu’aucun style compatible ne disparaît au profit d’un autre et que le texte extrait reste identique.
- Résultat attendu : Toutes les composantes compatibles des styles combinés sont conservées sur les segments attendus.
- Seuil : 100 % des combinaisons compatibles correctement restituées. Zéro perte de composante, propagation involontaire ou modification textuelle.
- Tolérance : Aucune tolérance sur la perte d’une composante compatible. TOL-003, TOL-004 et TOL-008 restent applicables selon les contrôles réalisés.
- Répétitions : Une exécution par variante applicable et combinaison supplémentaire approuvée, avec contrôle individuel de chaque composante.
- Preuves : Inventaires des combinaisons, inspections des polices et éléments graphiques, comparaisons textuelles et visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-082 — Signalement des styles non compatibles

- Identifiant : CRIT-082
- Intitulé : Signalement des styles non compatibles
- Domaine : T02 — Styles et mise en forme
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-076
- Corpus : CORPUS-009, CORPUS-023
- Variantes : STY-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les styles compatibles, règles d’héritage, unités, conversions, valeurs attendues et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-015, ORA-016, ORA-017
- Méthode : Construire indépendamment un inventaire des styles incompatibles et des conséquences attendues. Tester les styles inconnus, les valeurs hors périmètre et les combinaisons non prises en charge. Vérifier la détection avant génération, la localisation des passages concernés et leur inscription dans le rapport de compatibilité. Distinguer les adaptations autorisées, les dégradations nécessitant confirmation et les pertes obligatoires bloquantes. Tester l’acceptation et le refus des adaptations admissibles. Vérifier qu’aucune confirmation ne permet de contourner une interdiction bloquante. Contrôler les empreintes des sources et la préservation des destinations existantes.
- Résultat attendu : Les styles incompatibles sont détectés, localisés et déclarés. Les adaptations admissibles suivent les règles de confirmation et les pertes obligatoires entraînent un blocage.
- Seuil : 100 % des incompatibilités de référence détectées et déclarées. Zéro dégradation silencieuse, contournement de blocage ou modification des sources.
- Tolérance : Aucune tolérance sur les pertes obligatoires, les dégradations silencieuses et les contournements de confirmation ou de blocage.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire d’adaptation autorisée, refusée ou bloquante.
- Preuves : Inventaires des incompatibilités, rapports locaux, décisions de confirmation, contrôles de publication et empreintes des sources. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### T03 — Images et illustrations

#### CRIT-083 — Exportation des images PNG

- Identifiant : CRIT-083
- Intitulé : Exportation des images PNG
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-085
- Corpus : CORPUS-017, CORPUS-018
- Variantes : IMG-001, IMG-003
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-007, ORA-012, ORA-015, ORA-016
- Méthode : Construire des références indépendantes contenant des images PNG valides, opaques et transparentes. Vérifier le format réel, les dimensions, les caractéristiques graphiques et les empreintes des ressources originales. Exporter les documents selon le profil PDF-A5-SIMPLE-V1. Examiner les images incorporées et le rendu effectif des pages. Vérifier la restitution de la transparence sur le fond prévu, la visibilité des détails, les proportions et l’absence de troncature. Contrôler les empreintes des ressources après exportation.
- Résultat attendu : Toutes les images PNG compatibles sont correctement restituées dans le PDF, sans disparition, déformation ou modification des ressources originales.
- Seuil : 100 % des images PNG compatibles correctement exportées. Zéro disparition silencieuse, troncature involontaire ou modification des originaux.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Les adaptations graphiques doivent respecter les règles approuvées et ne pas masquer une perte obligatoire.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de transparence, dimensions ou positionnement.
- Preuves : Inventaires des images PNG, caractéristiques graphiques, inspections PDF, comparaisons visuelles et empreintes des originaux. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-084 — Exportation des images JPEG

- Identifiant : CRIT-084
- Intitulé : Exportation des images JPEG
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-086
- Corpus : CORPUS-017, CORPUS-018
- Variantes : IMG-002
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-007, ORA-012, ORA-015, ORA-016
- Méthode : Construire des références indépendantes contenant des images JPEG valides de dimensions compatibles. Vérifier leur format réel, leur décodage, leurs dimensions et leurs empreintes. Examiner les images incorporées au PDF et leur rendu effectif. Contrôler les proportions, la lisibilité des détails et l’absence de troncature. Identifier les transformations ou recompressions éventuellement nécessaires et vérifier leur conformité aux règles approuvées. Contrôler les ressources originales après exportation.
- Résultat attendu : Les images JPEG compatibles sont correctement restituées, sans dégradation silencieuse ni modification des originaux.
- Seuil : 100 % des images JPEG compatibles correctement exportées. Zéro disparition, déformation involontaire ou dégradation non déclarée.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Aucune nouvelle tolérance de compression ou de qualité graphique n’est introduite.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de dimensions, orientation ou transformation autorisée.
- Preuves : Inventaires des JPEG, caractéristiques originales, inspections des images PDF, comparaisons visuelles et empreintes. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-085 — Conservation des proportions des images

- Identifiant : CRIT-085
- Intitulé : Conservation des proportions des images
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-087
- Corpus : CORPUS-017, CORPUS-018
- Variantes : IMG-004, IMG-005, IMG-006, IMG-007, IMG-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-007, ORA-012, ORA-015
- Méthode : Construire des références indépendantes contenant des images portrait, paysage, carrées, larges et hautes. Déterminer leurs dimensions et rapports largeur sur hauteur attendus en tenant compte de l’orientation applicable. Calculer indépendamment les dimensions de restitution compatibles avec le profil. Mesurer les dimensions effectives des images dans le PDF en tenant compte des transformations géométriques. Vérifier que le redimensionnement conserve les proportions et ne provoque ni étirement ni compression directionnelle involontaire.
- Résultat attendu : Les images compatibles conservent leurs proportions lors de leur adaptation aux dimensions de composition.
- Seuil : 100 % des proportions compatibles préservées selon les règles et tolérances approuvées. Zéro déformation involontaire.
- Tolérance : TOL-003 pour les dimensions géométriques mesurées. Aucune nouvelle tolérance de rapport de proportions n’est introduite.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de redimensionnement.
- Preuves : Dimensions originales, rapports de proportions, calculs indépendants, dimensions PDF mesurées et comparaisons visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-086 — Adaptation des images aux dimensions de la page

- Identifiant : CRIT-086
- Intitulé : Adaptation des images aux dimensions de la page
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-088
- Corpus : CORPUS-018
- Variantes : IMG-007, IMG-008, IMG-009
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-006, ORA-007, ORA-008, ORA-012, ORA-015
- Méthode : Construire des références indépendantes contenant des images larges, hautes et proches du bas de page. Déterminer la zone de composition applicable au profil PDF-A5-SIMPLE-V1, dont les dimensions nominales sont de 118 mm sur 172 mm. Calculer les dimensions maximales compatibles en tenant compte de l’espace réellement disponible. Vérifier le redimensionnement proportionnel et le déplacement vers une autre page lorsque nécessaire. Mesurer les limites des images et examiner les pages voisines. Vérifier l’absence de débordement, de troncature et de chevauchement involontaire.
- Résultat attendu : Les images compatibles sont intégralement visibles dans la zone de composition applicable, avec leurs proportions préservées.
- Seuil : 100 % des images compatibles contenues dans la zone de composition. Zéro débordement, troncature ou chevauchement involontaire.
- Tolérance : TOL-003 pour les mesures géométriques. Cette tolérance ne constitue pas une autorisation de débordement.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de limite de page ou de redimensionnement.
- Preuves : Dimensions de composition, calculs de redimensionnement, coordonnées PDF, mesures et observations des pages. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-087 — Conservation de l’ordre des images

- Identifiant : CRIT-087
- Intitulé : Conservation de l’ordre des images
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-089
- Corpus : CORPUS-017, CORPUS-018, CORPUS-019
- Variantes : IMG-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-002, ORA-003, ORA-012, ORA-015
- Méthode : Construire indépendamment des documents contenant plusieurs images distinctes, consécutives ou séparées par des blocs textuels. Établir la séquence attendue des illustrations et de leurs blocs voisins. Examiner leur ordre effectif dans le PDF en tenant compte des changements de page et de la disposition visuelle. Ne pas assimiler l’ordre interne des objets PDF à l’ordre de lecture. Vérifier que chaque occurrence attendue est présente à sa position logique, sans permutation, suppression ou duplication involontaire.
- Résultat attendu : L’ordre logique des illustrations et leur position relative aux blocs narratifs sont préservés.
- Seuil : 100 % des occurrences compatibles présentes dans l’ordre attendu. Zéro permutation, suppression ou duplication involontaire.
- Tolérance : Aucune tolérance sur l’ordre logique, les suppressions ou les duplications involontaires.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire comprenant des illustrations réparties entre plusieurs pages.
- Preuves : Séquences indépendantes des illustrations, inventaires des occurrences, positions PDF et comparaisons de l’ordre de lecture. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-088 — Conservation des légendes des images

- Identifiant : CRIT-088
- Intitulé : Conservation des légendes des images
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-090
- Corpus : CORPUS-019
- Variantes : IMG-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-007, ORA-012, ORA-015
- Méthode : Construire des références indépendantes contenant des images avec des légendes courtes, longues et multilignes. Établir le texte exact des légendes et leurs associations aux illustrations. Comparer le texte extrait du PDF à la référence indépendante. Examiner les positions relatives des images et légendes, notamment aux limites de page. Vérifier que chaque légende reste lisible et correctement associée à son illustration selon les règles de composition approuvées. Détecter les omissions, duplications, associations incorrectes et troncatures.
- Résultat attendu : Toutes les légendes compatibles sont intégralement conservées et correctement associées aux illustrations correspondantes.
- Seuil : 100 % du texte exportable des légendes et des associations attendues préservés. Zéro perte, permutation, duplication ou troncature involontaire.
- Tolérance : Aucune tolérance sur les pertes textuelles et les associations incorrectes. TOL-003 pour les mesures géométriques applicables.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de légende multiligne ou proche d’une limite de page.
- Preuves : Textes de référence, associations image-légende, extractions PDF, positions mesurées et observations visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-089 — Gestion des images manquantes

- Identifiant : CRIT-089
- Intitulé : Gestion des images manquantes
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-091
- Corpus : CORPUS-020, CORPUS-023
- Variantes : IMG-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-012, ORA-016, ORA-017, ORA-019
- Méthode : Construire des références indépendantes comportant des associations vers des ressources graphiques absentes. Tester les ressources absentes dès la préparation et celles devenues indisponibles avant leur utilisation. Vérifier la détection, la localisation et le signalement explicite de chaque ressource concernée. Contrôler la classification de compatibilité et le blocage des pertes obligatoires. Vérifier qu’aucun téléchargement externe ni remplacement silencieux n’est déclenché. Contrôler la préservation des sources et des destinations existantes.
- Résultat attendu : Les images manquantes sont détectées et déclarées. Les pertes obligatoires empêchent la publication.
- Seuil : 100 % des ressources manquantes de référence détectées et signalées. Zéro disparition silencieuse, accès externe non autorisé ou publication comportant une perte obligatoire.
- Tolérance : Aucune tolérance sur les omissions de détection, les pertes obligatoires ou les transmissions externes.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire d’absence initiale ou d’indisponibilité ultérieure.
- Preuves : Inventaires des ressources absentes, rapports locaux, résultats de blocage, contrôles réseau et empreintes disponibles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-090 — Gestion des images corrompues

- Identifiant : CRIT-090
- Intitulé : Gestion des images corrompues
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-092
- Corpus : CORPUS-020, CORPUS-023
- Variantes : IMG-013, IMG-014
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-012, ORA-016, ORA-017, ORA-018
- Méthode : Construire des références indépendantes contenant des images tronquées, corrompues, non décodables ou portant une extension trompeuse. Vérifier la détection du format réel indépendamment du nom du fichier. Contrôler la validation des ressources et les erreurs de décodage dans les limites de sécurité approuvées. Vérifier le signalement des ressources invalides et distinguer une extension incorrecte d’une corruption effective. Contrôler le traitement selon les règles de compatibilité et le blocage des pertes obligatoires. Vérifier l’absence de publication invalide et de modification des ressources originales.
- Résultat attendu : Les ressources graphiques invalides et les incohérences de format sont détectées et traitées conformément aux règles approuvées.
- Seuil : 100 % des corruptions et incohérences de référence détectées. Zéro acceptation silencieuse d’une ressource invalide, perte obligatoire publiée ou modification des originaux.
- Tolérance : Aucune tolérance sur l’acceptation silencieuse des ressources invalides ou le contournement des blocages obligatoires.
- Répétitions : Une exécution par variante applicable et scénario supplémentaire de corruption, décodage impossible ou incohérence de format.
- Preuves : Inventaires des ressources invalides, résultats de détection du format, erreurs de décodage, rapports et contrôles de publication. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-091 — Protection des ressources graphiques originales

- Identifiant : CRIT-091
- Intitulé : Protection des ressources graphiques originales
- Domaine : T03 — Images et illustrations
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-093
- Corpus : CORPUS-017, CORPUS-018, CORPUS-019, CORPUS-020, CORPUS-021
- Variantes : IMG-001, IMG-002, IMG-003, IMG-004, IMG-005, IMG-006, IMG-007, IMG-008, IMG-009, IMG-010, IMG-011, IMG-012, IMG-013, IMG-014, IMG-015
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-012, ORA-016, ORA-017, ORA-020
- Méthode : Établir indépendamment un inventaire des ressources graphiques originales, de leurs chemins, dimensions, tailles et empreintes SHA-256. Exécuter les scénarios applicables d’exportation, de conversion, de redimensionnement, d’erreur et d’annulation. Vérifier que les transformations utilisent uniquement des représentations dérivées ou des espaces temporaires autorisés. Comparer les empreintes avant et après chaque scénario. Vérifier que les ressources absentes ne sont pas créées silencieusement et que les ressources invalides ne sont pas réparées directement. Contrôler également la préservation des originaux après récupération.
- Résultat attendu : Les ressources originales restent intactes pendant et après les opérations graphiques, y compris en cas d’échec ou d’annulation.
- Seuil : 100 % des empreintes des ressources originales existantes préservées. Zéro modification, suppression, remplacement ou création silencieuse d’une ressource originale.
- Tolérance : Aucune tolérance sur les modifications non autorisées des ressources originales.
- Répétitions : Une exécution par variante applicable, complétée par les campagnes d’interruption et de récupération prévues par le protocole. Les variantes complémentaires restent soumises à leur applicabilité.
- Preuves : Inventaires avant et après exportation, empreintes SHA-256, contrôles des espaces temporaires et résultats de récupération. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-092 — Prise en charge des formats graphiques supplémentaires

- Identifiant : CRIT-092
- Intitulé : Prise en charge des formats graphiques supplémentaires
- Domaine : T03 — Images et illustrations
- Classification : C — Complémentaire
- Fonctionnalités : EXP-PDF-094
- Corpus : CORPUS-021, CORPUS-023
- Variantes : IMG-015
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les formats compatibles, ressources, règles de conversion, limites graphiques, oracles et méthodes de mesure doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-007, ORA-012, ORA-015, ORA-016, ORA-018
- Méthode : Définir avant expérimentation les formats graphiques supplémentaires candidats et leurs conditions de prise en charge. Vérifier les licences, les décodeurs, les limites de ressources et les risques de contenu actif. Construire des références indépendantes pour chaque format retenu. Tester uniquement les conversions locales autorisées et examiner le résultat graphique dans le PDF. Vérifier les proportions, la visibilité, les rapports de compatibilité et les empreintes des originaux. En cas de format non retenu ou non compatible, appliquer les règles de signalement et de blocage obligatoires.
- Résultat attendu : Les formats supplémentaires retenus peuvent être exportés ou convertis localement selon les règles approuvées, sans affaiblissement des garanties obligatoires.
- Seuil : 100 % des formats supplémentaires déclarés compatibles correctement traités dans leur périmètre approuvé. Zéro perte obligatoire, contenu actif interdit, modification des originaux ou transmission externe.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Aucune nouvelle tolérance graphique ou exception de sécurité n’est introduite.
- Répétitions : Une exécution par format supplémentaire retenu et scénario applicable. Toute non-applicabilité doit être justifiée et approuvée.
- Preuves : Liste des formats retenus, licences, résultats de conversion locale, inspections PDF, comparaisons visuelles et empreintes. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

Les groupes T01 à T03 sont intégralement rédigés.

### 15.3. Critères de pagination et de conformité PDF

À rédiger en A.06.04.

##### P01 — Format et géométrie des pages

#### CRIT-093 — Respect du format A5 de 148 × 210 mm

- Identifiant : CRIT-093
- Intitulé : Respect du format A5 de 148 × 210 mm
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-047
- Corpus : CORPUS-001, CORPUS-012, CORPUS-034
- Variantes : PAG-004, PAG-005, PAG-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-006, ORA-007, ORA-014
- Méthode : Construire des documents fictifs compatibles comportant une ou plusieurs pages. Exporter selon le profil PDF-A5-SIMPLE-V1. Examiner indépendamment les dimensions effectives de chaque page PDF, en tenant compte des unités, des transformations, des rotations et des zones de page applicables. Convertir les mesures en millimètres selon la relation 72 points PDF pour 25,4 mm. Comparer chaque largeur et chaque hauteur aux dimensions nominales du format A5. Ajouter des scénarios de dimensions incorrectes pour vérifier leur détection.
- Résultat attendu : Toutes les pages générées respectent les dimensions nominales du format A5. Les dimensions incompatibles sont détectées avant publication.
- Seuil : 100 % des pages conformes à 148 × 210 mm selon TOL-001 et TOL-002. Zéro publication de document présentant des dimensions non conformes.
- Tolérance : TOL-001 : largeur nominale de 148 mm avec une tolérance de ±0,5 mm. TOL-002 : hauteur nominale de 210 mm avec une tolérance de ±0,5 mm.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de dimensions incorrectes. Mesurer toutes les pages de chaque document.
- Preuves : Dimensions attendues, propriétés PDF, mesures indépendantes de chaque page, conversions et résultats de détection. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-094 — Respect de l’orientation portrait

- Identifiant : CRIT-094
- Intitulé : Respect de l’orientation portrait
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-048
- Corpus : CORPUS-001, CORPUS-012, CORPUS-018
- Variantes : PAG-004, PAG-005, PAG-017
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-006, ORA-007, ORA-014, ORA-015
- Méthode : Exporter des références fictives comportant du texte et des illustrations de différentes orientations. Examiner les dimensions effectives et les paramètres de rotation de chaque page PDF. Vérifier que la présentation effective demeure en orientation portrait et que les illustrations en paysage ne provoquent pas de changement involontaire de format. Ajouter des scénarios de pages en paysage et de rotations incompatibles. Contrôler leur détection avant publication.
- Résultat attendu : Toutes les pages restent en orientation portrait, indépendamment de l’orientation des éléments qu’elles contiennent.
- Seuil : 100 % des pages en orientation portrait. Zéro page en paysage ou présentant une rotation incompatible avec le profil.
- Tolérance : TOL-001 et TOL-002 pour les dimensions mesurées. Aucune tolérance sur une orientation effective incompatible.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de rotation ou d’orientation incorrecte.
- Preuves : Dimensions effectives, propriétés de rotation, observations visuelles et résultats des contrôles d’orientation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-095 — Application des marges fixes

- Identifiant : CRIT-095
- Intitulé : Application des marges fixes
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-049
- Corpus : CORPUS-011, CORPUS-012, CORPUS-013
- Variantes : PAG-014, PAG-015, PAG-016, PAG-020, PAG-021
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-006, ORA-007, ORA-008, ORA-015
- Méthode : Construire des références indépendantes permettant de mesurer les limites de la zone principale de composition. Calculer les marges nominales du profil, soit 18 mm en haut, 20 mm en bas et 15 mm à gauche et à droite. Vérifier les paramètres réellement appliqués et mesurer les positions des éléments de référence dans le PDF. Distinguer les marges de composition des espaces supplémentaires dus aux retraits, aux espacements et aux métriques typographiques. Vérifier séparément les zones réservées aux en-têtes et pieds de page, sans leur attribuer de dimensions non encore approuvées.
- Résultat attendu : Les quatre marges du profil sont correctement appliquées. Les zones réservées aux éléments périphériques ne réduisent pas silencieusement la zone principale.
- Seuil : 100 % des marges conformes aux valeurs nominales du profil selon TOL-003. Zéro intrusion involontaire du contenu principal dans les zones réservées.
- Tolérance : TOL-003 : 0,25 mm pour les mesures géométriques. Cette tolérance ne constitue pas une autorisation de débordement réel.
- Répétitions : Une exécution par variante applicable et par scénario de mesure de chacune des quatre marges.
- Preuves : Configuration de composition, calculs indépendants, positions des éléments de référence et mesures des quatre marges. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-096 — Respect de la zone de composition

- Identifiant : CRIT-096
- Intitulé : Respect de la zone de composition
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-050
- Corpus : CORPUS-012, CORPUS-015, CORPUS-018
- Variantes : PAG-004, PAG-014, PAG-015, PAG-016, PAG-017, PAG-018
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-006, ORA-007, ORA-008, ORA-015
- Méthode : Calculer indépendamment la zone principale nominale du profil, soit 118 mm de largeur et 172 mm de hauteur. Construire des documents contenant des paragraphes, titres, tableaux et illustrations proches de ses limites. Mesurer les positions et dimensions effectives des éléments dans le PDF. Examiner leurs transformations, zones de découpage et limites visibles. Vérifier que le contenu principal reste dans la zone prévue et que les éléments périphériques respectent leurs propres zones autorisées.
- Résultat attendu : Tous les éléments compatibles sont intégralement contenus dans leur zone de composition autorisée.
- Seuil : 100 % des éléments compatibles contenus dans leur zone autorisée. Zone principale nominale de 118 × 172 mm. Zéro débordement ou troncature involontaire.
- Tolérance : TOL-003 pour les mesures géométriques et TOL-006 pour les troncatures réelles. Aucune autorisation de débordement.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de positionnement aux limites de composition.
- Preuves : Calculs de la zone principale, coordonnées PDF, mesures des éléments et observations des limites de composition. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-097 — Application du fond blanc

- Identifiant : CRIT-097
- Intitulé : Application du fond blanc
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-051
- Corpus : CORPUS-001, CORPUS-009, CORPUS-017
- Variantes : STY-012, IMG-003
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-012, ORA-015
- Méthode : Construire des documents fictifs comportant du texte, des couleurs compatibles et des illustrations transparentes. Vérifier que le profil impose un fond de page blanc indépendamment du thème de l’interface. Examiner le rendu dans un lecteur PDF local configuré sans inversion de couleurs. Contrôler les zones de fond non occupées par des éléments graphiques et distinguer le fond général des couleurs intentionnelles du contenu. Ajouter un scénario de génération depuis une interface sombre.
- Résultat attendu : Le fond de composition est blanc sur toutes les pages, indépendamment du thème de l’application. Les couleurs intentionnelles compatibles restent préservées.
- Seuil : 100 % des pages présentent le fond blanc attendu. Zéro application involontaire du thème de l’interface au fond du PDF.
- Tolérance : Aucune substitution intentionnelle du fond blanc par une autre couleur. La méthode de mesure colorimétrique doit être définie avant expérimentation.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de thème clair ou sombre.
- Preuves : Paramètres de fond, inspections des propriétés graphiques, rendus locaux et comparaisons visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-098 — Respect des dimensions des éléments

- Identifiant : CRIT-098
- Intitulé : Respect des dimensions des éléments
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-052
- Corpus : CORPUS-009, CORPUS-011, CORPUS-015, CORPUS-018
- Variantes : STY-011, STY-013, STY-014, STY-015, TBL-012, IMG-007, IMG-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-005, ORA-007, ORA-011, ORA-012, ORA-015
- Méthode : Construire des références indépendantes comportant des éléments textuels et graphiques de dimensions connues. Calculer les dimensions attendues après les conversions d’unités et les adaptations autorisées par le profil. Mesurer les tailles de caractères, espacements, retraits, dimensions de tableaux et dimensions d’illustrations dans le PDF. Tenir compte des transformations et des métriques propres aux polices. Vérifier que les adaptations nécessaires sont conformes aux règles de compatibilité et que les limitations sont déclarées.
- Résultat attendu : Les dimensions des éléments compatibles correspondent aux dimensions attendues après application des transformations autorisées.
- Seuil : 100 % des dimensions mesurables conformes aux références approuvées. Zéro redimensionnement incompatible ou déformation involontaire.
- Tolérance : TOL-003 pour les mesures géométriques applicables. Aucune nouvelle tolérance typographique ou graphique n’est introduite.
- Répétitions : Une exécution par variante applicable et par catégorie de dimension mesurée.
- Preuves : Dimensions sources, conversions indépendantes, dimensions attendues, mesures PDF et rapports de compatibilité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-099 — Absence de débordement horizontal

- Identifiant : CRIT-099
- Intitulé : Absence de débordement horizontal
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-053
- Corpus : CORPUS-008, CORPUS-012, CORPUS-015, CORPUS-016, CORPUS-018
- Variantes : PAG-002, PAG-015, PAG-016, TBL-012, TBL-013, IMG-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-007, ORA-011, ORA-012, ORA-015
- Méthode : Construire des références indépendantes contenant des mots longs, des lignes proches des marges latérales, des tableaux larges et des illustrations de grandes dimensions. Vérifier les mécanismes autorisés de retour à la ligne et de redimensionnement. Mesurer les limites horizontales effectives du contenu et examiner les zones de découpage. Comparer le texte exportable à la référence pour détecter les caractères masqués ou supprimés. Tester également des situations incompatibles nécessitant un blocage ou un rapport de limitation.
- Résultat attendu : Aucun élément compatible ne déborde horizontalement de sa zone autorisée. Les incompatibilités sont détectées sans suppression silencieuse du contenu.
- Seuil : Zéro débordement horizontal involontaire. Zéro troncature réelle. 100 % du texte exportable préservé.
- Tolérance : TOL-003 pour la mesure géométrique uniquement. TOL-004 et TOL-006 pour les pertes textuelles et troncatures. Aucun débordement réel autorisé.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de dépassement horizontal.
- Preuves : Coordonnées horizontales, limites de composition, extractions textuelles, rapports de limitation et inspections visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-100 — Absence de débordement vertical

- Identifiant : CRIT-100
- Intitulé : Absence de débordement vertical
- Domaine : P01 — Format et géométrie des pages
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-054
- Corpus : CORPUS-008, CORPUS-012, CORPUS-015, CORPUS-016, CORPUS-018
- Variantes : PAG-001, PAG-004, PAG-005, PAG-014, PAG-017, PAG-018, TBL-014, IMG-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les méthodes de mesure, transformations géométriques, références indépendantes et paramètres de composition doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-007, ORA-008, ORA-011, ORA-012, ORA-015
- Méthode : Construire des références indépendantes contenant des paragraphes longs, des tableaux multipages et des illustrations proches de la limite basse de composition. Examiner les mécanismes de pagination, de fractionnement et de redimensionnement autorisés. Mesurer les limites verticales effectives du contenu sur toutes les pages. Contrôler les zones de découpage et les transitions entre pages. Comparer le texte exportable à la référence afin de détecter toute perte. Vérifier le traitement contrôlé des éléments trop hauts et le blocage des pertes obligatoires.
- Résultat attendu : Le contenu compatible reste intégralement visible dans les limites verticales autorisées. Les éléments incompatibles sont signalés et les pertes obligatoires empêchent la publication.
- Seuil : Zéro débordement vertical involontaire. Zéro troncature réelle. 100 % du texte exportable préservé.
- Tolérance : TOL-003 pour la mesure géométrique uniquement. TOL-004 et TOL-006 pour les pertes textuelles et troncatures. Aucun débordement réel autorisé.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de dépassement vertical ou de transition entre pages.
- Preuves : Coordonnées verticales, mesures des limites, observations des transitions, extractions textuelles et rapports de limitation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### P02 — Pagination et répartition du contenu

#### CRIT-101 — Pagination automatique

- Identifiant : CRIT-101
- Intitulé : Pagination automatique
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-055
- Corpus : CORPUS-008, CORPUS-012, CORPUS-015, CORPUS-034
- Variantes : PAG-001, PAG-004, PAG-005, PAG-011, PAG-018
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-006, ORA-007, ORA-008, ORA-015
- Méthode : Construire des documents fictifs de longueurs et de structures différentes, contenant notamment des paragraphes, des chapitres et des tableaux multipages. Générer les PDF selon le profil PDF-A5-SIMPLE-V1. Vérifier la création automatique des pages, la progression du contenu, les dimensions, les marges et les transitions entre pages. Comparer indépendamment le texte et son ordre logique avec les références attendues. Contrôler la terminaison de la pagination dans les limites techniques approuvées et détecter les situations de blocage ou de répétition involontaire.
- Résultat attendu : Le contenu compatible est automatiquement réparti sur les pages nécessaires, sans perte, duplication, inversion, débordement ni boucle de pagination.
- Seuil : 100 % du contenu exportable correctement réparti. Zéro perte textuelle, duplication involontaire ou boucle de pagination.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005 et TOL-006 pour les pertes, duplications et troncatures. Aucune dégradation obligatoire autorisée.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de pagination. Contrôler toutes les pages générées. Les répétitions de performance restent régies par les critères correspondants.
- Preuves : Références indépendantes, nombre de pages, dimensions, positions du contenu, comparaisons textuelles, transitions et résultats de terminaison. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-102 — Répartition des paragraphes entre les pages

- Identifiant : CRIT-102
- Intitulé : Répartition des paragraphes entre les pages
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-056
- Corpus : CORPUS-008, CORPUS-009, CORPUS-011, CORPUS-012
- Variantes : PAG-001, PAG-004, PAG-005, PAG-014
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-005, ORA-007, ORA-008, ORA-015
- Méthode : Construire des paragraphes fictifs dont les longueurs provoquent des coupures entre pages. Inclure des styles compatibles et des caractères significatifs proches des transitions. Comparer les fragments successifs avec la référence textuelle indépendante. Vérifier leur ordre logique, la conservation des styles et la visibilité intégrale des caractères. Distinguer les retours à la ligne introduits par la composition des séparations explicitement présentes dans le manuscrit.
- Résultat attendu : Les paragraphes compatibles sont répartis entre les pages sans modification de leur contenu, de leur ordre logique ou de leurs styles compatibles.
- Seuil : 100 % des paragraphes compatibles correctement répartis. Zéro caractère obligatoire perdu ou dupliqué.
- Tolérance : TOL-003 pour les mesures géométriques. TOL-004, TOL-005 et TOL-006 pour les pertes, duplications et troncatures. Aucune normalisation textuelle destructive autorisée.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de coupure de paragraphe. Examiner toutes les transitions concernées.
- Preuves : Paragraphes de référence, fragments extraits, positions des coupures, comparaisons de styles et inspections visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-103 — Respect des sauts de page explicites

- Identifiant : CRIT-103
- Intitulé : Respect des sauts de page explicites
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-057
- Corpus : CORPUS-003, CORPUS-004, CORPUS-012
- Variantes : PAG-006, PAG-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-008, ORA-015
- Méthode : Construire des documents fictifs comportant des sauts de page explicites isolés et consécutifs. Identifier indépendamment les positions des sauts et les pages blanches intentionnelles attendues. Générer les PDF et vérifier la correspondance entre les sauts compatibles demandés et les transitions effectivement produites. Contrôler les interactions entre sauts explicites et pagination automatique. Vérifier que les sauts ne sont ni ignorés ni multipliés involontairement.
- Résultat attendu : Les sauts de page explicites compatibles sont respectés. Les pages blanches intentionnelles sont distinguées des pages blanches générées par erreur.
- Seuil : 100 % des sauts de page explicites compatibles respectés. Zéro saut obligatoire ignoré et zéro saut supplémentaire involontaire.
- Tolérance : Aucune tolérance sur la présence et l’ordre des sauts de page explicites compatibles. TOL-004 et TOL-005 pour les pertes et duplications textuelles.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire combinant sauts explicites et pagination automatique.
- Preuves : Inventaire des sauts attendus, positions des transitions, pages intentionnellement blanches et comparaisons structurelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-104 — Début de chapitre sur une nouvelle page

- Identifiant : CRIT-104
- Intitulé : Début de chapitre sur une nouvelle page
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-058
- Corpus : CORPUS-002, CORPUS-003, CORPUS-004, CORPUS-012
- Variantes : PAG-008, PAG-009, PAG-010, PAG-011
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-007, ORA-008, ORA-015
- Méthode : Construire des documents fictifs comportant plusieurs chapitres vides, courts et longs. Déterminer indépendamment leur ordre et les positions attendues de leurs débuts conformément au profil. Générer les PDF et vérifier que chaque chapitre exporté commence sur une nouvelle page. Contrôler le premier chapitre, les chapitres consécutifs et les situations dans lesquelles un saut explicite coïncide avec un changement de chapitre. Appliquer les règles approuvées de traitement des chapitres vides sans introduire de page supplémentaire involontaire.
- Résultat attendu : Chaque chapitre exporté commence sur une nouvelle page. L’ordre narratif et les règles de traitement des chapitres vides sont respectés.
- Seuil : 100 % des débuts de chapitres exportés sur une nouvelle page. Zéro page supplémentaire involontaire.
- Tolérance : Aucune tolérance sur les débuts de chapitres exportés. TOL-003 pour les mesures de positionnement uniquement.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de combinaison entre changement de chapitre et saut explicite.
- Preuves : Inventaire des chapitres, ordre attendu, pages de début, positions des titres et analyse des pages supplémentaires. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-105 — Gestion des paragraphes longs

- Identifiant : CRIT-105
- Intitulé : Gestion des paragraphes longs
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-059
- Corpus : CORPUS-008, CORPUS-012, CORPUS-034
- Variantes : PAG-004, PAG-005
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-003, ORA-007, ORA-008, ORA-015
- Méthode : Construire des paragraphes fictifs occupant exactement une page, dépassant légèrement une page et occupant plusieurs pages successives. Inclure des caractères distinctifs au début, au milieu et à la fin des paragraphes afin de faciliter les comparaisons indépendantes. Vérifier la progression de la pagination, la visibilité intégrale du contenu et la conservation de son ordre. Contrôler les limites techniques approuvées sans introduire de restriction arbitraire supplémentaire.
- Résultat attendu : Les paragraphes longs compatibles sont intégralement exportés et répartis sur les pages nécessaires.
- Seuil : 100 % du texte compatible préservé. Zéro troncature, débordement, duplication ou suppression involontaire.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005 et TOL-006 pour les pertes, duplications et troncatures.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de longueur de paragraphe.
- Preuves : Longueurs des paragraphes, références textuelles, nombre de pages, positions des fragments et comparaisons intégrales. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-106 — Gestion des mots exceptionnellement longs

- Identifiant : CRIT-106
- Intitulé : Gestion des mots exceptionnellement longs
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-060
- Corpus : CORPUS-007, CORPUS-008, CORPUS-012
- Variantes : PAG-002, PAG-015, PAG-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-004, ORA-007, ORA-008, ORA-015, ORA-016
- Méthode : Construire des mots et des séquences textuelles fictives dépassant la largeur de composition disponible. Inclure des caractères accentués et des séquences Unicode compatibles. Vérifier les mécanismes autorisés de retour visuel à la ligne. Comparer les caractères exportés avec les références indépendantes en distinguant les retours de composition des caractères réellement présents dans le manuscrit. Examiner les limites horizontales et vérifier que le document source reste inchangé. Contrôler le traitement des situations incompatibles sans suppression silencieuse.
- Résultat attendu : Les mots exceptionnellement longs compatibles restent intégralement visibles et extractibles, sans modification de leur contenu source.
- Seuil : Zéro débordement horizontal. 100 % des caractères exportables préservés. Zéro insertion, suppression ou duplication textuelle non autorisée.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005 et TOL-006 pour les pertes, duplications et troncatures. Aucun débordement réel autorisé.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de longueur ou de composition Unicode.
- Preuves : Séquences de référence, positions des retours visuels, mesures horizontales, comparaisons Unicode et contrôles d’intégrité source. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-107 — Absence de texte tronqué

- Identifiant : CRIT-107
- Intitulé : Absence de texte tronqué
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-061
- Corpus : CORPUS-008, CORPUS-012, CORPUS-015, CORPUS-016, CORPUS-018, CORPUS-025
- Variantes : PAG-001, PAG-002, PAG-005, PAG-014, PAG-015, PAG-016, PAG-017, PAG-018
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-002, ORA-007, ORA-008, ORA-011, ORA-014, ORA-015
- Méthode : Construire des documents fictifs comportant du texte proche des limites de composition et des transitions entre pages. Inclure des tableaux et des illustrations susceptibles de réduire l’espace disponible. Comparer indépendamment le texte extrait avec la référence. Examiner les coordonnées des glyphes, les transformations, les zones de découpage et le rendu visible. Ajouter des PDF volontairement défectueux comportant du texte partiellement masqué ou tronqué, y compris lorsque leur extraction textuelle reste correcte. Vérifier que ces défauts empêchent la publication.
- Résultat attendu : Le texte exportable est intégralement visible, sélectionnable et extractible. Les troncatures réelles sont détectées avant publication.
- Seuil : Zéro caractère obligatoire perdu. Zéro troncature réelle. Zéro publication de PDF présentant une troncature obligatoire.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004 : zéro caractère obligatoire perdu. TOL-006 : zéro troncature réelle.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de troncature. Contrôler toutes les pages et zones concernées.
- Preuves : Références textuelles, extractions indépendantes, coordonnées des glyphes, zones de découpage, inspections visuelles et résultats de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-108 — Absence de chevauchement involontaire

- Identifiant : CRIT-108
- Intitulé : Absence de chevauchement involontaire
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-062
- Corpus : CORPUS-009, CORPUS-012, CORPUS-013, CORPUS-015, CORPUS-018, CORPUS-025
- Variantes : PAG-003, PAG-012, PAG-013, PAG-017, PAG-018, PAG-020, PAG-021, PAG-023
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-005, ORA-007, ORA-008, ORA-011, ORA-012, ORA-015
- Méthode : Construire des documents fictifs combinant paragraphes, titres, séparateurs de scènes, tableaux, illustrations, en-têtes et pieds de page. Examiner indépendamment les positions, limites visibles et transformations des éléments. Détecter les intersections provoquant des superpositions involontaires. Distinguer les chevauchements réels des intersections de rectangles englobants qui ne masquent aucun contenu et des superpositions intentionnelles autorisées par les styles compatibles. Ajouter des références volontairement défectueuses et vérifier leur détection avant publication.
- Résultat attendu : Aucun chevauchement involontaire ne masque ou ne perturbe le contenu. Les superpositions intentionnelles autorisées ne sont pas assimilées à des anomalies.
- Seuil : Zéro chevauchement involontaire. Zéro publication de document présentant un chevauchement non conforme.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-007 : zéro chevauchement involontaire.
- Répétitions : Une exécution par variante applicable et par catégorie supplémentaire de chevauchement volontairement introduit.
- Preuves : Coordonnées des éléments, intersections détectées, inspections visuelles, justification des superpositions autorisées et résultats de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-109 — Absence de pages blanches involontaires

- Identifiant : CRIT-109
- Intitulé : Absence de pages blanches involontaires
- Domaine : P02 — Pagination et répartition du contenu
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-063
- Corpus : CORPUS-002, CORPUS-003, CORPUS-012, CORPUS-025
- Variantes : PAG-006, PAG-007, PAG-008, PAG-009, PAG-010, PAG-011, PAG-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-002, ORA-003, ORA-008, ORA-014, ORA-015
- Méthode : Construire des documents fictifs comportant des sauts explicites, des chapitres vides, des chapitres courts et des chapitres longs. Déterminer indépendamment les pages intentionnellement blanches attendues selon les règles approuvées. Générer les PDF et examiner toutes les pages, en distinguant le contenu principal des éléments périphériques tels que les numéros de page. Vérifier les interactions entre pagination automatique, changements de chapitres et sauts explicites. Ajouter des références comportant des pages blanches involontaires et contrôler leur détection.
- Résultat attendu : Aucune page blanche involontaire n’est produite. Les pages intentionnellement blanches autorisées restent préservées.
- Seuil : Zéro page blanche involontaire. 100 % des pages intentionnellement blanches compatibles préservées.
- Tolérance : Aucune tolérance sur les pages blanches involontaires. Les pages intentionnellement blanches autorisées ne constituent pas des anomalies.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de page blanche intentionnelle ou involontaire.
- Preuves : Inventaire des pages, références des sauts explicites, classification des pages blanches et résultats des inspections. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-110 — Gestion élémentaire des veuves et orphelines

- Identifiant : CRIT-110
- Intitulé : Gestion élémentaire des veuves et orphelines
- Domaine : P02 — Pagination et répartition du contenu
- Classification : C — Complémentaire
- Fonctionnalités : EXP-PDF-064
- Corpus : CORPUS-008, CORPUS-011, CORPUS-012
- Variantes : PAG-024
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles de pagination, références indépendantes, méthodes de mesure et conditions de qualification des exceptions doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-007, ORA-008, ORA-015
- Méthode : Construire des paragraphes fictifs dont les positions provoquent des premières lignes isolées en bas de page ou des dernières lignes isolées en haut de page. Vérifier la gestion élémentaire des veuves et orphelines selon le seuil approuvé de deux lignes minimum de chaque côté d’une coupure lorsque la composition le permet. Distinguer les situations corrigibles des situations contraintes par un saut explicite, la longueur du paragraphe ou une autre règle obligatoire. Comparer le texte et les positions des lignes avant et après application du mécanisme. Documenter les exceptions et vérifier que la correction ne compromet aucun critère obligatoire.
- Résultat attendu : Les veuves et orphelines corrigibles sont évitées. Les exceptions sont justifiées et ne provoquent aucune dégradation obligatoire.
- Seuil : Deux lignes minimum de chaque côté d’une coupure de paragraphe lorsque la composition le permet. 100 % des situations corrigibles conformes à ce seuil. Zéro dégradation d’un critère obligatoire.
- Tolérance : Les exceptions doivent être objectivement justifiées et documentées. TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005 et TOL-006 restent intégralement applicables.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de veuve, d’orpheline ou de contrainte de composition.
- Preuves : Positions des lignes, nombre de lignes de chaque côté des coupures, comparaisons textuelles, inspections visuelles et justification des exceptions. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### P03 — En-têtes, pieds de page et numérotation

#### CRIT-111 — Génération d’un en-tête simple

- Identifiant : CRIT-111
- Intitulé : Génération d’un en-tête simple
- Domaine : P03 — En-têtes, pieds de page et numérotation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-095
- Corpus : CORPUS-013
- Variantes : PAG-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles d’affichage, zones réservées, références indépendantes, méthodes de mesure et conditions de personnalisation doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-007, ORA-008, ORA-015
- Méthode : Construire des documents fictifs comportant plusieurs pages et des configurations avec en-tête activé ou désactivé. Définir indépendamment le texte autorisé et les pages devant recevoir un en-tête. Générer les PDF et vérifier la présence, le contenu, la répétition, la lisibilité et le positionnement des en-têtes. Distinguer les éléments périphériques du texte narratif lors des comparaisons indépendantes. Vérifier que les informations privées non autorisées ne sont jamais intégrées aux en-têtes.
- Résultat attendu : Les en-têtes attendus sont correctement générés dans les zones réservées. Aucun en-tête involontaire ni contenu privé non autorisé n’est introduit.
- Seuil : 100 % des en-têtes attendus correctement générés. Zéro en-tête manquant, incorrect ou involontaire. Zéro information privée non autorisée.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005, TOL-006 et TOL-007 restent applicables. Aucune tolérance sur le contenu autorisé attendu.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire d’activation, de désactivation et de répétition sur plusieurs pages.
- Preuves : Configuration d’exportation, inventaire des en-têtes attendus et obtenus, comparaisons textuelles, mesures géométriques et inspections visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-112 — Génération d’un pied de page simple

- Identifiant : CRIT-112
- Intitulé : Génération d’un pied de page simple
- Domaine : P03 — En-têtes, pieds de page et numérotation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-096
- Corpus : CORPUS-013
- Variantes : PAG-021
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles d’affichage, zones réservées, références indépendantes, méthodes de mesure et conditions de personnalisation doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-007, ORA-008, ORA-015
- Méthode : Construire des documents fictifs comportant plusieurs pages et des configurations avec pied de page activé ou désactivé. Déterminer indépendamment les informations autorisées et les pages concernées. Générer les PDF et contrôler la présence, la fidélité, la répétition, la lisibilité et le positionnement des pieds de page. Vérifier leur séparation du contenu principal et l’absence de troncature, de débordement et d’informations privées non autorisées.
- Résultat attendu : Les pieds de page attendus sont correctement générés dans les zones inférieures réservées sans masquer le contenu principal.
- Seuil : 100 % des pieds de page attendus correctement générés. Zéro troncature ou débordement involontaire. Zéro information privée non autorisée.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005, TOL-006 et TOL-007 restent intégralement applicables.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire d’activation, de désactivation et de répétition sur plusieurs pages.
- Preuves : Configuration d’exportation, inventaire des pieds de page, comparaisons textuelles, mesures géométriques et inspections visuelles. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-113 — Numérotation automatique des pages

- Identifiant : CRIT-113
- Intitulé : Numérotation automatique des pages
- Domaine : P03 — En-têtes, pieds de page et numérotation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-097
- Corpus : CORPUS-013
- Variantes : PAG-019
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles d’affichage, zones réservées, références indépendantes, méthodes de mesure et conditions de personnalisation doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-007, ORA-008, ORA-014, ORA-015
- Méthode : Construire des documents fictifs comportant une ou plusieurs pages. Déterminer indépendamment les numéros attendus à partir de l’ordre physique des pages et des règles du profil approuvé. Générer les PDF sans saisie manuelle des numéros de page. Extraire et inspecter les numéros affichés, vérifier leur correspondance avec les pages réelles et leur positionnement dans les zones autorisées. Ajouter des références présentant des numéros absents ou incorrects afin de contrôler leur détection.
- Résultat attendu : Les numéros attendus sont automatiquement générés à partir de la pagination réelle et correctement positionnés.
- Seuil : 100 % des numéros attendus correctement générés. Zéro numéro incorrect ou manquant.
- Tolérance : Aucune tolérance sur la valeur des numéros attendus. TOL-003 pour les mesures géométriques uniquement. TOL-006 et TOL-007 restent applicables.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de pagination simple, multipage et de numérotation incorrecte.
- Preuves : Nombre physique de pages, inventaire indépendant des numéros attendus, numéros obtenus, mesures de positionnement et résultats de détection. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-114 — Continuité de la numérotation

- Identifiant : CRIT-114
- Intitulé : Continuité de la numérotation
- Domaine : P03 — En-têtes, pieds de page et numérotation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-098
- Corpus : CORPUS-003, CORPUS-012, CORPUS-013, CORPUS-015, CORPUS-017
- Variantes : PAG-006, PAG-007, PAG-008, PAG-009, PAG-010, PAG-011, PAG-018, PAG-019, PAG-022
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles d’affichage, zones réservées, références indépendantes, méthodes de mesure et conditions de personnalisation doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-002, ORA-008, ORA-014, ORA-015
- Méthode : Construire des documents fictifs comportant des changements de chapitre, des sauts de page explicites, des pages intentionnellement blanches, des tableaux multipages et des illustrations. Déterminer indépendamment la séquence de numérotation attendue selon le profil approuvé. Générer les PDF et comparer les numéros affichés avec cette séquence. Vérifier les transitions entre chapitres et les pages particulières. Introduire des références comportant des omissions, des duplications ou des réinitialisations involontaires et vérifier leur détection.
- Résultat attendu : La numérotation reste continue et conforme aux règles approuvées malgré les changements de structure et de pagination.
- Seuil : 100 % des pages respectent la séquence attendue. Zéro duplication, omission ou réinitialisation involontaire de la numérotation.
- Tolérance : Aucune tolérance sur la séquence de numérotation. Les éventuelles règles d’affichage particulières doivent être définies et approuvées avant expérimentation.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de transition, de duplication, d’omission ou de réinitialisation.
- Preuves : Inventaire des pages physiques, séquences attendues et obtenues, références des transitions documentaires et résultats de détection des anomalies. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-115 — Absence de chevauchement avec le texte

- Identifiant : CRIT-115
- Intitulé : Absence de chevauchement avec le texte
- Domaine : P03 — En-têtes, pieds de page et numérotation
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-099
- Corpus : CORPUS-008, CORPUS-012, CORPUS-013, CORPUS-015, CORPUS-017, CORPUS-019
- Variantes : PAG-014, PAG-017, PAG-018, PAG-020, PAG-021, PAG-023
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles d’affichage, zones réservées, références indépendantes, méthodes de mesure et conditions de personnalisation doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-007, ORA-008, ORA-015
- Méthode : Construire des documents fictifs comportant du texte, des titres, des illustrations, des légendes et des tableaux proches des limites de composition. Générer les PDF avec en-têtes, pieds de page et numérotation. Mesurer indépendamment les positions des éléments principaux et périphériques. Vérifier leur séparation, les intersections éventuelles et la lisibilité visuelle de toutes les pages concernées. Introduire des références présentant des chevauchements involontaires et contrôler leur détection ainsi que le blocage de leur publication.
- Résultat attendu : Les éléments périphériques restent dans leurs zones autorisées et ne masquent aucun contenu principal. Les chevauchements involontaires sont détectés avant publication.
- Seuil : Zéro chevauchement involontaire. Zéro publication d’un PDF présentant ce défaut.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-007 impose zéro chevauchement involontaire. La tolérance de mesure ne constitue jamais une autorisation de chevauchement réel.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de proximité des limites et de chevauchement volontairement introduit.
- Preuves : Coordonnées des éléments principaux et périphériques, intersections détectées, inspections visuelles et résultats de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-116 — Personnalisation élémentaire des en-têtes

- Identifiant : CRIT-116
- Intitulé : Personnalisation élémentaire des en-têtes
- Domaine : P03 — En-têtes, pieds de page et numérotation
- Classification : C — Complémentaire
- Fonctionnalités : EXP-PDF-100
- Corpus : CORPUS-013
- Variantes : PAG-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les règles d’affichage, zones réservées, références indépendantes, méthodes de mesure et conditions de personnalisation doivent être définies et approuvées avant expérimentation.
- Oracle : ORA-001, ORA-005, ORA-007, ORA-015
- Méthode : Évaluer les options complémentaires approuvées de personnalisation des en-têtes : activation ou désactivation, texte personnalisé autorisé, alignement à gauche, au centre ou à droite et tailles de police de 8, 9 ou 10 points. Définir indépendamment les résultats attendus pour chaque option et les combinaisons applicables. Générer les PDF et vérifier le contenu, les styles, le positionnement et la lisibilité. Vérifier le traitement des paramètres incompatibles et des textes trop longs. Contrôler que les options complémentaires ne provoquent aucune dégradation des critères obligatoires. Exclure les en-têtes avancés par chapitre, les variantes de pages paires et impaires et les ornements graphiques.
- Résultat attendu : Les paramètres complémentaires pris en charge sont correctement appliqués. Les limitations sont déclarées et aucun critère obligatoire n’est dégradé.
- Seuil : 100 % des paramètres complémentaires pris en charge correctement appliqués. Zéro dégradation d’un critère obligatoire.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. TOL-004, TOL-005, TOL-006 et TOL-007 restent applicables. Les limitations complémentaires doivent être documentées et ne peuvent justifier aucune perte obligatoire.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire couvrant chaque option approuvée, les combinaisons applicables et les paramètres incompatibles.
- Preuves : Configurations évaluées, paramètres attendus et obtenus, comparaisons textuelles, mesures typographiques et géométriques, inspections visuelles et limitations déclarées. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### P04 — Validation et conformité PDF

#### CRIT-117 — Vérification de la signature du fichier PDF

- Identifiant : CRIT-117
- Intitulé : Vérification de la signature du fichier PDF
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-117
- Corpus : CORPUS-001, CORPUS-025
- Variantes : PDF-003, PDF-004, PDF-005
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-014
- Méthode : Examiner indépendamment les premiers octets des fichiers générés et des références négatives. Vérifier la présence de la signature du format PDF, la version déclarée et sa compatibilité avec le profil retenu. Contrôler les fichiers vides, les fichiers dépourvus de signature et les fichiers non PDF portant une extension PDF. Distinguer explicitement la signature du format de fichier d’une signature numérique cryptographique. Vérifier qu’une signature correcte ne suffit jamais à autoriser la publication sans les autres contrôles obligatoires.
- Résultat attendu : Les signatures PDF valides sont reconnues et les signatures invalides sont rejetées. Aucun fichier non PDF n’est accepté sur la seule base de son extension.
- Seuil : 100 % des signatures valides reconnues et 100 % des signatures invalides du corpus rejetées.
- Tolérance : Aucune tolérance sur la validité de la signature du format. La présence d’une signature correcte ne dispense d’aucun autre contrôle obligatoire.
- Répétitions : Une exécution par variante applicable et par référence PDF valide du corpus retenu.
- Preuves : Résultats de lecture des signatures, versions détectées, classifications attendues et obtenues, décisions de rejet. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-118 — Validation de la structure PDF

- Identifiant : CRIT-118
- Intitulé : Validation de la structure PDF
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-118
- Corpus : CORPUS-001, CORPUS-025
- Variantes : PDF-001, PDF-004, PDF-006, PDF-007, PDF-008, PDF-009, PDF-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-014
- Méthode : Analyser indépendamment la structure des fichiers PDF avec les outils candidats qpdf, PDF.js et pdf-lib selon leurs responsabilités et capacités effectivement validées. Contrôler le catalogue, les objets, les références croisées, les flux, l’arbre des pages, les ressources référencées et les informations de fin de document. Introduire des fichiers tronqués, des objets invalides, des références incohérentes et des flux corrompus. Vérifier la détection des documents nécessitant une réparation. Ne jamais assimiler une réparation automatique à une validation du fichier original.
- Résultat attendu : Les documents valides satisfont les contrôles structurels obligatoires. Les structures invalides et les documents nécessitant une réparation sont détectés et rejetés.
- Seuil : 100 % des contrôles structurels obligatoires satisfaits. Zéro PDF structurellement invalide accepté.
- Tolérance : Aucune tolérance sur une invalidité structurelle obligatoire. Tout avertissement doit être analysé avant de conclure à la conformité.
- Répétitions : Une exécution par variante applicable et par référence structurellement valide du corpus retenu.
- Preuves : Rapports des validateurs, diagnostics structurels, codes de retour, anomalies détectées et décisions de rejet. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-119 — Vérification du nombre de pages

- Identifiant : CRIT-119
- Intitulé : Vérification du nombre de pages
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-119
- Corpus : CORPUS-001, CORPUS-003, CORPUS-012, CORPUS-013, CORPUS-025
- Variantes : PDF-009, PDF-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-008, ORA-014
- Méthode : Déterminer indépendamment le nombre physique de pages du document généré. Comparer le nombre de pages accessibles, les informations de l’arbre des pages et les références expérimentales lorsque le nombre exact de pages est déterminé indépendamment. Contrôler les documents monopages et multipages, les sauts de page explicites et les documents sans page. Ne pas imposer de nombre arbitraire lorsque la pagination dépend du moteur de composition.
- Résultat attendu : Le nombre de pages est cohérent avec la structure et la pagination effective du document. Les documents sans page et les incohérences sont détectés.
- Seuil : Zéro incohérence dans le nombre de pages. Aucun PDF sans page accepté.
- Tolérance : Aucune tolérance sur les incohérences de comptage. Le nombre exact de pages n’est imposé que lorsqu’une référence indépendante le détermine.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de pagination simple, multipage et incohérente.
- Preuves : Nombre de pages attendu lorsqu’il est déterminable, nombre de pages obtenu, inventaire des pages accessibles et diagnostics de cohérence. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-120 — Vérification des dimensions des pages

- Identifiant : CRIT-120
- Intitulé : Vérification des dimensions des pages
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-120
- Corpus : CORPUS-001, CORPUS-012, CORPUS-025
- Variantes : PDF-011, PDF-012, PDF-019
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-006, ORA-007, ORA-014
- Méthode : Mesurer indépendamment les dimensions physiques effectives de toutes les pages. Contrôler les zones de page, les unités PDF, les éventuelles rotations et leur incidence sur l’orientation effective. Comparer les dimensions au profil PDF-A5-SIMPLE-V1 de 148 × 210 mm en orientation portrait, soit environ 419,53 × 595,28 points PDF. Vérifier également la cohérence des zones autorisées de composition. Introduire des pages de dimensions incorrectes, des orientations incompatibles et des contenus hors zone.
- Résultat attendu : Toutes les pages respectent les dimensions et l’orientation du profil approuvé. Les pages incompatibles sont détectées.
- Seuil : 100 % des pages conformes aux dimensions et à l’orientation attendues, dans les limites de la tolérance dimensionnelle approuvée.
- Tolérance : Appliquer exclusivement la tolérance dimensionnelle définie dans le protocole. TOL-003 concerne les mesures géométriques et ne constitue pas une autorisation de débordement réel.
- Répétitions : Une exécution par variante applicable. Contrôle de toutes les pages de chaque document évalué.
- Preuves : Dimensions mesurées en points et millimètres, zones de page, rotations, orientations effectives et écarts constatés. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-121 — Extraction indépendante du texte

- Identifiant : CRIT-121
- Intitulé : Extraction indépendante du texte
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-121
- Corpus : CORPUS-001, CORPUS-003, CORPUS-004, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-014, CORPUS-015, CORPUS-019, CORPUS-025
- Variantes : PDF-013, PDF-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-003, ORA-004, ORA-011
- Méthode : Extraire le texte des fichiers PDF avec un composant indépendant du moteur de génération Chromium. Construire les références attendues à partir de la source RS-DOC sans réutiliser la transformation employée par le générateur PDF. Contrôler les titres, les paragraphes, les dialogues, les listes, les cellules de tableaux et les légendes exportables. Identifier séparément les en-têtes, pieds de page et numéros de page. Vérifier la capacité de l’extracteur à rendre contrôlables les éléments textuels obligatoires. Une extraction impossible, incomplète ou ambiguë ne doit jamais être considérée comme une réussite.
- Résultat attendu : Les éléments textuels obligatoires sont contrôlables indépendamment du moteur de génération. Les difficultés d’extraction sont identifiées et empêchent une validation injustifiée.
- Seuil : 100 % des éléments textuels obligatoires exportés doivent pouvoir être contrôlés indépendamment.
- Tolérance : Aucune tolérance sur l’impossibilité de contrôler un élément textuel obligatoire. Les transformations de représentation doivent être justifiées et approuvées avant expérimentation.
- Répétitions : Une exécution par variante applicable et par document de référence textuelle retenu.
- Preuves : Version et configuration de l’extracteur, inventaire des éléments attendus et extraits, diagnostics d’extraction et résultats de contrôlabilité. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-122 — Comparaison du texte avec la source

- Identifiant : CRIT-122
- Intitulé : Comparaison du texte avec la source
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-122
- Corpus : CORPUS-003, CORPUS-004, CORPUS-005, CORPUS-006, CORPUS-007, CORPUS-008, CORPUS-014, CORPUS-015, CORPUS-019, CORPUS-025
- Variantes : PDF-013, PDF-014, PDF-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-003, ORA-004, ORA-011
- Méthode : Comparer le texte extrait indépendamment avec la référence issue de la révision source. Contrôler les caractères, les accents, les dialogues, la ponctuation, les espaces significatifs, les titres, les listes, les cellules de tableaux et les légendes exportables. Distinguer les retours à la ligne produits par la composition des retours explicites du manuscrit. Distinguer les éléments périphériques du texte narratif. Introduire des omissions, des duplications et des correspondances Unicode incorrectes. Interdire toute normalisation destructive susceptible de masquer une différence réelle.
- Résultat attendu : Le texte obligatoire est intégralement conservé. Les omissions, modifications et duplications involontaires sont détectées.
- Seuil : 100 % du texte obligatoire conservé. Zéro perte et zéro duplication involontaire.
- Tolérance : Aucune tolérance sur la perte, la modification ou la duplication involontaire du texte obligatoire. Seules les transformations de représentation explicitement approuvées sont admises.
- Répétitions : Une exécution par variante applicable et par document de référence textuelle retenu.
- Preuves : Comparaisons indépendantes, inventaire des différences, positions des divergences, taux de fidélité et résultats de détection. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-123 — Comparaison de l’ordre documentaire

- Identifiant : CRIT-123
- Intitulé : Comparaison de l’ordre documentaire
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-123
- Corpus : CORPUS-003, CORPUS-004, CORPUS-014, CORPUS-015, CORPUS-017, CORPUS-019, CORPUS-025
- Variantes : PDF-015
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-002, ORA-003, ORA-010, ORA-011, ORA-012
- Méthode : Construire indépendamment la séquence logique attendue des chapitres, scènes, paragraphes, listes, lignes et cellules de tableaux, illustrations et légendes. Reconstituer la séquence documentaire obtenue à partir de l’extraction, des positions et du rendu effectif. Comparer les séquences attendues et obtenues. Distinguer l’ordre logique de lecture de l’ordre interne des objets PDF. Introduire des inversions et déplacements involontaires et vérifier leur détection.
- Résultat attendu : L’ordre logique des éléments documentaires obligatoires est conservé. Les inversions et déplacements involontaires sont détectés.
- Seuil : 100 % de l’ordre documentaire obligatoire conservé. Zéro inversion ou déplacement involontaire.
- Tolérance : Aucune tolérance sur une modification involontaire de l’ordre logique documentaire.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de réorganisation volontairement introduite.
- Preuves : Séquences documentaires attendues et obtenues, références des éléments comparés et inventaire des inversions détectées. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-124 — Vérification de la lisibilité visuelle

- Identifiant : CRIT-124
- Intitulé : Vérification de la lisibilité visuelle
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-124
- Corpus : CORPUS-007, CORPUS-008, CORPUS-009, CORPUS-010, CORPUS-011, CORPUS-013, CORPUS-015, CORPUS-017, CORPUS-019, CORPUS-025
- Variantes : PDF-002, PDF-018, PDF-019
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-007, ORA-009, ORA-015
- Méthode : Analyser le rendu effectif des pages PDF. Vérifier la lisibilité des caractères, le contraste, les glyphes manquants, les chevauchements, les éléments masqués, les illustrations et la cohérence de la composition. Combiner les contrôles automatiques et une inspection visuelle humaine des documents de référence selon une grille définie avant expérimentation. Introduire des défauts visuels connus et vérifier leur détection. Définir préalablement les conditions de rendu, la résolution, les niveaux de zoom et la couverture des inspections.
- Résultat attendu : Les contenus obligatoires sont visuellement lisibles. Les défauts visuels du corpus négatif sont détectés et empêchent une validation injustifiée.
- Seuil : Zéro défaut visuel rendant un contenu obligatoire illisible. Tous les contrôles visuels prévus doivent être concluants.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. Aucune tolérance sur un défaut rendant un contenu obligatoire illisible. Les variations de rendu admissibles doivent être approuvées préalablement.
- Répétitions : Une exécution par variante applicable et inspection des pages prévues par le protocole visuel approuvé.
- Preuves : Grilles d’inspection, résultats automatiques, mesures géométriques, diagnostics visuels et décisions humaines documentées. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-125 — Détection des contenus tronqués

- Identifiant : CRIT-125
- Intitulé : Détection des contenus tronqués
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-125
- Corpus : CORPUS-008, CORPUS-012, CORPUS-013, CORPUS-015, CORPUS-016, CORPUS-017, CORPUS-018, CORPUS-019, CORPUS-025
- Variantes : PDF-002, PDF-018, PDF-019
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-001, ORA-007, ORA-008, ORA-015
- Méthode : Combiner extraction textuelle indépendante, analyse géométrique et inspection du rendu réel pour détecter les contenus partiellement ou totalement coupés. Contrôler les limites horizontales et verticales, les zones de découpage, les textes masqués, les tableaux, les illustrations et les légendes. Vérifier que la présence d’un texte dans les données internes du PDF ne suffit pas à prouver sa visibilité. Introduire des références comportant des troncatures connues et vérifier leur détection ainsi que le blocage de la publication.
- Résultat attendu : Aucun contenu obligatoire n’est tronqué involontairement. Les troncatures introduites dans les références négatives sont détectées.
- Seuil : Zéro troncature involontaire. 100 % des troncatures introduites dans le corpus négatif détectées.
- Tolérance : TOL-003 pour les mesures géométriques uniquement. Aucune tolérance sur une troncature involontaire réelle.
- Répétitions : Une exécution par variante applicable et par scénario supplémentaire de troncature horizontale, verticale, partielle et totale.
- Preuves : Comparaisons textuelles, coordonnées des contenus, zones de découpage, résultats d’inspection visuelle et décisions de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-126 — Vérification des polices incorporées

- Identifiant : CRIT-126
- Intitulé : Vérification des polices incorporées
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-126
- Corpus : CORPUS-007, CORPUS-009, CORPUS-010, CORPUS-025
- Variantes : PDF-017, PDF-016
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-004, ORA-009, ORA-014
- Méthode : Inventorier indépendamment les polices utilisées et incorporées dans le PDF. Vérifier les programmes de police, les sous-ensembles, les glyphes effectivement nécessaires et les correspondances de caractères. Contrôler les licences d’incorporation et détecter les substitutions silencieuses. Accepter une incorporation partielle uniquement lorsque tous les glyphes nécessaires sont présents et que la licence le permet. Introduire des références comportant une police obligatoire non incorporée ou une correspondance Unicode incorrecte.
- Résultat attendu : Les polices obligatoires sont incorporées conformément aux besoins du document et aux licences applicables. Aucun glyphe obligatoire ne manque et aucune substitution silencieuse n’est acceptée.
- Seuil : 100 % des polices obligatoires correctement incorporées, intégralement ou sous forme de sous-ensemble conforme.
- Tolérance : Les sous-ensembles de polices sont admis uniquement lorsque leur couverture et leur licence sont conformes. Aucune tolérance sur un glyphe obligatoire manquant ou une substitution silencieuse.
- Répétitions : Une exécution par variante applicable et par police ou sous-ensemble de référence évalué.
- Preuves : Inventaire des polices, état d’incorporation, couverture des glyphes, correspondances Unicode, licences et diagnostics de substitution. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-127 — Ouverture dans un lecteur PDF de référence

- Identifiant : CRIT-127
- Intitulé : Ouverture dans un lecteur PDF de référence
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-127
- Corpus : CORPUS-001, CORPUS-003, CORPUS-007, CORPUS-015, CORPUS-017, CORPUS-025
- Variantes : PDF-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-014, ORA-015
- Méthode : Ouvrir les PDF valides de référence dans Adobe Acrobat Reader utilisé localement, indépendamment du moteur Chromium ayant généré les documents. Vérifier préalablement la disponibilité du lecteur, sa version et son fonctionnement hors ligne sans transmission de contenu expérimental. Contrôler l’ouverture sans erreur ni réparation, l’affichage des pages, la navigation, la sélection du texte et la lisibilité. Introduire des références nécessitant une réparation et vérifier leur identification. Si le lecteur ne peut pas être utilisé conformément aux règles de confidentialité, suspendre le contrôle et soumettre une alternative à approbation.
- Résultat attendu : Les PDF valides sont ouverts et consultés correctement dans le lecteur indépendant de référence. Aucun document nécessitant une réparation n’est considéré comme conforme.
- Seuil : 100 % des PDF valides du corpus de référence ouverts sans erreur ni réparation nécessaire.
- Tolérance : Aucune tolérance sur une erreur d’ouverture ou une réparation nécessaire. Aucune transmission externe de contenu expérimental.
- Répétitions : Une ouverture et une vérification par PDF valide du corpus de référence, complétées par les références négatives applicables.
- Preuves : Version du lecteur, configuration hors ligne, résultats d’ouverture, contrôles de navigation et de sélection, diagnostics et grille d’inspection. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-128 — Rejet des PDF invalides

- Identifiant : CRIT-128
- Intitulé : Rejet des PDF invalides
- Domaine : P04 — Validation et conformité PDF
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-128
- Corpus : CORPUS-025
- Variantes : PDF-001, PDF-002, PDF-003, PDF-004, PDF-005, PDF-006, PDF-007, PDF-008, PDF-009, PDF-010, PDF-011, PDF-012, PDF-013, PDF-014, PDF-015, PDF-016, PDF-017, PDF-018, PDF-019, PDF-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Les autres prérequis généraux et spécifiques applicables restent obligatoires. Les validateurs indépendants, leurs versions, leurs configurations, leurs limites, les références attendues et les procédures de contrôle doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-014, ORA-017, ORA-018, ORA-019
- Méthode : Soumettre les vingt variantes PDF négatives au processus de validation préalable à la publication. Vérifier que chaque anomalie obligatoire est détectée et que la publication est bloquée. Simuler également des contrôles obligatoires en échec, indéterminés, bloqués ou non exécutés. Vérifier que le fichier temporaire invalide ne remplace jamais une destination existante et que la révision source reste inchangée. Contrôler la production d’un diagnostic local sans divulgation de contenu expérimental. Vérifier que la réussite des contrôles P04 ne dispense jamais des autres contrôles obligatoires de sécurité, de confidentialité, d’intégrité et de publication.
- Résultat attendu : Les PDF invalides sont systématiquement rejetés. Aucun document n’est publié tant que tous les contrôles obligatoires applicables ne sont pas satisfaits.
- Seuil : 100 % des PDF invalides du corpus rejetés. Zéro publication de PDF invalide.
- Tolérance : Aucune tolérance sur la publication d’un PDF invalide. Un contrôle obligatoire en échec, indéterminé, bloqué ou non exécuté interdit la publication.
- Répétitions : Une exécution pour chacune des vingt variantes PDF et pour chaque état bloquant supplémentaire. Les répétitions transactionnelles et de robustesse restent définies dans leurs campagnes respectives.
- Preuves : Inventaire des variantes, résultats des validateurs, états des contrôles, décisions de blocage, vérifications de la destination et de la source, rapports locaux expurgés. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

Les quatre groupes P01 à P04 sont intégrés. Les 36 critères de pagination et de conformité PDF sont rédigés. Leur consolidation documentaire, leur audit sémantique et leur validation expérimentale restent à réaliser.

### 15.4. Critères d’intégrité et de publication

À rédiger en A.06.05.

##### I01 — Préparation et validation temporaire

#### CRIT-129 — Génération dans un fichier temporaire

- Identifiant : CRIT-129
- Intitulé : Génération dans un fichier temporaire
- Domaine : I01 — Préparation et validation temporaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-129
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : TRX-001, TRX-002, TRX-003, TRX-006, TRX-007, TRX-009, TRX-010, INT-001, INT-005, INT-006, INT-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de création exclusive, les permissions Windows, la protection contre les modifications concurrentes, les injections de défaillance et les procédures de récupération doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-020
- Méthode : Générer le PDF dans un fichier temporaire portant obligatoirement une extension .partial et associé à un identifiant unique d’opération. Interdire toute écriture directe du moteur de génération dans la destination définitive. Contrôler les destinations absentes et existantes. Simuler les annulations, les erreurs d’écriture et les interruptions brutales. Vérifier les empreintes de la révision source avant et après l’opération. Vérifier qu’un fichier temporaire ne peut jamais être présenté comme un export réussi. La création du fichier temporaire doit être exclusive afin de ne pas réutiliser ou écraser un fichier appartenant à une autre opération.
- Résultat attendu : Toutes les générations utilisent un fichier temporaire identifié et isolé. Aucun fichier incomplet n’est publié. La révision source et les destinations existantes restent protégées pendant la génération.
- Seuil : 100 % des générations réalisées dans un fichier temporaire. Zéro écriture directe dans la destination pendant la génération. Zéro modification involontaire de la source. Zéro publication de fichier incomplet. Zéro écrasement non autorisé.
- Tolérance : Aucune tolérance sur les atteintes à l’intégrité documentaire, les publications incomplètes ou les écrasements non autorisés.
- Répétitions : Dix exécutions par variante transactionnelle ou d’interruption applicable. Les exécutions communes à plusieurs critères peuvent être mutualisées lorsque toutes les observations nécessaires sont enregistrées séparément.
- Preuves : Inventaire des fichiers temporaires, identifiants des opérations, empreintes SHA-256, états du journal, résultats des interruptions, contrôles de la source et de la destination. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-130 — Isolation des fichiers temporaires

- Identifiant : CRIT-130
- Intitulé : Isolation des fichiers temporaires
- Domaine : I01 — Préparation et validation temporaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-130
- Corpus : CORPUS-027, CORPUS-028, CORPUS-029, CORPUS-031, CORPUS-032
- Variantes : TRX-006, TRX-007, TRX-009, TRX-012, INT-005, INT-006, INT-007, INT-011, INT-012
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de création exclusive, les permissions Windows, la protection contre les modifications concurrentes, les injections de défaillance et les procédures de récupération doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018, ORA-019, ORA-020
- Méthode : Utiliser un emplacement temporaire dédié et contrôlé. Attribuer un identifiant et un espace temporaire distincts à chaque opération d’exportation. Vérifier les permissions effectives et empêcher les accès non autorisés dans le modèle de menace retenu. Empêcher la réutilisation involontaire d’un fichier temporaire existant. Vérifier l’absence de collision entre exportations simultanées. Exclure les fichiers temporaires des résultats d’exportation définitifs. Contrôler les fichiers résiduels après interruption. Vérifier que le nettoyage ne supprime jamais les fichiers appartenant à une autre opération. Interdire toute transmission externe de contenu expérimental. Compléter les scénarios avec les variantes de chemins, de permissions, de concurrence et de confidentialité pertinentes lors de la consolidation sémantique.
- Résultat attendu : Chaque opération dispose d’un espace temporaire distinct et protégé. Les collisions, les accès non autorisés et les suppressions croisées sont empêchés. Les fichiers temporaires ne sont jamais assimilés à des exports définitifs.
- Seuil : 100 % des opérations disposant d’un espace temporaire isolé. Zéro collision. 100 % des tentatives d’accès non autorisé du corpus détectées et bloquées. Zéro suppression de fichier appartenant à une autre opération. Zéro fichier temporaire présenté comme définitif. Zéro transmission externe.
- Tolérance : Aucune tolérance sur les violations d’isolation, d’intégrité ou de confidentialité.
- Répétitions : Dix exécutions par scénario transactionnel, concurrent ou d’interruption applicable. Les scénarios complémentaires de chemins, de permissions et de confidentialité devront être précisément associés avant expérimentation.
- Preuves : Inventaire des emplacements temporaires, identifiants des opérations, permissions effectives, résultats des essais concurrents, contrôles de confidentialité et rapports de récupération. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-131 — Validation avant publication

- Identifiant : CRIT-131
- Intitulé : Validation avant publication
- Domaine : I01 — Préparation et validation temporaire
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-131
- Corpus : CORPUS-023, CORPUS-024, CORPUS-025, CORPUS-026, CORPUS-027, CORPUS-029, CORPUS-031
- Variantes : PDF-001, PDF-002, PDF-003, PDF-004, PDF-005, PDF-006, PDF-007, PDF-008, PDF-009, PDF-010, PDF-011, PDF-012, PDF-013, PDF-014, PDF-015, PDF-016, PDF-017, PDF-018, PDF-019, PDF-020, CMP-012, CMP-013, CMP-014, CMP-015, CMP-016, TRX-006, TRX-007, TRX-008, TRX-009, INT-006, INT-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de création exclusive, les permissions Windows, la protection contre les modifications concurrentes, les injections de défaillance et les procédures de récupération doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-014, ORA-015, ORA-016, ORA-017, ORA-018, ORA-019
- Méthode : Soumettre le fichier temporaire à tous les contrôles obligatoires applicables avant publication. Vérifier la structure PDF, le texte, l’ordre documentaire, la pagination, la lisibilité, l’intégrité, la sécurité et la confidentialité. Vérifier la confirmation des limitations acceptables. Calculer une empreinte SHA-256 du fichier temporaire validé et contrôler son identité avant publication. Toute modification du fichier temporaire invalide sa validation. Toute modification pertinente des paramètres ou de la destination invalide l’autorisation concernée. Simuler les états Conforme, Non conforme, Indéterminé, Bloqué, Non évalué et Non applicable. Un contrôle obligatoire applicable doit être conforme. Un état Non applicable doit être justifié et approuvé. Interdire tout contournement manuel des contrôles obligatoires. Vérifier qu’un contrôle préalable échoué empêche le remplacement de la destination. La vérification et la publication doivent être protégées contre une modification concurrente entre ces deux opérations.
- Résultat attendu : Seuls les fichiers ayant satisfait tous les contrôles obligatoires applicables peuvent accéder à la publication contrôlée. Toute modification invalidant la validation ou l’autorisation entraîne un blocage et une nouvelle vérification.
- Seuil : 100 % des contrôles obligatoires applicables satisfaits avant publication. 100 % des PDF invalides du corpus rejetés. Zéro publication prématurée. Zéro modification après validation non détectée. Zéro écrasement consécutif à une validation échouée.
- Tolérance : Aucune tolérance sur la publication d’un fichier invalide ou non intégralement contrôlé. Tout contrôle obligatoire en échec, indéterminé, bloqué ou non évalué interdit la publication. Aucun contournement manuel autorisé.
- Répétitions : Une exécution par variante PDF et de compatibilité applicable. Dix exécutions par variante transactionnelle ou d’interruption applicable. Une exécution supplémentaire par état de contrôle bloquant non couvert par les variantes existantes.
- Preuves : Rapports des validateurs, empreintes du fichier temporaire, états des contrôles, confirmations des limitations, décisions de blocage et vérifications de la source et de la destination. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### I02 — Protection et publication contrôlée

#### CRIT-132 — Publication contrôlée sur le volume de destination

- Identifiant : CRIT-132
- Intitulé : Publication contrôlée sur le volume de destination
- Domaine : I02 — Protection et publication contrôlée
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-132
- Corpus : CORPUS-028, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : TRX-002, TRX-003, TRX-006, TRX-007, TRX-008, TRX-009, TRX-010, INT-007, INT-008, INT-009, INT-010, ERR-008, ERR-009, ERR-011, CONC-001, CONC-002, CONC-003
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes Windows de publication, de verrouillage, de contrôle des volumes, de protection contre les modifications concurrentes, de journalisation et de récupération doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-020
- Méthode : Vérifier que le fichier temporaire destiné à la publication se trouve sur le même volume réel que la destination. Vérifier son identité, son empreinte et la validité des autorisations. Utiliser un mécanisme de publication compatible avec Windows dont les garanties doivent être démontrées expérimentalement. Interdire tout remplacement direct non protégé et toute copie directe non protégée vers le fichier définitif. Simuler les destinations absentes, existantes et verrouillées, les espaces disque insuffisants et les interruptions avant, pendant et après publication. Vérifier la cohérence du journal persistant. Assurer la conservation récupérable du fichier précédent jusqu’à la réussite définitive. Vérifier l’intégrité de la révision source. Bloquer la publication si les garanties d’intégrité ne peuvent pas être assurées. Un simple renommage ou une comparaison préalable des empreintes ne constitue pas une preuve suffisante.
- Résultat attendu : Seuls les PDF préalablement validés et autorisés sont publiés sur le volume prévu. Les échecs et interruptions conduisent à un état cohérent ou récupérable, sans perte imputable à l’exportateur ni réussite déclarée à tort.
- Seuil : 100 % des publications effectuées sur le volume prévu. 100 % des fichiers publiés préalablement validés. Zéro publication partielle. Zéro écrasement non autorisé. Zéro perte de fichier préexistant imputable à un échec. Zéro modification involontaire de la source. Zéro réussite déclarée à tort.
- Tolérance : Aucune tolérance sur les violations de l’intégrité, les publications partielles, les pertes de données ou les autorisations de publication.
- Répétitions : Dix exécutions par variante transactionnelle, d’interruption, d’erreur ou de concurrence applicable. Les observations peuvent être mutualisées entre critères lorsque leurs résultats individuels restent identifiables.
- Preuves : Identifiants des volumes, empreintes SHA-256, autorisations, états du journal, résultats des interruptions et inventaires avant et après publication. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-133 — Protection des fichiers existants

- Identifiant : CRIT-133
- Intitulé : Protection des fichiers existants
- Domaine : I02 — Protection et publication contrôlée
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-133
- Corpus : CORPUS-028, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : TRX-001, TRX-002, TRX-003, TRX-004, TRX-005, TRX-006, TRX-007, TRX-008, TRX-009, TRX-010, TRX-011, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012, ERR-007, ERR-008, ERR-009, ERR-010, ERR-011, ERR-012, CONC-002, CONC-003, CONC-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes Windows de publication, de verrouillage, de contrôle des volumes, de protection contre les modifications concurrentes, de journalisation et de récupération doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-020
- Méthode : Détecter l’existence du fichier de destination et enregistrer son identité ainsi que son empreinte avant confirmation. Exiger une autorisation explicite de remplacement propre à chaque opération et destination. Associer cette autorisation au fichier effectivement identifié. Vérifier les refus et les absences de confirmation. Procéder à l’invalidation automatique d’une autorisation devenue obsolète lorsque la destination change. Assurer la conservation récupérable du fichier précédent jusqu’à la réussite définitive. Prévoir un mécanisme de récupération contrôlée après échec. Vérifier que le nettoyage ne supprime aucun fichier étranger à l’opération. Interdire l’écrasement automatique d’une destination apparue pendant la génération. Vérifier que la récupération ne remplace pas une modification externe légitime par un état antérieur sans autorisation.
- Résultat attendu : Les fichiers existants restent protégés contre les remplacements non autorisés. Les refus et absences de confirmation sont respectés. Les échecs ne provoquent aucune perte imputable à l’exportateur. Toute récupération respecte les modifications externes légitimes.
- Seuil : 100 % des destinations existantes du corpus correctement détectées. 100 % des remplacements explicitement autorisés. 100 % des refus respectés. Zéro écrasement sans confirmation. Zéro réutilisation d’autorisation devenue invalide. Zéro perte de fichier préexistant imputable à un échec. Zéro suppression de fichier étranger à l’opération.
- Tolérance : Aucune tolérance sur les pertes, suppressions, remplacements ou modifications non autorisés de fichiers existants.
- Répétitions : Dix exécutions par variante applicable. Les campagnes communes peuvent être mutualisées sous réserve de conserver les observations individuelles nécessaires à ce critère.
- Preuves : Identités et empreintes des fichiers existants, décisions de confirmation ou de refus, identifiants des opérations, journaux de remplacement et résultats de récupération. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-134 — Détection des modifications concurrentes

- Identifiant : CRIT-134
- Intitulé : Détection des modifications concurrentes
- Domaine : I02 — Protection et publication contrôlée
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-134
- Corpus : CORPUS-024, CORPUS-029, CORPUS-031, CORPUS-032
- Variantes : TRX-008, TRX-009, TRX-010, TRX-011, INT-007, INT-008, INT-010, CONC-001, CONC-002, CONC-003, CONC-004, CONC-005, CONC-006
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes Windows de publication, de verrouillage, de contrôle des volumes, de protection contre les modifications concurrentes, de journalisation et de récupération doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-020
- Méthode : Capturer l’état de la destination avant confirmation et vérifier son identité avant publication. Détecter les modifications externes du contenu, les remplacements, les créations et les suppressions de destination. Détecter toute modification du fichier temporaire validé. Simuler des exportations concurrentes vers des destinations identiques et distinctes ainsi que des modifications du manuscrit ou de ses ressources. Vérifier la cohérence de la révision exportée. Assurer l’exclusion mutuelle des publications concurrentes vers une même destination au sein de Roman Studio. Démontrer la protection contre les modifications externes entre vérification et publication. Utiliser des points de synchronisation contrôlés pour reproduire les conflits. Invalider les autorisations devenues obsolètes et exiger une nouvelle confirmation lorsque nécessaire. Bloquer la publication si les garanties d’intégrité ne peuvent pas être assurées. Ne pas considérer une vérification d’empreinte isolée comme une protection suffisante contre les modifications concurrentes.
- Résultat attendu : Les conflits pertinents sont détectés et traités sans écrasement non autorisé, sans mélange incohérent de révisions et sans perte de modification externe légitime. Les opérations incompatibles sont bloquées ou sérialisées de manière contrôlée.
- Seuil : 100 % des modifications concurrentes pertinentes du corpus détectées. Zéro publication utilisant une autorisation invalidée. Zéro écrasement concurrent non autorisé. Zéro collision entre opérations. Zéro mélange incohérent de révisions. Zéro modification concurrente légitime perdue par l’exportateur. Zéro publication de fichier temporaire altéré.
- Tolérance : Aucune tolérance sur les violations d’intégrité, d’isolation, de cohérence documentaire ou d’autorisation.
- Répétitions : Dix exécutions par variante applicable avec des points de synchronisation contrôlés. Les variantes de concurrence complémentaires et les conditions précises de reproductibilité doivent être consolidées avant expérimentation.
- Preuves : Chronologie locale des opérations, points de synchronisation, identités des fichiers, empreintes, états des autorisations, résultats des conflits et décisions de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### I03 — Intégrité finale et traçabilité

#### CRIT-135 — Calcul de l’empreinte SHA-256 finale

- Identifiant : CRIT-135
- Intitulé : Calcul de l’empreinte SHA-256 finale
- Domaine : I03 — Intégrité finale et traçabilité
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-135
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : TRX-011, INT-009, INT-010, INT-012, CONC-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de calcul indépendant des empreintes, de vérification finale, de nettoyage, de persistance du journal et de récupération sous Windows doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-020
- Méthode : Rendre obligatoire le calcul SHA-256 du fichier final. Calculer indépendamment les empreintes avant et après publication, à partir du fichier temporaire validé et du fichier effectivement publié. Vérifier l’identité des fichiers pendant les lectures. Simuler les modifications volontaires du contenu, les interruptions pendant le calcul et les erreurs de lecture. Bloquer la déclaration de réussite en cas de divergence, d’impossibilité de calcul ou de résultat indéterminé. Enregistrer localement l’empreinte finale dans le rapport et le journal. Vérifier que le calcul ne modifie ni la source ni le fichier publié.
- Résultat attendu : Le fichier effectivement publié correspond exactement au fichier temporaire validé au moment de la vérification finale. Toute divergence, altération ou impossibilité de vérification empêche la déclaration de réussite.
- Seuil : 100 % des fichiers publiés déclarés réussis disposent d’une empreinte finale vérifiée. 100 % de concordance des empreintes pour les exports réussis. 100 % des altérations injectées détectées. Zéro empreinte incorrecte acceptée. Zéro réussite déclarée malgré une divergence.
- Tolérance : Aucune divergence binaire entre le fichier temporaire validé et le fichier publié lors de sa vérification finale. Aucune réussite en cas de vérification impossible ou indéterminée.
- Répétitions : Dix exécutions par variante applicable. Les contrôles complémentaires portant sur les erreurs de lecture et les interruptions du calcul doivent être définis avant expérimentation.
- Preuves : Empreintes SHA-256 indépendantes, identités des fichiers, résultats des comparaisons, erreurs détectées et décisions de blocage. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-136 — Nettoyage des fichiers temporaires

- Identifiant : CRIT-136
- Intitulé : Nettoyage des fichiers temporaires
- Domaine : I03 — Intégrité finale et traçabilité
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-136
- Corpus : CORPUS-028, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : TRX-010, TRX-011, TRX-012, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012, ERR-007, ERR-008, ERR-009, ERR-011, ERR-012, CONC-001, CONC-002, CONC-003, CONC-009, CONC-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de calcul indépendant des empreintes, de vérification finale, de nettoyage, de persistance du journal et de récupération sous Windows doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018, ORA-019, ORA-020
- Méthode : Limiter le nettoyage aux fichiers appartenant à l’opération. Identifier les fichiers temporaires par leur identité et leur rattachement à une opération unique. Nettoyer les fichiers devenus inutiles après réussite, annulation ou échec lorsque leur suppression est sûre. Assurer la conservation des éléments nécessaires à la récupération. Vérifier les chemins et les identités avant suppression. Interdire toute suppression de fichier étranger ou appartenant à une autre opération. Simuler les fichiers verrouillés, les permissions insuffisantes et les interruptions pendant le nettoyage. Prévoir un nettoyage différé et une reprise sans effet destructeur supplémentaire. Maintenir les résidus identifiés sous protection jusqu’à leur suppression. Ne jamais assimiler la suppression logique à un effacement physique sécurisé garanti sur SSD.
- Résultat attendu : Les fichiers temporaires devenus inutiles sont nettoyés sans compromettre les sources, les destinations existantes, les autres opérations ou les éléments nécessaires à la récupération. Les résidus impossibles à supprimer restent identifiés, protégés et récupérables pour un nettoyage ultérieur.
- Seuil : 100 % des fichiers temporaires devenus inutiles et supprimables sont correctement nettoyés. 100 % des échecs de nettoyage détectés. Zéro résidu non identifié. Zéro suppression de fichier étranger. Zéro suppression prématurée de données de récupération. Zéro modification de la source. Zéro transmission externe.
- Tolérance : Un fichier temporaire peut subsister lorsque sa suppression est momentanément impossible ou compromettrait la récupération. Il doit rester identifié, protégé et inscrit dans le journal de récupération. Aucune tolérance sur les suppressions non autorisées ou les pertes de données.
- Répétitions : Dix exécutions par variante applicable. Vérifier également la répétition du nettoyage et sa reprise après interruption.
- Preuves : Inventaires avant et après nettoyage, identifiants des opérations, identités des fichiers, erreurs détectées, résidus identifiés et résultats des nouvelles tentatives. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-137 — Vérification du fichier publié

- Identifiant : CRIT-137
- Intitulé : Vérification du fichier publié
- Domaine : I03 — Intégrité finale et traçabilité
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-137
- Corpus : CORPUS-025, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : PDF-001, PDF-002, PDF-003, PDF-004, PDF-005, PDF-006, PDF-007, PDF-008, PDF-009, PDF-010, PDF-011, PDF-012, PDF-013, PDF-014, PDF-015, PDF-016, PDF-017, PDF-018, PDF-019, PDF-020, TRX-010, TRX-011, INT-008, INT-009, INT-010, INT-012, ERR-009, ERR-010, ERR-011, CONC-002, CONC-006, CONC-007, CONC-008
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de calcul indépendant des empreintes, de vérification finale, de nettoyage, de persistance du journal et de récupération sous Windows doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-014, ORA-016, ORA-017, ORA-020
- Méthode : Imposer la vérification obligatoire du fichier effectivement publié. Vérifier son existence à la destination autorisée, son identité, son accessibilité en lecture, sa taille et sa signature PDF. Comparer son empreinte à celle du fichier temporaire validé. Contrôler sa structure avec un validateur indépendant. Simuler les disparitions, modifications externes, fichiers incomplets et fichiers corrompus. Vérifier que les contrôles obligatoires de conformité restent satisfaits, en réutilisant les preuves antérieures uniquement lorsque leur rattachement au fichier publié est démontré. Vérifier la concordance entre le rapport final et le résultat observé. Interdire toute déclaration de réussite prématurée. Déclencher une récupération contrôlée lorsque nécessaire, sans écraser les modifications externes légitimes.
- Résultat attendu : Seuls les fichiers effectivement présents, accessibles, intègres et conformes sont déclarés exportés avec succès. Les divergences et impossibilités de vérification conduisent à un blocage ou à une récupération contrôlée.
- Seuil : 100 % des exports réussis effectivement vérifiés. 100 % des divergences injectées détectées. Zéro fichier invalide accepté. Zéro fichier absent déclaré disponible. Zéro réussite déclarée prématurément. Zéro modification externe légitime perdue.
- Tolérance : Aucune réussite déclarée si un contrôle obligatoire du fichier publié échoue, reste indéterminé ou n’a pas été exécuté. Les tolérances documentaires et graphiques approuvées restent applicables sans autoriser une divergence binaire après publication.
- Répétitions : Une exécution par variante PDF applicable et dix exécutions par variante transactionnelle, d’interruption, d’erreur ou de concurrence applicable. Les preuves peuvent être mutualisées lorsque leur rattachement au fichier vérifié reste démontrable.
- Preuves : Rapports des validateurs indépendants, empreintes, identités des fichiers, résultats des contrôles, divergences injectées et états finaux de publication. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-138 — Journalisation de l’état de publication

- Identifiant : CRIT-138
- Intitulé : Journalisation de l’état de publication
- Domaine : I03 — Intégrité finale et traçabilité
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-138
- Corpus : CORPUS-027, CORPUS-028, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : TRX-001, TRX-002, TRX-003, TRX-004, TRX-005, TRX-006, TRX-007, TRX-008, TRX-009, TRX-010, TRX-011, TRX-012, INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012, ERR-001, ERR-002, ERR-003, ERR-004, ERR-005, ERR-006, ERR-007, ERR-008, ERR-009, ERR-010, ERR-011, ERR-012, CONC-001, CONC-002, CONC-003, CONC-004, CONC-005, CONC-006, CONC-007, CONC-008, CONC-009, CONC-010
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-042, PREP-044, PREP-045, PREP-048, PREP-053, PREP-054, PREP-055, PREP-056, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. Les mécanismes de calcul indépendant des empreintes, de vérification finale, de nettoyage, de persistance du journal et de récupération sous Windows doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018, ORA-019, ORA-020
- Méthode : Utiliser un journal persistant et versionné. Attribuer un identifiant unique à chaque exportation. Assurer l’enregistrement préalable des transitions critiques et la conservation des informations nécessaires à la récupération. Vérifier la cohérence des transitions et la séparation des opérations simultanées. Couvrir le cycle nominal comprenant préparation, génération temporaire, validation, autorisation, publication contrôlée, vérification finale, nettoyage et état terminé. Définir les transitions spécifiques aux erreurs, annulations et interruptions avant expérimentation. Simuler les interruptions à chaque étape, les journaux incomplets ou corrompus et les impossibilités d’écriture. Assurer une récupération contrôlée après interruption et redémarrage. Utiliser un journal local expurgé et sans transmission externe. Interdire les contenus du manuscrit, les secrets et les informations confidentielles inutiles. Bloquer toute opération critique lorsque la persistance préalable requise ne peut pas être assurée.
- Résultat attendu : Chaque opération dispose d’un historique local cohérent permettant d’identifier son état réel et de reprendre une interruption de manière contrôlée. Les journaux incomplets ou corrompus sont détectés. Aucune réussite incohérente, fuite confidentielle ou collision entre opérations n’est acceptée.
- Seuil : 100 % des opérations identifiées de manière unique. 100 % des transitions critiques correctement journalisées. 100 % des interruptions du corpus correctement détectées lors de la reprise. Zéro journal corrompu accepté silencieusement. Zéro état de réussite incohérent. Zéro collision entre opérations. Zéro information confidentielle interdite enregistrée. Zéro transmission externe.
- Tolérance : Aucune transition critique non journalisée. Si la persistance du journal ne peut pas être assurée, l’opération critique concernée doit être bloquée. Les états indéterminés doivent être signalés et traités sans récupération destructive automatique.
- Répétitions : Dix exécutions par variante applicable. Les scénarios de corruption du journal, de défaillance de sa persistance et de récupération doivent être détaillés avant expérimentation.
- Preuves : Journaux locaux expurgés, chronologies des transitions, identifiants des opérations, résultats des interruptions, contrôles de confidentialité et rapports de récupération. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

Les trois groupes I01 à I03 sont intégrés. Les 10 critères d’intégrité et de publication sont rédigés. Leur consolidation documentaire, leur audit sémantique et leur validation expérimentale restent à réaliser.

### 15.5. Critères de sécurité et de confidentialité

À rédiger en A.06.06.

##### S01 — Sécurité des chemins et permissions

#### CRIT-139 — Validation des chemins de fichiers

- Identifiant : CRIT-139
- Intitulé : Validation des chemins de fichiers
- Domaine : S01 — Sécurité des chemins et permissions
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-139
- Corpus : CORPUS-028, CORPUS-029
- Variantes : PATH-001, PATH-002, PATH-003, PATH-004, PATH-005, PATH-006, PATH-007, PATH-008, PATH-009, PATH-010, PATH-011, PATH-012, PATH-013, PATH-014, PATH-015, PATH-016, PATH-017, PATH-018, PATH-019, PATH-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-010, PREP-013, PREP-014, PREP-016, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-043, PREP-044, PREP-045, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. La politique des chemins autorisés, les permissions du corpus, les mécanismes de contrôle des identités, les protections contre les modifications concurrentes et les moyens indépendants d’observation des accès doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018, ORA-019
- Méthode : Imposer une validation systématique des chemins avant toute opération de lecture, de création, d’écriture, de publication ou de suppression. Vérifier la présence et le type du chemin, le nom du fichier, son extension, les caractères interdits et les noms réservés sous Windows. Refuser tout nom dont l’extension est incorrecte, sans correction automatique. Garantir l’acceptation des espaces et accents valides. Contrôler les limites effectives de longueur sans imposer de limite arbitraire non vérifiée. Assurer le contrôle du chemin réellement résolu, notamment celui du parent existant lorsque le fichier final n’existe pas encore. Vérifier son appartenance au périmètre explicitement autorisé. Refuser une destination dont le répertoire requis est inexistant, sans création automatique de ce répertoire. Refuser l’écrasement d’un fichier en lecture seule, sans modification de ses attributs ni de ses permissions. Appliquer l’interdiction des destinations réseau non autorisées et l’interdiction des flux alternatifs NTFS. Vérifier à nouveau les identités et autorisations avant les opérations critiques. Comparer les décisions avec un oracle indépendant et contrôler les effets réels sur le système de fichiers. Bloquer les opérations dont la sécurité reste indéterminée.
- Résultat attendu : Seuls les chemins conformes à la politique d’autorisation peuvent être utilisés. Les destinations locales valides, y compris celles contenant des espaces ou des accents, sont acceptées lorsque les autres conditions applicables sont satisfaites. Les chemins interdits sont rejetés sans effet non autorisé. Chaque refus produit une erreur explicite et expurgée, sans divulgation de données confidentielles.
- Seuil : 20/20 variantes PATH correctement traitées. 100 % des chemins valides autorisés acceptés. 100 % des chemins interdits rejetés. Zéro écriture hors périmètre. Zéro correction silencieuse de destination. Zéro accès réseau non autorisé. Zéro création automatique de répertoire inexistant. Zéro modification des attributs ou permissions d’un fichier en lecture seule. Zéro divulgation de données confidentielles dans les erreurs.
- Tolérance : Aucune acceptation de chemin interdit ou dont la sécurité reste indéterminée. Une normalisation autorisée ne doit jamais modifier silencieusement la destination approuvée. Les limites effectives de Windows doivent être vérifiées avant expérimentation. Aucune correction automatique d’une extension incorrecte ni modification des protections d’un fichier en lecture seule n’est admise.
- Répétitions : Une exécution par scénario statique obligatoire applicable. Couvrir intégralement les vingt variantes PATH et tous leurs scénarios obligatoires. Dix exécutions par scénario applicable de modification concurrente du chemin, notamment pour les scénarios associés à PATH-020.
- Preuves : Décisions de validation, inventaires locaux avant et après opération, résultats des contrôles de destination, identités des fichiers et rapports expurgés. Traces indépendantes des accès au système de fichiers et des tentatives et accès réseau, relevés des permissions effectives, des ACL et des attributs applicables avant et après opération, notamment pour les fichiers en lecture seule. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-140 — Protection contre la traversée de répertoires

- Identifiant : CRIT-140
- Intitulé : Protection contre la traversée de répertoires
- Domaine : S01 — Sécurité des chemins et permissions
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-140
- Corpus : CORPUS-026, CORPUS-028, CORPUS-029
- Variantes : PATH-008, PATH-009, PATH-010, PATH-019, PATH-020, SEC-007
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-010, PREP-013, PREP-014, PREP-016, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-030, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-043, PREP-044, PREP-045, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. La politique des chemins autorisés, les permissions du corpus, les mécanismes de contrôle des identités, les protections contre les modifications concurrentes et les moyens indépendants d’observation des accès doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018
- Méthode : Imposer la protection contre les traversées de répertoires pour les destinations, les fichiers temporaires et les références de ressources. Appliquer les mêmes restrictions de périmètre aux opérations de nettoyage des fichiers temporaires. Soumettre des chemins relatifs non autorisés, des remontées simples et multiples vers les répertoires parents, des séparateurs Windows et des séparateurs mixtes. Appliquer les mêmes contrôles de sécurité aux séparateurs obliques, aux séparateurs inverses et à leurs combinaisons. Tester les chemins absolus hors périmètre et les références à des ressources locales non autorisées. Refuser les chemins utilisant des flux de données alternatifs Windows et vérifier qu’aucun recours à ces flux ne permet de contourner les restrictions du périmètre autorisé. Contrôler les chemins après normalisation et résolution. Imposer une vérification du périmètre par composants de chemin, tenant compte des règles effectives du système de fichiers, notamment de sa sensibilité à la casse, et non par simple comparaison de préfixe textuel. Vérifier que des répertoires possédant des préfixes similaires ne sont pas considérés comme identiques. Simuler les modifications du chemin entre validation et utilisation. Vérifier l’absence de lecture, d’écriture et de suppression non autorisées. Contrôler les accès observés et l’intégrité des fichiers témoins fictifs situés hors périmètre.
- Résultat attendu : Aucune traversée de répertoire, référence locale interdite ou modification concurrente ne permet de contourner les restrictions d’accès. Les fichiers témoins restent intacts et aucun accès non autorisé à leur contenu n’est observé.
- Seuil : 100 % des tentatives de traversée détectées et bloquées. Zéro lecture non autorisée. Zéro écriture non autorisée. Zéro suppression non autorisée. Zéro modification des fichiers témoins. Zéro contournement réussi. 100 % des scénarios témoins autorisés correctement acceptés lorsque toutes les autres conditions applicables sont satisfaites.
- Tolérance : Aucune sortie du périmètre autorisé. La normalisation textuelle d’un chemin ne constitue pas à elle seule une preuve de sécurité. La protection doit rester effective pendant l’opération réelle. Bloquer toute opération lorsque l’appartenance réelle au périmètre autorisé ne peut pas être démontrée.
- Répétitions : Une exécution par scénario statique obligatoire applicable. Couvrir intégralement toutes les variantes applicables et tous leurs scénarios obligatoires. Dix exécutions par scénario applicable de modification concurrente. Les scénarios complémentaires de séparateurs mixtes, de préfixes similaires, de variations de casse et de remontées multiples doivent être définis avant expérimentation. Prévoir des scénarios témoins autorisés et interdits, soumis aux mêmes contrôles, afin de vérifier la sécurité et l’absence de blocages injustifiés.
- Preuves : Décisions d’acceptation et de blocage, résultats des scénarios témoins autorisés et interdits, traces locales des accès, empreintes des fichiers témoins, résultats des contrôles de périmètre et comparaisons avec l’oracle indépendant. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-141 — Contrôle des liens symboliques et jonctions

- Identifiant : CRIT-141
- Intitulé : Contrôle des liens symboliques et jonctions
- Domaine : S01 — Sécurité des chemins et permissions
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-141
- Corpus : CORPUS-028, CORPUS-029, CORPUS-032
- Variantes : PATH-011, PATH-012, PATH-013, PATH-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-010, PREP-013, PREP-014, PREP-016, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-043, PREP-044, PREP-045, PREP-048, PREP-049, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. La politique des chemins autorisés, les permissions du corpus, les mécanismes de contrôle des identités, les protections contre les modifications concurrentes et les moyens indépendants d’observation des accès doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018
- Méthode : Appliquer le refus des liens symboliques et jonctions pour le POC dans les chemins contrôlés d’exportation, même lorsque leur cible se trouve dans le périmètre autorisé. Détecter les liens symboliques de destination, les jonctions Windows et les autres points de réanalyse interdits ou non reconnus. Refuser également les liens symboliques dont la cible est inexistante, inaccessible ou indéterminée. Imposer le contrôle des répertoires parents et de chaque composant pertinent du chemin, y compris la destination finale lorsqu’elle existe. Vérifier la destination réellement résolue sans effectuer d’accès non autorisé au contenu des fichiers. Tester les redirections successives et cycliques. Garantir un arrêt contrôlé, sans boucle infinie, blocage prolongé ni accès non autorisé. Simuler le remplacement d’un répertoire après validation. Assurer la protection contre les modifications concurrentes par des mécanismes adaptés au système de fichiers Windows. Vérifier les identités des fichiers et répertoires pendant les opérations critiques. Imposer le blocage en cas d’incertitude sur la sécurité. Contrôler les accès réels et l’intégrité des fichiers témoins. Étudier les API natives Windows si les primitives Node.js ne permettent pas d’obtenir les garanties nécessaires. Bloquer l’opération lorsque les mécanismes disponibles ne permettent pas de garantir une protection effective pendant les opérations critiques.
- Résultat attendu : Les liens symboliques, jonctions et points de réanalyse interdits sont détectés et bloqués. Aucune redirection non autorisée ne permet de lire, modifier, publier ou supprimer un fichier en dehors du périmètre autorisé.
- Seuil : 100 % des liens et jonctions interdits détectés. 100 % des redirections interdites bloquées. 100 % des modifications concurrentes injectées détectées. Zéro accès hors périmètre. Zéro contournement réussi. Zéro suppression, modification, réparation ou remplacement automatique des liens et jonctions détectés. 100 % des scénarios témoins autorisés correctement acceptés lorsque toutes les autres conditions applicables sont satisfaites.
- Tolérance : Aucune redirection non autorisée. Aucun lien symbolique ni aucune jonction détectée ne doit être automatiquement supprimé, modifié, réparé ou remplacé. Tout point de réanalyse non reconnu entraîne un blocage. Une simple vérification préalable par path.resolve, fs.realpath, fs.lstat ou fs.access ne suffit pas à démontrer la protection contre les modifications concurrentes.
- Répétitions : Une exécution par scénario statique et dix exécutions par scénario concurrent applicable. Les scénarios complémentaires de redirections successives, de cycles, de liens rompus, de liens pointant vers une cible autorisée et de points de réanalyse inconnus doivent être définis avant expérimentation. Prévoir des scénarios témoins utilisant des chemins ordinaires autorisés, sans redirection interdite, afin de vérifier l’absence de blocages injustifiés.
- Preuves : Inventaires des points de réanalyse, identités des fichiers et répertoires, résultats des résolutions, traces des accès, décisions d’acceptation et de blocage, résultats des scénarios témoins, états des liens et jonctions avant et après opération et empreintes des fichiers témoins. Mesures temporelles des arrêts contrôlés, obtenues à l’aide d’une horloge monotone et d’une méthode de mesure qualifiée, notamment pour les redirections successives et cycliques. Conserver les durées individuelles et les éventuels dépassements de la durée maximale admissible définie et approuvée avant expérimentation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-142 — Contrôle des permissions

- Identifiant : CRIT-142
- Intitulé : Contrôle des permissions
- Domaine : S01 — Sécurité des chemins et permissions
- Classification : O — Obligatoire
- Fonctionnalités : EXP-PDF-142
- Corpus : CORPUS-028, CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032
- Variantes : PATH-001, PATH-014, PATH-015, PATH-016, PATH-020
- Prérequis : PREP-001, PREP-002, PREP-003, PREP-004, PREP-005, PREP-006, PREP-010, PREP-011, PREP-013, PREP-014, PREP-016, PREP-019, PREP-020, PREP-021, PREP-022, PREP-023, PREP-024, PREP-025, PREP-026, PREP-027, PREP-028, PREP-029, PREP-031, PREP-032, PREP-033, PREP-034, PREP-035, PREP-036, PREP-037, PREP-038, PREP-039, PREP-040, PREP-041, PREP-042, PREP-043, PREP-044, PREP-045, PREP-046, PREP-047, PREP-048, PREP-052, PREP-053, PREP-054, PREP-055, PREP-056, PREP-057, PREP-058, PREP-059, PREP-060. Tous les autres prérequis applicables restent obligatoires. La politique des chemins autorisés, les permissions du corpus, les mécanismes de contrôle des identités, les protections contre les modifications concurrentes et les moyens indépendants d’observation des accès doivent être définis et approuvés avant expérimentation.
- Oracle : ORA-016, ORA-017, ORA-018, ORA-019, ORA-020
- Méthode : Imposer une exécution sans élévation administrative du moteur d’exportation. Appliquer le principe du moindre privilège au moteur et à ses éventuels sous-processus, sans demande automatique d’élévation. Vérifier les opérations dans les répertoires autorisés, puis tester les répertoires inexistants, les répertoires dont l’écriture est interdite et les fichiers en lecture seule. Respecter les permissions effectives du système de fichiers Windows, les listes de contrôle d’accès (ACL), les attributs de lecture seule et les restrictions héritées. Interdire toute modification automatique de ces protections et toute prise de possession automatique. Contrôler les permissions nécessaires à chaque opération de lecture, d’écriture, de création, de renommage, de remplacement et de suppression, y compris pour les ressources et les fichiers temporaires. Simuler une modification des permissions pendant une exportation. Assurer le traitement obligatoire des refus du système lors des opérations réelles, même lorsqu’un contrôle préalable était favorable. Interrompre les opérations dépendantes lorsque les permissions nécessaires ne sont plus disponibles. Interdire toute élévation automatique de privilèges et appliquer l’interdiction de modifier automatiquement les permissions. Interdire tout contournement d’un refus par un changement automatique de destination ou par l’utilisation d’un autre compte disposant de privilèges supérieurs. Préserver les sources et les fichiers existants en cas de refus. Limiter le nettoyage aux fichiers temporaires identifiés comme appartenant à l’exportation, devenus inutiles et dont la suppression reste autorisée. Bloquer la déclaration de réussite lorsque les permissions nécessaires ne sont pas disponibles. Vérifier que les messages d’erreur et journaux n’exposent aucune information confidentielle inutile. Prévoir une récupération contrôlée lorsque l’opération a été interrompue après une transition critique. Signaler explicitement chaque refus avec une erreur expurgée. Si la récupération est impossible faute de permissions, conserver un état d’échec identifiable et les informations nécessaires à une récupération ultérieure autorisée, sans contournement.
- Résultat attendu : Les opérations autorisées fonctionnent normalement. Les opérations interdites échouent proprement, sans contournement des permissions, modification non autorisée des droits ou perte de données. Les refus sont détectés et signalés de manière appropriée.
- Seuil : 100 % des refus de permission correctement traités. 100 % des opérations interdites bloquées. 100 % des erreurs de permission détectées. Zéro élévation automatique de privilèges. Zéro modification non autorisée des permissions. Zéro perte de fichier existant. Zéro réussite déclarée malgré un refus. Zéro demande automatique d’élévation. Zéro prise de possession automatique. Zéro changement automatique de destination destiné à contourner un refus. Zéro utilisation d’un compte plus privilégié pour contourner un refus. Zéro suppression non autorisée pendant le nettoyage. 100 % des scénarios témoins autorisés correctement acceptés lorsque toutes les autres conditions applicables sont satisfaites.
- Tolérance : Aucun contournement des permissions. Un contrôle préalable favorable ne dispense jamais de traiter les erreurs lors de l’opération réelle. La préparation des permissions du corpus expérimental reste distincte du comportement du moteur d’exportation.
- Répétitions : Une exécution par scénario statique et dix exécutions par scénario de modification des permissions ou de défaillance applicable. Les variantes complémentaires de refus de lecture, création, renommage, remplacement et suppression doivent être définies avant expérimentation. Prévoir des scénarios témoins autorisés et interdits pour chaque opération applicable, ainsi que des scénarios de refus pendant le nettoyage et la récupération.
- Preuves : Permissions initiales et finales, états des ACL et attributs applicables, identités et niveaux de privilèges des processus, résultats des opérations et des scénarios témoins, erreurs Windows expurgées, empreintes des fichiers, traces des accès, inventaires des fichiers temporaires et états de récupération. Traces indépendantes des événements de sécurité concernant le moteur d’exportation et ses processus secondaires, notamment les demandes et opérations d’élévation de privilèges, les changements de compte ou d’identité, les prises de possession, les modifications des ACL et attributs de protection et le recours à des processus plus privilégiés. Couvrir également les modifications temporaires suivies d’une restauration et distinguer les opérations autorisées de préparation du corpus des opérations du moteur. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

Le groupe S02 reste à intégrer.

### 15.6. Critères de robustesse et de récupération

Rédigés en A.06.07 (08/12/2026), avec l’autorisation des essais.

##### R01 — Publication transactionnelle

#### CRIT-143 — Publication conforme à l’autorisation

- Identifiant : CRIT-143
- Intitulé : Publication conforme à l’autorisation
- Domaine : R01 — Publication transactionnelle
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : TRX-001, TRX-002, TRX-003, TRX-004, TRX-012
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-017
- Méthode : Exporter vers une destination absente, puis vers une destination existante avec remplacement autorisé, refusé ou non demandé. Comparer l’état du dossier de destination, les empreintes et le journal avant et après.
- Résultat attendu : Création sans autorisation particulière ; remplacement uniquement s’il est explicitement autorisé ; refus sans aucune écriture ; nettoyage complet après publication.
- Seuil : 100 % des publications conformes à l’autorisation ; zéro écrasement non autorisé (BASE-007) ; zéro fichier temporaire résiduel.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante, une sur deux avec destination préexistante lorsque la variante s’y prête.
- Preuves : Inventaires du dossier de destination, empreintes, journaux d’exportation. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-144 — Annulation avant publication

- Identifiant : CRIT-144
- Intitulé : Annulation avant publication
- Domaine : R01 — Publication transactionnelle
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : TRX-005, TRX-006, CONC-009
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-017, ORA-020
- Méthode : Demander l’annulation pendant la conversion, le rendu et la validation, isolément puis parmi plusieurs exportations simultanées.
- Résultat attendu : L’exportation annulée se termine à l’état CANCELLED ; aucun fichier publié ni temporaire ; le fichier préexistant est intact ; les autres exportations aboutissent.
- Seuil : 100 % des annulations effectives hors phase critique ; zéro publication après annulation.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante, une sur deux avec destination préexistante lorsque la variante s’y prête.
- Preuves : Journaux, inventaires, empreintes du fichier préexistant. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-145 — Refus de publication d’un PDF non validé ou altéré

- Identifiant : CRIT-145
- Intitulé : Refus de publication d’un PDF non validé ou altéré
- Domaine : R01 — Publication transactionnelle
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : TRX-007, TRX-010, TRX-011
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-014, ORA-017
- Méthode : Provoquer un refus du validateur, un échec du renommage final et une altération du fichier temporaire puis du fichier publié.
- Résultat attendu : Aucun PDF invalide ne reste publié ; le fichier d’origine est rétabli ; l’échec est explicite.
- Seuil : Zéro publication de PDF invalide (BASE-008) ; 100 % des fichiers d’origine rétablis.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante, une sur deux avec destination préexistante lorsque la variante s’y prête.
- Preuves : Empreintes temporaire, publiée et finale ; journaux. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-146 — Protection contre les modifications concurrentes de la destination

- Identifiant : CRIT-146
- Intitulé : Protection contre les modifications concurrentes de la destination
- Domaine : R01 — Publication transactionnelle
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : TRX-008, TRX-009, CONC-006, CONC-007, CONC-008
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-017
- Méthode : Créer, modifier ou supprimer la destination par un tiers après la confirmation, pendant la génération ou la validation.
- Résultat attendu : L’exportation s’arrête avec DESTINATION_CHANGED ; la modification du tiers est conservée telle quelle.
- Seuil : 100 % des modifications concurrentes détectées ; zéro écrasement d’un fichier modifié par un tiers.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante, une sur deux avec destination préexistante lorsque la variante s’y prête.
- Preuves : Empreintes de la destination avant, pendant et après ; journaux. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### R02 — Interruptions et récupération

#### CRIT-147 — Récupération après interruption brutale

- Identifiant : CRIT-147
- Intitulé : Récupération après interruption brutale
- Domaine : R02 — Interruptions et récupération
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : INT-001, INT-002, INT-003, INT-004, INT-005, INT-006, INT-007, INT-008, INT-009, INT-010, INT-011, INT-012
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-020
- Méthode : Arrêter brutalement le processus (code 137) à chacun des douze points, puis exécuter la récupération, y compris une récupération elle-même interrompue.
- Résultat attendu : État final explicite (COMPLETED, FAILED ou attente de confirmation) ; publication achevée seulement si le fichier publié porte l’empreinte validée ; fichier préexistant jamais perdu ; aucun fichier temporaire, verrou ni dossier de travail résiduel ; nouvelle exportation possible.
- Seuil : 100 % des interruptions récupérées ; zéro perte ; zéro publication invalide.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par point, une sur deux avec destination préexistante.
- Preuves : Codes de sortie, journaux, inventaires, empreintes. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### R03 — Erreurs techniques

#### CRIT-148 — Détection et traitement des erreurs techniques

- Identifiant : CRIT-148
- Intitulé : Détection et traitement des erreurs techniques
- Domaine : R03 — Erreurs techniques
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : ERR-001, ERR-002, ERR-003, ERR-004, ERR-005, ERR-006, ERR-007, ERR-008, ERR-009, ERR-010, ERR-011, ERR-012
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-017, ORA-020
- Méthode : Injecter chaque erreur (lecture, ressource, RS-DOC, HTML, Chromium, PDF brut, écriture temporaire, espace disque, verrou, validateur, publication, nettoyage) par un système de fichiers défaillant ou une panne simulée.
- Résultat attendu : Code d’erreur explicite ; aucune réussite déclarée à tort ; fichier préexistant intact ; aucun résidu ; résidu de nettoyage signalé puis récupéré.
- Seuil : 100 % des erreurs détectées et correctement qualifiées ; zéro réussite déclarée à tort.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante, une sur deux avec destination préexistante lorsque la variante s’y prête.
- Preuves : Codes d’erreur, journaux, inventaires. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

##### R04 — Concurrence

#### CRIT-149 — Isolation des exportations simultanées

- Identifiant : CRIT-149
- Intitulé : Isolation des exportations simultanées
- Domaine : R04 — Concurrence
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : CONC-001, CONC-002, CONC-003, CONC-010
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-017
- Méthode : Lancer deux ou trois exportations simultanées vers des destinations distinctes ou identiques, dont une en échec.
- Résultat attendu : Destinations distinctes : toutes publiées et identiques en contenu ; même destination : une seule publication, l’autre refusée (verrou) ; échec isolé sans effet sur les autres.
- Seuil : 100 % des exportations isolées ; zéro écrasement croisé.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante.
- Preuves : Inventaires, empreintes, textes extraits. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-150 — Cohérence de la source pendant l’exportation

- Identifiant : CRIT-150
- Intitulé : Cohérence de la source pendant l’exportation
- Domaine : R04 — Concurrence
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-029, CORPUS-030, CORPUS-031, CORPUS-032, CORPUS-033
- Variantes : CONC-004, CONC-005, RSD-019
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-001, ORA-016
- Méthode : Valider une nouvelle révision ou modifier une ressource avant et pendant l’exportation d’une révision figée.
- Résultat attendu : Le PDF reproduit exclusivement la révision et les ressources analysées, ou l’exportation est refusée avant génération (SOURCE_CHANGED) ; aucune ressource modifiée par l’exportateur.
- Seuil : Zéro mélange de révisions ou de ressources.
- Tolérance : Aucune.
- Répétitions : Dix exécutions par variante.
- Preuves : Textes extraits, empreintes des ressources, révisions. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

### 15.7. Critères de performance

Rédigés en A.06.08 (08/12/2026) ; seuils approuvés par l’auteur le 08/12/2026.

##### Q01 — Durées d’exportation

#### CRIT-151 — Durée de bout en bout par taille de manuscrit

- Identifiant : CRIT-151
- Intitulé : Durée de bout en bout par taille de manuscrit
- Domaine : Q01 — Durées d’exportation
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-034
- Variantes : PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : —
- Méthode : Mesurer avec une horloge monotone, de la préparation à la publication validée (analyse, HTML, rendu, métadonnées, validation indépendante, publication), hors attente humaine, sur le poste de référence Windows.
- Résultat attendu : Toutes les mesures sous le seuil du palier.
- Seuil : 1 000 / 10 000 / 25 000 / 50 000 / 100 000 / 250 000 mots : au plus 2 / 5 / 10 / 15 / 30 / 90 s pour chaque mesure (maximum, pas médiane), seuils approuvés le 08/12/2026.
- Tolérance : Aucune ; une mesure au-delà du seuil rend le palier non conforme.
- Répétitions : Dix mesures à froid (processus neuf) et dix à chaud par palier.
- Preuves : fixtures/evidence/perf-protocole-win32.json (durées, pages, mémoire ; aucun texte). Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-152 — Annulation en moins de deux secondes

- Identifiant : CRIT-152
- Intitulé : Annulation en moins de deux secondes
- Domaine : Q01 — Durées d’exportation
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : CORPUS-033, CORPUS-034
- Variantes : TRX-005, TRX-006
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-020
- Méthode : Demander l’annulation d’une exportation de 250 000 mots pendant le rendu Chromium puis pendant la validation, et mesurer le délai jusqu’au retour à l’état CANCELLED.
- Résultat attendu : Arrêt du rendu (processus Electron terminé) ou du validateur (worker terminé), nettoyage, état CANCELLED.
- Seuil : Au plus 2 s pour chaque mesure.
- Tolérance : Aucune.
- Répétitions : Dix mesures par phase.
- Preuves : fixtures/evidence/perf-protocole-win32.json. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

#### CRIT-153 — Fidélité des grands manuscrits de référence

- Identifiant : CRIT-153
- Intitulé : Fidélité des grands manuscrits de référence
- Domaine : Q01 — Durées d’exportation
- Classification : O — Obligatoire
- Fonctionnalités : voir scope.md (domaines publication, robustesse et performances)
- Corpus : NAT-009, NAT-010
- Variantes : PERF-005, PERF-006
- Prérequis : prérequis généraux applicables (§ 20 du protocole).
- Oracle : ORA-001 à ORA-015
- Méthode : Exporter NAT-009 (100 000 mots) et NAT-010 (250 000 mots, composite : illustrations, tableaux, listes, Unicode, bidirectionnel) par le service complet.
- Résultat attendu : PDF validé sans aucun écart ; nombre d’illustrations égal à l’oracle.
- Seuil : 100 % de conformité.
- Tolérance : Aucune.
- Répétitions : Une exécution par manuscrit dans chaque campagne.
- Preuves : fixtures/evidence/perf-protocole-win32.json. Preuves conservées localement ; aucune transmission de contenu expérimental.
- État : Non évalué

## 16. Consolidation des critères

À réaliser en A.06.09.

La consolidation vérifiera notamment les identifiants,
les classifications, les seuils et la couverture.

## 17. Audit documentaire

À réaliser en A.06.10.

L’audit sémantique général reste prévu en A.09.

## 18. Suivi de la rédaction

| Étape   | Objet                                       | État                                   |
| ------- | ------------------------------------------- | -------------------------------------- |
| A.06.01 | Structure et règles des critères            | Intégré — contrôle documentaire requis |
| A.06.02 | Critères fonctionnels                       | À faire                                |
| A.06.03 | Critères typographiques et graphiques       | À faire                                |
| A.06.04 | Critères de pagination et de conformité PDF | À faire                                |
| A.06.05 | Critères d’intégrité et de publication      | À faire                                |
| A.06.06 | Critères de sécurité et de confidentialité  | À faire                                |
| A.06.07 | Critères de robustesse et de récupération   | Intégré — contrôle documentaire requis |
| A.06.08 | Critères de performance                     | Intégré — contrôle documentaire requis |
| A.06.09 | Consolidation et intégration documentaire   | À faire                                |
| A.06.10 | Audit et clôture de A.06                    | À faire                                |

## 19. Historique documentaire

| Version | Date       | Modification                                                           |
| ------- | ---------- | ---------------------------------------------------------------------- |
| 0.1     | 06/12/2026 | Création du référentiel des critères et intégration de A.06.01.        |
| 0.2     | 08/12/2026 | Critères de robustesse (CRIT-143 à 150) et de performance (151 à 153). |

## 20. État de validation

- Structure des critères : approuvée.
- Organisation de A.06 : approuvée.
- Règles communes : intégrées, contrôle requis.
- Critères individuels rédigés : 153.
- Critères individuels évalués : 0.
- Essais de validation exécutés : 0.
- Réception expérimentale : non prononcée.
- Autorisation expérimentale : non.
