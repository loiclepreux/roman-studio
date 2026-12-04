# Architecture générale — Roman Studio

## 1. Présentation

Ce document présente l'architecture technique générale
de Roman Studio.

Il définit les principes architecturaux, les responsabilités
des composants, les frontières fonctionnelles et les règles
de communication entre les différentes parties du logiciel.

Il constitue une référence technique pour le développement
progressif de l'application.

## 2. État de l'architecture

Roman Studio est actuellement dans sa phase
d'initialisation technique.

L'environnement de développement, le monorepo,
les outils de qualité et les premiers tests techniques
sont configurés.

L'architecture décrite dans ce document représente
l'architecture cible du projet.

Les composants applicatifs seront implémentés progressivement
selon la feuille de route et les résultats des prototypes.

## 3. Objectifs architecturaux

L'architecture doit permettre :

- La modularité.
- L'évolutivité.
- La maintenabilité.
- La testabilité.
- La sécurité.
- La confidentialité.
- La fiabilité.
- La performance.
- La portabilité des données.
- La séparation des responsabilités.
- La limitation des dépendances entre composants.
- L'intégration progressive de nouvelles fonctionnalités.
- Le fonctionnement local prioritaire.
- La préservation de l'intégrité des manuscrits.

## 4. Modèle architectural

Roman Studio adopte une architecture de monolithe modulaire.

L'application est distribuée comme un logiciel de bureau unique,
mais son organisation interne repose sur des composants
et des modules clairement séparés.

Ce modèle permet de bénéficier :

- D'un déploiement simplifié.
- D'une communication interne maîtrisée.
- D'une persistance locale centralisée.
- D'une modularité fonctionnelle.
- D'une réduction de la complexité opérationnelle.
- D'une évolution progressive du logiciel.

Une architecture de microservices distribués
n'est pas retenue pour le périmètre initial.

## 5. Principes de Clean Architecture

L'organisation interne s'inspire des principes
de la Clean Architecture.

Quatre couches principales sont distinguées :

| Couche         | Responsabilité                        |
| -------------- | ------------------------------------- |
| Presentation   | Interface utilisateur et interactions |
| Application    | Cas d'utilisation et orchestration    |
| Domain         | Entités, règles métier et invariants  |
| Infrastructure | Persistance et services techniques    |

La logique métier ne doit pas dépendre directement
des technologies d'interface ou de persistance.

Les dépendances doivent être orientées
vers les couches métier internes.

## 6. Couche Domain

La couche Domain contient les concepts fondamentaux
du métier de Roman Studio.

Elle peut notamment contenir :

- Les entités métier.
- Les objets-valeurs.
- Les règles métier.
- Les invariants.
- Les événements métier.
- Les erreurs métier.
- Les services de domaine.
- Les contrats nécessaires au domaine.

Exemples de concepts métier :

- Projet littéraire.
- Ouvrage.
- Manuscrit.
- Chapitre.
- Scène.
- Personnage.
- Univers.
- Événement chronologique.
- Intrigue.
- Révision.
- Édition.

La couche Domain doit rester indépendante
de React, Electron et SQLite.

## 7. Couche Application

La couche Application organise les cas d'utilisation
du logiciel.

Elle est responsable notamment :

- De l'exécution des commandes.
- De l'orchestration des opérations métier.
- De la coordination des services.
- De la gestion des transactions applicatives.
- De la validation des préconditions.
- De l'application des autorisations.
- De la publication des événements applicatifs.
- De la gestion des résultats des opérations.

Exemples de cas d'utilisation :

- Créer un projet littéraire.
- Créer un manuscrit.
- Ajouter un chapitre.
- Enregistrer une scène.
- Importer un document Word.
- Créer une révision.
- Restaurer une sauvegarde.
- Exporter une édition.

La couche Application utilise des contrats
pour accéder aux services d'infrastructure.

## 8. Couche Infrastructure

La couche Infrastructure fournit les implémentations
techniques nécessaires à l'application.

Elle comprend notamment :

