# Roman Studio — Règles communes de validation des prototypes

## 1. Identification

| Élément             | Valeur                         |
| ------------------- | ------------------------------ |
| Projet              | Roman Studio                   |
| Version cible       | V0.1                           |
| Lot                 | L02                            |
| Étape               | L02.01.05.01                   |
| Version du document | 1.0                            |
| Date                | 04/12/2026                     |
| Statut              | Règles approuvées par l'auteur |

## 2. Objet

Ce document définit les règles communes de préparation,
d'exécution, de validation et de réception des prototypes
techniques de Roman Studio V0.1.

Il complète les conventions générales des prototypes
et les six modèles documentaires associés.

Il ne remplace aucune exigence du cahier des charges.

## 3. Références documentaires

- Cahier des charges Roman Studio V5.0.
- Annexe A29 du cahier des charges.
- Plan de pilotage V0.3.
- Matrice de pilotage V0.3 revue.
- Conventions générales des prototypes.
- Modèles documentaires des prototypes.
- ADR-0001 — Architecture générale.

## 4. Hiérarchie documentaire

Le cahier des charges définit le périmètre
et les contrats techniques.

Le plan de pilotage définit le calendrier
et les conditions de sortie.

La matrice de pilotage assure le suivi
des exigences, des décisions et des preuves.

Les conventions générales définissent
les règles applicables aux prototypes.

Les protocoles individuels précisent
les modalités d'expérimentation.

Toute contradiction doit faire l'objet
d'un arbitrage explicite avant exécution.

Aucun protocole ne peut modifier silencieusement
une règle supérieure.

## 5. Périmètre

| Prototype      | Objet                      | Version cible |
| -------------- | -------------------------- | ------------- |
| POC-02         | Éditeur et RS-DOC          | V0.1          |
| POC-03A        | Intégrité SQLite           | V0.1          |
| POC-05         | Sauvegarde et restauration | V0.1          |
| POC-01A        | Import DOCX                | V0.1          |
| POC-01B        | Export DOCX                | V0.1          |
| POC-14A        | Export PDF simple          | V0.1          |
| POC-13 partiel | Installation Windows       | V0.1          |

Les prototypes des versions ultérieures
ne sont pas supprimés.

Leurs protocoles seront préparés
dans le cadre des versions concernées.

## 6. EXP-001 — Données fictives

Les expérimentations utilisent exclusivement
des données fictives ou synthétiques.

Les corpus doivent être indépendants
des données personnelles de l'auteur.

Les données doivent être identifiables
comme des données de test.

## 7. EXP-002 — Protection des manuscrits

Aucun manuscrit réel ne doit être utilisé
dans les prototypes.

Cette interdiction concerne notamment :

- Les textes complets.
- Les extraits.
- Les personnages réels du manuscrit.
- Les annotations.
- Les documents préparatoires.
- Les illustrations confidentielles.
- Les sauvegardes personnelles.

La réception d'un prototype ne constitue pas
une autorisation d'importer un manuscrit réel.

## 8. EXP-003 — Transmission externe

Aucune transmission de contenu expérimental
vers un service externe n'est autorisée.

Cette interdiction concerne également
les données fictives et synthétiques.

Aucun protocole expérimental ne peut
déroger aux conventions générales.

L'installation des dépendances reste
distincte de l'exécution des prototypes.

La consultation de documentation publique
et la gestion du dépôt Git privé restent possibles
dans le respect des règles de confidentialité.

Les corpus expérimentaux ne doivent pas être transmis
à un service externe, y compris par Git.

Les preuves documentaires peuvent être versionnées
si elles ne contiennent aucun contenu interdit.

## 9. EXP-004 — Dépendances

Chaque prototype doit identifier :

- Les bibliothèques utilisées.
- Les versions exactes.
- Les dépendances directes.
- Les dépendances nécessaires à l'exécution.
- Les licences.
- Les contraintes de compatibilité.
- Les vulnérabilités connues.

