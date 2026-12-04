# Installation et configuration de l'environnement — Roman Studio

## 1. Présentation

Ce document décrit les procédures nécessaires à l'installation,
à la configuration, à la vérification et à la maintenance
de l'environnement de développement de Roman Studio.

Il doit permettre de reconstruire un environnement compatible
avec le projet à partir d'une nouvelle installation.

## 2. Périmètre

Ce document concerne principalement :

- Le système d'exploitation.
- Les outils de développement.
- Le gestionnaire de dépendances.
- L'environnement Git.
- Visual Studio Code.
- Le monorepo.
- TypeScript.
- ESLint.
- Prettier.
- EditorConfig.
- Vitest.
- Les procédures de validation.
- La maintenance de l'environnement.
- La résolution des problèmes courants.

L'installation de l'application Roman Studio elle-même
fera l'objet d'une documentation distincte.

## 3. État actuel

Roman Studio est actuellement dans sa phase
d'initialisation technique.

L'environnement de développement est configuré.

Les composants applicatifs Electron, React, Vite et SQLite
ne sont pas encore intégrés.

Les procédures seront complétées progressivement
lors de l'intégration de ces technologies.

## 4. Système d'exploitation

La plateforme initiale de développement est Windows 64 bits.

L'environnement de référence utilise :

- Windows.
- Visual Studio Code.
- Un terminal compatible Bash.
- Git for Windows.
- Node.js.
- pnpm.

Le terminal actuellement utilisé est un environnement UCRT64.

Les commandes présentées dans ce document utilisent
principalement une syntaxe compatible Bash.

Certaines commandes peuvent nécessiter une adaptation
pour PowerShell ou l'invite de commandes Windows.

## 5. Prérequis matériels

Les besoins matériels définitifs seront déterminés
après validation des prototypes techniques.

L'environnement de développement devra disposer :

- D'un processeur 64 bits compatible.
- D'une quantité de mémoire adaptée aux outils utilisés.
- D'un espace de stockage suffisant.
- D'une connexion Internet pour l'installation des dépendances.
- D'un stockage protégé pour les données confidentielles.
- D'une destination indépendante pour les sauvegardes.

Les exigences matérielles relatives aux modèles
d'intelligence artificielle locaux seront définies séparément.

## 6. Versions de référence

Les versions suivantes ont été vérifiées
pendant l'initialisation du projet.

| Outil              | Version de référence |
| ------------------ | -------------------- |
| Node.js            | 22.23.5              |
| npm                | 10.9.9               |
| pnpm               | 11.11.0              |
| Git                | 2.56.0.windows.1     |
| Visual Studio Code | 1.148.0              |
| Corepack           | 0.36.0               |
| TypeScript         | 6.0.3                |
| ESLint             | 10.16.0              |
| Prettier           | 3.10.1               |
| Vitest             | 5.1.2                |

Les versions de référence ne constituent pas toutes
des contraintes strictes.

Les contraintes obligatoires sont définies
dans le fichier `package.json`.

## 7. Contraintes de compatibilité

Le projet impose actuellement les contraintes suivantes :

| Composant  | Contrainte                      |
| ---------- | ------------------------------- |
| Node.js    | >=22.13.0 et inférieur à 23.0.0 |
| pnpm       | 11.11.0                         |
| TypeScript | 6.0.3                           |

La version de pnpm est également définie
dans les propriétés `packageManager`
et `devEngines.packageManager`.

Les changements de versions doivent faire l'objet
d'une vérification de compatibilité.

## 8. Installation de Git

Git peut être obtenu depuis son site officiel :

https://git-scm.com/

Après installation, vérifier sa disponibilité :

```bash
git --version
```

La branche initiale recommandée est `main`.

Vérifier la configuration :

```bash
git config --global --get init.defaultBranch
```

Si aucune branche initiale n'est définie,
la configuration suivante peut être utilisée :

```bash
git config --global init.defaultBranch main
```

Cette modification affecte les futurs dépôts
de l'utilisateur sur son ordinateur.

## 9. Configuration de l'identité Git

Git nécessite une identité pour enregistrer les commits.

Vérifier la configuration existante :

```bash
git config --global --get user.name
git config --global --get user.email
```

Si nécessaire, configurer une identité appropriée :

```bash
git config --global user.name "Votre nom"
git config --global user.email "Votre adresse"
```

Une configuration locale au dépôt peut également être utilisée.