- La persistance SQLite.
- Les migrations de données.
- L'accès contrôlé au système de fichiers.
- La gestion des ressources.
- La sauvegarde et la restauration.
- Les services cryptographiques.
- Les fournisseurs d'intelligence artificielle.
- Les services d'importation.
- Les services d'exportation.
- Les services de journalisation.
- Les services de diagnostic.
- Les services de mise à jour.

Les technologies d'infrastructure doivent pouvoir évoluer
sans imposer une réécriture complète de la logique métier.

## 9. Couche Presentation

La couche Presentation est responsable
de l'interaction avec l'utilisateur.

Elle comprend notamment :

- Les composants React.
- Les pages et espaces de travail.
- Les panneaux.
- Les fenêtres.
- Les formulaires.
- Les éditeurs.
- Les tableaux de bord.
- Les notifications.
- Les thèmes.
- Les éléments graphiques.
- Les mécanismes de navigation.

La couche Presentation ne doit pas accéder directement
à la base de données ou aux ressources système sensibles.

Les opérations métier doivent être exécutées
par les interfaces applicatives prévues.

## 10. Organisation du monorepo

Le projet utilise un monorepo géré par pnpm.

L'organisation générale repose sur les répertoires suivants :

```text
roman-studio/
├── apps/
├── packages/
├── modules/
├── prototypes/
├── docs/
├── scripts/
├── tests/
├── .github/
└── .vscode/
```

Chaque répertoire possède une responsabilité identifiée.

Les packages et modules seront créés progressivement
selon les besoins réels du développement.

## 11. Répertoire apps

Le répertoire `apps/` contient les applications exécutables.

L'application principale prévue est :

```text
apps/
└── desktop/
```

L'application desktop repose sur Electron.

Son organisation cible distingue :

```text
apps/desktop/
├── src/
│   ├── main/
│   ├── preload/
│   └── renderer/
├── resources/
├── tests/
└── package.json
```

Cette arborescence constitue une proposition initiale.

Elle pourra être ajustée lors de la création
du socle Electron.

## 12. Répertoire packages

Le répertoire `packages/` contient les bibliothèques
et services techniques partagés.

Les responsabilités envisagées comprennent :

- Le noyau applicatif.
- Les contrats partagés.
- Les types communs.
- Les services de validation.
- Les services de persistance.
- Les services de sécurité.
- Les services de journalisation.
- Les composants graphiques partagés.
- Le design system.
- Les utilitaires techniques.
- Les configurations partagées.

Un package ne doit être créé que lorsqu'une responsabilité
distincte et un besoin réel sont identifiés.

Les packages ne doivent pas devenir des regroupements
de fonctionnalités sans cohérence.

## 13. Répertoire modules

Le répertoire `modules/` contient les modules fonctionnels
de Roman Studio.

Les domaines fonctionnels prévus comprennent notamment :

| Domaine       | Responsabilité                     |
| ------------- | ---------------------------------- |
| Projects      | Projets littéraires et ouvrages    |
| Manuscript    | Manuscrits et structure des textes |
| Editor        | Édition des contenus               |
| Scenes        | Chapitres et scènes                |
| Correction    | Correction linguistique            |
| Literary      | Analyse stylistique et littéraire  |
| Coherence     | Cohérence narrative                |
| Characters    | Gestion des personnages            |
| Relationships | Relations et généalogie            |
| Worldbuilding | Construction des univers           |
| Geography     | Géographie et cartographie         |
| Timeline      | Chronologies                       |
| Storytelling  | Intrigues et scénarios             |
| Knowledge     | Connaissances narratives           |
| AI            | Intelligence artificielle          |
| Design        | Mise en page et création graphique |
| Themes        | Thèmes et personnalisation         |
| Covers        | Création des couvertures           |
| Typography    | Typographie                        |
| Resources     | Gestion des ressources             |
| Documentation | Documentation littéraire           |
| Search        | Recherche et indexation            |
| Statistics    | Statistiques et objectifs          |
| Versioning    | Historique et révisions            |
| Backup        | Sauvegarde et restauration         |
| Import        | Importation des données            |
| Export        | Exportation des données            |
| Publishing    | Préparation des éditions           |
| Extensions    | Extensions et personnalisation     |
| Settings      | Paramètres                         |
| Notifications | Notifications                      |

