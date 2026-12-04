# Roman Studio

> ÉCRIRE · CRÉER · SUBLIMER

Application de bureau personnelle dédiée à l'écriture, à la correction,
à la cohérence narrative et à la création de romans.

## État du projet

- Version cible actuelle : V0.1
- Statut : en développement
- Plateforme initiale : Windows
- Langue principale : français
- Distribution : privée
- Licence : UNLICENSED

Le projet est actuellement dans sa phase d'initialisation technique.

Aucune version utilisable pour la rédaction d'un véritable manuscrit
n'est encore disponible.

## Présentation

Roman Studio a pour objectif de réunir, au sein d'une application
de bureau unique, les outils nécessaires à la création d'une œuvre
littéraire, depuis les premières idées jusqu'à la préparation
d'une édition finale.

L'application adopte une approche offline-first, modulaire,
évolutive et centrée sur la confidentialité des données de l'auteur.

## Objectifs fonctionnels

Les fonctionnalités suivantes constituent les objectifs à terme
du projet :

- Gestion des projets littéraires.
- Gestion des romans, sagas, tomes et univers.
- Éditeur de manuscrits.
- Organisation des chapitres et des scènes.
- Importation et exportation de documents.
- Correction orthographique, grammaticale et syntaxique.
- Analyse stylistique et littéraire.
- Analyse de la cohérence narrative.
- Gestion des personnages et de leurs relations.
- Construction des univers.
- Gestion des chronologies.
- Gestion des intrigues et des scénarios.
- Assistants d'intelligence artificielle.
- Studio graphique et mise en page.
- Création de couvertures.
- Gestion des ressources documentaires.
- Statistiques et objectifs d'écriture.
- Historique des versions.
- Sauvegarde et restauration des données.
- Préparation des éditions numériques et imprimées.

Ces fonctionnalités seront implémentées progressivement selon
la feuille de route du projet.

## Principes fondamentaux

Roman Studio repose sur les principes suivants :

- Confidentialité des données.
- Fonctionnement local prioritaire.
- Préservation des manuscrits originaux.
- Contrôle permanent de l'auteur sur ses contenus.
- Absence de modification automatique non autorisée.
- Architecture modulaire.
- Séparation des responsabilités.
- Traçabilité des modifications.
- Fiabilité des sauvegardes.
- Qualité et maintenabilité du code.

## Architecture cible

Roman Studio adopte une architecture de monolithe modulaire
organisée dans un monorepo.

L'architecture prévoit notamment :

- Une application de bureau Electron.
- Une interface utilisateur React.
- Un noyau applicatif TypeScript.
- Des modules fonctionnels indépendants.
- Des services techniques partagés.
- Une persistance locale SQLite.
- Une communication IPC sécurisée.
- Une séparation des couches de présentation, d'application,
  de domaine et d'infrastructure.

Cette architecture sera mise en place progressivement.

## Stack technique

### Technologies cibles

| Technologie | Utilisation                            |
| ----------- | -------------------------------------- |
| Electron    | Application de bureau                  |
| React       | Interface utilisateur                  |
| TypeScript  | Langage principal                      |
| HTML        | Structure des interfaces               |
| CSS         | Présentation et design                 |
| Node.js     | Environnement d'exécution              |
| Vite        | Développement et compilation           |
| SQLite      | Persistance locale                     |
| pnpm        | Gestion des dépendances et du monorepo |
| Git         | Gestion des versions                   |
| GitHub      | Hébergement privé du code source       |

### Outils actuellement configurés

| Outil      | Version          |
| ---------- | ---------------- |
| Node.js    | 22.23.5          |
| pnpm       | 11.11.0          |
| TypeScript | 6.0.3            |
| ESLint     | 10.16.0          |
| Prettier   | 3.10.1           |
| Vitest     | 5.1.2            |
| Git        | 2.56.0.windows.1 |

