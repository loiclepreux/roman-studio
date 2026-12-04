# ADR-0001 — Architecture générale de Roman Studio

## Métadonnées

| Propriété             | Valeur                |
| --------------------- | --------------------- |
| Identifiant           | ADR-0001              |
| Statut                | Acceptée              |
| Implémentation        | En cours              |
| Date de création      | 2026-12-04            |
| Date de décision      | 2026-12-04            |
| Dernière modification | 2026-12-04            |
| Version cible         | V0.1 à V1.0           |
| Lot concerné          | L01 et lots suivants  |
| Périmètre             | Architecture générale |
| Responsable           | Responsable du projet |

L'acceptation concerne les orientations architecturales
générales précédemment retenues.

Elle ne constitue pas une validation définitive
de toutes les bibliothèques candidates,
ni une validation de leur implémentation.

## 1. Contexte

Roman Studio est une application de bureau personnelle
destinée à accompagner la création, la rédaction,
la correction, l'analyse et la publication d'oeuvres littéraires.

Le projet doit progressivement proposer
un environnement complet de travail pour l'auteur.

Les fonctionnalités envisagées comprennent notamment :

- La gestion des projets littéraires.
- La gestion des ouvrages et des sagas.
- La rédaction des manuscrits.
- La gestion des chapitres et des scènes.
- L'importation et l'exportation de documents.
- La correction linguistique.
- L'analyse littéraire.
- La gestion des personnages.
- La construction des univers.
- La gestion des chronologies.
- La construction des intrigues.
- L'analyse de cohérence narrative.
- La création graphique.
- La mise en page des ouvrages.
- La création des couvertures.
- La gestion des ressources.
- L'assistance par intelligence artificielle.
- La gestion des versions.
- La sauvegarde et la restauration.
- La préparation à la publication.

L'architecture doit permettre une réalisation progressive
sans nécessiter une reconstruction complète de l'application
à chaque nouvelle version.

### 1.1. Situation initiale

À la date de création de cet ADR,
le projet se trouve dans le lot L01.

Les éléments suivants sont déjà configurés :

- L'environnement de développement Windows.
- Git.
- Le dépôt distant GitHub.
- Le monorepo pnpm.
- TypeScript.
- ESLint.
- Prettier.
- EditorConfig.
- Vitest.
- Les premières configurations techniques.
- Les premiers tests techniques.
- Une partie de la documentation initiale.

Les composants applicatifs Electron, React et SQLite
ne sont pas encore implémentés.

### 1.2. Problématique

Roman Studio doit concilier plusieurs besoins :

- Une application de bureau riche.
- Une architecture maintenable.
- Une forte modularité.
- Une protection importante des manuscrits.
- Une utilisation locale prioritaire.
- Une évolution progressive des fonctionnalités.
- Une intégration contrôlée de services externes.
- Une gestion fiable des données persistantes.
- Une expérience utilisateur cohérente.

Une architecture insuffisamment structurée
risquerait de provoquer un couplage excessif
entre les fonctionnalités.

Une architecture excessivement distribuée
introduirait une complexité disproportionnée
pour une application personnelle.

## 2. Objectifs

L'architecture retenue doit permettre :

- Le développement progressif de Roman Studio.
- La séparation des responsabilités.
- L'indépendance relative des modules.
- La protection des données utilisateur.
- La maîtrise des dépendances.
- La testabilité des fonctionnalités.
- La maintenance à long terme.
- L'évolution des technologies internes.
- La conservation des données historiques.
- L'intégration progressive des fonctionnalités.
- La limitation des régressions.
- La distribution sous forme d'application Windows.
- Le fonctionnement hors connexion des fonctions essentielles.
- La préparation des futures versions.

La simplicité doit être privilégiée
lorsqu'elle ne compromet pas les exigences du projet.

## 3. Contraintes

### 3.1. Contraintes fonctionnelles

Roman Studio doit prendre en charge
des projets littéraires potentiellement volumineux.

Les fonctionnalités doivent pouvoir évoluer
sans compromettre les manuscrits existants.

Les modules doivent partager des données
tout en conservant des responsabilités identifiables.

### 3.2. Contraintes techniques

L'environnement initial repose sur :

- Windows.
- Node.js 22.
- pnpm.
- TypeScript.
- Visual Studio Code.
- Git.
- GitHub.

Les technologies applicatives principales
doivent être compatibles avec cet environnement.

Les dépendances doivent être évaluées
avant leur intégration.

### 3.3. Contraintes de confidentialité

Les manuscrits constituent des données confidentielles.

L'application ne doit pas nécessiter
de compte utilisateur distant pour ses fonctions locales.

Les communications externes doivent être contrôlées.

Aucun contenu littéraire ne doit être transmis
à un fournisseur externe sans autorisation appropriée.

### 3.4. Contraintes de développement

Le projet est développé progressivement.

L'architecture doit rester compréhensible
et adaptée aux compétences du développeur.

Les choix techniques doivent être documentés.

Les fonctionnalités complexes doivent être précédées
de prototypes lorsque des incertitudes importantes existent.

### 3.5. Contraintes de distribution

Roman Studio doit pouvoir être installé
sur un environnement Windows compatible.

