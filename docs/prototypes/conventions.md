# Conventions des prototypes techniques — Roman Studio

## 1. Objet

Ce document définit les conventions communes
aux prototypes techniques de Roman Studio.

Il complète les conventions générales
du projet et les décisions architecturales.

## 2. Périmètre

Ces conventions s'appliquent à tous les prototypes
situés dans le répertoire `prototypes/`.

Elles ne remplacent pas les exigences
du cahier des charges.

## 3. Objectifs

Chaque prototype doit permettre de :

- Vérifier une hypothèse technique.
- Mesurer la faisabilité d'une solution.
- Identifier les limitations.
- Identifier les risques.
- Comparer les alternatives si nécessaire.
- Produire des preuves reproductibles.
- Formaliser une décision technique.

## 4. Indépendance

Les prototypes sont indépendants
du futur code applicatif.

Aucun module de production ne doit dépendre
directement d'un prototype.

La réutilisation du code expérimental
nécessite une validation et une adaptation
aux règles de production.

## 5. Structure commune

Chaque prototype utilise, selon ses besoins,
la structure suivante :

```text
poc-xx-name/
├── src/
├── tests/
├── fixtures/
├── docs/
├── README.md
├── package.json
└── tsconfig.json
```

Des fichiers de configuration supplémentaires
peuvent être ajoutés lorsque cela est nécessaire.

## 6. Identification des prototypes

Chaque prototype conserve son identifiant POC
issu du référentiel de pilotage.

Les subdivisions sont conservées.

Exemples :

- POC-01A.
- POC-01B.
- POC-02.
- POC-03A.
- POC-05.
- POC-13.
- POC-14A.

Le périmètre partiel du POC-13
doit être explicitement documenté.

## 7. Nommage des répertoires

Les répertoires utilisent le kebab-case.

Exemple :

`poc-02-editor`

## 8. Nommage des packages

Les packages utilisent le scope :

`@roman-studio/`

Exemple :

`@roman-studio/poc-02-editor`

Tous les packages expérimentaux sont privés.

Ils ne doivent pas être publiés
sur un registre de packages.

## 9. Nommage du code

| Élément            | Convention       |
| ------------------ | ---------------- |
| Fichier TypeScript | kebab-case       |
| Composant React    | PascalCase       |
| Fonction           | camelCase        |
| Variable           | camelCase        |
| Classe             | PascalCase       |
| Interface          | PascalCase       |
| Type               | PascalCase       |
| Constante globale  | UPPER_SNAKE_CASE |
| Documentation      | kebab-case       |

Les noms doivent être explicites
et cohérents avec leur responsabilité.

## 10. Langues

Le code source utilise principalement l'anglais.

La documentation utilise principalement le français.

Les messages destinés à l'utilisateur
peuvent être rédigés en français.

## 11. TypeScript

Chaque prototype doit utiliser TypeScript
en mode strict.

La configuration commune du projet
doit être étendue lorsque cela est applicable.

Toute dérogation doit être justifiée.

Les erreurs TypeScript ne doivent pas être ignorées.

## 12. Qualité du code

Les règles ESLint, Prettier et EditorConfig
du projet restent applicables.

Toute exception locale doit être limitée,
documentée et justifiée.

## 13. Dépendances

Les dépendances doivent être :

- Nécessaires au prototype.
- Identifiées.
- Documentées.
- Compatibles avec l'environnement.
- Installées avec une version exacte.
- Contrôlées du point de vue de la sécurité.
- Contrôlées du point de vue des licences.

Les dépendances expérimentales doivent rester
dans le package du prototype concerné.

## 14. Configuration pnpm

Chaque prototype constitue un package
du workspace pnpm.

Le fichier de verrouillage racine
reste la référence commune.

Aucun fichier de verrouillage indépendant
ne doit être créé sans justification.

## 15. Données fictives

Les prototypes utilisent exclusivement
des données fictives ou synthétiques.

Aucun manuscrit réel ne doit être utilisé.

Les données de test doivent être identifiables,
reproductibles et dépourvues de données personnelles.

## 16. Fixtures

Le répertoire `fixtures/` contient
les données nécessaires aux essais.

Chaque corpus doit être documenté.

Les fichiers générés automatiquement
doivent pouvoir être reproduits.

Les exceptions Git nécessaires aux fixtures
doivent être explicites et limitées.

## 17. Confidentialité

Il est interdit d'enregistrer dans Git :

- Des manuscrits personnels.
- Des données privées.
- Des identifiants de connexion.
- Des clés API.
- Des mots de passe.
- Des sauvegardes personnelles.
- Des bases de données personnelles.

Aucune transmission de contenu
vers un service externe n'est autorisée.