Les dépendances doivent être reproductibles
à partir du fichier de verrouillage pnpm.

Toute modification significative doit être documentée.

## 10. EXP-005 — Environnement matériel

Chaque expérimentation doit identifier
la machine utilisée.

Les informations pertinentes comprennent :

- Le processeur.
- La mémoire vive.
- Le type de stockage.
- L'espace disponible.
- L'architecture matérielle.
- La carte graphique lorsque pertinente.

Les mesures de performance doivent être associées
à leur environnement matériel réel.

## 11. EXP-006 — Environnement logiciel

Chaque expérimentation doit identifier
les versions réellement utilisées.

Selon le prototype, documenter :

- Windows.
- Node.js.
- pnpm.
- TypeScript.
- Electron.
- Les bibliothèques expérimentées.
- Les outils de test.
- Microsoft Word.
- Les outils de génération ou de lecture PDF.

Une version non utilisée ne doit pas être présentée
comme ayant été testée.

## 12. EXP-007 — Corpus reproductible

Chaque corpus doit posséder
un identifiant unique.

Documenter :

- Son objectif.
- Sa méthode de génération.
- Sa taille.
- Son format.
- Sa structure.
- Ses particularités.
- Ses empreintes lorsque pertinentes.

Les données générées aléatoirement doivent utiliser
une graine reproductible lorsque cela est possible.

Les résultats attendus doivent être définis
indépendamment du résultat produit par le prototype.

## 13. EXP-008 — Critères mesurables

Chaque critère doit identifier :

- Un identifiant.
- Une description.
- Une méthode de vérification.
- Un résultat attendu.
- Un seuil lorsque pertinent.
- Son caractère obligatoire ou facultatif.

Les critères doivent être définis avant les essais.

Un seuil obligatoire non renseigné
empêche la validation du prototype.

Un seuil ne doit pas être abaissé silencieusement
après un résultat défavorable.

## 14. EXP-009 — Approbation préalable

Le protocole individuel doit être approuvé
avant l'exécution des essais de validation.

L'approbation concerne :

- Le périmètre.
- Les hypothèses.
- Les prérequis.
- Les corpus.
- Les critères.
- Les procédures.
- Les conditions d'arrêt.
- Les preuves attendues.

Toute modification ultérieure doit être tracée.

Les résultats obtenus avant approbation
restent exploratoires.

## 15. EXP-010 — Résultats individuels

Les résultats doivent être conservés
pour chaque essai exécuté.

Documenter :

- L'identifiant de l'essai.
- La date.
- Le résultat attendu.
- Le résultat obtenu.
- Le statut.
- Les observations.
- Les preuves associées.

Une synthèse globale ne remplace pas
les résultats individuels.

## 16. EXP-011 — Résultats défavorables

Les résultats défavorables doivent être conservés.

Un essai échoué ne doit pas être supprimé
pour améliorer artificiellement le bilan.

Une nouvelle exécution doit être identifiable.

Les résultats initiaux et corrigés
doivent rester consultables.

## 17. EXP-012 — Essais positifs et négatifs

Chaque prototype doit comporter
des essais positifs et négatifs adaptés.

Lorsque cela est pertinent, prévoir également :

- Des essais aux limites.
- Des entrées invalides.
- Des interruptions.
- Des erreurs de lecture.
- Des erreurs d'écriture.
- Des données corrompues.
- Des situations de récupération.

Les essais négatifs doivent vérifier
le comportement attendu en cas d'échec.

## 18. EXP-013 — Performances

Les performances doivent être mesurées
lorsqu'elles sont pertinentes.

Documenter :

- La mesure.
- L'unité.
- Le seuil attendu.
- Les conditions d'exécution.
- Le nombre de répétitions.
- Les résultats individuels.
- La méthode de calcul.

Les scénarios relevant des cibles de performance
du plan de pilotage utilisent dix essais par scénario.

Distinguer les mesures à froid et à chaud
lorsque cette distinction est pertinente.