L'installation, la désinstallation et les mises à jour
ne doivent pas compromettre les données utilisateur.

Les données personnelles doivent rester distinctes
des fichiers d'installation de l'application.

## 4. Critères de décision

Les critères retenus pour l'architecture générale sont :

| Critère                     | Importance  |
| --------------------------- | ----------- |
| Intégrité des manuscrits    | Critique    |
| Confidentialité             | Critique    |
| Sécurité                    | Critique    |
| Maintenabilité              | Très élevée |
| Modularité                  | Très élevée |
| Testabilité                 | Très élevée |
| Fonctionnement local        | Très élevée |
| Compatibilité Windows       | Très élevée |
| Évolutivité                 | Élevée      |
| Performance                 | Élevée      |
| Simplicité de développement | Élevée      |
| Richesse de l'interface     | Élevée      |
| Maîtrise des dépendances    | Élevée      |
| Facilité de distribution    | Élevée      |

Cette classification est qualitative.

Elle ne constitue pas une mesure expérimentale
des différentes architectures.

## 5. Solutions alternatives

Les alternatives suivantes sont documentées
à titre de comparaison architecturale.

Elles ne correspondent pas nécessairement
à des prototypes déjà réalisés.

### 5.1. Application web distante

Cette solution repose sur une interface web
et un serveur applicatif distant.

Avantages potentiels :

- Accessibilité depuis plusieurs appareils.
- Déploiement centralisé.
- Mise à jour centralisée.
- Possibilités de collaboration distante.

Inconvénients :

- Dépendance potentielle à Internet.
- Infrastructure serveur supplémentaire.
- Coûts d'hébergement éventuels.
- Gestion supplémentaire de la confidentialité.
- Complexité de sécurisation des accès distants.

Cette solution n'est pas retenue
comme architecture principale de Roman Studio.

### 5.2. Application web locale

Cette solution repose sur une interface web
et un serveur exécuté localement.

Avantages potentiels :

- Utilisation des technologies web.
- Fonctionnement local possible.
- Séparation entre interface et serveur.

Inconvénients :

- Gestion du cycle de vie du serveur local.
- Gestion des ports réseau.
- Sécurisation des interfaces locales.
- Intégration au bureau moins directe.
- Distribution potentiellement plus complexe.

Cette solution n'est pas retenue
comme architecture principale.

### 5.3. Application native Windows

Cette solution utilise principalement
des technologies natives de l'environnement Windows.

Avantages potentiels :

- Intégration importante au système.
- Consommation de ressources potentiellement réduite.
- Accès aux fonctionnalités natives.

Inconvénients :

- Apprentissage de technologies supplémentaires.
- Réutilisation plus limitée des compétences web existantes.
- Adaptation nécessaire des outils d'interface.
- Dépendance plus importante à l'environnement Windows.

Cette solution reste techniquement envisageable,
mais n'est pas retenue pour le socle initial.

### 5.4. Application Tauri

Cette solution utilise une interface web
associée à un socle applicatif reposant notamment sur Rust.

Avantages potentiels :

- Taille de distribution potentiellement réduite.
- Consommation de ressources potentiellement réduite.
- Mécanismes de permissions structurés.
- Intégration au système d'exploitation.

Inconvénients :

- Introduction d'un langage supplémentaire.
- Complexité supplémentaire pour le développeur.
- Dépendance au moteur web disponible sur le système.
- Adaptation nécessaire de certains composants.

Tauri constitue une alternative crédible.

Il n'est pas retenu pour le socle initial,
notamment afin de privilégier un environnement
principalement fondé sur TypeScript.

### 5.5. Application Electron

Cette solution utilise Electron
pour intégrer des technologies web
dans une application de bureau.

Avantages potentiels :

- Réutilisation des compétences web existantes.
- Utilisation de React et TypeScript.
- Environnement Chromium intégré.
- Écosystème de développement important.
- Accès contrôlé aux fonctionnalités du système.
- Possibilités de distribution sous Windows.

Inconvénients :

- Consommation mémoire potentiellement importante.
- Taille de distribution supérieure à certaines alternatives.
- Nécessité de sécuriser les communications IPC.
- Maintenance des dépendances Electron et Chromium.
- Nécessité d'isoler les processus.

Cette solution est retenue
comme socle applicatif général.

### 5.6. Architecture distribuée en microservices

Cette solution répartit les fonctionnalités
entre plusieurs services indépendants.

Avantages potentiels :

- Déploiement indépendant des services.
- Isolation de certaines responsabilités.
- Évolutivité indépendante de certains composants.

Inconvénients :

- Complexité de communication.
- Complexité de distribution.
- Gestion supplémentaire des processus.
- Difficultés de cohérence des données.
- Complexité de diagnostic.
- Coûts de maintenance supplémentaires.

Cette architecture n'est pas retenue
pour le socle principal de Roman Studio.

Des processus spécialisés pourront néanmoins être utilisés
pour certains traitements techniques.

### 5.7. Architecture monolithique non modulaire

Cette solution regroupe les fonctionnalités
dans une application sans frontières internes fortes.

Avantages potentiels :

- Initialisation rapide.
- Organisation initiale simple.
- Communication directe entre composants.

Inconvénients :