L'installation des dépendances
reste distincte de l'exécution des prototypes.

## 18. Sécurité

Chaque prototype doit respecter
les principes de sécurité applicables.

Les entrées externes doivent être validées.

Les erreurs doivent être traitées explicitement.

Les fichiers temporaires doivent être maîtrisés.

Aucune opération destructive ne doit cibler
des données extérieures au périmètre de test.

## 19. Tests automatisés

Les tests automatisés doivent couvrir
les comportements étudiés.

Les cas positifs et négatifs
doivent être représentés.

Les tests doivent être reproductibles.

Les résultats attendus doivent être définis
avant leur exécution.

## 20. Nommage des tests

| Type de test         | Convention              |
| -------------------- | ----------------------- |
| Test unitaire        | `*.test.ts`             |
| Test d'intégration   | `*.integration.test.ts` |
| Test React           | `*.test.tsx`            |
| Test de bout en bout | `*.e2e.spec.ts`         |

Les tests de bout en bout nécessitent
une configuration d'exécution adaptée.

## 21. Tests manuels

Les tests manuels doivent préciser :

- Les prérequis.
- Les données utilisées.
- Les actions à réaliser.
- Le résultat attendu.
- Le résultat obtenu.
- Le statut du contrôle.
- Les preuves disponibles.

## 22. Mesures de performance

Les mesures doivent préciser :

- Le matériel utilisé.
- Le système d'exploitation.
- Les versions des outils.
- Le volume des données.
- La procédure de mesure.
- Le nombre d'exécutions.
- Les résultats observés.

Aucune conclusion générale ne doit être tirée
d'une mesure insuffisamment documentée.

## 23. Critères de validation

Les critères doivent être définis
avant l'exécution du prototype.

Ils doivent être mesurables
et associés aux exigences concernées.

Un critère obligatoire non satisfait
empêche la validation du prototype.

## 24. Gestion des anomalies

Chaque anomalie doit être enregistrée.

Elle doit préciser :

- Son identifiant.
- Sa description.
- Sa gravité.
- Les conditions de reproduction.
- Le résultat attendu.
- Le résultat observé.
- La correction envisagée.
- Son statut.

Les résultats négatifs doivent être conservés.

## 25. Statuts des prototypes

| Statut         | Signification                    |
| -------------- | -------------------------------- |
| Planifié       | Prototype identifié              |
| En préparation | Protocole en préparation         |
| En cours       | Réalisation commencée            |
| En validation  | Contrôles en cours               |
| Validé         | Critères obligatoires satisfaits |
| À revoir       | Corrections nécessaires          |
| Rejeté         | Solution non retenue             |
| Suspendu       | Blocage ou arbitrage nécessaire  |

## 26. Décisions techniques

La conclusion d'un prototype doit préciser
la décision retenue :

- Solution acceptée.
- Alternative à expérimenter.
- Solution rejetée.

Une validation technique ne constitue pas
une réception fonctionnelle de l'application.

## 27. Documentation

Chaque prototype doit documenter :

- Son objectif.
- Son périmètre.
- Ses hypothèses.
- Ses prérequis.
- Son environnement.
- Ses dépendances.
- Son protocole.
- Ses résultats.
- Ses anomalies.
- Ses limitations.
- Sa décision finale.

## 28. Traçabilité

Les résultats doivent être associés
à une version identifiable du code.

Les preuves doivent permettre
de retrouver les conditions de réalisation.

Les exigences concernées doivent être référencées.

## 29. Gestion Git

Les conventions Git générales
du projet restent applicables.

Les modifications doivent être cohérentes
avec le prototype concerné.

Les fichiers générés et les données sensibles
ne doivent pas être ajoutés accidentellement.

## 30. Intégration dans Roman Studio

Une solution expérimentale validée
peut être retenue pour le développement applicatif.

Son intégration doit respecter :

- L'architecture du projet.
- Les exigences de sécurité.
- Les exigences d'intégrité.
- Les contrats applicatifs.
- Les règles de qualité.
- Les tests de régression.

## 31. Conditions de réception

Un prototype peut être réceptionné lorsque :

- Son protocole est défini.
- Ses critères sont mesurables.
- Ses tests sont exécutés.
- Ses résultats sont documentés.
- Ses anomalies sont enregistrées.
- Ses critères obligatoires sont satisfaits.
- Sa décision technique est formalisée.
- Ses preuves sont conservées.

## 32. Conclusion

Les prototypes constituent des outils
de réduction des risques techniques.

Ils ne constituent pas des fonctionnalités
livrées de Roman Studio.

La protection des manuscrits,
l'intégrité des données et la reproductibilité
restent prioritaires.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
