# Registre des décisions architecturales — Roman Studio

## 1. Présentation

Ce répertoire contient les Architecture Decision Records,
également appelés ADR, du projet Roman Studio.

Les ADR permettent de conserver une trace structurée
des décisions architecturales importantes prises
pendant la conception, le développement et la maintenance
de l'application.

Ils constituent une mémoire technique du projet.

## 2. Objectifs

Le registre des ADR poursuit les objectifs suivants :

- Conserver l'historique des décisions techniques.
- Documenter les raisons ayant motivé chaque décision.
- Identifier les solutions alternatives étudiées.
- Comprendre les avantages et les inconvénients.
- Identifier les conséquences architecturales.
- Préserver la cohérence technique du projet.
- Faciliter la maintenance à long terme.
- Faciliter la reprise du développement.
- Limiter les changements architecturaux injustifiés.
- Assurer la traçabilité des décisions importantes.
- Identifier les décisions nécessitant une réévaluation.
- Documenter les résultats des prototypes techniques.

## 3. Périmètre

Les ADR concernent principalement les décisions relatives :

- À l'architecture générale.
- Aux technologies principales.
- À l'organisation du monorepo.
- À la modularité.
- Aux frontières architecturales.
- Aux contrats entre composants.
- À la communication IPC.
- À la persistance des données.
- Aux formats documentaires.
- À la sécurité.
- À la confidentialité.
- Aux sauvegardes.
- À la gestion des révisions.
- Aux fournisseurs d'intelligence artificielle.
- Aux performances.
- À l'importation et à l'exportation.
- À la distribution de l'application.
- Aux migrations techniques importantes.

Toutes les décisions de programmation quotidiennes
ne nécessitent pas la création d'un ADR.

## 4. Position dans la documentation

Le registre des ADR complète les documents suivants :

- Le cahier des charges de Roman Studio.
- Le plan de pilotage.
- La matrice de pilotage.
- README.md.
- CONTRIBUTING.md.
- SECURITY.md.
- CHANGELOG.md.
- docs/architecture/overview.md.
- docs/development/setup.md.
- docs/development/conventions.md.

Les ADR documentent les décisions architecturales.

Ils ne remplacent pas les exigences fonctionnelles,
les règles métier ou les critères de réception.

## 5. Hiérarchie documentaire

Les exigences validées du cahier des charges
constituent la référence fonctionnelle et technique générale.

Le plan de pilotage organise la stratégie de réalisation.

La matrice de pilotage assure le suivi des exigences,
des dépendances et des validations.

Les ADR documentent les choix architecturaux
permettant de satisfaire ces exigences.

Une décision architecturale ne doit pas modifier
silencieusement une exigence validée.

Toute contradiction importante doit être identifiée,
analysée et résolue avant la poursuite du développement.

## 6. Quand créer un ADR

Un ADR doit être envisagé lorsqu'une décision :

- Affecte plusieurs modules.
- Modifie une frontière architecturale.
- Introduit une technologie structurante.
- Modifie un format de données persistant.
- Affecte la sécurité des manuscrits.
- Affecte la confidentialité des données.
- Introduit une dépendance importante.
- Affecte les mécanismes de sauvegarde.
- Affecte la compatibilité entre versions.
- Présente un coût de modification important.
- Introduit un compromis architectural significatif.
- Nécessite une validation par prototype.
- Remplace une décision précédemment acceptée.

La création d'un ADR doit rester proportionnée
à l'importance de la décision.

## 7. Décisions ne nécessitant pas systématiquement un ADR

Les éléments suivants ne nécessitent généralement pas
la création d'un ADR indépendant :

- La correction d'une faute de frappe.
- Le renommage d'une variable locale.
- Le formatage d'un fichier.
- La correction d'une erreur mineure.
- L'ajout d'un test unitaire simple.
- Une modification graphique sans conséquence architecturale.
- Une mise à jour documentaire mineure.
- Une mise à jour compatible d'une dépendance secondaire.

Ces modifications restent soumises
aux règles habituelles de contribution.

## 8. Organisation du registre