L'adresse électronique utilisée par Git est enregistrée
dans les métadonnées des commits.

Une adresse GitHub noreply peut être utilisée
si la confidentialité de cette adresse est souhaitée.

Les identifiants de connexion et les jetons d'accès
ne doivent jamais être inscrits dans la documentation.

## 10. Gestion des fins de ligne Git

Le projet utilise des fins de ligne LF par défaut.

Les exceptions concernant certains scripts Windows
sont définies dans `.gitattributes`.

Les fichiers binaires ne doivent pas subir
de conversion automatique des fins de ligne.

Les conventions du projet sont définies conjointement par :

- `.gitattributes`.
- `.editorconfig`.
- `.prettierrc.json`.
- `.vscode/settings.json`.

La configuration globale de Git ne doit pas être modifiée
sans analyser ses conséquences sur les autres projets.

## 11. Installation de Node.js

Node.js peut être obtenu depuis son site officiel :

https://nodejs.org/

Installer une version compatible avec les contraintes
définies dans `package.json`.

Vérifier l'installation :

```bash
node --version
npm --version
```

Le projet utilise actuellement la branche majeure 22.

Une migration vers une nouvelle version majeure
doit être validée avant son adoption.

## 12. Installation de pnpm

La version actuellement retenue est pnpm 11.11.0.

L'installation globale peut être réalisée avec npm :

```bash
npm install -g pnpm@11.11.0
```

Vérifier ensuite la version :

```bash
pnpm --version
```

Résultat attendu :

```text
11.11.0
```

En cas d'installation existante,
vérifier l'emplacement de l'exécutable :

```bash
command -v pnpm
```

Vérifier également les installations globales :

```bash
npm list -g pnpm --depth=0
```

Une installation incompatible peut empêcher
l'exécution des commandes dans le projet.

Il peut alors être nécessaire d'effectuer
la mise à niveau depuis un répertoire extérieur au dépôt.

## 13. Installation de Visual Studio Code

Visual Studio Code peut être obtenu depuis :

https://code.visualstudio.com/

Vérifier son installation :

```bash
code --version
```

Le projet dispose de configurations spécifiques
dans le répertoire `.vscode/`.

Ces configurations doivent être conservées
dans le dépôt Git.

## 14. Extensions Visual Studio Code

Les extensions recommandées sont définies
dans `.vscode/extensions.json`.

| Extension           | Utilisation                      |
| ------------------- | -------------------------------- |
| ESLint              | Analyse du code                  |
| Prettier            | Formatage                        |
| EditorConfig        | Conventions de fichiers          |
| Error Lens          | Affichage des diagnostics        |
| GitLens             | Analyse de l'historique Git      |
| Path Intellisense   | Assistance sur les chemins       |
| npm Intellisense    | Assistance sur les dépendances   |
| YAML                | Édition des fichiers YAML        |
| Even Better TOML    | Édition des fichiers TOML        |
| GitHub Actions      | Assistance sur les workflows     |
| Todo Tree           | Suivi des annotations techniques |
| Draw.io Integration | Diagrammes techniques            |
| SQLite Viewer       | Consultation des bases SQLite    |
| SQLTools            | Outils de gestion SQL            |
| SQLTools SQLite     | Connexion SQLite                 |

Les extensions doivent être installées
depuis des sources de confiance.

Les extensions susceptibles d'accéder aux fichiers,
aux données ou aux services externes doivent être évaluées
avant leur utilisation avec des contenus confidentiels.

La liste des extensions installées peut être obtenue avec :

```bash
code --list-extensions
```

## 15. Récupération du projet

Le code source est hébergé dans un dépôt GitHub privé.

Après publication du premier commit,
le dépôt pourra être récupéré avec :

```bash
git clone https://github.com/loiclepreux/roman-studio.git
cd roman-studio
```

Un accès autorisé au dépôt GitHub est nécessaire.

Vérifier la branche active :

```bash
git branch --show-current
```

Vérifier le dépôt distant :

```bash
git remote -v
```

Les données littéraires personnelles ne doivent pas
être récupérées ou stockées dans le dépôt de développement.

## 16. Installation des dépendances

Depuis la racine du projet, exécuter :

```bash
pnpm install --frozen-lockfile
```

Cette commande utilise les versions enregistrées
dans le fichier `pnpm-lock.yaml`.

Le fichier de verrouillage ne doit pas être modifié
par une installation reproductible.

