# Roadmap officielle de développement — Roman Studio

## 1. Présentation

Ce document présente la feuille de route
du développement de Roman Studio.

Il définit les grandes étapes de réalisation,
les versions prévisionnelles,
les lots de développement,
les objectifs intermédiaires
et les principes de réception.

La roadmap constitue une synthèse opérationnelle
de la stratégie de développement.

Elle ne remplace pas le cahier des charges,
le plan de pilotage ou la matrice de pilotage.

## 2. Identification du projet

| Propriété                | Valeur                |
| ------------------------ | --------------------- |
| Projet                   | Roman Studio          |
| Type                     | Application de bureau |
| Plateforme initiale      | Windows               |
| Langue principale        | Français              |
| Version en développement | V0.1                  |
| Version stable cible     | V1.0                  |
| Architecture             | Monolithe modulaire   |
| Approche                 | Offline-first         |
| Distribution initiale    | Usage personnel       |
| Licence                  | UNLICENSED            |
| Dernière actualisation   | 2026-12-04            |

## 3. Documents de référence

Le développement repose principalement sur :

- Le cahier des charges Roman Studio V5.0.
- Le plan de pilotage V0.3.
- La matrice de pilotage V0.3 revue.
- README.md.
- CONTRIBUTING.md.
- SECURITY.md.
- CHANGELOG.md.
- docs/architecture/overview.md.
- docs/development/setup.md.
- docs/development/conventions.md.
- docs/adr/README.md.
- docs/adr/0001-architecture.md.

Les références aux documents de pilotage
doivent être actualisées
lorsqu'une nouvelle version officielle est approuvée.

## 4. Vision générale

Roman Studio doit devenir
un environnement complet de création littéraire.

L'application doit accompagner l'auteur
depuis les premières idées
jusqu'à la préparation d'un ouvrage finalisé.

Les grands domaines fonctionnels comprennent :

- La rédaction.
- La correction.
- L'analyse littéraire.
- La cohérence narrative.
- La gestion des personnages.
- La construction des univers.
- La gestion des chronologies.
- La construction des intrigues.
- La gestion des ressources.
- La création graphique.
- La mise en page.
- La création des couvertures.
- L'intelligence artificielle.
- La gestion des versions.
- La sauvegarde et la restauration.
- La préparation à la publication.

Le développement doit rester progressif
afin de disposer rapidement
d'une application réellement utilisable.

## 5. Principes de développement

Le développement repose sur les principes suivants :

- Priorité à l'intégrité des manuscrits.
- Priorité à la confidentialité.
- Fonctionnement local des fonctions essentielles.
- Développement progressif.
- Validation régulière.
- Maîtrise des dépendances.
- Documentation des décisions.
- Réduction des risques techniques.
- Utilisation de prototypes lorsque nécessaire.
- Correction des anomalies avant réception.
- Conservation de l'historique.
- Prévention des régressions.
- Maintenabilité à long terme.

La rapidité de développement
ne doit pas compromettre la protection des données.

## 6. Stratégie de livraison

Roman Studio est développé
selon plusieurs versions intermédiaires.

Chaque version doit répondre
à un objectif fonctionnel identifiable.

Les versions intermédiaires permettent :

- De limiter la complexité.
- De réduire les risques.
- De valider progressivement les technologies.
- De disposer rapidement de fonctionnalités utiles.
- De recueillir des retours d'utilisation.
- De corriger les problèmes avant leur propagation.
- De préparer les fonctionnalités suivantes.

Une version ne doit pas être déclarée terminée
uniquement parce que ses fonctionnalités
ont été développées.

Elle doit également satisfaire
ses critères de réception.

## 7. Roadmap générale

| Version | Orientation                      | État initial     |
| ------- | -------------------------------- | ---------------- |
| V0.1    | Rédaction fiable d'un roman      | En développement |
| V0.2    | Confort de rédaction             | Planifiée        |
| V0.3    | Correction et sécurité avancée   | Planifiée        |
| V0.4    | Organisation narrative           | Planifiée        |
| V0.5    | Création graphique et éditoriale | Planifiée        |
| V0.6    | Cohérence narrative              | Planifiée        |
| V1.0    | Version stable complète          | Planifiée        |

Les orientations présentées ici
constituent une synthèse.

Le périmètre détaillé de chaque version
reste défini dans la matrice de pilotage.

## 8. Enchaînement des versions