Chaque ADR est conservé dans un fichier Markdown indépendant.

Le fichier README.md constitue le registre principal.

Les décisions sont numérotées progressivement.

Exemple :

```text
docs/adr/
├── README.md
├── 0001-architecture.md
├── 0002-example-decision.md
└── 0003-example-decision.md
```

Les fichiers 0002 et 0003 présentés ici
sont uniquement des exemples d'organisation.

## 9. Convention de nommage

Les fichiers ADR utilisent la convention suivante :

```text
NNNN-decision-name.md
```

Avec :

- NNNN : numéro unique sur quatre chiffres.
- decision-name : nom court et explicite.
- md : extension Markdown.

Les noms techniques utilisent principalement l'anglais.

Les titres et le contenu des décisions
sont principalement rédigés en français.

## 10. Identifiants

Chaque décision dispose d'un identifiant unique.

Exemples :

```text
ADR-0001
ADR-0002
ADR-0003
```

Un identifiant attribué ne doit pas être réutilisé.

La suppression ou le remplacement d'une décision
ne doit pas entraîner la renumérotation des autres ADR.

## 11. Métadonnées

Chaque ADR doit identifier au minimum :

- Son identifiant.
- Son titre.
- Son statut.
- Sa date de création.
- Sa date de décision, lorsqu'elle existe.
- Sa dernière modification.
- Son périmètre.
- Les versions concernées.
- Les lots concernés.
- Les exigences associées, lorsqu'elles sont identifiées.
- Les décisions liées.

Les métadonnées doivent correspondre
à l'état réel de la décision.

Une information inconnue doit être indiquée
comme restant à déterminer.

## 12. Statuts des décisions

Les statuts suivants sont utilisés.

| Statut             | Signification                              |
| ------------------ | ------------------------------------------ |
| Proposée           | Décision soumise à analyse                 |
| En expérimentation | Décision nécessitant un prototype          |
| Acceptée           | Décision approuvée                         |
| Rejetée            | Décision étudiée mais non retenue          |
| Dépréciée          | Décision déconseillée mais encore présente |
| Remplacée          | Décision remplacée par un autre ADR        |

Le statut Acceptée ne signifie pas nécessairement
que la décision est déjà implémentée.

## 13. État d'implémentation

L'état d'implémentation doit être distingué
du statut de la décision architecturale.

Les états suivants peuvent être utilisés :

| État          | Signification               |
| ------------- | --------------------------- |
| Non commencée | Aucun développement réalisé |
| En cours      | Développement partiel       |
| Implémentée   | Développement terminé       |
| Vérifiée      | Implémentation contrôlée    |
| Retirée       | Implémentation supprimée    |

Une décision acceptée peut donc disposer
d'une implémentation non commencée.

Une implémentation vérifiée doit disposer
de preuves de validation adaptées.

## 14. Cycle de vie

Une décision peut suivre le cycle suivant :

```mermaid
flowchart TD
    A[Proposée] --> B[Analyse]
    B --> C[En expérimentation]
    B --> D[Acceptée]
    B --> E[Rejetée]
    C --> B
    D --> F[Dépréciée]
    D --> G[Remplacée]
    F --> G
```

Le passage par une expérimentation
n'est pas obligatoire pour toutes les décisions.

Une décision peut rester proposée
tant que les informations nécessaires sont insuffisantes.

## 15. Création d'une décision

La création d'un ADR doit suivre
une démarche structurée.

1. Identifier le problème architectural.
2. Identifier les exigences concernées.
3. Décrire le contexte.
4. Identifier les contraintes.
5. Étudier les solutions alternatives.
6. Identifier les critères de comparaison.
7. Analyser les risques.
8. Déterminer si un prototype est nécessaire.
9. Formuler une décision proposée.
10. Documenter ses conséquences.
11. Définir les conditions de validation.
12. Soumettre la décision à approbation.

La profondeur de l'analyse doit rester adaptée
à l'importance de la décision.

## 16. Contexte

La section Contexte doit expliquer :