- Risque de couplage important.
- Difficultés de maintenance à long terme.
- Risque de dépendances circulaires.
- Difficultés de test indépendant.
- Évolution potentiellement coûteuse.

Cette solution n'est pas retenue.

### 5.8. Architecture monolithique modulaire

Cette solution regroupe les fonctionnalités
dans une application principale
organisée en modules identifiables.

Avantages potentiels :

- Distribution simplifiée.
- Communication interne maîtrisée.
- Séparation des responsabilités.
- Testabilité des modules.
- Évolution progressive.
- Complexité inférieure à une architecture distribuée.

Inconvénients :

- Nécessité de maintenir les frontières internes.
- Risque de couplage si les conventions ne sont pas respectées.
- Nécessité de définir les contrats entre modules.

Cette architecture est retenue
pour l'organisation générale de Roman Studio.

## 6. Comparaison

### 6.1. Comparaison des socles applicatifs

| Critère                           | Web distant    | Native Windows | Tauri       | Electron    |
| --------------------------------- | -------------- | -------------- | ----------- | ----------- |
| Fonctionnement local              | À adapter      | Favorable      | Favorable   | Favorable   |
| Réutilisation des compétences web | Favorable      | Limitée        | Favorable   | Favorable   |
| Intégration au bureau             | Limitée        | Favorable      | Favorable   | Favorable   |
| Langage supplémentaire            | Selon la stack | Probable       | Rust        | Non imposé  |
| Ressources consommées             | Variable       | À mesurer      | À mesurer   | À mesurer   |
| Distribution Windows              | À adapter      | Favorable      | Favorable   | Favorable   |
| Confidentialité                   | À renforcer    | À concevoir    | À concevoir | À concevoir |

Les évaluations sont qualitatives.

Aucune mesure comparative de performance
n'a encore été réalisée dans Roman Studio.

### 6.2. Comparaison des architectures internes

| Critère                  | Monolithe classique | Monolithe modulaire    | Microservices    |
| ------------------------ | ------------------- | ---------------------- | ---------------- |
| Initialisation           | Simple              | Intermédiaire          | Complexe         |
| Frontières internes      | Faibles             | Structurées            | Fortes           |
| Distribution             | Simple              | Simple                 | Complexe         |
| Communication            | Directe             | Contrôlée              | Distribuée       |
| Cohérence des données    | Centralisable       | Centralisable          | Plus complexe    |
| Maintenance à long terme | Risque élevé        | Favorable si maîtrisée | Exigeante        |
| Adaptation au projet     | Limitée             | Favorable              | Disproportionnée |

L'architecture monolithique modulaire
présente le compromis retenu pour le projet.

## 7. Décision

### 7.1. Architecture principale

Roman Studio adopte une architecture
monolithique modulaire.

L'application est distribuée
comme un produit de bureau cohérent.

Les fonctionnalités sont organisées
en modules disposant de responsabilités identifiables.

L'utilisation de processus Electron distincts
ne remet pas en cause cette classification.

### 7.2. Technologies principales

Les technologies structurantes retenues sont :

| Domaine                   | Technologie |
| ------------------------- | ----------- |
| Application de bureau     | Electron    |
| Interface utilisateur     | React       |
| Langage principal         | TypeScript  |
| Environnement d'exécution | Node.js     |
| Structure et présentation | HTML et CSS |
| Gestionnaire de packages  | pnpm        |
| Organisation du dépôt     | Monorepo    |
| Persistance principale    | SQLite      |
| Gestion du code source    | Git         |
| Dépôt distant             | GitHub      |
| Analyse statique          | ESLint      |
| Formatage                 | Prettier    |
| Tests techniques          | Vitest      |

Le choix de SQLite concerne le moteur de persistance.

Le pilote SQLite définitif reste soumis
aux validations techniques prévues.

### 7.3. Technologies complémentaires

Les technologies complémentaires envisagées comprennent :

- Vite.
- Zustand.
- Zod.
- Tiptap.
- ProseMirror.
- React Flow.
- Dockview.
- Monaco Editor.
- Paged.js.
- PDF.js.
- Sharp.
- Mammoth.js.
- docx.
- Playwright.
- React Testing Library.
- Electron Builder.

Leur présence dans cette liste
ne constitue pas une validation définitive.

Chaque technologie devra être intégrée
au moment approprié et après analyse de sa pertinence.

### 7.4. Organisation en couches

L'organisation interne s'inspire
des principes de Clean Architecture.

Les quatre couches principales sont :

- Domain.
- Application.
- Infrastructure.
- Presentation.

Cette organisation doit être adaptée
à la complexité réelle des modules.

Elle ne doit pas entraîner la création systématique
d'abstractions ou de fichiers sans utilité.

### 7.5. Direction des dépendances

Les dépendances doivent respecter
les responsabilités des couches.

```mermaid
flowchart TD
    P[Presentation] --> A[Application]
    A --> D[Domain]
    I[Infrastructure] --> A
    I --> D
    C[Composition root] --> P
    C --> A
    C --> I
```

Le domaine ne doit pas dépendre directement
des technologies de présentation ou de persistance.

Les interfaces nécessaires aux cas d'utilisation
doivent être définies dans les couches appropriées.