Cette répartition est une cartographie fonctionnelle cible.

Elle ne signifie pas que chaque domaine doit immédiatement
disposer de son propre package.

Les frontières définitives seront précisées
lors de leur implémentation.

## 14. Organisation interne des modules

Un module fonctionnel complexe pourra adopter
l'organisation suivante :

```text
modules/example/
├── src/
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   ├── presentation/
│   └── index.ts
├── tests/
├── package.json
└── tsconfig.json
```

Les modules simples ne doivent pas créer artificiellement
des couches inutiles.

L'organisation interne doit rester proportionnée
à la complexité du module.

Le fichier `index.ts` pourra constituer
le point d'entrée public du module.

Les éléments internes ne doivent pas être importés
directement par les autres modules sans contrat explicite.

## 15. Noyau applicatif

Le noyau applicatif constitue le socle commun
de Roman Studio.

Ses responsabilités prévues comprennent :

- L'initialisation de l'application.
- La gestion du cycle de vie.
- L'enregistrement des modules.
- L'initialisation des services.
- L'orchestration des commandes.
- La gestion des événements.
- La coordination des permissions.
- La gestion des tâches.
- La gestion des erreurs transversales.
- La coordination des opérations critiques.

Le noyau ne doit pas concentrer
l'ensemble de la logique métier.

Les responsabilités fonctionnelles doivent rester
dans les modules concernés.

## 16. Architecture Electron

Electron distingue plusieurs contextes d'exécution.

### Processus Main

Le processus Main est responsable notamment :

- Du cycle de vie de l'application.
- De la gestion des fenêtres.
- De l'accès contrôlé au système.
- De la persistance locale.
- Des services privilégiés.
- De l'orchestration applicative.
- De la réception des communications IPC.

### Processus Renderer

Le processus Renderer est responsable
de l'interface utilisateur.

Il repose sur React et TypeScript.

Vite est envisagé comme outil de développement
et de compilation de l'interface Renderer.

Son intégration avec Electron devra être validée
avant son adoption opérationnelle.

Vite n'est pas encore intégré à ce stade du projet.

Le processus Renderer ne doit pas disposer d'un accès direct
aux fonctionnalités privilégiées de Node.js.

### Preload

Le preload constitue une frontière contrôlée
entre le Renderer et le Main.

Il expose uniquement les fonctionnalités explicitement
autorisées par l'application.

Les API exposées doivent être limitées,
documentées et typées.

## 17. Communication IPC

La communication entre les processus Electron
doit utiliser des contrats IPC explicites.

Chaque contrat devra notamment définir :

- Un identifiant de canal.
- Une structure de requête.
- Une structure de réponse.
- Les règles de validation.
- Les permissions nécessaires.
- Les erreurs possibles.
- Les restrictions applicables.
- Les conditions de sécurité.

Les données reçues doivent être considérées
comme non fiables jusqu'à leur validation.

Les communications IPC génériques permettant
d'exécuter arbitrairement des commandes
ou d'accéder librement aux fichiers sont interdites.

La validation TypeScript ne remplace pas
la validation des données à l'exécution.

## 18. Circulation des données

Une opération utilisateur suit généralement
le parcours logique suivant :

```text
Interface utilisateur
        |
        v
API exposee par le preload
        |
        v
Communication IPC
        |
        v
Validation et autorisation
        |
        v
Cas d'utilisation applicatif
        |
        v
Regles metier
        |
        v
Contrat de persistance
        |
        v
Implementation SQLite
```

La réponse est ensuite retournée
à l'interface utilisateur.

Les opérations ne nécessitant pas de persistance
peuvent suivre un parcours plus court.

## 19. Commandes applicatives

Les commandes représentent des demandes
d'exécution d'opérations applicatives.

Elles peuvent notamment concerner :

