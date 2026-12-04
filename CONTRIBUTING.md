# Guide de contribution — Roman Studio

## 1. Présentation

Roman Studio est un projet de développement privé consacré
à la création littéraire.

Ce document définit les règles de développement,
de contribution, de validation et de maintenance du projet.

Ces règles s'appliquent à l'ensemble du code source,
des modules, des prototypes, des tests et de la documentation.

## 2. Principes de développement

Le développement de Roman Studio repose sur les principes suivants :

- Respect du cahier des charges.
- Respect du plan de pilotage.
- Développement progressif et maîtrisé.
- Architecture modulaire.
- Séparation des responsabilités.
- Qualité et lisibilité du code.
- Maintenabilité.
- Sécurité dès la conception.
- Confidentialité des données.
- Traçabilité des modifications.
- Validation systématique des fonctionnalités.
- Prévention des régressions.
- Documentation continue.

La rapidité de développement ne doit pas compromettre
la qualité, la sécurité ou l'intégrité des données.

## 3. Documents de référence

Le développement s'appuie sur les documents suivants :

- Cahier des charges.
- Plan de pilotage.
- Matrice de pilotage.
- Documentation d'architecture.
- Décisions architecturales.
- Documentation de sécurité.
- Documentation technique des modules.
- Historique des modifications.

Les versions validées des documents de pilotage
constituent les références du projet.

Toute contradiction entre ces documents doit être identifiée
et résolue avant l'implémentation de l'exigence concernée.

Une modification importante du périmètre doit faire l'objet
d'une décision explicite et documentée.

## 4. Environnement de développement

L'environnement initial repose sur :

- Windows.
- Visual Studio Code.
- Git.
- Node.js 22.
- pnpm 11.11.0.
- TypeScript 6.0.3.
- ESLint.
- Prettier.
- EditorConfig.
- Vitest.

Les versions des dépendances sont définies
dans le fichier `package.json`.

Le fichier `pnpm-lock.yaml` doit être conservé
dans le dépôt Git.

## 5. Installation de l'environnement

Une fois le dépôt distant initialisé,
les commandes suivantes permettent de préparer
un environnement de développement :

```bash
git clone https://github.com/loiclepreux/roman-studio.git
cd roman-studio
pnpm install --frozen-lockfile
pnpm check
```

Toute erreur rencontrée pendant l'installation
doit être analysée avant de poursuivre le développement.

## 6. Organisation du monorepo

Le projet utilise un monorepo géré par pnpm.

| Répertoire    | Responsabilité                             |
| ------------- | ------------------------------------------ |
| `apps/`       | Applications exécutables                   |
| `packages/`   | Bibliothèques et services partagés         |
| `modules/`    | Modules fonctionnels                       |
| `prototypes/` | Prototypes et preuves de concept           |
| `docs/`       | Documentation technique                    |
| `scripts/`    | Scripts de développement et de maintenance |
| `tests/`      | Tests transversaux                         |
| `.github/`    | Configuration des automatisations GitHub   |
| `.vscode/`    | Configuration de Visual Studio Code        |

Chaque composant devra respecter les responsabilités
définies par l'architecture du projet.

## 7. Méthode de développement

Chaque fonctionnalité doit suivre un cycle de développement
structuré.

1. Identifier les exigences concernées.
2. Consulter les documents de référence.
3. Identifier les dépendances et les prérequis.
4. Définir le périmètre de l'implémentation.
5. Identifier les risques techniques et fonctionnels.
6. Présenter la solution technique envisagée.
7. Identifier les fichiers à créer ou à modifier.
8. Implémenter progressivement la fonctionnalité.
9. Créer ou adapter les tests automatisés.
10. Exécuter les contrôles techniques.
11. Réaliser les vérifications manuelles nécessaires.
12. Corriger les anomalies identifiées.
13. Mettre à jour la documentation.
14. Vérifier les critères d'acceptation.
15. Valider la fonctionnalité.
16. Enregistrer les modifications dans Git.
17. Publier les modifications sur le dépôt distant.

Les étapes peuvent être adaptées à la complexité
de la fonctionnalité.

Aucune étape de validation obligatoire ne doit être ignorée.

## 8. Gestion des exigences

Chaque fonctionnalité doit être rattachée
aux exigences correspondantes du projet.

Les identifiants d'exigences doivent être conservés
dans les documents de suivi et, lorsque cela est pertinent,
dans les tests et les décisions techniques.

Une exigence ne doit pas être considérée comme terminée
sur la seule base de son implémentation.

Elle doit également satisfaire ses critères d'acceptation.

Les exigences partiellement implémentées doivent être
identifiées comme telles.

## 9. Gestion des prototypes

