# {{POC_ID}} — Protocole expérimental

## 1. Identification

| Propriété            | Valeur             |
| -------------------- | ------------------ |
| Projet               | Roman Studio       |
| Prototype            | {{POC_ID}}         |
| Intitulé             | {{POC_TITLE}}      |
| Version cible        | {{TARGET_VERSION}} |
| Version du protocole | 1.0                |
| Statut               | Brouillon          |
| Date de création     | À renseigner       |
| Date de validation   | À renseigner       |
| Responsable          | À renseigner       |

## 2. Objet du protocole

Décrire l'objectif de l'expérimentation
et la décision technique attendue.

## 3. Problématique technique

Décrire précisément le problème
que le prototype doit permettre de résoudre.

## 4. Références documentaires

| Document                | Version      | Référence    |
| ----------------------- | ------------ | ------------ |
| Cahier des charges      | À renseigner | À renseigner |
| Plan de pilotage        | À renseigner | À renseigner |
| Matrice de pilotage     | À renseigner | À renseigner |
| Décision architecturale | À renseigner | À renseigner |

## 5. Exigences concernées

| Identifiant  | Description  | Criticité    | Critère associé |
| ------------ | ------------ | ------------ | --------------- |
| À renseigner | À renseigner | À renseigner | À renseigner    |

## 6. Hypothèses expérimentales

| Identifiant | Hypothèse    | Méthode de vérification |
| ----------- | ------------ | ----------------------- |
| H-001       | À renseigner | À renseigner            |

Chaque hypothèse doit pouvoir être vérifiée
ou invalidée par une expérimentation.

## 7. Périmètre inclus

Identifier les comportements,
fonctionnalités et risques étudiés.

## 8. Périmètre exclu

Identifier les comportements
qui ne seront pas évalués.

Une exclusion ne constitue pas
un abandon d'exigence.

## 9. Prérequis documentaires

- Référentiel applicable identifié.
- Exigences concernées identifiées.
- Hypothèses définies.
- Critères de réussite définis.
- Arbitrages nécessaires validés.

## 10. Prérequis techniques

| Prérequis    | Version ou condition | Statut      |
| ------------ | -------------------- | ----------- |
| À renseigner | À renseigner         | Non vérifié |

Aucune expérimentation ne doit commencer
si un prérequis obligatoire manque.

## 11. Dépendances entre prototypes

| Prototype    | Résultat nécessaire | Statut      |
| ------------ | ------------------- | ----------- |
| À renseigner | À renseigner        | Non vérifié |

Préciser explicitement si aucune dépendance
n'est nécessaire.

## 12. Environnement matériel

| Élément           | Caractéristique |
| ----------------- | --------------- |
| Processeur        | À renseigner    |
| Mémoire vive      | À renseigner    |
| Carte graphique   | À renseigner    |
| Type de stockage  | À renseigner    |
| Espace disponible | À renseigner    |

## 13. Environnement logiciel

| Élément                | Version      |
| ---------------------- | ------------ |
| Système d'exploitation | À renseigner |
| Architecture           | À renseigner |
| Node.js                | À renseigner |
| pnpm                   | À renseigner |
| TypeScript             | À renseigner |
| Vitest                 | À renseigner |
| Autres outils          | À renseigner |

## 14. Technologies évaluées

| Technologie  | Version exacte | Rôle         |
| ------------ | -------------- | ------------ |
| À renseigner | À renseigner   | À renseigner |

## 15. Alternatives techniques

| Alternative  | Avantage attendu | Risque identifié |
| ------------ | ---------------- | ---------------- |
| À renseigner | À renseigner     | À renseigner     |

## 16. Variables expérimentales

Identifier les paramètres susceptibles
d'influencer les résultats.

Distinguer :

- Les variables modifiées.
- Les variables mesurées.
- Les paramètres maintenus constants.
- Les facteurs externes non maîtrisés.

## 17. Corpus expérimental

| Identifiant | Description  | Volume       | Origine |
| ----------- | ------------ | ------------ | ------- |
| CORPUS-001  | À renseigner | À renseigner | Fictive |

Aucun manuscrit réel
ne doit être utilisé.

## 18. Génération des données

Décrire la méthode de génération
des données expérimentales.

Préciser les scripts,
paramètres et graines aléatoires
lorsque cela est applicable.

Les données doivent être reproductibles.

## 19. Intégrité des données

Définir les contrôles permettant
de vérifier l'intégrité du corpus.

Préciser si nécessaire :

- Les empreintes SHA256.
- Le nombre d'éléments.
- Le volume attendu.
- La structure attendue.
- Les valeurs de référence.
- Les comparaisons avant et après essai.

## 20. Préparation de l'expérimentation

Décrire dans l'ordre :

1. La préparation de l'environnement.
2. L'installation des dépendances.
3. La génération des données.
4. La vérification des prérequis.
5. La préparation des mesures.
6. La vérification de l'état initial.

## 21. Critères de validation

| Identifiant | Description  | Seuil attendu | Méthode      | Obligatoire |
| ----------- | ------------ | ------------- | ------------ | ----------- |
| CRIT-001    | À renseigner | À renseigner  | À renseigner | Oui         |

Chaque critère obligatoire doit disposer
d'un seuil mesurable avant exécution.

Un seuil non renseigné interdit
la validation du critère concerné.

## 22. Inventaire des essais