- La création d'une entité.
- La modification d'une entité.
- La suppression d'une entité.
- L'enregistrement d'un manuscrit.
- L'importation d'un document.
- La création d'une sauvegarde.
- La restauration d'une révision.

Les commandes doivent être validées
avant leur exécution.

Les opérations critiques doivent préserver
les invariants métier et l'intégrité des données.

## 20. Requêtes applicatives

Les requêtes permettent de consulter les données
sans modifier leur état métier.

Elles peuvent notamment concerner :

- La consultation d'un projet.
- La récupération d'un chapitre.
- La recherche de personnages.
- La consultation d'une chronologie.
- La récupération de statistiques.
- La consultation de l'historique.

Une séparation logique entre commandes et requêtes
pourra être utilisée lorsque cela apporte un bénéfice.

Une architecture CQRS distribuée ou un système
d'Event Sourcing complet ne sont pas imposés.

## 21. Événements

Les événements permettent de notifier
les composants concernés par une opération.

Exemples d'événements :

```text
project.created
manuscript.created
chapter.created
scene.updated
manuscript.saved
revision.created
backup.completed
import.completed
export.completed
```

Les événements doivent disposer de contrats explicites.

Les événements associés à une modification persistante
ne doivent être publiés comme réussis
qu'après validation de l'opération concernée.

Les événements ne doivent pas transporter
de données confidentielles inutiles.

## 22. Communication entre modules

Les modules doivent communiquer
par des interfaces identifiées.

Les mécanismes envisagés comprennent :

- Les contrats publics.
- Les services applicatifs.
- Les commandes.
- Les requêtes.
- Les événements.
- Les interfaces de services partagés.

Les dépendances circulaires doivent être évitées.

Un module ne doit pas contourner
les règles métier d'un autre module.

Les accès directs aux données internes
d'un autre module doivent être évités.

## 23. Persistance des données

SQLite constitue la technologie de persistance locale cible.

La persistance devra notamment permettre :

- La gestion des projets littéraires.
- La conservation des manuscrits.
- La gestion des entités narratives.
- La conservation des révisions.
- La gestion des paramètres.
- La gestion des métadonnées.
- L'indexation des contenus.
- La vérification de l'intégrité des données.

Les accès aux données doivent être centralisés
dans les services de persistance appropriés.

Le choix définitif du pilote SQLite sera effectué
après validation des prototypes techniques.

## 24. Intégrité et transactions

Les opérations critiques doivent utiliser
des mécanismes transactionnels adaptés.

Les règles suivantes devront être respectées :

- Activation des contraintes d'intégrité applicables.
- Vérification des relations entre les entités.
- Isolation des données entre les projets.
- Validation des invariants métier.
- Gestion des échecs transactionnels.
- Prévention des modifications partielles incohérentes.
- Vérification de l'intégrité des données.
- Préservation des révisions immuables.

Les contraintes de base de données doivent compléter
les validations applicatives.

Les opérations impliquant simultanément la base de données
et le système de fichiers devront disposer
de mécanismes de récupération adaptés.

## 25. Migrations de données

L'évolution de la structure des données
doit être gérée par des migrations versionnées.

Les migrations devront notamment permettre :

- L'identification de la version du schéma.
- L'évolution contrôlée des structures.
- La conservation des données existantes.
- La vérification de l'intégrité après migration.
- La gestion des erreurs.
- La récupération en cas d'échec.

Une sauvegarde appropriée devra être réalisée
avant toute migration présentant un risque pour les données.

Les migrations devront être testées
sur des données fictives représentatives.

## 26. Modèle documentaire

Le manuscrit doit être représenté
par un modèle documentaire structuré.

Le modèle cible RS-DOC1 devra notamment permettre :

- L'identification stable des éléments documentaires.
- La représentation des blocs de contenu.
- La conservation de la structure du manuscrit.
- La représentation des éléments de mise en forme.
- La gestion des versions documentaires.
- L'importation et l'exportation.
- L'évolution contrôlée du format.

Les identifiants des blocs doivent être distincts
des empreintes de leur contenu.