- Le problème rencontré.
- Les besoins concernés.
- L'état actuel du projet.
- Les limitations existantes.
- Les contraintes fonctionnelles.
- Les contraintes techniques.
- Les contraintes de sécurité.
- Les dépendances importantes.

Le contexte doit permettre de comprendre
pourquoi une décision est nécessaire.

## 17. Objectifs et critères de décision

Les objectifs doivent être identifiables.

Les critères de décision peuvent notamment comprendre :

- La simplicité.
- La maintenabilité.
- La sécurité.
- La confidentialité.
- La fiabilité.
- Les performances.
- La compatibilité.
- La testabilité.
- La modularité.
- La facilité de migration.
- La maturité des technologies.
- La maintenance des dépendances.
- Les licences.
- Les coûts.
- L'expérience utilisateur.
- La facilité de développement.

Les critères doivent être adaptés
à la décision étudiée.

## 18. Solutions alternatives

Les solutions alternatives significatives
doivent être documentées.

Pour chaque alternative, préciser lorsque pertinent :

- Sa description.
- Ses avantages.
- Ses inconvénients.
- Ses contraintes.
- Ses risques.
- Ses dépendances.
- Ses coûts potentiels.
- Sa compatibilité avec les exigences.
- Les raisons de son acceptation ou de son rejet.

Les alternatives ne doivent pas être inventées
uniquement pour compléter artificiellement un ADR.

## 19. Comparaison des solutions

Une comparaison qualitative peut être utilisée
lorsqu'elle suffit à justifier une décision.

Une matrice de comparaison peut être utilisée
pour les décisions complexes.

Exemple :

| Critère        | Solution A | Solution B |
| -------------- | ---------- | ---------- |
| Maintenabilité | À évaluer  | À évaluer  |
| Sécurité       | À évaluer  | À évaluer  |
| Performance    | À mesurer  | À mesurer  |
| Compatibilité  | À vérifier | À vérifier |

Les évaluations doivent distinguer :

- Les faits vérifiés.
- Les résultats mesurés.
- Les estimations.
- Les hypothèses.
- Les préférences techniques.

Une note chiffrée ne doit pas être présentée
comme une mesure objective sans méthode définie.

## 20. Décision retenue

La décision doit être formulée explicitement.

Elle doit préciser :

- La solution retenue.
- Son périmètre.
- Les conditions d'application.
- Les éventuelles restrictions.
- Les composants concernés.
- Les éléments restant à confirmer.

Une décision partielle doit être identifiée
comme telle.

Les éléments restant à expérimenter
ne doivent pas être présentés comme définitivement validés.

## 21. Justification

La justification doit expliquer
pourquoi la solution a été retenue.

Elle doit notamment prendre en compte :

- Les exigences du projet.
- Les contraintes identifiées.
- Les alternatives étudiées.
- Les avantages attendus.
- Les compromis acceptés.
- Les résultats des prototypes disponibles.

La justification doit rester compréhensible
indépendamment des échanges ayant précédé la décision.

## 22. Conséquences positives

Les conséquences positives doivent identifier
les bénéfices attendus ou constatés.

Exemples :

- Une meilleure séparation des responsabilités.
- Une réduction du couplage.
- Une amélioration de la testabilité.
- Une meilleure protection des données.
- Une simplification de la maintenance.
- Une meilleure évolutivité.

Les bénéfices attendus doivent être distingués
des bénéfices effectivement vérifiés.

## 23. Conséquences négatives

Les conséquences négatives doivent être documentées
avec la même attention que les avantages.

Exemples :

- Une complexité supplémentaire.
- Une augmentation du nombre de dépendances.
- Un coût de développement supérieur.
- Une contrainte de compatibilité.
- Une consommation de ressources supplémentaire.
- Une difficulté de migration.
- Une dépendance à une technologie particulière.

Une décision ne doit pas être présentée
comme dépourvue d'inconvénients sans justification.

## 24. Risques

Chaque ADR doit identifier
les risques significatifs associés à la décision.

Pour chaque risque, préciser lorsque nécessaire :