```mermaid
flowchart TD
    A[V0.1 - Rédaction fiable] --> B[V0.2 - Confort]
    B --> C[V0.3 - Correction et sécurité]
    C --> D[V0.4 - Organisation narrative]
    D --> E[V0.5 - Création éditoriale]
    E --> F[V0.6 - Cohérence narrative]
    F --> G[V1.0 - Version stable]
```

Chaque version doit préserver
les données et fonctionnalités
des versions précédentes.

Les migrations nécessaires
doivent être préparées et vérifiées.

## 9. Version V0.1 — Rédaction fiable

### 9.1. Objectif principal

La version V0.1 doit permettre à l'auteur
de commencer à rédiger son roman
directement dans Roman Studio.

L'objectif prioritaire est de disposer
d'un environnement de rédaction fiable,
utilisable et capable de protéger les manuscrits.

### 9.2. Périmètre fonctionnel

Le périmètre comprend notamment :

- La création de projets littéraires.
- L'ouverture de projets existants.
- La gestion des manuscrits.
- La gestion des chapitres.
- La gestion des scènes.
- Un éditeur documentaire.
- L'enregistrement automatique.
- La récupération après interruption.
- L'importation de documents Word.
- Un rapport d'importation.
- La recherche locale.
- Les révisions essentielles.
- Les instantanés manuels.
- La sauvegarde.
- La vérification des sauvegardes.
- La restauration.
- L'exportation Word simple.
- L'exportation PDF simple.
- Une interface Royal Midnight.
- Un installateur Windows.

### 9.3. Périmètre technique

Le périmètre technique comprend notamment :

- Electron.
- React.
- TypeScript.
- Le monorepo pnpm.
- Le noyau applicatif.
- Les contrats IPC sécurisés.
- SQLite.
- Les migrations de données.
- Les transactions.
- Les contraintes d'intégrité.
- Le modèle documentaire interne.
- Les mécanismes de révision.
- Les mécanismes de récupération.
- Les tests techniques.
- Les tests fonctionnels essentiels.

### 9.4. Éléments reportés

Les fonctionnalités avancées suivantes
ne constituent pas des objectifs obligatoires
du socle minimal V0.1 :

- Les assistants d'intelligence artificielle.
- La correction linguistique avancée.
- L'analyse littéraire avancée.
- La cohérence narrative complète.
- La gestion avancée des personnages.
- La construction détaillée des univers.
- Les chronologies complexes.
- Les intrigues avancées.
- Le studio graphique complet.
- Les couvertures avancées.
- La pagination éditoriale complète.
- Les extensions exécutables externes.
- Les mises à jour automatiques.
- Le chiffrement natif de la base SQLite.

Le report d'une fonctionnalité
ne constitue pas son abandon définitif.

### 9.5. Critères de réception

La version V0.1 doit notamment permettre :

- La création d'un projet fictif.
- La rédaction d'un manuscrit fictif.
- La gestion des chapitres et des scènes.
- La conservation des modifications.
- La récupération après fermeture inattendue.
- La création d'une sauvegarde vérifiable.
- La restauration d'une sauvegarde.
- L'importation Word contrôlée.
- L'exportation Word.
- L'exportation PDF.
- L'installation sous Windows.
- La réinstallation sans perte des données.

Les critères détaillés
restent définis dans les documents de pilotage.

### 9.6. Utilisation de manuscrits réels

Les premières expérimentations
doivent utiliser exclusivement
des données et manuscrits fictifs.

L'importation d'un manuscrit réel
est conditionnée à la validation
des mécanismes de protection et de récupération.

Les conditions comprennent notamment :

- Un volume Windows effectivement chiffré.
- Des permissions locales adaptées.
- Des fichiers temporaires protégés.
- Des sauvegardes protégées.
- Une restauration vérifiée.
- Une récupération après interruption vérifiée.
- La conservation du document Word original.
- L'absence de transmission externe non autorisée.

Une période de réception en utilisation réelle
est prévue après validation de ces conditions.

## 10. Version V0.2 — Confort de rédaction

### 10.1. Objectif principal

Améliorer l'expérience quotidienne de rédaction
à partir du socle fonctionnel V0.1.

### 10.2. Orientations fonctionnelles

Les orientations comprennent notamment :

- L'amélioration de l'éditeur.
- Le confort de navigation.
- Les modes de rédaction.
- Le mode immersion.
- Les outils de lecture.
- Les raccourcis clavier.
- Les outils de recherche.
- Les annotations.
- Les statistiques de rédaction.
- Les préférences utilisateur.
- Les améliorations de l'interface.
- Les améliorations de performance.

### 10.3. Conditions préalables

La version V0.1 doit disposer
d'un socle suffisamment stable.