Une erreur liée au fichier de verrouillage doit être analysée.

Il ne faut pas supprimer systématiquement
le fichier de verrouillage pour contourner une erreur.

## 17. Dépendances initiales

Les dépendances de développement actuellement retenues sont :

| Dépendance             | Version |
| ---------------------- | ------- |
| @eslint/js             | 10.0.1  |
| @types/node            | 22.20.7 |
| @vitest/coverage-v8    | 5.1.2   |
| eslint                 | 10.16.0 |
| eslint-config-prettier | 10.1.9  |
| globals                | 17.15.0 |
| prettier               | 3.10.1  |
| typescript             | 6.0.3   |
| typescript-eslint      | 8.74.0  |
| vitest                 | 5.1.2   |

Les versions exactes sont conservées dans `package.json`.

La liste effective des dépendances directes
peut être consultée avec :

```bash
pnpm list --depth 0
```

## 18. Organisation du monorepo

Le monorepo utilise le fichier `pnpm-workspace.yaml`.

Les espaces de travail sont actuellement définis
par les chemins suivants :

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'modules/*'
  - 'prototypes/*'
```

Les applications, packages, modules et prototypes
seront ajoutés progressivement.

La liste des projets reconnus peut être consultée avec :

```bash
pnpm list -r --depth -1
```

Pendant l'initialisation, seul le projet racine
est déclaré comme package.

## 19. Fichiers de configuration

| Fichier                       | Responsabilité                             |
| ----------------------------- | ------------------------------------------ |
| package.json                  | Métadonnées, dépendances et commandes      |
| pnpm-lock.yaml                | Verrouillage des dépendances               |
| pnpm-workspace.yaml           | Organisation du monorepo                   |
| tsconfig.base.json            | Configuration TypeScript commune           |
| tsconfig.json                 | Configuration TypeScript racine            |
| tsconfig.config.json          | Vérification des configurations TypeScript |
| eslint.config.mjs             | Règles d'analyse du code                   |
| .prettierrc.json              | Règles de formatage                        |
| .prettierignore               | Exclusions Prettier                        |
| .editorconfig                 | Conventions générales des fichiers         |
| .gitignore                    | Exclusions Git                             |
| .gitattributes                | Attributs et fins de ligne Git             |
| vitest.config.ts              | Configuration des tests                    |
| .vscode/settings.json         | Paramètres de l'éditeur                    |
| .vscode/extensions.json       | Extensions recommandées                    |
| tests/technical/tsconfig.json | Configuration des tests techniques         |

Toute modification importante de ces fichiers
doit être accompagnée d'une validation technique.

## 20. Configuration TypeScript

TypeScript utilise une configuration stricte.

Les configurations principales sont :

- `tsconfig.base.json`.
- `tsconfig.json`.
- `tsconfig.config.json`.
- `tests/technical/tsconfig.json`.

Les vérifications sont exécutées avec :

```bash
pnpm typecheck
```

Les vérifications individuelles sont disponibles avec :

```bash
pnpm typecheck:root
pnpm typecheck:technical
pnpm typecheck:config
```

La configuration racine ne référence pas encore
de packages applicatifs.

Les configurations techniques et de tests
permettent actuellement de vérifier les fichiers TypeScript
déjà présents dans le projet.

## 21. Configuration ESLint

ESLint assure l'analyse statique du code.

La configuration utilise le format Flat Config.

Le fichier principal est :

```text
eslint.config.mjs
```

Exécuter l'analyse :

```bash
pnpm lint
```

Corriger automatiquement les problèmes compatibles :

```bash
pnpm lint:fix
```

Les corrections automatiques doivent être examinées
avant leur validation.

Les règles spécifiques à React et aux composants applicatifs
seront ajoutées lors de leur intégration.

## 22. Configuration Prettier

Prettier assure l'harmonisation du formatage.

Les fichiers de configuration sont :

- `.prettierrc.json`.
- `.prettierignore`.

Vérifier le formatage :

```bash
pnpm format:check
```

Formater les fichiers autorisés :

```bash
pnpm format
```

Formater un fichier spécifique :

```bash
pnpm exec prettier README.md --write
```

Les exclusions doivent être maintenues
afin de protéger les fichiers personnels,
les fichiers générés et les données sensibles.

## 23. Configuration EditorConfig

EditorConfig définit les conventions générales
des fichiers du projet.

Les conventions principales comprennent :

- L'encodage UTF-8.
- Les fins de ligne LF par défaut.
- L'indentation de deux espaces par défaut.
- La présence d'une nouvelle ligne finale.
- La suppression des espaces inutiles en fin de ligne.

Les exceptions propres aux fichiers Markdown,
aux scripts Windows et aux autres formats
sont définies dans `.editorconfig`.

## 24. Configuration Vitest

Vitest constitue le moteur initial
des tests automatisés.

Le fichier principal est :

```text
vitest.config.ts
```

Exécuter les tests :

```bash
pnpm test
```

Exécuter les tests en mode surveillance :

```bash
pnpm test:watch
```

Lister les tests détectés :

```bash
pnpm exec vitest list
```

Les tests applicatifs seront ajoutés
progressivement pendant le développement.

## 25. Tests techniques initiaux

Les premiers tests sont situés dans :

```text
tests/technical/
├── environment.ts
├── environment.test.ts
└── tsconfig.json
```

Ils permettent de vérifier le fonctionnement
de l'environnement de tests.

Ils couvrent notamment :

- La création d'un environnement de développement.
- La création d'un environnement de test.
- La création d'un environnement de production.
- Le rejet d'une version vide.
- Le rejet d'une version composée uniquement d'espaces.
- L'identification correcte des environnements.

Huit tests techniques sont actuellement disponibles.

Ces tests ne constituent pas des tests fonctionnels
de l'application Roman Studio.

## 26. Couverture de code

La couverture de code utilise le fournisseur V8.

Exécuter la couverture générale :

```bash
pnpm test:coverage
```

Exécuter la couverture des tests techniques :

```bash
pnpm test:coverage:technical
```

Les rapports techniques sont générés dans :

```text
coverage/technical/
```

Le rapport HTML peut être consulté
en ouvrant le fichier `index.html` correspondant.

La couverture initiale de 100 % concerne uniquement
le fichier technique `environment.ts`.

Elle ne représente pas la couverture
de l'ensemble de l'application.

Les seuils applicatifs seront définis progressivement
selon les exigences de qualité.

## 27. Validation générale

La commande principale de validation est :

```bash
pnpm check
```

Elle exécute successivement :

1. La vérification du formatage.
2. L'analyse ESLint.
3. Les vérifications TypeScript.
4. Les tests automatisés.

Un code de retour nul indique
que les contrôles exécutés ont réussi.

Dans un terminal compatible Bash,
le code de retour peut être consulté avec :

```bash
echo $?
```

Un échec doit être analysé avant de poursuivre.

La réussite de cette commande ne remplace pas
les tests fonctionnels, les tests de sécurité
et les vérifications manuelles applicables.

## 28. Vérification des dépendances

Les dépendances doivent être contrôlées régulièrement.

Audit général :

```bash
pnpm audit
```

Audit des dépendances de production :

```bash
pnpm audit --prod
```

Consultation des versions disponibles :

```bash
pnpm outdated
```

Vérification des dépendances homologues :

```bash
pnpm peers check
```

Les résultats doivent être interprétés
selon le contexte du projet.

Une version plus récente ne doit pas être installée
uniquement parce qu'elle est disponible.

## 29. Mise à jour des dépendances

Toute mise à jour doit suivre une procédure contrôlée.

1. Identifier la dépendance concernée.
2. Examiner les changements de version.
3. Vérifier les contraintes de compatibilité.
4. Identifier les éventuelles vulnérabilités.
5. Installer la version retenue.
6. Vérifier le fichier de verrouillage.
7. Vérifier les dépendances homologues.
8. Exécuter les tests.
9. Vérifier les éventuelles régressions.
10. Documenter la modification.

Les mises à jour majeures généralisées
ne doivent pas être effectuées sans analyse préalable.

La commande suivante doit notamment être utilisée
avec prudence :

```bash
pnpm update --latest
```

Elle peut introduire des incompatibilités
entre plusieurs dépendances.

## 30. Mise à jour de pnpm

Une mise à jour de pnpm doit prendre en compte :

- La version de Node.js.
- La version installée globalement.
- La propriété `engines.pnpm`.
- La propriété `packageManager`.
- La propriété `devEngines.packageManager`.
- Le fichier `pnpm-lock.yaml`.
- Les éventuelles vulnérabilités corrigées.

La version globale et les contraintes du projet
doivent rester cohérentes.

Après modification des contraintes,
le fichier de verrouillage doit être synchronisé
et l'installation reproductible doit être vérifiée.

## 31. Vérification de la reproductibilité

Une installation reproductible doit conserver
les fichiers de configuration et de verrouillage.

La procédure suivante peut être utilisée
dans un terminal compatible Bash :

```bash
sha256sum package.json pnpm-lock.yaml pnpm-workspace.yaml