- Sa description.
- Sa probabilité estimée.
- Son impact potentiel.
- Les mesures de prévention.
- Les mesures de réduction.
- Les conditions de surveillance.
- Les risques résiduels.

Les risques critiques doivent être reportés
dans les documents de pilotage appropriés.

## 25. Sécurité et confidentialité

Toute décision affectant les données utilisateur
doit examiner ses conséquences sur la sécurité.

L'analyse doit notamment considérer :

- Les accès aux manuscrits.
- Les données persistantes.
- Les fichiers temporaires.
- Les sauvegardes.
- Les secrets.
- Les permissions.
- Les communications externes.
- Les journaux techniques.
- Les mécanismes de récupération.

Les décisions doivent respecter SECURITY.md
et les exigences de sécurité applicables.

Aucune décision ne doit autoriser implicitement
la transmission externe de contenus confidentiels.

## 26. Prototypes techniques

Une décision peut nécessiter
une preuve de concept avant sa validation définitive.

Les prototypes doivent permettre
de réduire une incertitude technique identifiée.

Un ADR associé à un prototype doit préciser :

- L'objectif du prototype.
- Les hypothèses à vérifier.
- Les technologies étudiées.
- Les scénarios de test.
- Les critères de réussite.
- Les résultats obtenus.
- Les limitations constatées.
- La conclusion technique.

Un prototype réussi ne garantit pas
automatiquement la qualité d'une implémentation finale.

## 27. Validation

Les conditions de validation doivent être explicites.

Elles peuvent comprendre :

- Des tests unitaires.
- Des tests d'intégration.
- Des tests de sécurité.
- Des tests de compatibilité.
- Des tests de migration.
- Des tests de restauration.
- Des mesures de performance.
- Des vérifications manuelles.
- Une analyse des dépendances.
- Une revue architecturale.

Une validation non réalisée doit être identifiée
comme restant à effectuer.

## 28. Approbation

Les décisions architecturales importantes
doivent être approuvées par le responsable du projet.

Les propositions produites par des assistants
d'intelligence artificielle ne constituent pas
une approbation automatique.

L'approbation doit prendre en compte :

- Les objectifs de Roman Studio.
- Les contraintes du projet.
- Les risques identifiés.
- Les résultats des expérimentations.
- Les conséquences à long terme.

Une décision peut être acceptée sous conditions
si les conditions restantes sont explicitement documentées.

## 29. Mise en oeuvre

L'acceptation d'un ADR ne déclenche pas
automatiquement son implémentation.

La réalisation doit respecter :

- La version cible.
- Le lot de développement concerné.
- Les dépendances techniques.
- Les prérequis.
- Les exigences de sécurité.
- Les critères de réception.

L'état d'implémentation doit être actualisé
lorsque le développement progresse.

## 30. Réévaluation

Une décision peut être réévaluée lorsqu'un changement
important remet en cause sa pertinence.

Les causes possibles comprennent :

- Une vulnérabilité importante.
- L'abandon d'une technologie.
- Une incompatibilité majeure.
- Une évolution des exigences.
- Un problème de performance.
- Un résultat de prototype défavorable.
- Une difficulté de maintenance.
- Une évolution des contraintes matérielles.
- Une modification des besoins de sécurité.

Une réévaluation ne doit pas conduire
à effacer l'historique de la décision initiale.

## 31. Remplacement d'une décision

Lorsqu'une décision acceptée est remplacée,
un nouvel ADR doit être créé.

L'ancien ADR doit :

- Conserver son identifiant.
- Conserver son contexte initial.
- Conserver sa décision historique.
- Indiquer son nouveau statut.
- Référencer le nouvel ADR.

Le nouvel ADR doit expliquer
pourquoi la décision précédente est remplacée.

## 32. Modification des ADR existants

Les corrections mineures sont autorisées.

Elles peuvent concerner :

- Les fautes de frappe.
- Le formatage.
- Les références.
- Les précisions non contradictoires.
- L'état d'implémentation.
- Les résultats de validation.

Une modification substantielle d'une décision acceptée
doit faire l'objet d'une nouvelle décision.