Une modification du contenu ne doit pas entraîner
automatiquement la perte de son identité documentaire.

Le contrat détaillé du modèle documentaire
sera défini et validé avant son implémentation.

## 27. Historique et révisions

Le système de révisions devra permettre
de conserver les états successifs des manuscrits.

Les principes retenus comprennent :

- Des révisions identifiables.
- Des contenus de révision immuables.
- Des références vers les versions des blocs.
- Des manifestes de révision.
- La comparaison des états documentaires.
- La restauration contrôlée.
- La conservation de l'intégrité historique.

La restauration d'une ancienne révision
ne doit pas entraîner la destruction silencieuse
des révisions ultérieures.

L'historique des versions et les sauvegardes
constituent deux mécanismes distincts.

## 28. Gestion des fichiers et ressources

Les fichiers utilisateur doivent être conservés
dans des emplacements distincts du code source.

L'architecture devra distinguer :

- Les fichiers de l'application.
- Les paramètres utilisateur.
- Les bases de données.
- Les ressources littéraires.
- Les fichiers temporaires.
- Les caches.
- Les sauvegardes.
- Les fichiers importés.
- Les fichiers exportés.
- Les journaux techniques.

Les chemins devront être validés
avant toute opération sensible.

Les emplacements définitifs seront précisés
dans la documentation de persistance et de sécurité.

## 29. Importation et exportation

Les services d'importation et d'exportation
doivent être séparés du modèle documentaire interne.

L'importation doit notamment permettre :

- La validation du fichier source.
- L'identification de son format.
- La conversion vers le modèle interne.
- La production d'un rapport d'importation.
- L'identification des éléments non pris en charge.
- La conservation du fichier original.

L'exportation doit notamment permettre :

- La validation du document source.
- La sélection du format cible.
- La conversion du modèle documentaire.
- La production du fichier final.
- La vérification des erreurs.
- La protection contre les écrasements non autorisés.

La compatibilité Word, PDF et EPUB sera évaluée
progressivement selon les prototypes et les versions.

## 30. Intelligence artificielle

L'intelligence artificielle doit être intégrée
par une architecture de fournisseurs interchangeables.

Les responsabilités envisagées comprennent :

- La gestion des fournisseurs.
- La gestion des modèles.
- La gestion des assistants.
- La gestion des prompts.
- La gestion du contexte.
- La gestion des autorisations.
- La validation des réponses.
- Le suivi des coûts.
- La gestion des erreurs.
- La protection des données transmises.

Les fournisseurs locaux doivent être privilégiés
lorsque cela est adapté au besoin.

Les fournisseurs externes doivent être soumis
aux autorisations de confidentialité applicables.

Les réponses générées par les modèles
doivent être considérées comme non fiables
jusqu'à leur validation.

Aucun assistant ne doit pouvoir modifier
directement un manuscrit sans autorisation de l'auteur.

## 31. Recherche et indexation

Les services de recherche devront permettre
la consultation efficace des contenus littéraires.

Les mécanismes envisagés comprennent :

- La recherche textuelle.
- L'indexation des manuscrits.
- La recherche dans les entités narratives.
- La recherche dans les ressources.
- La recherche avancée.
- La recherche sémantique.

SQLite FTS5 constitue une technologie candidate
pour la recherche textuelle locale.

Les index devront pouvoir être reconstruits
à partir des données de référence.

Les mécanismes de recherche ne doivent pas compromettre
la confidentialité des données.

## 32. Gestion des tâches

Certaines opérations peuvent nécessiter
un temps de traitement important.

Exemples :

- Importation d'un manuscrit.
- Exportation d'une édition.
- Création d'une sauvegarde.
- Analyse narrative.
- Indexation des contenus.
- Génération graphique.
- Traitement par intelligence artificielle.

Ces opérations devront être exécutées
sans bloquer inutilement l'interface utilisateur.

Les tâches pourront disposer :

- D'un identifiant.
- D'un état.
- D'une progression.
- D'un résultat.
- D'une erreur éventuelle.
- D'informations de diagnostic.