Les prototypes techniques sont destinés à vérifier
la faisabilité des solutions envisagées.

Ils doivent permettre d'évaluer notamment :

- La compatibilité des technologies.
- La fiabilité des bibliothèques.
- Les performances.
- La sécurité.
- L'intégrité des données.
- La maintenabilité.
- Les limitations techniques.

Chaque prototype doit disposer d'un objectif identifié,
de critères de validation et d'une conclusion documentée.

Le code d'un prototype ne doit pas être intégré directement
à l'application sans vérification préalable.

## 10. Conventions TypeScript

TypeScript constitue le langage principal du projet.

Les règles suivantes doivent être respectées :

- Utiliser le mode strict.
- Éviter les types implicites non maîtrisés.
- Interdire l'utilisation du type `any` explicite.
- Privilégier `unknown` pour les données non vérifiées.
- Valider les données provenant de sources externes.
- Définir des interfaces et des types explicites
  lorsque cela améliore la compréhension.
- Éviter les assertions de type injustifiées.
- Éviter les assertions de non-nullité.
- Utiliser les imports de types lorsque cela est nécessaire.
- Privilégier les structures immuables lorsque cela est pertinent.
- Respecter les règles ESLint.

Les exceptions éventuelles doivent être justifiées
et documentées.

## 11. Conventions de nommage

| Élément                      | Convention                        |
| ---------------------------- | --------------------------------- |
| Variables                    | camelCase                         |
| Fonctions                    | camelCase                         |
| Méthodes                     | camelCase                         |
| Classes                      | PascalCase                        |
| Interfaces                   | PascalCase                        |
| Types                        | PascalCase                        |
| Composants React             | PascalCase                        |
| Hooks React                  | camelCase avec préfixe `use`      |
| Constantes globales          | UPPER_SNAKE_CASE                  |
| Répertoires                  | kebab-case                        |
| Packages                     | kebab-case                        |
| Fichiers de composants React | PascalCase                        |
| Fichiers de services         | kebab-case                        |
| Fichiers de tests            | suffixe `.test.ts` ou `.test.tsx` |
| Fichiers de spécifications   | suffixe `.spec.ts` ou `.spec.tsx` |

Les conventions spécifiques aux bibliothèques utilisées
peuvent être appliquées lorsqu'elles sont justifiées.

## 12. Langues utilisées

Les identifiants techniques du code source
doivent être rédigés principalement en anglais.

Cela concerne notamment :

- Les variables.
- Les fonctions.
- Les classes.
- Les interfaces.
- Les types.
- Les composants.
- Les événements techniques.
- Les commandes applicatives.
- Les noms de fichiers techniques.

La documentation du projet doit être rédigée
principalement en français.

L'interface utilisateur doit être disponible en français.

Les textes destinés à l'utilisateur devront progressivement
être séparés de la logique applicative afin de faciliter
une éventuelle internationalisation.

## 13. Formatage du code

Le formatage du code est géré par Prettier et EditorConfig.

Les conventions initiales sont les suivantes :

- Encodage UTF-8.
- Absence de BOM.
- Fins de ligne LF par défaut.
- Indentation de deux espaces par défaut.
- Largeur de ligne cible de 100 caractères.
- Utilisation de points-virgules en JavaScript et TypeScript.
- Guillemets simples en JavaScript et TypeScript.
- Virgules finales lorsque la syntaxe le permet.
- Présence d'une nouvelle ligne en fin de fichier.

Les exceptions définies dans les fichiers de configuration
doivent être respectées.

## 14. Architecture et modularité

Chaque module doit disposer de responsabilités clairement
identifiées.

Les principes suivants doivent être respectés :

- Séparer la présentation de la logique métier.
- Séparer la logique métier de l'infrastructure.
- Limiter les dépendances entre modules.
- Éviter les dépendances circulaires.
- Éviter les accès directs non autorisés aux données.
- Utiliser des contrats explicites entre les composants.
- Centraliser les services techniques partagés.
- Respecter les frontières fonctionnelles.
- Éviter la duplication injustifiée du code.

Les modifications architecturales importantes doivent
faire l'objet d'une décision architecturale documentée.

## 15. Gestion des erreurs

Les erreurs doivent être traitées explicitement.

Les règles suivantes s'appliquent :

- Ne pas ignorer silencieusement les erreurs.
- Identifier les erreurs récupérables.
- Identifier les erreurs critiques.
- Préserver l'intégrité des données.
- Fournir des messages adaptés à l'utilisateur.
- Conserver les informations techniques nécessaires
  au diagnostic.
- Ne jamais exposer de secrets dans les messages d'erreur.
- Prévoir des mécanismes de récupération lorsque cela
  est nécessaire.

Les erreurs métier doivent être distinguées
des erreurs techniques.

