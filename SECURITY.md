# Politique de sécurité — Roman Studio

## 1. Présentation

Roman Studio est une application de bureau personnelle dédiée
à la création littéraire.

La sécurité, la confidentialité, l'intégrité et la disponibilité
des données constituent des exigences fondamentales du projet.

Cette politique définit les principes de sécurité applicables
au développement, à l'utilisation et à la maintenance
de Roman Studio.

## 2. État actuel du projet

Roman Studio est actuellement en développement.

Aucune version officielle utilisable en production
n'a encore été publiée.

Les mesures de sécurité décrites dans ce document constituent
des obligations de développement et des objectifs de sécurité.

Elles ne doivent pas être considérées comme opérationnelles
tant que leur implémentation et leur validation
n'ont pas été réalisées.

## 3. Versions prises en charge

| Version | Statut           | Support de sécurité |
| ------- | ---------------- | ------------------- |
| V0.1    | En développement | Non publiée         |
| V0.2    | Planifiée        | Non disponible      |
| V0.3    | Planifiée        | Non disponible      |
| V0.4    | Planifiée        | Non disponible      |
| V0.5    | Planifiée        | Non disponible      |
| V0.6    | Planifiée        | Non disponible      |
| V1.0    | Planifiée        | Non disponible      |

La politique de maintenance des versions publiées sera définie
avant la première distribution officielle.

## 4. Principes fondamentaux

Roman Studio adopte les principes suivants :

- Sécurité dès la conception.
- Confidentialité par défaut.
- Fonctionnement local prioritaire.
- Principe du moindre privilège.
- Séparation des responsabilités.
- Réduction de la surface d'attaque.
- Validation systématique des entrées.
- Protection des données sensibles.
- Traçabilité des opérations critiques.
- Préservation de l'intégrité des données.
- Contrôle permanent de l'auteur sur ses contenus.
- Absence de transmission externe non autorisée.

## 5. Classification des données

Les données manipulées par Roman Studio sont réparties
en plusieurs catégories.

| Catégorie               | Exemples                               | Niveau de sensibilité |
| ----------------------- | -------------------------------------- | --------------------- |
| Code source             | Modules, composants, services          | Interne               |
| Documentation           | Architecture, conventions              | Interne               |
| Configuration technique | Paramètres non sensibles               | Interne               |
| Données utilisateur     | Préférences, paramètres                | Confidentiel          |
| Données littéraires     | Manuscrits, personnages, univers       | Confidentiel          |
| Ressources privées      | Images, notes, documents               | Confidentiel          |
| Sauvegardes             | Archives et copies de projets          | Confidentiel          |
| Secrets                 | Clés API, mots de passe, jetons        | Critique              |
| Clés cryptographiques   | Clés de chiffrement et de récupération | Critique              |

Les données confidentielles et critiques ne doivent jamais
être intégrées au dépôt Git.

## 6. Sécurité du dépôt Git

Le dépôt GitHub de Roman Studio est privé.

Les règles suivantes doivent être respectées :

- Limiter les accès aux personnes autorisées.
- Ne jamais publier de données littéraires personnelles.
- Ne jamais publier de bases de données utilisateur.
- Ne jamais publier de sauvegardes personnelles.
- Ne jamais publier de secrets ou de clés privées.
- Vérifier les fichiers avant chaque commit.
- Contrôler régulièrement les dépendances.
- Limiter les permissions des automatisations.
- Maintenir les règles du fichier `.gitignore`.

Le fichier `.gitignore` constitue une mesure préventive.

Il ne garantit pas à lui seul l'absence de données sensibles
dans les fichiers suivis par Git.

## 7. Gestion des secrets

Les secrets ne doivent jamais être inscrits directement
dans le code source, les tests ou la documentation.

Cela concerne notamment :

- Les clés API.
- Les mots de passe.
- Les jetons d'accès.
- Les jetons de renouvellement.
- Les identifiants confidentiels.
- Les clés privées.
- Les clés de chiffrement.
- Les informations de récupération.