Présenter la médiane et le maximum.

Les autres statistiques sont utilisées
selon le protocole approuvé.

## 19. EXP-014 — Intégrité des données

Les expérimentations doivent vérifier
l'intégrité des données manipulées.

Selon le prototype, contrôler :

- Le contenu.
- L'ordre.
- La structure.
- Les identifiants.
- Les relations.
- Les contraintes.
- Les empreintes.
- La restauration.

Les transformations autorisées doivent être définies
avant l'exécution des essais.

Toute perte non maîtrisée doit être signalée.

## 20. EXP-015 — Anomalies

Toute anomalie confirmée doit être enregistrée
dans le registre du prototype.

Chaque anomalie doit posséder :

- Un identifiant unique.
- Une description.
- Une gravité.
- Une priorité.
- Une procédure de reproduction.
- Un résultat attendu.
- Un résultat observé.
- Un statut.
- Une preuve lorsque disponible.

La gravité d'une anomalie ne doit pas être confondue
avec la criticité d'une exigence.

## 21. EXP-016 — Conservation des preuves

Les preuves doivent permettre
de vérifier les résultats annoncés.

Elles peuvent comprendre :

- Des journaux techniques expurgés.
- Des résultats de tests.
- Des empreintes.
- Des mesures.
- Des rapports.
- Des captures autorisées.
- Des références aux fichiers locaux.

Aucune preuve ne doit contenir
de secret ou de donnée interdite.

Les preuves doivent être associées
aux essais et critères concernés.

## 22. EXP-017 — Identification du code

Chaque expérimentation doit identifier
la version exacte du code utilisé.

Documenter :

- La branche Git.
- Le commit de référence.
- L'état du répertoire de travail.
- La version du prototype.
- L'empreinte du fichier de verrouillage.

Si le code comporte des modifications non commitées,
leur état doit être conservé de manière reproductible.

La réception définitive doit identifier
un commit contenant le code effectivement validé.

## 23. EXP-018 — Décision technique

Chaque prototype doit produire
une décision technique argumentée.

Les décisions possibles sont :

- Solution acceptée.
- Alternative à expérimenter.
- Solution rejetée.

La décision doit s'appuyer
sur les résultats et les preuves.

Elle doit préciser les limitations,
les risques et les adaptations nécessaires.

Une notation globale ne peut pas compenser
l'échec d'un critère obligatoire.

## 24. EXP-019 — Critères obligatoires

Tous les critères obligatoires applicables
doivent être satisfaits avant réception.

Un critère non évalué
ne doit pas être considéré comme satisfait.

Une réception avec réserves ne peut pas contourner
un critère obligatoire.

Toute modification du périmètre doit être approuvée
et tracée avant une nouvelle validation.

## 25. EXP-020 — Anomalies bloquantes

Aucune anomalie G1 ou G2 ouverte
n'est compatible avec la réception.

Une anomalie G3 ou G4 peut faire l'objet
d'un report documenté uniquement si :

- Aucun critère obligatoire n'est compromis.
- Le risque est identifié.
- Une action est définie.
- Un responsable est identifié.
- Une échéance est définie.
- L'auteur approuve le report.

Aucune réserve ne peut autoriser
une perte de données non maîtrisée.

## 26. EXP-021 — Non-régression

Toute correction doit être suivie
de vérifications adaptées.

Les essais concernés doivent être réexécutés.

Les fonctionnalités susceptibles d'être affectées
doivent également être vérifiées.

Les résultats précédents doivent être conservés.

Une correction ne doit pas être déclarée validée
sans preuve de vérification.

## 27. EXP-022 — Intégration en production

La validation d'un prototype démontre
la faisabilité d'une solution dans un périmètre défini.

Elle ne constitue pas automatiquement
une validation du code de production.

L'intégration dans Roman Studio nécessite :