Les implémentations techniques sont fournies
par l'infrastructure.

Le point de composition assemble les dépendances.

### 7.6. Organisation Electron

L'application repose sur les processus suivants :

- Main.
- Preload.
- Renderer.

```mermaid
flowchart TD
    U[Utilisateur] --> R[Renderer React]
    R --> P[Preload API]
    P --> M[Main Electron]
    M --> A[Services applicatifs]
    A --> D[Domaine]
    A --> I[Infrastructure]
    I --> S[(SQLite)]
    I --> F[Fichiers locaux]
```

Le Renderer ne doit pas accéder directement
aux opérations privilégiées du système.

Le Preload expose uniquement
les opérations explicitement autorisées.

Le processus Main contrôle les communications,
les permissions et les opérations sensibles.

Les traitements longs pourront être délégués
à des workers ou processus spécialisés.

### 7.7. Organisation du monorepo

L'organisation initiale repose sur :

```text
roman-studio/
├── apps/
├── packages/
├── modules/
├── prototypes/
├── docs/
├── scripts/
├── tests/
└── .github/
```

Les responsabilités principales sont :

| Répertoire | Responsabilité                  |
| ---------- | ------------------------------- |
| apps       | Applications et points d'entrée |
| packages   | Composants techniques partagés  |
| modules    | Domaines fonctionnels           |
| prototypes | Expérimentations techniques     |
| docs       | Documentation                   |
| scripts    | Automatisation et maintenance   |
| tests      | Tests transversaux              |
| .github    | Configuration GitHub            |

La création d'un package indépendant
doit être justifiée par une responsabilité réelle.

Tous les domaines fonctionnels
ne nécessitent pas immédiatement leur propre package.

### 7.8. Organisation fonctionnelle

Les domaines fonctionnels prévisionnels comprennent :

| Domaine       | Responsabilité               |
| ------------- | ---------------------------- |
| Core          | Services centraux            |
| Projects      | Gestion des projets          |
| Manuscript    | Gestion des manuscrits       |
| Editor        | Édition documentaire         |
| Scenes        | Gestion des scènes           |
| Design        | Mise en page                 |
| Themes        | Gestion des thèmes           |
| Covers        | Création des couvertures     |
| Typography    | Gestion typographique        |
| Correction    | Correction linguistique      |
| Literary      | Analyse littéraire           |
| Coherence     | Cohérence narrative          |
| Characters    | Gestion des personnages      |
| Relationships | Relations et généalogie      |
| Worldbuilding | Construction des univers     |
| Geography     | Géographie et cartographie   |
| Timeline      | Chronologies                 |
| Storytelling  | Intrigues et scénarios       |
| Knowledge     | Connaissances narratives     |
| AI            | Assistance intelligente      |
| Resources     | Ressources multimédias       |
| Documentation | Documentation littéraire     |
| Search        | Recherche et indexation      |
| Statistics    | Statistiques                 |
| Versioning    | Historique et révisions      |
| Backup        | Sauvegarde et restauration   |
| Import        | Importation                  |
| Export        | Exportation                  |
| Publishing    | Préparation à la publication |
| Security      | Protection des données       |
| Performance   | Optimisation et mesures      |
| Extensions    | Extensions                   |
| Settings      | Paramètres                   |
| Notifications | Notifications                |
| Diagnostics   | Diagnostic                   |
| Updates       | Mises à jour                 |

Cette liste décrit des domaines de responsabilité.

Elle ne constitue pas une obligation
de créer immédiatement tous les modules.

### 7.9. Communication interne

La communication entre modules doit privilégier :

- Les contrats publics.
- Les services applicatifs.
- Les commandes.
- Les requêtes.
- Les événements applicatifs.

Les dépendances circulaires doivent être évitées.

Les événements ne doivent pas remplacer
systématiquement les appels directs appropriés.

L'utilisation de commandes et de requêtes
n'impose pas une architecture CQRS distribuée.

L'utilisation d'événements
n'impose pas un système Event Sourcing.

### 7.10. Persistance

SQLite constitue le moteur principal
de persistance des données structurées.

La persistance doit prévoir :

- Des schémas versionnés.
- Des migrations contrôlées.
- Des transactions.
- Des contraintes d'intégrité.
- Des identifiants stables.
- Des mécanismes de récupération.
- Des vérifications de cohérence.
- Une séparation entre les projets.
- Des révisions documentaires immuables.

Les fichiers volumineux pourront être conservés
dans un espace de stockage local contrôlé.

Leur référencement et leur intégrité
devront être assurés par les services de persistance.

### 7.11. Modèle documentaire

Le modèle documentaire RS-DOC1
constitue l'orientation retenue
pour la représentation interne des manuscrits.

Il doit permettre :

- Une structure documentaire explicite.
- Des identifiants stables.
- La représentation des blocs.
- La validation des contenus.
- La gestion des versions.
- La conservation des révisions.
- L'importation et l'exportation.
- L'évolution du format.

L'identité d'un bloc doit rester distincte
de l'empreinte de son contenu.

Les contrats détaillés du format
seront formalisés dans des documents spécialisés.

### 7.12. Révisions

Les révisions documentaires doivent reposer
sur des états historiques immuables.