L'historique Git doit permettre de retrouver
les modifications apportées aux documents.

## 33. Traçabilité

Chaque ADR doit être relié
aux éléments concernés lorsque cela est possible.

Les références peuvent comprendre :

- Des exigences du cahier des charges.
- Des lots de développement.
- Des prototypes techniques.
- Des anomalies.
- Des modules.
- Des tests.
- Des décisions précédentes.
- Des documents d'architecture.

Les identifiants utilisés doivent correspondre
aux références réellement attribuées.

Aucun identifiant fictif ne doit être présenté
comme une référence officielle du projet.

## 34. Registre des décisions

Le registre suivant recense
les décisions architecturales documentées.

| Identifiant | Décision                                      | Statut   | Version cible |
| ----------- | --------------------------------------------- | -------- | ------------- |
| ADR-0001    | [Architecture générale](0001-architecture.md) | Acceptée | V0.1 à V1.0   |

Le statut de chaque entrée doit être synchronisé
avec le document correspondant.

Les décisions futures seront ajoutées
progressivement au registre.

## 35. Sujets architecturaux prévisionnels

Les sujets suivants pourront nécessiter
des ADR indépendants.

| Sujet                     | Périmètre envisagé                  |
| ------------------------- | ----------------------------------- |
| Architecture générale     | Organisation globale                |
| Monorepo                  | Packages et dépendances             |
| Electron                  | Processus et isolation              |
| IPC                       | Contrats et autorisations           |
| Persistance               | SQLite et accès aux données         |
| Migrations                | Évolution des schémas               |
| Modèle documentaire       | RS-DOC1                             |
| Éditeur                   | Structure et édition des manuscrits |
| Révisions                 | Historique et immutabilité          |
| Sauvegardes               | Création et restauration            |
| Sécurité                  | Protection des données locales      |
| Chiffrement               | Bases, fichiers et sauvegardes      |
| Importation Word          | Fidélité documentaire               |
| Exportation Word          | Génération des documents            |
| Exportation PDF           | Chaîne de rendu                     |
| Recherche                 | Indexation et recherche locale      |
| Intelligence artificielle | Fournisseurs et autorisations       |
| Mémoire narrative         | Faits et contexte                   |
| Cohérence narrative       | Règles et analyses                  |
| Design system             | Thèmes et composants                |
| Pagination                | Mise en page des ouvrages           |
| Extensions                | Isolation et permissions            |
| Performances              | Traitements et optimisation         |
| Distribution              | Installation et mises à jour        |

Cette liste est prévisionnelle.

Elle ne constitue pas une attribution définitive
des futurs identifiants ADR.

## 36. Modèle de document ADR

Le modèle suivant doit servir de référence
pour les futures décisions architecturales.

```markdown
# ADR-NNNN — Titre de la décision

## Métadonnées

| Propriété             | Valeur        |
| --------------------- | ------------- |
| Identifiant           | ADR-NNNN      |
| Statut                | Proposée      |
| Implémentation        | Non commencée |
| Date de création      | AAAA-MM-JJ    |
| Date de décision      | À déterminer  |
| Dernière modification | AAAA-MM-JJ    |
| Version cible         | À déterminer  |
| Lot concerné          | À déterminer  |

## 1. Contexte

Décrire le problème architectural.

## 2. Objectifs

Identifier les objectifs de la décision.

## 3. Contraintes

Présenter les contraintes applicables.

## 4. Critères de décision

Identifier les critères de comparaison.

## 5. Solutions alternatives

Présenter les solutions étudiées.

## 6. Comparaison

Comparer les alternatives pertinentes.

## 7. Décision

Présenter la solution retenue ou proposée.

## 8. Justification

Expliquer les raisons de la décision.

## 9. Conséquences positives

Identifier les bénéfices attendus.

## 10. Conséquences négatives

Identifier les compromis acceptés.

## 11. Risques

Identifier les risques et les mesures associées.

## 12. Sécurité et confidentialité

Analyser les conséquences sur les données.

## 13. Mise en oeuvre

Décrire les modalités de réalisation.

## 14. Prototypes

Identifier les expérimentations nécessaires.

## 15. Critères de validation

Définir les conditions de réception.

## 16. Résultats de validation

Présenter les résultats réellement obtenus.

## 17. Traçabilité

Identifier les exigences et documents associés.

## 18. Décisions liées

Référencer les autres ADR concernés.

## 19. Conditions de réévaluation

Identifier les situations nécessitant une révision.

## 20. Historique

Documenter les évolutions importantes.
```