Les mécanismes de stockage sécurisé des secrets seront
implémentés progressivement selon la feuille de route.

Les secrets ne doivent pas apparaître dans les journaux,
les rapports de diagnostic ou les messages d'erreur.

## 8. Sécurité des dépendances

Les dépendances doivent faire l'objet d'une surveillance
régulière.

Les règles suivantes s'appliquent :

- Utiliser des versions compatibles et maîtrisées.
- Conserver le fichier de verrouillage des dépendances.
- Privilégier les installations reproductibles.
- Analyser les vulnérabilités connues.
- Vérifier les dépendances avant leur intégration.
- Éviter les dépendances inutiles.
- Examiner les conséquences des mises à jour.
- Exécuter les tests après chaque modification importante.
- Documenter les exceptions de sécurité éventuelles.

Les commandes suivantes participent aux contrôles :

```bash
pnpm audit
pnpm audit --prod
pnpm outdated
pnpm check
```

## 9. Sécurité de l'application Electron

L'architecture Electron doit respecter une séparation stricte
entre les processus Main, Renderer et Preload.

Les mesures suivantes sont obligatoires pour le socle applicatif :

- Activation de contextIsolation.
- Activation de la sandbox du Renderer.
- Désactivation de nodeIntegration dans le Renderer.
- Maintien des protections de sécurité du navigateur.
- Limitation des fonctionnalités exposées par le Preload.
- Interdiction de l'exécution arbitraire de code distant.
- Contrôle des navigations.
- Contrôle des ouvertures de fenêtres.
- Mise en place d'une Content Security Policy restrictive.
- Limitation des permissions accordées aux contenus externes.
- Validation des ressources chargées par l'application.

Les opérations privilégiées doivent être exécutées
dans un environnement contrôlé.

Le Renderer ne doit jamais disposer d'un accès libre
au système de fichiers ou aux fonctionnalités de Node.js.

Ces protections devront être vérifiées dès l'intégration
du socle Electron.

## 10. Sécurité des communications IPC

Les communications entre les processus Electron
doivent respecter des contrats explicites.

Chaque canal IPC doit disposer :

- D'un identifiant clairement défini.
- D'un contrat d'entrée.
- D'un contrat de sortie.
- D'une validation des données à l'exécution.
- D'un contrôle de l'origine de la communication.
- D'un contrôle des autorisations nécessaires.
- D'une gestion maîtrisée des erreurs.

Les communications IPC génériques permettant
d'exécuter arbitrairement des commandes sont interdites.

Les accès aux fichiers doivent être limités
aux opérations explicitement autorisées.

Les chemins transmis doivent être contrôlés
afin de prévenir notamment :

- Les traversées de répertoires.
- Les accès hors des emplacements autorisés.
- Les écritures non autorisées.
- Les suppressions non autorisées.
- Les contournements par liens symboliques ou jonctions.
- Les accès à des ressources appartenant à un autre projet.

La validation statique TypeScript ne remplace jamais
la validation des données à l'exécution.

## 11. Protection des données locales

Les données utilisateur doivent être séparées
des fichiers du programme et du dépôt Git.

Cette séparation concerne notamment :

- Les manuscrits.
- Les bases de données.
- Les personnages et univers.
- Les ressources graphiques.
- Les documents importés.
- Les fichiers exportés.
- Les historiques de modification.
- Les sauvegardes.
- Les paramètres confidentiels.
- Les fichiers temporaires contenant des données utilisateur.

Les permissions du système d'exploitation doivent limiter
l'accès aux données aux utilisateurs autorisés.

Les opérations critiques doivent privilégier
des mécanismes garantissant l'intégrité des données.

Les écritures doivent être transactionnelles
lorsque la technologie utilisée le permet.

Les opérations impliquant plusieurs fichiers doivent disposer
de mécanismes de récupération adaptés.

Les fichiers temporaires contenant des données confidentielles
doivent bénéficier d'une protection appropriée.