L'annulation, la suspension et la reprise
seront proposées lorsque les opérations concernées
peuvent les prendre en charge de manière sûre.

## 33. Gestion des erreurs

L'architecture doit distinguer :

- Les erreurs métier.
- Les erreurs de validation.
- Les erreurs d'autorisation.
- Les erreurs de persistance.
- Les erreurs d'infrastructure.
- Les erreurs de communication.
- Les erreurs des fournisseurs externes.

Les erreurs doivent être converties
en résultats compréhensibles par les composants concernés.

Les informations techniques nécessaires au diagnostic
doivent être conservées sans exposer de données sensibles.

Les erreurs critiques doivent préserver
l'intégrité des données autant que possible.

## 34. Sécurité architecturale

La sécurité doit être intégrée
à l'ensemble des couches de l'application.

Les mesures prévues comprennent :

- Isolation des processus Electron.
- Sandbox des processus Renderer.
- Désactivation de Node.js dans le Renderer.
- API preload limitée.
- Validation des communications IPC.
- Vérification des autorisations.
- Validation des données externes.
- Contrôle des chemins de fichiers.
- Protection des secrets.
- Protection des données locales.
- Protection des sauvegardes.
- Limitation des communications externes.
- Journalisation contrôlée.

Les exigences détaillées sont définies
dans la politique de sécurité du projet.

## 35. Performance

L'architecture devra permettre
la manipulation de projets littéraires volumineux.

Les stratégies envisagées comprennent :

- Le chargement différé.
- La virtualisation des listes.
- L'indexation des données.
- Les traitements asynchrones.
- Les traitements en arrière-plan.
- La mise en cache contrôlée.
- Les mises à jour incrémentales.
- La limitation des opérations redondantes.
- L'optimisation des requêtes SQLite.
- La réduction des rendus inutiles.

Les objectifs de performance devront être mesurés
sur un environnement matériel de référence.

Les optimisations doivent répondre
à des problèmes identifiés et mesurés.

## 36. Sauvegarde et restauration

La sauvegarde constitue un service transversal.

Elle devra permettre de protéger
les données nécessaires à la récupération des projets.

Les sauvegardes devront être :

- Indépendantes des données actives.
- Identifiables.
- Vérifiables.
- Restaurables.
- Protégées contre les accès non autorisés.
- Compatibles avec les destinations prévues.

La restauration devra faire l'objet
de validations techniques et fonctionnelles.

La réussite d'une copie de fichiers ne suffit pas
à garantir la fiabilité d'une sauvegarde.

## 37. Extensibilité

L'architecture doit permettre
l'ajout progressif de fonctionnalités.

Les mécanismes envisagés comprennent :

- Des contrats publics.
- Des interfaces de services.
- Des fournisseurs interchangeables.
- Des points d'extension.
- Des modules indépendants.
- Des événements applicatifs.
- Des configurations versionnées.

Les extensions exécutables devront faire l'objet
d'une analyse de sécurité spécifique.

Aucune extension ne devra disposer
de permissions illimitées par défaut.

Le mécanisme définitif sera retenu
après validation des prototypes concernés.

## 38. Design system

Le design system doit centraliser
les conventions graphiques de Roman Studio.

Il devra notamment gérer :

- Les couleurs.
- Les typographies.
- Les espacements.
- Les bordures.
- Les ombres.
- Les animations.
- Les composants graphiques.
- Les états interactifs.
- Les thèmes.
- Les règles d'accessibilité.

Le thème initial prévu est Royal Midnight.

La personnalisation de l'interface du logiciel
doit être distinguée de la mise en page des ouvrages.

## 39. Tests architecturaux

L'architecture devra être accompagnée
de tests adaptés à ses responsabilités.

Les contrôles envisagés comprennent :

- Les tests unitaires du domaine.
- Les tests des cas d'utilisation.
- Les tests des contrats.
- Les tests de persistance.
- Les tests de migrations.
- Les tests des communications IPC.
- Les tests des permissions.
- Les tests d'intégration entre modules.
- Les tests de sauvegarde et de restauration.
- Les tests de récupération après interruption.
- Les tests de performance.
- Les tests de bout en bout.