## 16. Tests automatisés

Les fonctionnalités doivent être accompagnées
de tests adaptés à leur criticité.

Le projet prévoit notamment :

- Tests unitaires.
- Tests d'intégration.
- Tests de bout en bout.
- Tests de sécurité.
- Tests de performance.
- Tests de non-régression.
- Tests de compatibilité.
- Tests d'accessibilité.
- Tests de sauvegarde et de restauration.
- Tests de migration des données.
- Tests de récupération après interruption.

Les tests doivent être reproductibles et indépendants
autant que possible.

Les données utilisées doivent être fictives
et ne contenir aucune information confidentielle.

Les objectifs de couverture seront appliqués
progressivement selon les exigences du projet.

## 17. Commandes de validation

Les commandes suivantes sont disponibles :

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
```

La commande globale permet d'exécuter
les principaux contrôles techniques :

```bash
pnpm check
```

La couverture de code peut être analysée avec :

```bash
pnpm test:coverage
```

La couverture des tests techniques initiaux
peut être analysée avec :

```bash
pnpm test:coverage:technical
```

Les rapports de couverture ne doivent pas être
intégrés au dépôt Git.

## 18. Gestion des dépendances

Toute nouvelle dépendance doit répondre
à un besoin identifié.

Avant son intégration, il convient d'évaluer :

- Son utilité.
- Sa compatibilité.
- Sa licence.
- Sa maintenance.
- Sa sécurité.
- Son impact sur les performances.
- Son impact sur la taille de l'application.
- Ses dépendances transitives.
- Les solutions alternatives disponibles.

Les dépendances directes doivent utiliser
des versions fixes, sauf exception documentée.

Les mises à jour majeures ne doivent pas être réalisées
sans analyse préalable de leur compatibilité.

Le fichier de verrouillage doit être mis à jour
et validé après chaque modification des dépendances.

## 19. Gestion des branches Git

La branche principale du projet est `main`.

Elle doit rester dans un état techniquement valide.

Les branches suivantes peuvent être utilisées
selon les besoins du développement :

| Préfixe      | Utilisation               |
| ------------ | ------------------------- |
| `feature/`   | Nouvelle fonctionnalité   |
| `fix/`       | Correction d'anomalie     |
| `refactor/`  | Réorganisation du code    |
| `docs/`      | Documentation             |
| `test/`      | Tests                     |
| `chore/`     | Maintenance technique     |
| `security/`  | Correction de sécurité    |
| `prototype/` | Prototype technique       |
| `release/`   | Préparation d'une version |

Exemples :

```text
feature/manuscript-editor
fix/backup-integrity
docs/application-architecture
prototype/sqlite-persistence
security/ipc-validation
```

Le premier commit d'initialisation pourra être réalisé
directement sur `main`.

Les règles de gestion des branches seront adaptées
à la taille et à la complexité du projet.

## 20. Conventions des commits

Le projet adopte les principes de Conventional Commits.

Le format recommandé est :

```text
type(scope): description
```

| Type       | Utilisation                           |
| ---------- | ------------------------------------- |
| `feat`     | Nouvelle fonctionnalité               |
| `fix`      | Correction                            |
| `docs`     | Documentation                         |
| `style`    | Formatage sans changement fonctionnel |
| `refactor` | Réorganisation du code                |
| `perf`     | Optimisation des performances         |
| `test`     | Tests                                 |
| `build`    | Compilation et dépendances            |
| `ci`       | Intégration continue                  |
| `chore`    | Maintenance technique                 |
| `revert`   | Annulation d'une modification         |

Exemples :

```text
chore(workspace): initialize monorepo
feat(editor): add manuscript editor
fix(backup): prevent incomplete restoration
docs(architecture): document application core
test(security): validate IPC permissions
```

Les messages de commit doivent être courts,
explicites et rédigés principalement en anglais.

Un commit doit correspondre autant que possible
à un ensemble cohérent de modifications.

## 21. Vérifications avant un commit

Avant chaque commit, il convient de vérifier :

- Les fichiers modifiés.
- Les fichiers nouvellement créés.
- Les fichiers candidats à l'ajout.
- L'absence de données personnelles.
- L'absence de secrets.
- La conformité du formatage.
- La conformité ESLint.
- La conformité TypeScript.
- La réussite des tests applicables.
- La mise à jour de la documentation.

Les commandes suivantes peuvent être utilisées :

```bash
git status
git diff
git diff --cached
pnpm check
```

Les fichiers doivent être examinés avant leur ajout
et leur publication.

## 22. Sécurité et confidentialité

Les règles définies dans `SECURITY.md`
doivent être respectées.

Il est notamment interdit d'intégrer au dépôt :

- Des manuscrits personnels.
- Des bases de données utilisateur.
- Des sauvegardes personnelles.
- Des clés API.
- Des mots de passe.
- Des jetons d'accès.
- Des clés privées.
- Des documents confidentiels.

Les données réelles de l'utilisateur doivent être
conservées en dehors du répertoire de développement.

Les tests doivent utiliser exclusivement
des données fictives ou explicitement autorisées
et non confidentielles.

## 23. Utilisation de l'intelligence artificielle

L'intelligence artificielle peut être utilisée
comme assistance au développement.

Toute proposition générée doit faire l'objet
d'une vérification humaine.

Le code généré doit être :

- Compris.
- Vérifié.
- Compatible avec l'architecture.
- Conforme aux conventions du projet.
- Analysé du point de vue de la sécurité.
- Testé.
- Documenté lorsque cela est nécessaire.

Les dépendances, API et fonctionnalités proposées
doivent être vérifiées avant leur utilisation.

Aucun secret ni manuscrit confidentiel ne doit être transmis
à un service externe sans autorisation explicite.

L'intelligence artificielle ne remplace pas
les critères de validation du projet.

## 24. Documentation

La documentation doit évoluer avec le code source.

Toute modification importante doit être accompagnée
des mises à jour documentaires nécessaires.

Cela concerne notamment :

- Les fonctionnalités.
- Les interfaces.
- Les contrats techniques.
- Les dépendances.
- Les décisions architecturales.
- Les règles métier.
- Les procédures de sécurité.
- Les procédures d'installation.
- Les procédures de maintenance.
- Les limitations connues.

Le fichier `CHANGELOG.md` doit être mis à jour
pour les modifications significatives.

## 25. Gestion des anomalies

Toute anomalie importante doit être identifiée
et documentée.

Une fiche d'anomalie doit idéalement contenir :

- Un identifiant unique.
- Une description.
- La version concernée.
- Le composant concerné.
- Les conditions de reproduction.
- Le résultat attendu.
- Le résultat observé.
- Le niveau de criticité.
- La cause identifiée.
- La correction apportée.
- Les tests de validation.
- Le statut de résolution.

Une anomalie ne doit être clôturée
qu'après validation de sa correction.

## 26. Définition d'une fonctionnalité terminée

Une fonctionnalité est considérée comme terminée
lorsque les conditions applicables suivantes sont satisfaites :

- [ ] Les exigences concernées sont identifiées.
- [ ] Le périmètre est respecté.
- [ ] Les dépendances sont maîtrisées.
- [ ] L'architecture est respectée.
- [ ] Le code est implémenté.
- [ ] Le code est compréhensible.
- [ ] Le formatage est conforme.
- [ ] ESLint ne signale aucune erreur ni avertissement.
- [ ] TypeScript ne signale aucune erreur.
- [ ] Les tests obligatoires sont présents.
- [ ] Les tests applicables réussissent.
- [ ] Les critères de sécurité sont respectés.
- [ ] Les vérifications manuelles sont réalisées.
- [ ] Les critères d'acceptation sont satisfaits.
- [ ] Les anomalies bloquantes sont corrigées.
- [ ] La documentation est à jour.
- [ ] Les modifications sont enregistrées dans Git.
- [ ] Les modifications sont publiées sur le dépôt distant.

Les critères spécifiques à la fonctionnalité
complètent cette définition générale.

## 27. Validation des lots de développement

Chaque lot de développement doit faire l'objet
d'une validation finale.

Cette validation doit permettre de vérifier :

- Le respect du périmètre.
- La satisfaction des exigences applicables.
- La réussite des tests obligatoires.
- L'absence de régression bloquante.
- La résolution des anomalies bloquantes.
- La conformité de la documentation.
- La maîtrise des risques résiduels.
- La préparation du lot suivant.

Un lot ne doit pas être considéré comme terminé
tant que ses critères de réception ne sont pas satisfaits.

## 28. Publication des versions

Une version officielle doit satisfaire
les critères de réception définis pour son périmètre.

La publication d'une version devra notamment comprendre :

- La validation des exigences applicables.
- La validation des tests obligatoires.
- La validation des exigences de sécurité.
- La mise à jour de la documentation.
- La mise à jour du CHANGELOG.
- La mise à jour du numéro de version.
- La création d'un tag Git.
- La vérification des artefacts de distribution.
- La documentation des limitations connues.

Aucune version ne doit être présentée comme stable
sans validation préalable.

## 29. Maintenance du guide

Ce guide devra évoluer avec le projet.

Toute modification importante des conventions
ou de la méthode de développement doit être documentée.

Les règles devenues obsolètes devront être révisées
afin de maintenir la cohérence du développement.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