Leur conservation doit être limitée
à la durée nécessaire au traitement.

Les documents originaux importés ne doivent jamais
être modifiés sans autorisation explicite.

## 12. Chiffrement et protection des manuscrits

La protection des données au repos constitue
une exigence fondamentale de Roman Studio.

Les mécanismes de chiffrement applicatif seront introduits
progressivement selon la feuille de route.

### 12.1. Dispositions transitoires de la V0.1

La V0.1 peut utiliser une base SQLite non chiffrée
au niveau applicatif.

Cette disposition constitue une limitation temporaire
et ne doit pas être présentée comme une protection
cryptographique propre à Roman Studio.

Avant toute importation d'un manuscrit réel,
les conditions suivantes doivent être vérifiées :

- Protection effective du volume de stockage par BitLocker
  ou un mécanisme équivalent validé.
- Vérification de l'activation réelle du chiffrement.
- Permissions Windows adaptées.
- Protection des fichiers temporaires.
- Protection des ressources et documents importés.
- Protection des sauvegardes.
- Vérification de l'intégrité des données.
- Validation d'une restauration de sauvegarde.
- Validation de la récupération après fermeture brutale.
- Préservation du document original.
- Absence de transmission externe non autorisée.

Si ces conditions ne sont pas satisfaites,
seules des données fictives doivent être utilisées.

Le chiffrement du volume protège principalement
les données au repos lorsque le volume est verrouillé.

Il ne protège pas intégralement les données
contre un logiciel malveillant ou un accès non autorisé
lorsque la session et le volume sont accessibles.

### 12.2. Évolution du chiffrement applicatif

Les mécanismes envisagés comprennent :

- Le chiffrement des bases de données.
- Le chiffrement des ressources sensibles.
- Le chiffrement des sauvegardes.
- Le stockage sécurisé des secrets.
- La protection des projets confidentiels.
- La gestion sécurisée des clés.
- Les mécanismes de récupération.

Les technologies cryptographiques devront être validées
avant leur intégration définitive.

Aucun algorithme cryptographique propriétaire
ne doit être développé sans justification spécialisée.

Les clés de récupération doivent être conservées
indépendamment des données qu'elles permettent de déchiffrer.

La migration vers un stockage chiffré devra préserver
l'intégrité des données existantes.

## 13. Sauvegarde et restauration

Les sauvegardes constituent un mécanisme indépendant
de l'historique des modifications.

Les sauvegardes doivent permettre de protéger les données
contre notamment :

- Les erreurs humaines.
- Les corruptions de fichiers.
- Les défaillances matérielles.
- Les suppressions accidentelles.
- Les interruptions brutales.
- Les échecs de migration.
- Les incidents logiciels.

Les mécanismes de sauvegarde devront intégrer,
selon les versions :

- La création de sauvegardes manuelles.
- La création de sauvegardes automatiques.
- La vérification de leur intégrité.
- La gestion de leur rétention.
- La restauration contrôlée.
- Le chiffrement lorsque nécessaire.
- La conservation de plusieurs générations.
- La prise en charge de destinations externes.

Les destinations pourront comprendre :

- Un emplacement local dédié.
- Un support de stockage externe.
- Un NAS.
- Un service distant explicitement autorisé.

Les destinations réseau et distantes doivent rester
désactivées par défaut tant qu'elles ne sont pas configurées
et autorisées par l'utilisateur.

Une sauvegarde située sur un NAS ne doit pas être considérée
comme protégée uniquement parce qu'elle se trouve
sur un équipement distinct.

Les permissions, le chiffrement et les conditions d'accès
à cette sauvegarde doivent être vérifiés.

La stratégie de sauvegarde doit progressivement permettre
l'application du principe 3-2-1.

Une sauvegarde ne doit pas être considérée comme fiable
tant que son intégrité et sa restauration
n'ont pas été vérifiées.

Les opérations de restauration ne doivent pas entraîner
la destruction silencieuse des données existantes.