Electron, React, Vite et SQLite ne sont pas encore intégrés
à ce stade du développement.

## Organisation du monorepo

```text
roman-studio/
├── .github/
├── .vscode/
├── apps/
├── packages/
├── modules/
├── prototypes/
├── docs/
├── scripts/
├── tests/
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.config.json
├── tsconfig.json
├── eslint.config.mjs
└── vitest.config.ts
```

Certains répertoires sont encore vides et seront progressivement
intégrés au dépôt Git lors de leur utilisation.

## Prérequis

Pour travailler sur le projet :

- Windows.
- Git.
- Visual Studio Code.
- Node.js 22.13.0 ou supérieur, dans la branche 22.
- pnpm 11.11.0.
- Un accès autorisé au dépôt GitHub privé.

## Installation de l'environnement

Cloner le dépôt, une fois le premier commit publié :

```bash
git clone https://github.com/loiclepreux/roman-studio.git
cd roman-studio
```

Installer les dépendances :

```bash
pnpm install --frozen-lockfile
```

Vérifier l'environnement :

```bash
pnpm check
```

## Commandes disponibles

| Commande                       | Description                                  |
| ------------------------------ | -------------------------------------------- |
| `pnpm format`                  | Formater les fichiers                        |
| `pnpm format:check`            | Vérifier le formatage                        |
| `pnpm lint`                    | Analyser la qualité du code                  |
| `pnpm lint:fix`                | Corriger les problèmes ESLint compatibles    |
| `pnpm typecheck:root`          | Vérifier la configuration TypeScript racine  |
| `pnpm typecheck:technical`     | Vérifier les fichiers techniques             |
| `pnpm typecheck:config`        | Vérifier les fichiers de configuration       |
| `pnpm typecheck`               | Exécuter les vérifications TypeScript        |
| `pnpm test`                    | Exécuter les tests                           |
| `pnpm test:watch`              | Exécuter les tests en mode surveillance      |
| `pnpm test:coverage`           | Générer un rapport de couverture             |
| `pnpm test:coverage:technical` | Mesurer la couverture des tests techniques   |
| `pnpm check`                   | Exécuter les contrôles techniques principaux |

## Qualité du code

Le projet utilise les outils suivants :

- TypeScript en mode strict.
- ESLint.
- Prettier.
- EditorConfig.
- Vitest.
- Gestion des dépendances avec versions fixes.
- Installation reproductible avec fichier de verrouillage.

Les contrôles techniques doivent être exécutés avant chaque
validation importante du développement.

Les tests actuellement disponibles concernent uniquement
l'environnement technique initial.

## Sécurité et confidentialité

Le dépôt GitHub est privé.

Les éléments suivants ne doivent jamais être intégrés au dépôt :

- Manuscrits personnels.
- Données utilisateur.
- Bases de données personnelles.
- Sauvegardes.
- Clés API.
- Mots de passe.
- Jetons d'accès.
- Clés privées.
- Documents littéraires confidentiels.

Le fichier `.gitignore` participe à la protection de ces éléments,
mais ne remplace pas une vérification du contenu des fichiers.

Les données littéraires réelles doivent être conservées en dehors
du répertoire de développement.

## Feuille de route

| Version | Objectif principal                 |
| ------- | ---------------------------------- |
| V0.1    | Écriture et gestion des manuscrits |
| V0.2    | Confort et productivité            |
| V0.3    | Correction et sécurité             |
| V0.4    | Gestion narrative                  |
| V0.5    | Création et préparation du livre   |
| V0.6    | Cohérence narrative                |
| V1.0    | Version stable et complète         |

La progression du projet dépend de la validation des exigences,
des prototypes techniques et des critères de réception.

## Auteur

Loic Lepreux

## Licence

UNLICENSED

Projet privé.

Aucune autorisation de reproduction, de redistribution ou
d'exploitation du code source n'est accordée sans autorisation
explicite de son propriétaire.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