- Une adaptation architecturale.
- Une revue du code.
- Des tests d'intégration.
- Des contrôles de sécurité.
- Des tests de non-régression.
- Une validation des exigences concernées.

## 28. EXP-023 — Validation par l'auteur

L'auteur valide les décisions
et les réceptions des prototypes.

Cette validation doit être explicite et tracée.

Elle doit identifier :

- Le prototype.
- La version.
- La décision.
- Les réserves éventuelles.
- La date.

Une validation de protocole ne constitue pas
une validation des résultats expérimentaux.

## 29. EXP-024 — Archivage et Git

Chaque prototype doit conserver
sa documentation et ses preuves.

Les éléments attendus comprennent :

- Le README.
- Le protocole.
- Les résultats.
- Le registre des anomalies.
- La décision technique.
- Le document de réception.

Le code et les documents autorisés
doivent être associés à des commits identifiables.

Les corpus et preuves non autorisés dans Git
doivent rester dans un stockage local adapté.

Leur emplacement et leurs empreintes
doivent être documentés lorsque pertinent.

Les secrets, manuscrits réels et sauvegardes privées
ne doivent jamais être versionnés.

## 30. Seuils de référence des prototypes

| Prototype      | Seuil minimal de référence                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| POC-02         | 100 opérations undo/redo sans perte ; accents et IME ; 20 000 mots                                                    |
| POC-03A        | Rejet de tous les cas négatifs AC-038 à AC-043 ; clés étrangères actives ; migration interrompue restaurée sans perte |
| POC-05         | 10 restaurations identiques ; archive tronquée rejetée                                                                |
| POC-01A        | 10 DOCX fictifs ; texte et ordre conservés à 100 % ; pertes documentées                                               |
| POC-01B        | DOCX ouverts dans Word ; texte et ordre conservés                                                                     |
| POC-14A        | PDF A5 lisible ; aucune troncature ; texte et ordre vérifiés                                                          |
| POC-13 partiel | Installation, désinstallation et réinstallation sans perte                                                            |

Les seuils proviennent des référentiels du projet.

Ils doivent être détaillés dans les protocoles individuels
avant l'exécution des essais.

Les critères complémentaires applicables de l'annexe A29
restent à prendre en compte.

Les seuils non renseignés et les prérequis manquants
doivent être résolus avant expérimentation.

## 31. Cycle de validation

Le cycle commun comprend :

1. Identification du prototype.
2. Lecture des références applicables.
3. Définition du périmètre.
4. Définition des prérequis.
5. Préparation du corpus.
6. Définition des critères.
7. Approbation du protocole.
8. Développement expérimental.
9. Exécution des essais.
10. Collecte des preuves.
11. Analyse des résultats.
12. Traitement des anomalies.
13. Tests de non-régression.
14. Décision technique.
15. Réception par l'auteur.
16. Archivage et identification du commit.

Une étape non exécutée ne doit pas
être présentée comme terminée.

## 32. Conditions de réception

La réception d'un prototype nécessite :

- Un protocole approuvé.
- Des prérequis satisfaits.
- Des données exclusivement fictives.
- Des essais obligatoires exécutés.
- Des critères obligatoires satisfaits.
- Des preuves vérifiables.
- Aucune anomalie G1 ou G2 ouverte.
- Des réserves éventuelles approuvées.
- Une décision technique favorable.
- Une documentation complète.
- Une version du code identifiable.
- Une validation explicite de l'auteur.

## 33. Limitations

Ce document ne constitue pas
une preuve de fonctionnement des prototypes.

Il ne valide aucune technologie particulière.

Il n'autorise aucune utilisation de manuscrit réel.

Les mesures de performance restent à réaliser.

Les dépendances et prérequis individuels
restent à préciser dans les protocoles concernés.

## 34. Historique

| Version | Date       | Modification                                                           |
| ------- | ---------- | ---------------------------------------------------------------------- |
| 1.0     | 04/12/2026 | Création des 24 règles expérimentales communes approuvées par l'auteur |