L'orientation retenue prévoit notamment :

- Des manifestes de révision.
- Des références vers des versions de blocs.
- Des identifiants documentaires stables.
- Des contrôles d'intégrité.
- Des restaurations préservant l'historique.

Les modalités exactes de persistance
seront confirmées pendant les prototypes.

### 7.13. Fonctionnement local prioritaire

Roman Studio adopte une approche offline-first.

Les fonctions essentielles de rédaction
doivent pouvoir fonctionner sans connexion Internet.

Les données principales sont conservées localement.

Les services externes restent complémentaires.

Une indisponibilité d'un fournisseur externe
ne doit pas empêcher l'accès aux manuscrits locaux.

### 7.14. Intelligence artificielle

L'architecture doit permettre
l'intégration progressive de fournisseurs locaux
et de fournisseurs externes.

Les fournisseurs doivent être accessibles
par des interfaces applicatives contrôlées.

Les fonctionnalités d'intelligence artificielle
ne doivent pas disposer d'un accès privilégié
et non contrôlé aux fichiers de l'utilisateur.

Les propositions de modification
doivent respecter les autorisations de l'auteur.

Les fonctionnalités d'intelligence artificielle
ne font pas partie du socle minimal V0.1.

### 7.15. Sauvegardes

Les sauvegardes constituent
un mécanisme distinct de la gestion des versions.

Elles doivent permettre
la récupération des données utilisateur.

L'architecture doit prévoir :

- La création de sauvegardes.
- Leur vérification.
- Leur restauration.
- La protection des fichiers sauvegardés.
- La gestion des échecs.
- La conservation des données existantes
  pendant les opérations de restauration.

### 7.16. Extensions

L'architecture doit permettre
une évolution modulaire du logiciel.

Les extensions exécutables externes
ne sont pas nécessaires au socle V0.1.

Leur introduction éventuelle devra faire l'objet
d'une décision architecturale spécifique,
notamment concernant les permissions et l'isolation.

## 8. Justification

### 8.1. Choix d'Electron

Electron permet de construire
une application de bureau
en utilisant les technologies web existantes.

Ce choix favorise la réutilisation
des compétences du développeur
en HTML, CSS, JavaScript, TypeScript et React.

Il évite d'imposer immédiatement
l'apprentissage d'un langage supplémentaire
pour la réalisation du socle applicatif.

Ses contraintes de sécurité et de performance
devront être traitées explicitement.

### 8.2. Choix de React

React permet de construire
une interface utilisateur composée de composants.

Cette approche correspond aux besoins
d'un espace de travail comprenant :

- Des panneaux.
- Des onglets.
- Des éditeurs.
- Des formulaires.
- Des tableaux de bord.
- Des espaces spécialisés.
- Des composants graphiques réutilisables.

La logique métier doit néanmoins rester distincte
de la logique de présentation.

### 8.3. Choix de TypeScript

TypeScript favorise :

- La définition des contrats.
- La détection de certaines erreurs.
- La documentation des structures.
- La maintenabilité.
- La cohérence des échanges entre modules.
- La sécurité des refactorisations.

Le typage statique ne remplace pas
la validation des données à l'exécution.

### 8.4. Choix du monorepo

Le monorepo permet de conserver
les composants du projet dans un dépôt commun.

Il facilite notamment :

- Le partage de configurations.
- La gestion des dépendances internes.
- La coordination des modifications.
- L'exécution des contrôles techniques.
- La gestion des versions du projet.
- La documentation commune.

La modularité ne doit pas dépendre uniquement
de l'organisation des répertoires.

### 8.5. Choix de SQLite

SQLite correspond à l'orientation
d'une application locale personnelle.

Il permet de disposer
d'une persistance relationnelle embarquée
sans imposer un serveur de base de données distant.

Les transactions et contraintes d'intégrité
constituent des mécanismes importants
pour la protection des données.

Le comportement réel du pilote retenu
devra être validé par prototype.

### 8.6. Choix du monolithe modulaire

Le monolithe modulaire permet de rechercher
un équilibre entre simplicité opérationnelle
et séparation des responsabilités.

Il évite d'introduire prématurément
les contraintes d'une architecture distribuée.

Il permet également de développer
les fonctionnalités progressivement
dans une application cohérente.

### 8.7. Choix de Clean Architecture

Les principes de Clean Architecture
permettent de limiter les dépendances
de la logique métier envers les technologies externes.

Cette séparation doit faciliter :

- Les tests.
- Les migrations.
- Le remplacement de certaines implémentations.
- La compréhension des responsabilités.
- La maintenance des fonctionnalités.

Ces principes doivent être appliqués
de manière pragmatique.

## 9. Conséquences positives

Les bénéfices attendus comprennent :

- Une meilleure organisation du code.
- Une séparation des responsabilités.
- Une réduction du couplage.
- Une meilleure testabilité.
- Une évolution progressive des modules.
- Une meilleure maîtrise des dépendances.
- Une distribution centralisée.
- Une utilisation locale des fonctions essentielles.
- Une meilleure traçabilité des décisions.
- Une possibilité de remplacer certaines technologies.
- Une meilleure protection des opérations sensibles.
- Une maintenance facilitée.