Les mécanismes de persistance,
de sauvegarde et de restauration
doivent rester opérationnels.

## 11. Version V0.3 — Correction et sécurité avancée

### 11.1. Objectif principal

Introduire progressivement
les outils de correction
et renforcer la protection des données.

### 11.2. Orientations fonctionnelles

Les orientations comprennent notamment :

- La correction orthographique.
- La correction grammaticale.
- La correction typographique.
- L'analyse syntaxique.
- L'analyse des répétitions.
- Les suggestions stylistiques.
- Les dictionnaires personnalisés.
- La gestion des exceptions.
- La validation des corrections par l'auteur.
- L'intégration progressive de services intelligents.
- Le renforcement de la confidentialité.
- Le chiffrement avancé.
- La protection des secrets.

### 11.3. Conditions particulières

L'intégration de fournisseurs externes
doit respecter les règles d'autorisation.

Les modifications proposées
ne doivent pas être appliquées automatiquement
sans validation appropriée de l'auteur.

Le chiffrement de la persistance
doit être précédé de validations techniques.

Les migrations doivent préserver
les manuscrits existants.

## 12. Version V0.4 — Organisation narrative

### 12.1. Objectif principal

Introduire les outils nécessaires
à l'organisation approfondie
des éléments narratifs.

### 12.2. Orientations fonctionnelles

Les orientations comprennent notamment :

- Les fiches de personnages.
- Les relations entre personnages.
- Les informations biographiques.
- Les univers littéraires.
- Les lieux.
- Les organisations.
- Les cultures.
- Les événements.
- Les chronologies.
- Les intrigues.
- Les arcs narratifs.
- Les secrets.
- Les révélations.
- Les connaissances narratives.
- Les références entre éléments.

### 12.3. Conditions particulières

Les informations narratives
doivent pouvoir évoluer dans le temps.

Les faits validés par l'auteur
doivent rester distincts
des hypothèses et suggestions.

Les relations entre éléments narratifs
doivent préserver la cohérence des données.

## 13. Version V0.5 — Création graphique et éditoriale

### 13.1. Objectif principal

Transformer progressivement Roman Studio
en environnement de création éditoriale.

### 13.2. Orientations fonctionnelles

Les orientations comprennent notamment :

- Le studio graphique.
- Les thèmes de livres.
- La typographie avancée.
- Les styles de paragraphes.
- Les styles de chapitres.
- Les lettrines.
- Les ornements.
- Les illustrations.
- Les couvertures.
- Les ressources graphiques.
- La pagination avancée.
- Les marges d'impression.
- Les en-têtes et pieds de page.
- Les éditions multiples.
- L'exportation PDF avancée.
- L'exportation EPUB.
- La préparation à la publication.

### 13.3. Conditions particulières

La présentation graphique
doit rester distincte du contenu littéraire.

Une modification de mise en page
ne doit pas altérer le manuscrit original.

Les chaînes de rendu et d'exportation
doivent être validées par des tests adaptés.

Les formats avancés
restent soumis aux résultats des prototypes.

## 14. Version V0.6 — Cohérence narrative

### 14.1. Objectif principal

Introduire les mécanismes avancés
d'analyse de cohérence des oeuvres.

### 14.2. Orientations fonctionnelles

Les orientations comprennent notamment :

- La cohérence des personnages.
- La cohérence chronologique.
- La cohérence géographique.
- La cohérence des relations.
- La cohérence des connaissances.
- La cohérence des objets.
- La cohérence des événements.
- La cohérence des intrigues.
- La cohérence des règles d'univers.
- La détection des contradictions.
- L'analyse des points de vue.
- L'analyse des secrets et révélations.
- L'analyse des continuités narratives.
- La cohérence entre plusieurs ouvrages.
- La mémoire narrative.
- Les rapports de cohérence.

### 14.3. Conditions particulières

Les anomalies narratives détectées
doivent être accompagnées de références.

Les faits, croyances, mensonges,
rumeurs et hypothèses
doivent rester différenciables.

Les décisions finales appartiennent à l'auteur.

## 15. Version V1.0 — Version stable

### 15.1. Objectif principal

Disposer d'une version stable,
cohérente et maintenable de Roman Studio.

### 15.2. Orientations principales

La version V1.0 doit notamment permettre :

- La consolidation des fonctionnalités.
- La correction des anomalies restantes.
- L'amélioration des performances.
- La validation de la sécurité.
- La validation de la confidentialité.
- La validation des migrations.
- La validation des sauvegardes.
- La validation des restaurations.
- La validation des exports.
- La validation de la distribution.
- La finalisation de la documentation.
- La préparation de la maintenance.