## 14. Sécurité de l'intelligence artificielle

L'intelligence artificielle doit rester un outil
d'assistance placé sous le contrôle de l'auteur.

Le fonctionnement local doit être privilégié
lorsqu'il répond aux besoins de la fonctionnalité.

Les services externes ne doivent recevoir aucune donnée
sans autorisation explicite et appropriée.

Avant une transmission externe, l'utilisateur doit pouvoir
identifier notamment :

- Le fournisseur utilisé.
- Le modèle sélectionné.
- La finalité du traitement.
- Les données concernées.
- La nature de la transmission.
- Les coûts éventuels lorsqu'ils sont disponibles.

Les autorisations doivent être limitées
au périmètre nécessaire au traitement.

Les assistants ne doivent jamais modifier automatiquement
un manuscrit sans validation de l'auteur.

Les suggestions produites doivent rester distinctes
des données officiellement validées.

Les contenus importés et les réponses des modèles
doivent être considérés comme des données non fiables.

Ils ne doivent pas permettre de contourner
les permissions ou les règles de sécurité.

Les assistants ne doivent pas disposer d'un accès libre
au système de fichiers.

Les clés API doivent être protégées
et ne jamais être exposées dans le Renderer,
les journaux ou le dépôt Git.

## 15. Confidentialité et communications externes

Roman Studio adopte une approche locale prioritaire.

L'utilisation des fonctionnalités locales essentielles
ne doit pas nécessiter de compte distant.

Les principes suivants doivent être respectés :

- Absence de publicité.
- Absence de télémétrie.
- Absence de transmission silencieuse des manuscrits.
- Absence de synchronisation distante non autorisée.
- Contrôle des communications réseau.
- Transparence concernant les services externes.
- Respect des préférences de confidentialité.
- Possibilité de privilégier un fonctionnement strictement local.

Les fonctionnalités nécessitant Internet doivent être
clairement identifiées.

Les communications externes contenant des données sensibles
doivent utiliser des protocoles sécurisés.

Les erreurs de connexion ne doivent jamais entraîner
un transfert vers un autre fournisseur sans autorisation.

Les mécanismes de mise à jour doivent être distingués
des fonctionnalités de transmission de données utilisateur.

## 16. Journalisation et diagnostics

La journalisation doit faciliter la maintenance
sans compromettre la confidentialité.

Les journaux ne doivent pas contenir :

- Les manuscrits.
- Les extraits littéraires confidentiels.
- Les mots de passe.
- Les clés API.
- Les jetons d'accès.
- Les clés cryptographiques.
- Les informations de récupération.
- Les contenus privés transmis aux assistants.
- Les données personnelles non nécessaires.

Les messages d'erreur doivent éviter d'exposer
des informations sensibles.

Les diagnostics doivent privilégier :

- Les identifiants techniques.
- Les codes d'erreur.
- Les catégories d'événements.
- Les versions des composants.
- Les durées de traitement.
- Les informations techniques strictement nécessaires.

Les rapports de diagnostic doivent être contrôlés
avant tout partage externe.

La durée de conservation des journaux doit être maîtrisée.

Les journaux contenant des informations sensibles
ne doivent jamais être intégrés au dépôt Git.

## 17. Signalement des vulnérabilités

Roman Studio étant actuellement un projet personnel privé,
les vulnérabilités doivent être signalées
directement au responsable du projet.

Un signalement doit comprendre, lorsque cela est possible :

- Une description du problème.
- Les composants concernés.
- La version concernée.
- Les conditions de reproduction.
- Les conséquences potentielles.
- Une estimation de la criticité.
- Les mesures correctives envisagées.

Les informations confidentielles ne doivent pas être
intégrées aux signalements.

Les vulnérabilités ne doivent pas être publiées
dans un espace accessible à des personnes non autorisées.

Les corrections doivent faire l'objet
de vérifications adaptées avant leur validation.