Ces bénéfices sont attendus.

Ils devront être confirmés
par les implémentations et les tests.

## 10. Conséquences négatives

Les compromis identifiés comprennent :

- Une consommation mémoire potentiellement importante.
- Une taille de distribution Electron significative.
- Une complexité initiale supérieure à un projet non structuré.
- La nécessité de maintenir les contrats internes.
- La nécessité de sécuriser les communications IPC.
- La maintenance de plusieurs processus.
- La gestion des migrations de données.
- La gestion des dépendances natives éventuelles.
- La nécessité de tester les mécanismes de récupération.
- La nécessité de maintenir les frontières architecturales.

Une architecture modulaire mal appliquée
peut introduire une complexité inutile.

Les abstractions doivent donc être justifiées
par les besoins réels du projet.

## 11. Risques

| Risque                      | Impact potentiel            | Mesure envisagée              |
| --------------------------- | --------------------------- | ----------------------------- |
| Couplage entre modules      | Maintenance difficile       | Contrats publics et contrôles |
| Dépendances circulaires     | Instabilité architecturale  | Analyse des dépendances       |
| Consommation mémoire        | Dégradation de l'expérience | Mesures et optimisation       |
| Blocage du Renderer         | Interface non réactive      | Traitements asynchrones       |
| IPC insuffisamment sécurisé | Accès non autorisé          | Validation et permissions     |
| Corruption des données      | Perte de manuscrit          | Transactions et sauvegardes   |
| Échec de migration          | Données incompatibles       | Tests et récupération         |
| Importation malveillante    | Compromission potentielle   | Validation des fichiers       |
| Dépendance abandonnée       | Difficulté de maintenance   | Veille et alternatives        |
| Dépendance vulnérable       | Risque de sécurité          | Audits et mises à jour        |
| Incompatibilité Electron    | Échec de distribution       | Tests de compatibilité        |
| Complexité excessive        | Ralentissement du projet    | Développement progressif      |
| Transmission non autorisée  | Perte de confidentialité    | Autorisations explicites      |
| Restauration incorrecte     | Perte de données            | Tests de restauration         |

Cette liste constitue une analyse initiale.

Les risques devront être détaillés
dans les documents de pilotage appropriés.

Les mesures proposées ne sont pas encore
toutes implémentées.

## 12. Sécurité et confidentialité

### 12.1. Isolation Electron

Le socle Electron doit notamment prévoir :

- contextIsolation activé.
- nodeIntegration désactivé.
- sandbox activé.
- Une politique CSP adaptée.
- Un Preload limité.
- Des contrats IPC explicites.
- Une validation des données.
- Une vérification des émetteurs.
- Un contrôle des navigations.
- Un contrôle des ouvertures de fenêtres.

Aucune interface IPC générique privilégiée
ne doit être exposée au Renderer.

### 12.2. Protection des données

Les données utilisateur doivent être conservées
en dehors du dépôt de développement.

Les manuscrits ne doivent pas être intégrés
au code source.

Les accès aux fichiers doivent être contrôlés.

Les journaux techniques ne doivent pas contenir
de manuscrits ou de secrets.

### 12.3. Chiffrement

La version V0.1 prévoit une base SQLite
non chiffrée au niveau du moteur.

Cette limitation doit être compensée
par des mesures de protection locales
avant l'utilisation de manuscrits réels.

Ces mesures comprennent notamment :

- Un volume Windows effectivement chiffré.
- Des permissions d'accès adaptées.
- La protection des fichiers temporaires.
- La protection des sauvegardes.
- La vérification des restaurations.
- La maîtrise des communications externes.

Le chiffrement du volume protège principalement
les données au repos lorsque le volume est verrouillé.

Il ne remplace pas l'isolation applicative
ni la protection contre les accès effectués
depuis une session déjà déverrouillée.

L'intégration ultérieure de SQLCipher
reste soumise aux validations techniques prévues.

### 12.4. Communications externes

Les communications externes de l'application
doivent être désactivées par défaut
dans le périmètre V0.1.

Les fonctions locales ne doivent pas dépendre
d'un service distant.

Les futures communications externes
devront être autorisées et contrôlées.

### 12.5. Manuscrits réels

Aucun manuscrit réel ne doit être importé
pendant les premières expérimentations techniques.

Les tests doivent utiliser des documents fictifs.

L'utilisation de manuscrits réels
est conditionnée à la validation
des protections et mécanismes de récupération
prévus dans le plan de pilotage.

## 13. Mise en oeuvre

### 13.1. Réalisation progressive

L'architecture sera mise en oeuvre
selon les lots de développement V0.1.

| Lot | Périmètre principal                    |
| --- | -------------------------------------- |
| L01 | Initialisation de l'environnement      |
| L02 | Prototypes techniques                  |
| L03 | Socle Electron, React et noyau         |
| L04 | Persistance et intégrité des données   |
| L05 | Interface et design system             |
| L06 | Projets, manuscrits et éditeur         |
| L07 | Importation Word et recherche          |
| L08 | Révisions, sauvegardes et récupération |
| L09 | Exportation et distribution            |
| L10 | Réception de la version V0.1           |

Les dépendances entre lots
doivent être respectées.