pnpm install --frozen-lockfile

sha256sum package.json pnpm-lock.yaml pnpm-workspace.yaml
```

Les empreintes doivent rester identiques
si aucune modification n'était prévue.

Cette vérification ne remplace pas
une installation complète sur un environnement vierge.

### Résultat de la réception L01.09.09

Le 4 décembre 2026, le répertoire node_modules
a été déplacé temporairement hors du projet.

La commande pnpm install --frozen-lockfile
a reconstruit les dépendances locales
en 8,4 secondes.

Les 146 paquets ont été réutilisés
depuis le cache pnpm.

Les trois empreintes SHA256 sont restées
strictement identiques.

Les contrôles de qualité, les huit tests techniques,
la couverture technique ciblée et les audits
des dépendances ont réussi.

La reproductibilité locale depuis le cache
est validée.

Une installation sans cache, depuis un nouveau clone
ou sur une autre machine reste à vérifier.

## 32. Réinstallation des dépendances

En cas de problème avec les dépendances installées,
une réinstallation peut être envisagée.

Avant toute suppression :

- Vérifier le répertoire courant.
- Vérifier l'état Git.
- Identifier précisément les fichiers concernés.
- Fermer les processus utilisant les dépendances.
- Préserver les fichiers de configuration.
- Préserver le fichier de verrouillage.

Seul le répertoire des dépendances générées
doit être supprimé lorsque cela est nécessaire.

Après suppression de `node_modules`,
réinstaller les dépendances :

```bash
pnpm install --frozen-lockfile
pnpm check
```

Les données personnelles et les sauvegardes
ne doivent jamais être supprimées dans le cadre
d'une réinstallation des dépendances.

## 33. Protection des fichiers sensibles

Les fichiers sensibles doivent rester
en dehors du dépôt de développement.

Les exclusions Git couvrent notamment :

- Les fichiers de configuration secrets.
- Les clés privées.
- Les bases de données.
- Les manuscrits.
- Les documents confidentiels.
- Les sauvegardes.
- Les formats natifs de Roman Studio.
- Les données utilisateur.
- Les fichiers temporaires.
- Les rapports générés.

Vérifier une règle d'exclusion :

```bash
git check-ignore -v .env
```

Consulter les fichiers non suivis admissibles :

```bash
git ls-files --others --exclude-standard
```

Simuler un ajout :

```bash
git add --dry-run .
```

Ces contrôles ne remplacent pas
l'examen du contenu des fichiers.

## 34. Résolution des problèmes de version

### Version Node.js incompatible

Vérifier :

```bash
node --version
```

Comparer le résultat avec `engines.node`
dans `package.json`.

Installer une version compatible si nécessaire.

### Version pnpm incompatible

Vérifier :

```bash
pnpm --version
```

Comparer la version installée
avec les contraintes du projet.

Si les commandes sont bloquées dans le dépôt,
effectuer les vérifications depuis un autre répertoire.

### Incompatibilité TypeScript

Vérifier :

```bash
pnpm exec tsc --version
pnpm peers check
```

La version de TypeScript doit être compatible
avec les outils d'analyse du code.

Il ne faut pas ignorer une incompatibilité
sans avoir évalué ses conséquences.

## 35. Résolution des problèmes de formatage

En cas d'échec de Prettier :

```bash
pnpm format:check
```

Identifier les fichiers concernés.

Appliquer ensuite le formatage approprié :

```bash
pnpm format
```

Vérifier les modifications produites
avant de les enregistrer dans Git.

Les règles de formatage ne doivent pas être désactivées
uniquement pour contourner une erreur.

## 36. Résolution des problèmes ESLint

En cas d'erreur ESLint :

```bash
pnpm lint
```

Identifier :

- Le fichier concerné.
- La ligne concernée.
- La règle signalée.
- La cause du problème.

La configuration effective d'un fichier
peut être consultée avec :

```bash
pnpm exec eslint --print-config tests/technical/environment.ts
```

Les règles ne doivent pas être désactivées globalement
sans justification technique.

## 37. Résolution des problèmes TypeScript

En cas d'erreur TypeScript :

```bash
pnpm typecheck
```

Identifier la configuration concernée.

La configuration effective peut être consultée avec :

```bash
pnpm exec tsc --showConfig
```

Pour les tests techniques :

```bash
pnpm exec tsc --project tests/technical/tsconfig.json --showConfig
```

Les erreurs doivent être corrigées
sans affaiblir injustement les règles de typage.

## 38. Résolution des problèmes Vitest

En cas d'échec d'un test :

```bash
pnpm test
```

Identifier le test concerné et le résultat attendu.

Un fichier spécifique peut être exécuté avec :

```bash
pnpm exec vitest run tests/technical/environment.test.ts
```

Les tests ne doivent pas être supprimés ou désactivés
uniquement pour obtenir une validation positive.

Une modification du comportement attendu
doit être justifiée par les exigences du projet.

## 39. Vérification de Git

Les commandes suivantes permettent
de contrôler l'état du dépôt :

```bash
git status
git branch --show-current
git remote -v
git fsck --full
```

La connexion au dépôt distant peut être vérifiée avec :

```bash
git ls-remote origin
```

Cette commande vérifie l'accès en lecture
aux références distantes.

Elle ne garantit pas les droits de publication
ni la confidentialité du dépôt.

## 40. Procédure de reprise du développement

Avant de reprendre une session de développement :

1. Ouvrir le projet dans Visual Studio Code.
2. Vérifier le répertoire courant.
3. Vérifier la branche Git.
4. Vérifier les modifications locales.
5. Consulter les documents de suivi.
6. Identifier la prochaine tâche.
7. Vérifier les dépendances si nécessaire.
8. Exécuter les contrôles techniques applicables.

Les modifications locales non enregistrées
ne doivent pas être supprimées automatiquement.

## 41. Procédure de fin de session

À la fin d'une session importante :

1. Enregistrer les fichiers modifiés.
2. Vérifier les modifications.
3. Exécuter les tests applicables.
4. Corriger les anomalies identifiées.
5. Mettre à jour la documentation.
6. Mettre à jour le suivi du projet.
7. Vérifier l'absence de fichiers sensibles.
8. Effectuer un commit lorsque le périmètre est validé.
9. Publier les modifications lorsque cela est autorisé.

Les règles détaillées sont définies
dans `CONTRIBUTING.md`.

## 42. Checklist de réception de l'environnement

Les vérifications suivantes doivent être réalisées
lors de la reconstruction d'un environnement :

- [ ] Git est installé.
- [ ] L'identité Git est configurée.
- [ ] Node.js est compatible.
- [ ] npm est disponible.
- [ ] pnpm utilise la version attendue.
- [ ] Visual Studio Code est disponible.
- [ ] Les extensions nécessaires sont installées.
- [ ] Le dépôt Git est accessible.
- [ ] La branche de travail est identifiée.
- [ ] Les dépendances sont installées.
- [ ] Le fichier de verrouillage est cohérent.
- [ ] Le formatage est conforme.
- [ ] ESLint ne signale aucune erreur ni avertissement.
- [ ] TypeScript ne signale aucune erreur.
- [ ] Les tests applicables réussissent.
- [ ] Les exclusions Git sont opérationnelles.
- [ ] Les données sensibles restent protégées.
- [ ] Les anomalies éventuelles sont documentées.

Cette checklist doit être adaptée
à l'évolution de Roman Studio.

## 43. Références techniques

- Git : https://git-scm.com/
- GitHub : https://github.com/
- Node.js : https://nodejs.org/
- pnpm : https://pnpm.io/
- Visual Studio Code : https://code.visualstudio.com/
- TypeScript : https://www.typescriptlang.org/
- ESLint : https://eslint.org/
- Prettier : https://prettier.io/
- EditorConfig : https://editorconfig.org/
- Vitest : https://vitest.dev/

## 44. Maintenance du document

Ce document doit être mis à jour lors :

- D'un changement de version des outils.
- D'une modification importante des dépendances.
- D'une évolution du monorepo.
- D'une modification des procédures d'installation.
- D'une modification des commandes de validation.
- De l'intégration de nouvelles technologies.
- De la découverte d'un problème reproductible.
- D'une évolution des exigences de sécurité.

Les procédures doivent correspondre
à l'état réel du projet.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