### 15.3. Réception finale

La version V1.0 ne doit être déclarée stable
qu'après satisfaction
des critères de réception applicables.

Les fonctionnalités non réalisées
doivent être identifiées explicitement.

Une exigence ne doit pas être déclarée satisfaite
sans preuve de validation appropriée.

## 16. Organisation de la version V0.1

La version V0.1 est organisée
en dix lots de développement.

| Lot | Intitulé                               | État initial |
| --- | -------------------------------------- | ------------ |
| L01 | Initialisation de l'environnement      | En cours     |
| L02 | Prototypes techniques                  | Planifié     |
| L03 | Socle applicatif et noyau              | Planifié     |
| L04 | Persistance et intégrité des données   | Planifié     |
| L05 | Interface et design system             | Planifié     |
| L06 | Projets, manuscrits et éditeur         | Planifié     |
| L07 | Importation Word et recherche          | Planifié     |
| L08 | Révisions, sauvegardes et récupération | Planifié     |
| L09 | Exportation et distribution            | Planifié     |
| L10 | Réception de la version V0.1           | Planifié     |

Les états détaillés sont conservés
dans le document progress.md
et dans la matrice de pilotage.

## 17. Dépendances générales entre les lots

```mermaid
flowchart TD
    A[L01 - Initialisation] --> B[L02 - Prototypes]
    B --> C[L03 - Socle applicatif]
    C --> D[L04 - Persistance]
    D --> E[L05 - Interface]
    E --> F[L06 - Éditeur]
    F --> G[L07 - Importation et recherche]
    G --> H[L08 - Révisions et sauvegardes]
    H --> I[L09 - Exportation et distribution]
    I --> J[L10 - Réception]
```

Ce diagramme représente
l'ordre général de réalisation.

Il ne constitue pas un graphe exhaustif
des dépendances entre exigences.

Les contrôles transversaux de sécurité,
de qualité et de documentation
doivent accompagner l'ensemble des lots.

## 18. Lot L01 — Initialisation de l'environnement

### 18.1. Objectif

Préparer un environnement de développement
cohérent, reproductible, documenté et contrôlé.

### 18.2. Étapes

| Identifiant | Intitulé                                      |
| ----------- | --------------------------------------------- |
| L01.01      | Vérification des outils                       |
| L01.02      | Création du répertoire du projet              |
| L01.03      | Configuration de Visual Studio Code           |
| L01.04      | Initialisation Git et protection des fichiers |
| L01.05      | Configuration du dépôt GitHub privé           |
| L01.06      | Initialisation du monorepo pnpm               |
| L01.07      | Configuration TypeScript                      |
| L01.08      | Configuration des outils de qualité           |
| L01.09      | Audit de l'environnement                      |
| L01.10      | Premier commit et push                        |

### 18.3. Livrables

Les livrables comprennent notamment :

- Le dépôt Git local.
- Le dépôt GitHub privé.
- La structure du monorepo.
- Les configurations techniques.
- Les dépendances initiales.
- Le fichier de verrouillage.
- Les scripts de contrôle.
- Les tests techniques initiaux.
- La documentation initiale.
- Les premières décisions architecturales.
- Le rapport de réception du lot.

### 18.4. Conditions de réception

Le lot doit notamment satisfaire :

- La cohérence des versions.
- La conformité des configurations.
- La réussite des tests techniques.
- La conformité du formatage.
- L'absence d'erreurs ESLint.
- L'absence d'erreurs TypeScript.
- La vérification des dépendances.
- La vérification des exclusions Git.
- La protection des fichiers sensibles.
- La conformité de la documentation.
- La réussite du premier commit.
- La réussite du premier push.

## 19. Lot L02 — Prototypes techniques

### 19.1. Objectif

Réduire les incertitudes techniques
avant l'implémentation des fonctionnalités critiques.

### 19.2. Périmètre prioritaire

Les expérimentations V0.1
doivent notamment couvrir :

- L'importation Word.
- L'exportation Word simple.
- L'éditeur documentaire.
- La persistance SQLite.
- Les transactions.
- Les contraintes d'intégrité.
- Les migrations.
- Les sauvegardes.
- La restauration.
- L'exportation PDF simple.
- La distribution Windows.

Le périmètre exact et les identifiants des prototypes
doivent être repris depuis la matrice de pilotage.

### 19.3. Livrables

Chaque prototype doit disposer :