Le modèle peut être adapté
à la complexité de chaque décision.

Les sections non applicables peuvent être identifiées
explicitement comme telles.

## 37. Exemple de traçabilité

Une décision peut être associée
à plusieurs éléments du projet.

Exemple illustratif :

| Type      | Référence                      |
| --------- | ------------------------------ |
| Version   | V0.1                           |
| Lot       | Lot concerné                   |
| Exigence  | Identifiant réel de l'exigence |
| Prototype | Identifiant réel du prototype  |
| Test      | Identifiant réel du test       |
| Anomalie  | Identifiant réel de l'anomalie |

Les références doivent être complétées
à partir des documents officiels de pilotage.

## 38. Checklist de réception d'un ADR

Avant l'acceptation d'une décision,
les points suivants doivent être vérifiés :

- [ ] L'identifiant est unique.
- [ ] Le titre est explicite.
- [ ] Le contexte est compréhensible.
- [ ] Les objectifs sont identifiés.
- [ ] Les contraintes sont documentées.
- [ ] Les alternatives pertinentes sont étudiées.
- [ ] La décision est clairement formulée.
- [ ] La justification est documentée.
- [ ] Les conséquences positives sont identifiées.
- [ ] Les conséquences négatives sont identifiées.
- [ ] Les risques importants sont documentés.
- [ ] La sécurité est prise en compte.
- [ ] Les prototypes nécessaires sont identifiés.
- [ ] Les critères de validation sont définis.
- [ ] Les résultats non obtenus sont signalés.
- [ ] Les références sont cohérentes.
- [ ] Le statut correspond à la situation réelle.
- [ ] L'état d'implémentation est renseigné.
- [ ] La décision a été approuvée.
- [ ] Le registre des ADR est actualisé.

Cette checklist doit être adaptée
au périmètre de la décision.

## 39. Confidentialité des ADR

Les ADR constituent une documentation technique.

Ils ne doivent pas contenir :

- Des manuscrits personnels.
- Des extraits littéraires confidentiels.
- Des mots de passe.
- Des clés API.
- Des jetons d'accès.
- Des clés privées.
- Des données personnelles inutiles.
- Des informations de connexion sensibles.

Les exemples utilisés doivent être fictifs
ou suffisamment anonymisés.

## 40. Maintenance du registre

Le registre doit être actualisé lors :

- De la création d'un ADR.
- De l'acceptation d'une décision.
- Du rejet d'une décision.
- De la dépréciation d'une décision.
- Du remplacement d'une décision.
- D'une modification importante de son périmètre.

Les liens et références doivent être vérifiés
lors des audits documentaires.

Les décisions historiques doivent rester consultables.

## 41. Références méthodologiques

La méthodologie des ADR s'inspire notamment
des pratiques suivantes :

- Architecture Decision Records.
- Architecture Decision Records de Michael Nygard.
- Markdown Architectural Decision Records.

Ressources complémentaires :

- https://adr.github.io/
- https://adr.github.io/madr/

La méthodologie est adaptée
aux besoins spécifiques de Roman Studio.

## 42. Principes fondamentaux

Les décisions architecturales de Roman Studio
doivent privilégier :

- La protection des manuscrits.
- L'intégrité des données.
- La confidentialité.
- La maîtrise des dépendances.
- La simplicité lorsque cela est possible.
- La modularité lorsque cela est nécessaire.
- La maintenabilité à long terme.
- La validation par des preuves.
- La traçabilité des décisions.
- La maîtrise de l'évolution du projet.

Une décision doit rester réévaluable
lorsque de nouvelles informations le justifient.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