Les contrôles de qualité et de sécurité
doivent être réalisés progressivement.

### 13.2. Socle minimal V0.1

La première version doit privilégier
les fonctionnalités nécessaires
à la rédaction fiable d'un roman.

Le périmètre comprend notamment :

- Une application Electron sécurisée.
- Une interface React et TypeScript.
- Une persistance SQLite.
- La gestion des projets.
- La gestion des manuscrits.
- La gestion des chapitres et scènes.
- Un éditeur documentaire.
- L'enregistrement automatique.
- L'importation Word.
- La recherche locale.
- Les révisions essentielles.
- Les sauvegardes.
- La restauration.
- L'exportation Word.
- L'exportation PDF simple.
- Un installateur Windows.

Le périmètre détaillé reste défini
par les documents de pilotage validés.

### 13.3. Évolution ultérieure

Les fonctionnalités avancées
seront introduites progressivement
dans les versions suivantes.

| Version | Orientation principale                 |
| ------- | -------------------------------------- |
| V0.1    | Rédaction et protection des manuscrits |
| V0.2    | Confort de rédaction                   |
| V0.3    | Correction et sécurité avancée         |
| V0.4    | Organisation narrative                 |
| V0.5    | Création graphique et éditoriale       |
| V0.6    | Cohérence narrative                    |
| V1.0    | Version stable                         |

Cette présentation constitue une synthèse.

Elle ne remplace pas la matrice de pilotage.

## 14. Prototypes

Les prototypes doivent permettre
de confirmer les choix techniques
présentant des incertitudes importantes.

Les domaines concernés comprennent notamment :

| Domaine                   | Objectif                                 |
| ------------------------- | ---------------------------------------- |
| Importation Word          | Vérifier la récupération documentaire    |
| Exportation Word          | Vérifier la génération des documents     |
| Éditeur                   | Vérifier le modèle documentaire          |
| SQLite                    | Vérifier les transactions et contraintes |
| SQLCipher                 | Vérifier la compatibilité du chiffrement |
| Gestion des clés          | Vérifier les mécanismes de protection    |
| Sauvegardes               | Vérifier la récupération des données     |
| Pagination                | Vérifier la mise en page                 |
| Ancrages                  | Vérifier la stabilité des références     |
| Fusion                    | Vérifier les mécanismes de comparaison   |
| Intelligence artificielle | Vérifier les fournisseurs                |
| Mémoire narrative         | Vérifier les mécanismes de contexte      |
| Extensions                | Vérifier les possibilités d'isolation    |
| Performance               | Mesurer les opérations critiques         |
| Installation              | Vérifier la distribution Windows         |
| Exportation PDF et EPUB   | Vérifier les chaînes de génération       |

Les identifiants, critères et versions cibles
des prototypes doivent être repris
depuis la matrice de pilotage.

Aucun résultat de prototype n'est déclaré
comme acquis dans cet ADR.

## 15. Critères de validation

### 15.1. Architecture

L'architecture devra permettre de vérifier :

- La séparation des responsabilités.
- L'absence de dépendances circulaires non autorisées.
- Le respect des frontières des modules.
- L'indépendance du domaine envers les technologies externes.
- La cohérence des contrats publics.
- La maîtrise des dépendances.
- La testabilité des fonctionnalités.

### 15.2. Sécurité

Les vérifications devront notamment couvrir :

- L'isolation des processus Electron.
- La validation des communications IPC.
- Les permissions.
- Les accès aux fichiers.
- Les communications externes.
- La protection des données.
- La protection des journaux.
- La récupération après incident.

### 15.3. Persistance

Les vérifications devront notamment couvrir :

- Les transactions.
- Les contraintes d'intégrité.
- Les migrations.
- La séparation des projets.
- Les révisions immuables.
- Les sauvegardes.
- Les restaurations.
- Les interruptions inattendues.

### 15.4. Performance

Les objectifs prévisionnels comprennent :

| Opération                      | Objectif            |
| ------------------------------ | ------------------- |
| Démarrage                      | Moins de 5 secondes |
| Ouverture d'un chapitre indexé | Moins de 1 seconde  |
| Changement de chapitre         | Moins de 500 ms     |
| Réponse visuelle de l'éditeur  | Moins de 50 ms      |
| Enregistrement                 | Moins de 1 seconde  |
| Recherche indexée              | Moins de 1 seconde  |

Ces valeurs constituent des objectifs.

Les conditions de mesure,
les jeux de données et le matériel de référence
devront être documentés.

Aucune performance applicative n'est encore mesurée.

### 15.5. Qualité

Les objectifs comprennent :

- Aucune erreur TypeScript.
- Aucune erreur ESLint.
- Aucun avertissement ESLint non autorisé.
- La conformité du formatage.
- La réussite des tests obligatoires.
- La maîtrise des vulnérabilités.
- La documentation des anomalies.
- La validation des critères de réception.

Les objectifs prévisionnels de couverture
devront être configurés
lorsque le code applicatif sera disponible.

### 15.6. Distribution

La distribution devra notamment vérifier :

- L'installation.
- Le démarrage.
- La désinstallation.
- La réinstallation.
- La conservation des données utilisateur.
- La compatibilité Windows.
- La récupération après incident.