- D'un objectif explicite.
- D'un périmètre défini.
- D'un environnement reproductible.
- De données fictives.
- De scénarios de test.
- De critères de réussite.
- De résultats observables.
- D'une analyse des limitations.
- D'une conclusion technique.
- D'une décision de poursuite.

### 19.4. Conditions de réception

Les prototypes obligatoires
doivent satisfaire leurs critères de réussite.

Un prototype non concluant
doit conduire à une analyse complémentaire,
une adaptation ou une décision alternative.

Aucun prototype ne doit être déclaré réussi
uniquement parce que son code s'exécute.

## 20. Lot L03 — Socle applicatif et noyau

### 20.1. Objectif

Construire les fondations exécutables
de Roman Studio.

### 20.2. Périmètre

Le lot comprend notamment :

- L'intégration d'Electron.
- L'intégration de React.
- L'intégration de TypeScript.
- La configuration de la chaîne de compilation.
- Le processus Main.
- Le Preload.
- Le Renderer.
- Les contrats IPC.
- La validation des communications.
- Le noyau applicatif.
- Les services techniques partagés.
- La gestion initiale des erreurs.
- La gestion des paramètres essentiels.
- Le cycle de vie de l'application.

### 20.3. Conditions de réception

L'application doit pouvoir démarrer
dans un environnement de développement.

Les opérations privilégiées
doivent être contrôlées.

Le Renderer ne doit pas disposer
d'un accès système arbitraire.

Les tests du socle doivent être réussis.

## 21. Lot L04 — Persistance et intégrité des données

### 21.1. Objectif

Construire une persistance locale fiable.

### 21.2. Périmètre

Le lot comprend notamment :

- L'intégration du pilote SQLite retenu.
- La création des schémas initiaux.
- La gestion des migrations.
- La gestion des transactions.
- Les contraintes d'intégrité.
- Les identifiants stables.
- La séparation des projets.
- La gestion des ressources locales.
- Les contrôles de cohérence.
- Les mécanismes de récupération.
- Les tests de persistance.

### 21.3. Conditions de réception

Les données doivent rester cohérentes
après les opérations normales.

Les erreurs doivent être traitées
sans validation partielle non maîtrisée.

Les migrations et interruptions
doivent faire l'objet de tests adaptés.

## 22. Lot L05 — Interface et design system

### 22.1. Objectif

Construire l'environnement visuel initial
de Roman Studio.

### 22.2. Périmètre

Le lot comprend notamment :

- Le thème Royal Midnight.
- Les couleurs de référence.
- Les variables CSS.
- Les composants graphiques communs.
- La structure générale de l'interface.
- La navigation principale.
- Les panneaux.
- Les onglets.
- Les menus.
- Les formulaires.
- Les dialogues.
- Les notifications.
- Les états de chargement.
- Les états d'erreur.
- L'accessibilité essentielle.

### 22.3. Conditions de réception

L'interface doit être cohérente,
lisible et utilisable.

Les composants communs
doivent respecter le design system.

Les opérations essentielles
doivent rester accessibles au clavier.

## 23. Lot L06 — Projets, manuscrits et éditeur

### 23.1. Objectif

Permettre la création et la rédaction
des premiers projets littéraires fictifs.

### 23.2. Périmètre

Le lot comprend notamment :

- La création des projets.
- L'ouverture des projets.
- La gestion des manuscrits.
- La gestion des chapitres.
- La gestion des scènes.
- Le modèle documentaire.
- Les identifiants de blocs.
- L'éditeur documentaire.
- Les commandes d'édition.
- L'enregistrement automatique.
- La gestion des modifications.
- La navigation documentaire.

### 23.3. Conditions de réception

Un manuscrit fictif doit pouvoir être créé,
modifié, enregistré et rouvert.

Les contenus doivent rester cohérents
après les opérations d'édition.

Les modifications enregistrées
doivent être conservées.

## 24. Lot L07 — Importation Word et recherche

### 24.1. Objectif

Permettre la récupération de documents Word
et la recherche dans les contenus locaux.

### 24.2. Périmètre

Le lot comprend notamment :

- La sélection des fichiers Word.
- La validation des fichiers.
- L'analyse documentaire.
- La conversion vers le modèle interne.
- La conservation du fichier original.
- Le rapport d'importation.
- L'identification des éléments non pris en charge.
- L'indexation des contenus.
- La recherche textuelle.
- La navigation vers les résultats.

### 24.3. Conditions de réception

Les documents fictifs de référence
doivent pouvoir être importés.

Les limitations d'importation
doivent être signalées.

Le fichier original ne doit pas être modifié.

La recherche doit retourner
des résultats cohérents et exploitables.