Une procédure de signalement adaptée à une éventuelle
distribution externe devra être définie ultérieurement.

## 18. Gestion des incidents de sécurité

Tout incident susceptible de compromettre
la confidentialité, l'intégrité ou la disponibilité
des données doit être traité de manière contrôlée.

La procédure générale comprend :

1. Identifier l'incident.
2. Évaluer sa criticité.
3. Limiter sa propagation.
4. Préserver les informations nécessaires au diagnostic.
5. Identifier les données potentiellement concernées.
6. Corriger la cause de l'incident.
7. Révoquer ou renouveler les secrets compromis.
8. Vérifier l'intégrité des données.
9. Restaurer les données si nécessaire.
10. Exécuter les tests de non-régression.
11. Documenter les actions réalisées.
12. Valider la reprise des opérations.

Les données originales doivent être préservées
lorsque cela est possible.

Une restauration ne doit pas être effectuée
sans vérifier préalablement la fiabilité de la sauvegarde.

Les incidents doivent alimenter l'amélioration
continue des mécanismes de sécurité.

## 19. Contrôles de sécurité

Les contrôles de sécurité doivent être intégrés
au processus de développement.

### 19.1. Contrôles de l'environnement initial

Les contrôles réalisés pendant l'initialisation comprennent :

- La vérification des exclusions Git.
- La vérification des versions des dépendances.
- La recherche de vulnérabilités connues.
- La vérification de la configuration du dépôt.
- La recherche initiale de secrets.
- La vérification de l'intégrité du dépôt Git.
- La validation des outils de qualité.
- La vérification des configurations techniques.

Les 275 cas de contrôle des exclusions Git
ont été validés pendant le lot L01.

La visibilité privée du dépôt GitHub a été confirmée
par le responsable du projet.

Cette confirmation ne constitue pas un audit indépendant
des paramètres de sécurité du compte GitHub.

Les résultats détaillés sont conservés
dans le document de suivi du projet.

### 19.2. Contrôles applicatifs futurs

Les contrôles devront progressivement couvrir :

- L'isolation des processus Electron.
- La sécurité du Preload.
- La validation des communications IPC.
- Les contrôles d'autorisation.
- Les accès aux fichiers.
- L'isolation des projets.
- La protection des données sensibles.
- Les transactions et migrations.
- Les importations de documents.
- Les sauvegardes et restaurations.
- Les communications externes.
- Les autorisations liées à l'intelligence artificielle.
- Les mécanismes de chiffrement.
- Les installations et mises à jour.
- Les mécanismes de récupération.

Les contrôles doivent utiliser des données fictives
ou spécialement préparées.

Les résultats obtenus sur l'environnement initial
ne constituent pas une validation de la sécurité
de l'application future.

## 20. Critères de validation avant publication

Chaque version doit satisfaire les critères de sécurité
applicables à son périmètre fonctionnel.

Les conditions minimales comprennent :

- Absence de vulnérabilité critique connue non corrigée.
- Absence d'anomalie de sécurité bloquante non résolue.
- Validation des contrôles de sécurité obligatoires.
- Validation des tests de non-régression applicables.
- Absence de secret dans les fichiers distribués.
- Absence de manuscrit réel dans les fichiers distribués.
- Protection appropriée des données utilisateur.
- Validation des mécanismes de récupération applicables.
- Validation des sauvegardes et restaurations applicables.
- Documentation des limitations connues.
- Documentation des risques résiduels.
- Validation des conditions d'installation.
- Validation des conditions de migration lorsqu'elles existent.

Les fonctionnalités non implémentées ne doivent jamais
être présentées comme opérationnelles.

Les fonctionnalités dont la sécurité n'est pas validée
ne doivent pas être utilisées avec des données réelles
lorsque cette utilisation présente un risque non maîtrisé.

Les critères de sécurité propres à chaque version
doivent être définis dans les documents de pilotage.

La validation finale doit reposer sur des résultats
de contrôles documentés et reproductibles.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