## 16. Résultats de validation

### 16.1. Éléments actuellement vérifiés

| Élément                              | Résultat                                     |
| ------------------------------------ | -------------------------------------------- |
| Environnement Node.js                | Vérifié                                      |
| Gestionnaire pnpm                    | Vérifié                                      |
| Configuration TypeScript             | Vérifiée                                     |
| Configuration ESLint                 | Vérifiée                                     |
| Configuration Prettier               | Vérifiée                                     |
| Configuration EditorConfig           | Vérifiée                                     |
| Configuration Vitest                 | Vérifiée                                     |
| Structure initiale du monorepo       | Vérifiée                                     |
| Dépendances directes                 | Vérifiées                                    |
| Cohérence du fichier de verrouillage | Vérifiée                                     |
| Tests techniques initiaux            | 8 sur 8 réussis                              |
| Exclusions Git                       | 275 sur 275 contrôles réussis                |
| Audit des dépendances                | Aucune vulnérabilité connue au dernier audit |
| Cohérence des versions documentées   | 16 sur 16 contrôles réussis                  |
| Scripts pnpm documentés              | 13 sur 13                                    |

La couverture de 100 % précédemment obtenue
concerne uniquement le fichier technique initial.

Elle ne représente pas la couverture
de la future application.

### 16.2. Éléments restant à vérifier

| Élément                              | État           |
| ------------------------------------ | -------------- |
| Socle Electron                       | Non commencé   |
| Interface React                      | Non commencée  |
| Contrats IPC                         | Non commencés  |
| Noyau applicatif                     | Non commencé   |
| Persistance SQLite                   | Non commencée  |
| Modèle RS-DOC1                       | Non implémenté |
| Éditeur documentaire                 | Non commencé   |
| Importation Word                     | Non commencée  |
| Révisions                            | Non commencées |
| Sauvegardes applicatives             | Non commencées |
| Restauration                         | Non commencée  |
| Exportation                          | Non commencée  |
| Installateur Windows                 | Non commencé   |
| Performances applicatives            | Non mesurées   |
| Reconstruction sur ordinateur vierge | Non vérifiée   |

### 16.3. Conclusion intermédiaire

Les fondations de l'environnement de développement
sont progressivement validées.

L'architecture applicative elle-même
n'est pas encore implémentée ni vérifiée.

Les résultats actuels permettent
de poursuivre la préparation du projet.

Ils ne constituent pas une réception
de la version V0.1.

## 17. Traçabilité

Les documents de référence comprennent :

- Le cahier des charges Roman Studio V5.0.
- Le plan de pilotage.
- La matrice de pilotage.
- README.md.
- CONTRIBUTING.md.
- SECURITY.md.
- CHANGELOG.md.
- docs/architecture/overview.md.
- docs/development/setup.md.
- docs/development/conventions.md.
- docs/adr/README.md.

Les domaines d'exigences concernés comprennent :

- L'architecture générale.
- La stack technique.
- Le monorepo.
- Le noyau applicatif.
- La modularité.
- La communication interne.
- Electron et IPC.
- La persistance.
- La sécurité.
- Les sauvegardes.
- Les performances.
- La qualité.
- La distribution.

Les identifiants détaillés des exigences
devront être associés à cet ADR
après vérification de la matrice de pilotage.

Aucun identifiant non vérifié
ne doit être ajouté artificiellement.

## 18. Décisions liées

ADR-0001 constitue la première décision
architecturale documentée du projet.

Les décisions spécialisées futures
pourront notamment concerner :

- L'organisation détaillée du monorepo.
- Le socle Electron.
- Les contrats IPC.
- La persistance SQLite.
- Le modèle documentaire RS-DOC1.
- La gestion des révisions.
- La sauvegarde et la restauration.
- Le chiffrement.
- L'éditeur documentaire.
- L'importation et l'exportation.
- La distribution Windows.

Les identifiants correspondants
seront attribués lors de leur création.

## 19. Conditions de réévaluation

Cette décision devra être réévaluée
si une évolution importante remet en cause
la pertinence de l'architecture retenue.

Les situations concernées comprennent :

- Une incompatibilité technique majeure.
- Une vulnérabilité structurelle.
- Un abandon technologique.
- Des performances insuffisantes.
- Une consommation excessive de ressources.
- Une difficulté importante de maintenance.
- Un échec des prototypes essentiels.
- Une impossibilité de garantir l'intégrité des données.
- Une évolution importante des exigences.
- Une difficulté majeure de distribution.
- Une impossibilité de respecter les contraintes de confidentialité.

Une réévaluation ne doit pas entraîner
la suppression de l'historique de cette décision.

Toute modification architecturale substantielle
devra être documentée par un nouvel ADR.

## 20. Historique

| Date       | Évolution                                      |
| ---------- | ---------------------------------------------- |
| 2026-12-04 | Création de l'ADR-0001                         |
| 2026-12-04 | Formalisation des orientations architecturales |
| 2026-12-04 | Identification des validations restantes       |

Les orientations architecturales générales
sont retenues pour la poursuite du projet.

Les choix techniques spécialisés
restent soumis aux expérimentations,
aux décisions complémentaires
et aux critères de réception applicables.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