## 25. Lot L08 — Révisions, sauvegardes et récupération

### 25.1. Objectif

Protéger les manuscrits
contre les pertes de données.

### 25.2. Périmètre

Le lot comprend notamment :

- Les révisions documentaires.
- Les manifestes de révision.
- Les versions de blocs.
- Les instantanés manuels.
- Les instantanés avant opérations sensibles.
- La consultation des états historiques.
- La restauration des révisions.
- La conservation de l'historique.
- La création des sauvegardes.
- La vérification des sauvegardes.
- La restauration des sauvegardes.
- La récupération après interruption.

### 25.3. Conditions de réception

Les révisions doivent rester immuables.

Une restauration ne doit pas détruire
silencieusement l'état précédent.

Les sauvegardes doivent être vérifiables.

Les restaurations doivent être testées
sur des données fictives.

## 26. Lot L09 — Exportation et distribution

### 26.1. Objectif

Permettre la récupération des manuscrits
dans des formats exploitables
et la distribution de Roman Studio.

### 26.2. Périmètre

Le lot comprend notamment :

- L'exportation Word simple.
- L'exportation PDF simple.
- La mise en page PDF initiale.
- La gestion des destinations.
- La protection contre les écrasements non autorisés.
- La vérification des fichiers générés.
- La compilation de production.
- La création de l'installateur Windows.
- L'installation.
- La désinstallation.
- La réinstallation.

### 26.3. Conditions de réception

Les fichiers exportés
doivent pouvoir être ouverts
dans les logiciels compatibles.

L'application doit pouvoir être installée
sur un environnement Windows compatible.

La réinstallation ne doit pas supprimer
les données utilisateur.

## 27. Lot L10 — Réception de la version V0.1

### 27.1. Objectif

Vérifier que Roman Studio V0.1
peut être utilisé pour la rédaction d'un roman.

### 27.2. Réception technique

La réception doit notamment couvrir :

- Les fonctionnalités obligatoires.
- Les tests unitaires.
- Les tests d'intégration.
- Les tests fonctionnels.
- Les tests de sécurité.
- Les tests de persistance.
- Les tests de récupération.
- Les tests de sauvegarde.
- Les tests de restauration.
- Les tests d'importation.
- Les tests d'exportation.
- Les tests d'installation.
- Les performances essentielles.

### 27.3. Réception avec données fictives

Un projet fictif complet
doit être utilisé pour vérifier
les fonctionnalités de rédaction.

Les opérations doivent notamment couvrir :

- La création d'un projet.
- La création d'un manuscrit.
- La rédaction de chapitres.
- La création de scènes.
- Les modifications documentaires.
- L'enregistrement automatique.
- La fermeture inattendue.
- La récupération des données.
- La sauvegarde.
- La restauration.
- L'importation Word.
- L'exportation Word.
- L'exportation PDF.

### 27.4. Réception avec manuscrit réel

L'utilisation d'un manuscrit réel
ne peut commencer qu'après validation
des conditions de protection applicables.

Le document original doit être conservé.

Une copie de travail doit être utilisée.

L'intégralité du texte importé
doit être vérifiée.

Les mécanismes d'exportation
et de récupération doivent être opérationnels.

Une période d'utilisation réelle
de deux semaines est prévue
dans le cadre de la réception.

### 27.5. Décision finale

La réception peut conduire :

- À une acceptation.
- À une acceptation sous réserves non bloquantes.
- À une demande de corrections.
- À un refus temporaire de réception.

Les exigences bloquantes
doivent être satisfaites
avant la déclaration de disponibilité.

## 28. Audit détaillé du lot L01

L'étape L01.09 est organisée
en neuf groupes de vérification.

| Identifiant | Intitulé                            |
| ----------- | ----------------------------------- |
| L01.09.01   | Vérification des versions           |
| L01.09.02   | Structure du monorepo               |
| L01.09.03   | Configurations techniques           |
| L01.09.04   | Reproductibilité                    |
| L01.09.05   | Sécurité des dépendances            |
| L01.09.06   | Protection des fichiers sensibles   |
| L01.09.07   | Audit Git et GitHub                 |
| L01.09.08   | Documentation initiale              |
| L01.09.09   | Réception finale de l'environnement |

Les résultats détaillés
sont conservés dans le suivi d'avancement.

## 29. Documentation initiale

L'étape L01.09.08 comprend
les groupes suivants.

| Étape | Intitulé                        |
| ----- | ------------------------------- |
| A     | Présentation générale           |
| B     | Historique des versions         |
| C     | Politique de sécurité           |
| D     | Règles de contribution          |
| E     | Architecture technique          |
| F     | Environnement et conventions    |
| G     | Décisions architecturales       |
| H     | Roadmap et suivi du projet      |
| I     | Audit final de la documentation |