| Identifiant | Type         | Objectif     | Critère associé |
| ----------- | ------------ | ------------ | --------------- |
| TEST-001    | À renseigner | À renseigner | CRIT-001        |

Les identifiants doivent être uniques
dans le périmètre du prototype.

## 23. Essais positifs

Pour chaque essai, renseigner :

- Identifiant.
- Objectif.
- Prérequis.
- Données utilisées.
- État initial.
- Procédure.
- Résultat attendu.
- Critère associé.
- Preuve attendue.

## 24. Essais négatifs

Définir les comportements attendus
en présence de données invalides
ou de conditions anormales.

Étudier lorsque cela est pertinent :

- Entrées invalides.
- Données manquantes.
- Formats incorrects.
- Valeurs hors limites.
- Opérations interdites.
- Fichiers corrompus.
- Erreurs de dépendances.

## 25. Essais aux limites

Définir les essais portant sur :

- Les valeurs minimales.
- Les valeurs maximales.
- Les contenus vides.
- Les volumes importants.
- Les caractères particuliers.
- Les situations inhabituelles.

Les cas non applicables doivent être justifiés.

## 26. Essais de performance

| Mesure       | Unité        | Seuil        | Répétitions  |
| ------------ | ------------ | ------------ | ------------ |
| À renseigner | À renseigner | À renseigner | À renseigner |

Préciser les conditions de mesure,
les outils utilisés et les phases
d'échauffement éventuelles.

Conserver les mesures individuelles
et les résultats agrégés.

Les seuils doivent provenir du référentiel
ou d'une décision technique documentée.

## 27. Essais de robustesse

Définir les essais permettant
d'évaluer la résistance aux erreurs.

Selon le périmètre du prototype :

- Fermeture brutale.
- Interruption d'une opération.
- Ressources indisponibles.
- Espace disque insuffisant.
- Opérations répétées.
- Échecs partiels.

Les simulations doivent être isolées
des données et ressources personnelles.

## 28. Essais de sécurité

Définir les contrôles applicables :

- Validation des entrées.
- Protection des fichiers.
- Isolation des données.
- Absence de transmission non autorisée.
- Gestion des erreurs.
- Gestion des fichiers temporaires.
- Respect du périmètre d'exécution.

Aucune transmission de contenu expérimental
vers un service externe n'est autorisée.

Cette interdiction concerne également
les données fictives et synthétiques.

Aucun protocole expérimental ne peut
déroger aux conventions générales.

L'installation des dépendances reste
distincte de l'exécution des prototypes.

## 29. Procédure d'exécution

Décrire les commandes et actions
dans leur ordre exact.

Chaque opération doit être reproductible.

Identifier les actions automatisées
et les actions manuelles.

## 30. Collecte des preuves

Pour chaque essai, conserver
les preuves pertinentes :

- Identifiant de l'essai.
- Date et heure.
- Version du code.
- Version du protocole.
- Version du corpus.
- Commandes exécutées.
- Résultat obtenu.
- Journaux expurgés.
- Captures fictives si nécessaire.
- Mesures et empreintes utiles.

Aucune preuve ne doit contenir
de donnée personnelle ou confidentielle.

## 31. Conditions d'arrêt

Suspendre l'expérimentation en cas de :

- Risque de perte de données.
- Violation de confidentialité.
- Prérequis obligatoire absent.
- Environnement non conforme.
- Critère obligatoire non défini.
- Comportement destructif non maîtrisé.
- Anomalie bloquante.

Documenter la cause de l'arrêt
avant toute reprise.

## 32. Gestion des anomalies

Chaque anomalie doit être enregistrée
dans le document docs/anomalies.md.

Les résultats négatifs doivent être conservés.

Toute correction doit être suivie
des essais de régression nécessaires.

## 33. Modification du protocole

Le protocole doit être validé
avant l'exécution des essais.

Toute modification ultérieure doit :

- Être justifiée.
- Être datée.
- Être versionnée.
- Identifier les critères concernés.
- Conserver les résultats antérieurs.
- Identifier les essais à recommencer.
- Faire l'objet d'une nouvelle validation.

Il est interdit d'abaisser silencieusement
un seuil pour transformer un échec
en réussite.

## 34. Conditions de réception

Le prototype peut être validé lorsque :

- Les prérequis obligatoires sont satisfaits.
- Les essais obligatoires sont exécutés.
- Les critères obligatoires sont satisfaits.
- Les preuves sont disponibles.
- Les anomalies bloquantes sont résolues.
- Les limitations sont documentées.
- La décision technique est formalisée.

Un essai non exécuté ne constitue pas
un essai réussi.

Un essai non applicable doit être justifié.

## 35. Historique du protocole

| Version | Date         | Modification      | Validation |
| ------- | ------------ | ----------------- | ---------- |
| 1.0     | À renseigner | Création initiale | En attente |

## 36. Approbation avant expérimentation

| Contrôle                    | Statut      |
| --------------------------- | ----------- |
| Périmètre défini            | Non vérifié |
| Exigences identifiées       | Non vérifié |
| Prérequis vérifiés          | Non vérifié |
| Corpus défini               | Non vérifié |
| Critères mesurables         | Non vérifié |
| Essais définis              | Non vérifié |
| Conditions d'arrêt définies | Non vérifié |
| Protocole approuvé          | Non         |

Date d'approbation : à renseigner.

Responsable de l'approbation : à renseigner.

Aucune validation expérimentale
ne peut être déclarée sur la seule base
de ce modèle documentaire.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