Les frontières architecturales devront progressivement
faire l'objet de contrôles automatisés lorsque cela est possible.

## 40. Décisions architecturales

Les décisions importantes doivent être documentées
dans des Architecture Decision Records.

Chaque décision devra notamment préciser :

- Son contexte.
- Le problème rencontré.
- Les solutions envisagées.
- La solution retenue.
- Les justifications.
- Les conséquences.
- Les risques.
- Le statut de la décision.

Les décisions devenues obsolètes doivent être conservées
dans l'historique et remplacées par de nouvelles décisions.

## 41. Architecture minimale de la V0.1

La première version fonctionnelle doit privilégier
un socle simple, fiable et maîtrisé.

Le périmètre architectural initial comprend notamment :

- Une application Electron sécurisée.
- Une interface React et TypeScript.
- Un noyau applicatif minimal.
- Des contrats IPC typés et validés.
- Une persistance SQLite locale.
- La gestion des projets et manuscrits.
- La gestion des chapitres et scènes.
- Un éditeur documentaire.
- L'enregistrement automatique.
- L'importation Word.
- La recherche textuelle.
- Les révisions et sauvegardes.
- La restauration des données.
- L'exportation Word et PDF simple.
- Un installateur Windows.

Les fonctionnalités avancées ne doivent pas être intégrées
prématurément au socle initial.

Les mécanismes d'extension doivent rester proportionnés
aux besoins de la version.

## 42. Technologies à valider

Certaines technologies nécessitent encore
une validation technique avant leur adoption définitive.

Cela concerne notamment :

- Le pilote SQLite.
- Le chiffrement SQLCipher.
- L'éditeur Tiptap et ProseMirror.
- Les bibliothèques d'importation Word.
- Les bibliothèques d'exportation Word.
- Les moteurs de rendu PDF.
- Les moteurs de pagination.
- Les mécanismes de comparaison documentaire.
- Les mécanismes d'ancrage des annotations.
- Les mécanismes de fusion documentaire.
- Les fournisseurs d'intelligence artificielle.
- Les bibliothèques de visualisation graphique.
- Les mécanismes de distribution et de mise à jour.

Les résultats des prototypes devront être documentés.

Aucune bibliothèque candidate ne doit être considérée
comme définitivement adoptée avant sa validation.

## 43. Règles de dépendances

Les dépendances entre les composants
doivent respecter les principes suivants :

- Le domaine ne dépend pas de l'interface utilisateur.
- Le domaine ne dépend pas directement de SQLite.
- Le domaine ne dépend pas d'Electron.
- La couche Application dépend des contrats métier.
- L'infrastructure implémente les contrats nécessaires.
- La présentation utilise les interfaces applicatives.
- Les modules communiquent par leurs interfaces publiques.
- Les dépendances circulaires doivent être évitées.
- Les accès privilégiés doivent rester contrôlés.

Les dépendances devront être analysées
lors de chaque évolution importante de l'architecture.

## 44. Évolution de l'architecture

L'architecture doit évoluer progressivement
en fonction des besoins du projet.

Les évolutions doivent être :

- Justifiées.
- Documentées.
- Compatibles avec les exigences applicables.
- Analysées du point de vue de la sécurité.
- Accompagnées de tests adaptés.
- Validées avant leur intégration définitive.

L'architecture ne doit pas être complexifiée
sans bénéfice fonctionnel ou technique identifié.

## 45. Documents complémentaires

L'architecture générale sera complétée
par des documents spécialisés concernant notamment :

- Le noyau applicatif.
- Les contrats IPC.
- Les modèles de données.
- Les migrations.
- Le modèle documentaire.
- Les modules fonctionnels.
- La sécurité.
- Les sauvegardes.
- Les performances.
- L'intelligence artificielle.
- L'importation et l'exportation.
- Le design system.
- Les décisions architecturales.

Ces documents seront créés progressivement
lors de l'implémentation des composants concernés.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