Les documents attendus sont :

```text
README.md
CHANGELOG.md
SECURITY.md
CONTRIBUTING.md
docs/
├── architecture/
│   └── overview.md
├── development/
│   ├── setup.md
│   └── conventions.md
├── adr/
│   ├── README.md
│   └── 0001-architecture.md
└── project/
    ├── roadmap.md
    └── progress.md
```

La documentation initiale
comprend onze fichiers.

## 30. Méthode de réalisation des fonctionnalités

Chaque fonctionnalité doit suivre
une démarche progressive.

1. Identifier les exigences concernées.
2. Vérifier les prérequis.
3. Analyser les dépendances.
4. Identifier les risques.
5. Définir le périmètre de réalisation.
6. Identifier les fichiers concernés.
7. Préparer l'implémentation.
8. Réaliser le développement.
9. Expliquer les choix techniques.
10. Exécuter les contrôles statiques.
11. Exécuter les tests nécessaires.
12. Réaliser les vérifications manuelles.
13. Corriger les anomalies.
14. Actualiser la documentation.
15. Actualiser la traçabilité.
16. Valider la fonctionnalité.
17. Enregistrer les modifications dans Git.

Le passage à l'étape suivante
doit respecter les conditions de validation.

## 31. Gestion des exigences

Les exigences doivent être suivies
dans la matrice de pilotage.

Chaque exigence doit notamment permettre
d'identifier :

- Son identifiant.
- Son périmètre.
- Sa version cible.
- Sa criticité.
- Son lot de réalisation.
- Ses dépendances.
- Ses critères de validation.
- Son état de réalisation.
- Son état de validation.
- Les preuves disponibles.

La criticité d'une exigence
doit rester distincte de sa version cible.

Le caractère bloquant pour une réception
doit être identifié explicitement.

## 32. Gestion des prototypes

Les prototypes doivent être réalisés
avant les implémentations
lorsque leur résultat conditionne
une décision technique importante.

Un prototype peut conduire :

- À la confirmation d'une technologie.
- À une modification de l'architecture.
- À une adaptation du périmètre.
- À une nouvelle expérimentation.
- Au rejet d'une solution.

Les résultats doivent être documentés.

Les prototypes ne doivent pas utiliser
de manuscrits personnels réels.

## 33. Gestion des anomalies

Les anomalies doivent être identifiées
et suivies jusqu'à leur résolution.

Le suivi doit notamment préciser :

- L'identifiant.
- La description.
- Le contexte.
- La gravité.
- L'impact.
- La cause identifiée.
- La correction proposée.
- La correction réalisée.
- Les vérifications effectuées.
- Le statut.

Une anomalie ne doit pas être clôturée
sans justification ou preuve appropriée.

Les anomalies documentaires
doivent rester distinguables
des anomalies applicatives.

## 34. Gestion des risques

Les risques doivent être identifiés
avant et pendant le développement.

Les principaux domaines de risque comprennent :

- La perte de données.
- La corruption des manuscrits.
- Les erreurs de migration.
- Les sauvegardes inutilisables.
- Les restaurations incorrectes.
- Les vulnérabilités.
- Les accès non autorisés.
- Les transmissions externes.
- Les incompatibilités techniques.
- Les performances insuffisantes.
- La complexité excessive.
- Les dépendances abandonnées.
- Les limitations des formats documentaires.

Les risques critiques doivent être traités
avant l'utilisation de manuscrits réels.

## 35. Contrôles de qualité

Les contrôles de qualité comprennent notamment :

- Le formatage.
- L'analyse statique.
- Le typage.
- Les tests unitaires.
- Les tests d'intégration.
- Les tests fonctionnels.
- Les tests de sécurité.
- Les tests de performance.
- Les tests de récupération.
- Les tests de compatibilité.
- Les audits de dépendances.
- Les revues documentaires.

Les contrôles doivent être adaptés
au périmètre effectivement implémenté.

La réussite des tests techniques initiaux
ne constitue pas une validation
des fonctionnalités futures.

## 36. Contrôles de sécurité

Les contrôles de sécurité
doivent accompagner tous les lots.

Ils doivent notamment vérifier :

- Les dépendances.
- Les permissions.
- Les accès aux fichiers.
- Les communications IPC.
- Les communications externes.
- Les données persistantes.
- Les fichiers temporaires.
- Les sauvegardes.
- Les journaux.
- Les secrets.
- Les opérations de récupération.

Les règles définies dans SECURITY.md
doivent être respectées.

## 37. Gestion des versions et de Git

Les modifications doivent être enregistrées
dans le dépôt Git du projet.

Les commits doivent rester compréhensibles
et associés à des modifications identifiables.

Les conventions définies dans CONTRIBUTING.md
doivent être respectées.

Les manuscrits et données personnelles
ne doivent jamais être ajoutés au dépôt.

Les versions applicatives
doivent être identifiées clairement.

Les versions de développement
ne doivent pas être présentées
comme des versions stables.

## 38. Critères de clôture d'un lot

Un lot peut être clôturé lorsque :

- Son périmètre obligatoire est réalisé.
- Ses exigences bloquantes sont satisfaites.
- Ses tests obligatoires sont réussis.
- Ses anomalies bloquantes sont résolues.
- Ses risques résiduels sont identifiés.
- Sa documentation est actualisée.
- Sa traçabilité est actualisée.
- Ses preuves de validation sont disponibles.
- Ses modifications sont enregistrées dans Git.
- Sa réception est approuvée.

Les critères spécifiques de chaque lot
restent applicables.

## 39. Critères de clôture d'une version

Une version peut être clôturée lorsque :

- Les lots nécessaires sont réceptionnés.
- Les exigences bloquantes sont satisfaites.
- Les tests de réception sont réussis.
- Les migrations nécessaires sont vérifiées.
- Les mécanismes de récupération sont vérifiés.
- Les risques résiduels sont acceptables.
- Les limitations connues sont documentées.
- La documentation est actualisée.
- La distribution prévue est vérifiée.
- La version est approuvée.

Une fonctionnalité reportée
doit rester identifiable
dans les documents de pilotage.

## 40. Planification temporelle

Aucune date de livraison définitive
n'est imposée à ce stade.

La durée de réalisation dépend notamment :

- De la complexité des fonctionnalités.
- Des résultats des prototypes.
- Des anomalies rencontrées.
- Des dépendances techniques.
- Des contraintes de sécurité.
- Des résultats des tests.
- De la disponibilité du développeur.
- Des décisions architecturales complémentaires.

Les estimations éventuelles
doivent rester révisables.

La qualité et la protection des manuscrits
restent prioritaires sur les délais.

## 41. Mesure de l'avancement

L'avancement doit être distingué
selon plusieurs niveaux :

- Avancement des versions.
- Avancement des lots.
- Avancement des étapes.
- Avancement des exigences.
- Avancement des tests.
- Avancement des validations.
- Avancement de la documentation.

Un pourcentage calculé
à partir du nombre d'étapes terminées
ne représente pas nécessairement
le pourcentage réel de travail effectué.

Les pourcentages doivent donc préciser
leur méthode de calcul.

Une fonctionnalité développée
mais non vérifiée
ne doit pas être considérée comme réceptionnée.

## 42. Actualisation de la roadmap

La roadmap doit être actualisée notamment :

- Lors d'une modification du périmètre.
- Lors d'une nouvelle décision architecturale.
- Lors d'une modification des dépendances.
- Lors d'un résultat de prototype important.
- Lors d'une réorganisation des lots.
- Lors d'une modification des versions cibles.
- Lors d'une évolution du plan de pilotage.

Les modifications importantes
doivent être documentées et approuvées.

## 43. Suivi opérationnel

Le suivi quotidien du développement
est conservé dans progress.md.

Ce document doit notamment présenter :

- La version active.
- Le lot actif.
- L'étape active.
- Les étapes terminées.
- Les étapes restantes.
- Les anomalies.
- Les résultats de validation.
- Les décisions importantes.
- Les prochains travaux.

La roadmap décrit la trajectoire du projet.

Le suivi opérationnel décrit son état réel.

## 44. Historique de la roadmap

| Date       | Évolution                                 |
| ---------- | ----------------------------------------- |
| 2026-12-04 | Création de la roadmap initiale           |
| 2026-12-04 | Formalisation des sept versions           |
| 2026-12-04 | Formalisation des dix lots V0.1           |
| 2026-12-04 | Documentation des conditions de réception |

## 45. Conclusion

Roman Studio doit être développé
de manière progressive et maîtrisée.

Chaque étape doit contribuer
à la construction d'une application fiable,
maintenable et respectueuse
des données de l'auteur.

La première priorité reste
la possibilité de rédiger un roman
sans compromettre son intégrité.

Les fonctionnalités avancées
seront introduites progressivement
sur des fondations préalablement validées.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
