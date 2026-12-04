# Conventions techniques — Roman Studio

## 1. Présentation

Ce document définit les conventions techniques applicables
au développement de Roman Studio.

Il complète le guide CONTRIBUTING.md,
la documentation d'architecture et les configurations
des outils de développement.

Les conventions doivent favoriser la lisibilité,
la cohérence, la maintenabilité, la sécurité
et la fiabilité du code source.

## 2. Statut des conventions

Les conventions sont réparties en trois catégories :

- Obligatoires : règles devant être respectées.
- Recommandées : pratiques à privilégier.
- Prévisionnelles : règles destinées aux futurs composants.

Les conventions prévisionnelles seront confirmées
lors de l'intégration des technologies concernées.

Une convention documentée n'est pas nécessairement
déjà contrôlée par un outil automatisé.

## 3. Principes généraux

Le développement doit respecter les principes suivants :

- Privilégier la simplicité.
- Éviter la duplication injustifiée.
- Séparer les responsabilités.
- Limiter les dépendances.
- Éviter les abstractions prématurées.
- Favoriser la composition.
- Préserver les invariants métier.
- Traiter explicitement les erreurs.
- Documenter les décisions importantes.
- Préserver la confidentialité des données.
- Accompagner les fonctionnalités de tests adaptés.

Une solution complexe doit être justifiée
par un besoin fonctionnel ou technique identifié.

## 4. Langues

Les identifiants techniques sont principalement
rédigés en anglais.

La documentation est principalement rédigée en français.

Les textes destinés à l'utilisateur sont rédigés en français
pour le périmètre initial.

Les messages de commit sont principalement rédigés
en anglais.

Les contenus littéraires de l'utilisateur ne sont soumis
à aucune convention linguistique du code source.

## 5. Encodage des fichiers

Les fichiers texte utilisent l'encodage UTF-8
sans marqueur BOM.

Les fichiers doivent se terminer
par une nouvelle ligne lorsque le format le permet.

Les fichiers binaires ne doivent pas être modifiés
par les mécanismes de normalisation du texte.

## 6. Fins de ligne

Les fins de ligne LF sont utilisées par défaut.

Les exceptions sont définies dans `.gitattributes`
et `.editorconfig`.

| Format     | Fin de ligne |
| ---------- | ------------ |
| TypeScript | LF           |
| JavaScript | LF           |
| JSON       | LF           |
| YAML       | LF           |
| Markdown   | LF           |
| CSS        | LF           |
| HTML       | LF           |
| SQL        | LF           |
| Shell      | LF           |
| PowerShell | LF           |
| Batch      | CRLF         |
| CMD        | CRLF         |

Les fichiers binaires sont exclus
de la conversion automatique des fins de ligne.

## 7. Indentation

L'indentation utilise deux espaces par défaut.

Les exceptions initiales comprennent :

- PowerShell : quatre espaces.
- Makefile : tabulations.

Les conventions spécifiques aux formats
sont définies dans `.editorconfig`.

Les tabulations ne doivent pas être utilisées
dans les fichiers TypeScript et JavaScript.

## 8. Formatage

Prettier constitue l'outil de formatage principal.

Les paramètres initiaux comprennent :

| Paramètre                          | Valeur                           |
| ---------------------------------- | -------------------------------- |
| Largeur cible                      | 100 caractères                   |
| Indentation                        | 2 espaces                        |
| Points-virgules                    | Activés                          |
| Guillemets JavaScript              | Simples                          |
| Guillemets JSX                     | Doubles                          |
| Virgules finales                   | Toutes les positions compatibles |
| Espaces dans les accolades         | Activés                          |
| Parenthèses des fonctions fléchées | Toujours                         |
| Fins de ligne                      | LF                               |

La largeur de ligne constitue une cible de formatage
et non une limite absolue.

Les fichiers exclus de Prettier ne doivent pas être
formatés automatiquement sans justification.

## 9. Conventions de nommage

| Élément                  | Convention                 |
| ------------------------ | -------------------------- |
| Variable                 | camelCase                  |
| Fonction                 | camelCase                  |
| Méthode                  | camelCase                  |
| Paramètre                | camelCase                  |
| Classe                   | PascalCase                 |
| Interface                | PascalCase                 |
| Type                     | PascalCase                 |
| Objet-valeur             | PascalCase                 |
| Composant React          | PascalCase                 |
| Hook React               | camelCase avec préfixe use |
| Constante globale        | UPPER_SNAKE_CASE           |
| Répertoire               | kebab-case                 |
| Package                  | kebab-case                 |
| Service                  | kebab-case                 |
| Fichier de test          | suffixe .test              |
| Fichier de spécification | suffixe .spec              |

Les conventions imposées par une bibliothèque
peuvent constituer des exceptions justifiées.

## 10. Nommage explicite

Les noms doivent exprimer clairement
la responsabilité de l'élément concerné.

Exemples recommandés :

```typescript
const manuscriptTitle = 'Example manuscript';
const chapterCount = 12;
const isProjectOpen = true;
const hasUnsavedChanges = false;
```

Exemples à éviter lorsque le contexte
ne permet pas de comprendre leur signification :

```typescript
const x = 'Example manuscript';
const n = 12;
const flag = true;
```

Les abréviations techniques courantes
peuvent être utilisées lorsqu'elles restent compréhensibles.

## 11. Nommage des fonctions

Les fonctions doivent généralement utiliser
un verbe exprimant leur action.

Exemples :

```text
createProject
updateManuscript
deleteChapter
findCharacter
validateDocument
restoreBackup
calculateWordCount
```

Les fonctions booléennes peuvent utiliser
les préfixes suivants :

```text
is
has
can
should
```

Le nom d'une fonction doit correspondre
à son comportement réel.

## 12. Organisation des fichiers

Un fichier doit disposer d'une responsabilité identifiable.

Les fichiers ne doivent pas regrouper
des fonctionnalités sans relation directe.

La séparation des fichiers doit tenir compte :

- De la responsabilité.
- De la complexité.
- De la réutilisation.
- De la testabilité.
- De la lisibilité.

Aucune limite arbitraire de lignes
n'est imposée à ce stade.

Un fichier volumineux doit néanmoins être examiné
afin d'identifier les possibilités de simplification.

## 13. TypeScript strict

TypeScript constitue le langage principal du projet.

Le mode strict est obligatoire.

Les configurations communes sont définies
dans `tsconfig.base.json`.

Les règles initiales comprennent notamment :

- Interdiction des types any explicites.
- Vérification stricte des valeurs nulles.
- Vérification des paramètres et retours.
- Vérification des propriétés facultatives.
- Vérification des accès indexés.
- Vérification des variables inutilisées.
- Vérification des paramètres inutilisés.
- Vérification des chemins de retour.
- Vérification des substitutions de méthodes.
- Vérification des erreurs interceptées.

Les configurations spécialisées doivent conserver
les garanties essentielles du projet.

## 14. Utilisation de any et unknown

Le type `any` explicite est interdit
par les règles ESLint initiales.

Le type `unknown` doit être privilégié
pour les données dont la structure n'est pas encore connue.

Exemple :

```typescript
function isValidTitle(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
```

Une donnée inconnue doit être validée
avant son utilisation.

Une assertion de type ne constitue pas
une validation à l'exécution.

## 15. Interfaces et types

Les interfaces et les alias de types
doivent être utilisés selon leur pertinence.

Exemple d'interface :

```typescript
interface ChapterInformation {
  readonly id: string;
  readonly title: string;
  readonly position: number;
}
```

Exemple d'union de types :

```typescript
type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';
```

Les structures représentant des états finis
doivent privilégier des types explicites.

Les types partagés doivent disposer
d'une responsabilité clairement identifiée.

## 16. Valeurs nulles et facultatives

Les valeurs `null` et `undefined`
doivent être utilisées de manière cohérente.

Une propriété facultative représente
une propriété pouvant être absente.

Une propriété nullable représente
une propriété pouvant explicitement contenir null.

Exemple :

```typescript
interface CharacterInformation {
  readonly name: string;
  readonly nickname?: string;
  readonly deathDate: string | null;
}
```

Les assertions de non-nullité doivent être évitées.

Les accès aux propriétés facultatives
doivent être sécurisés.

## 17. Immutabilité

Les structures immuables doivent être privilégiées
lorsque cela améliore la fiabilité du code.

Le mot-clé `readonly` peut être utilisé
pour protéger les propriétés contre certaines modifications.

Exemple :

```typescript
interface ManuscriptInformation {
  readonly id: string;
  readonly title: string;
}
```

Le mot-clé readonly ne garantit pas à lui seul
une immutabilité profonde à l'exécution.

Les révisions documentaires immuables
devront disposer de garanties supplémentaires
au niveau applicatif et de la persistance.

## 18. Constantes

Les déclarations `const` doivent être privilégiées.

Les déclarations `let` sont autorisées
lorsqu'une réaffectation est nécessaire.

Les déclarations `var` sont interdites.

Les valeurs métier importantes
ne doivent pas être dispersées dans le code.

Exemple :

```typescript
const APPLICATION_NAME = 'Roman Studio';
const DEFAULT_CHAPTER_TITLE = 'Untitled chapter';
```

Les paramètres configurables ne doivent pas être
transformés inutilement en constantes fixes.

## 19. Comparaisons et conditions

Les comparaisons strictes doivent être utilisées.

```typescript
if (status === 'completed') {
  return true;
}
```

Les opérateurs `==` et `!=` sont interdits
par les conventions initiales.

Les blocs conditionnels doivent utiliser des accolades.

Les conditions complexes doivent être simplifiées
ou décomposées lorsque cela améliore leur compréhension.

## 20. Fonctions

Une fonction doit disposer
d'une responsabilité principale identifiable.

Les fonctions doivent privilégier :

- Des paramètres explicites.
- Des résultats compréhensibles.
- Des effets secondaires maîtrisés.
- Des erreurs prévisibles.
- Une complexité proportionnée.

Les fonctions pures doivent être privilégiées
lorsque cela est adapté à la logique métier.

Les opérations d'entrée et de sortie
doivent être séparées autant que possible
des transformations de données.

## 21. Imports et exports

Les imports doivent respecter
les frontières architecturales.

Les imports de types doivent être distingués
des imports de valeurs.

Exemple :

```typescript
import type { ChapterInformation } from './chapter-information';
```

Les imports relatifs sont privilégiés
à l'intérieur d'un même composant.

Les échanges entre packages devront utiliser
leurs points d'entrée publics.

Les imports directs vers les éléments internes
d'un autre module doivent être évités.

Les dépendances circulaires sont à proscrire.

## 22. API publiques des modules

Chaque module doit exposer uniquement
les éléments nécessaires à ses consommateurs.

Les API publiques pourront être regroupées
dans un fichier `index.ts`.

Les éléments internes ne doivent pas être exposés
sans besoin identifié.

Les modifications incompatibles d'un contrat public
doivent être analysées et documentées.

Les fichiers d'exportation ne doivent pas devenir
des regroupements systématiques de tous les éléments internes.

## 23. Séparation des couches

Les conventions architecturales reposent
sur quatre couches principales :

- Domain.
- Application.
- Infrastructure.
- Presentation.

Le domaine ne doit pas dépendre directement
de React, Electron ou SQLite.

Les services applicatifs orchestrent les cas d'utilisation.

L'infrastructure fournit les implémentations techniques.

La présentation gère les interactions utilisateur.

Les dépendances doivent respecter
les frontières définies dans la documentation d'architecture.

## 24. Entités métier

Les entités métier représentent des concepts
possédant une identité stable.

Exemples :

- Project.
- Book.
- Manuscript.
- Chapter.
- Scene.
- Character.
- Revision.

Une entité doit préserver ses invariants métier.

Les modifications doivent passer
par des opérations contrôlées lorsque cela est nécessaire.

Les entités métier ne doivent pas dépendre
de la structure des composants graphiques.

## 25. Identifiants

Les entités persistantes doivent disposer
d'identifiants stables.

Un identifiant ne doit pas dépendre :

- Du titre d'un chapitre.
- Du nom d'un personnage.
- De la position d'une scène.
- Du chemin d'un fichier.
- Du contenu textuel d'un bloc.

La stratégie de génération des identifiants
sera confirmée pendant les prototypes de persistance.

Les identifiants documentaires doivent être distincts
des empreintes de contenu.

## 26. Objets-valeurs

Les objets-valeurs représentent des concepts
définis principalement par leurs valeurs.

Exemples possibles :

- Dimensions d'une page.
- Marges d'impression.
- Couleur.
- Intervalle chronologique.
- Position documentaire.

Ils doivent préserver leurs règles de validité.

Les objets-valeurs complexes doivent être immuables
lorsque cela est nécessaire à leur cohérence.

Leur utilisation doit rester proportionnée
à la complexité métier.

## 27. Commandes applicatives

Les commandes représentent des demandes
de modification de l'état applicatif.

Leur nom doit exprimer une intention.

Exemples :

```text
CreateProject
CreateManuscript
UpdateChapter
SaveScene
CreateRevision
RestoreBackup
```

Les commandes doivent être validées
avant leur exécution.

Les opérations critiques doivent respecter
les contraintes transactionnelles applicables.

## 28. Requêtes applicatives

Les requêtes représentent des opérations
de consultation des données.

Exemples :

```text
GetProject
ListManuscripts
GetChapter
FindCharacters
GetManuscriptStatistics
```

Une requête ne doit pas modifier
l'état métier du projet.

Les effets techniques éventuels,
comme la gestion d'un cache,
doivent rester maîtrisés.

## 29. Événements applicatifs

Les événements décrivent des faits survenus.

Leur nom doit être explicite et cohérent.

Exemples :

```text
project.created
chapter.updated
scene.saved
revision.created
backup.completed
```

Un événement de réussite associé à une transaction
ne doit être publié qu'après validation de celle-ci.

Les événements doivent transporter uniquement
les informations nécessaires à leurs consommateurs.

## 30. Gestion des erreurs

Les erreurs doivent être traitées explicitement.

Les catégories envisagées comprennent :

- Erreur métier.
- Erreur de validation.
- Erreur d'autorisation.
- Erreur de persistance.
- Erreur d'infrastructure.
- Erreur de communication.
- Erreur d'un fournisseur externe.

Les erreurs doivent être identifiables
et compréhensibles.

Les détails techniques sensibles
ne doivent pas être transmis à l'utilisateur.

La stratégie définitive de représentation des erreurs
sera formalisée lors du développement du noyau.

## 31. Gestion des exceptions

Les exceptions ne doivent pas être ignorées silencieusement.

Les blocs catch doivent traiter
ou transmettre correctement les erreurs.

Exemple :

```typescript
try {
  performOperation();
} catch (error: unknown) {
  if (error instanceof Error) {
    throw new Error('Operation failed', { cause: error });
  }

  throw new Error('Unknown operation failure');
}
```

Cet exemple illustre la gestion d'une erreur inconnue.

Les informations associées à une erreur
doivent être filtrées avant leur journalisation
ou leur transmission à une autre couche.

## 32. Programmation asynchrone

Les opérations asynchrones doivent privilégier
une gestion explicite des promesses.

Les conventions comprennent :

- Utiliser async et await lorsque cela améliore la lisibilité.
- Traiter les rejets de promesses.
- Éviter les opérations asynchrones non surveillées.
- Prévoir les délais d'attente lorsque cela est pertinent.
- Préserver la cohérence des opérations concurrentes.
- Ne pas bloquer inutilement l'interface utilisateur.

Les opérations longues devront disposer
d'une stratégie de suivi adaptée.

## 33. Concurrence

Les modifications concurrentes
doivent être maîtrisées.

Une opération ancienne ne doit pas écraser
silencieusement un état plus récent.

Les mécanismes envisagés comprennent :

- Les transactions.
- Les files d'attente.
- Les verrous applicatifs ciblés.
- Les numéros de révision.
- Les contrôles de concurrence optimiste.

Les mécanismes définitifs seront sélectionnés
selon les résultats des prototypes.

## 34. Dates et chronologies

Les dates techniques doivent être distinguées
des dates narratives.

Les dates techniques concernent notamment :

- La création d'une entité.
- Sa dernière modification.
- La création d'une révision.
- L'exécution d'une sauvegarde.

Le stockage des instants techniques
doit utiliser une représentation non ambiguë,
indépendante du fuseau horaire d'affichage.

Les dates narratives peuvent utiliser
des calendriers fictifs ou des informations incomplètes.

Elles ne doivent pas être systématiquement représentées
par des objets Date JavaScript.

## 35. Validation des données

Toutes les données provenant d'une frontière externe
doivent être considérées comme non fiables.

Cela concerne notamment :

- Les communications IPC.
- Les fichiers importés.
- Les configurations utilisateur.
- Les données restaurées.
- Les réponses des fournisseurs externes.
- Les résultats générés par intelligence artificielle.

La validation statique TypeScript
ne remplace pas la validation à l'exécution.

Zod constitue une technologie prévue
pour la validation des contrats.

Son intégration sera réalisée lors du développement
des composants concernés.

## 36. Conventions Electron

Les conventions suivantes sont prévisionnelles
jusqu'à l'intégration du socle Electron.

Le processus Main doit contrôler
les opérations privilégiées.

Le processus Renderer doit être isolé.

Le preload doit exposer
une API limitée et explicitement autorisée.

Les paramètres de sécurité devront notamment prévoir :

- contextIsolation activé.
- nodeIntegration désactivé.
- sandbox activé.
- Une politique CSP adaptée.
- La validation des communications IPC.
- Le contrôle des navigations et ouvertures de fenêtres.

Les exceptions devront faire l'objet
d'une analyse de sécurité documentée.

## 37. Conventions IPC

Les canaux IPC doivent disposer
d'identifiants explicites.

Une convention candidate est :

```text
project:create
project:list
manuscript:save
chapter:get
backup:create
```

Chaque canal doit disposer :

- D'un contrat de requête.
- D'un contrat de réponse.
- De règles de validation.
- De règles d'autorisation.
- D'une stratégie de gestion des erreurs.

Le Renderer ne doit pas disposer
d'un accès générique aux mécanismes IPC.

Le processus Main doit vérifier les émetteurs
et les données des requêtes sensibles.

La convention définitive sera validée
lors de la création du socle IPC.

## 38. Conventions React

Les conventions React seront appliquées
lors de l'intégration de l'interface utilisateur.

Les composants devront privilégier :

- Des responsabilités identifiables.
- Des propriétés explicitement typées.
- La composition.
- La réutilisation pertinente.
- La séparation entre logique métier et présentation.
- L'accessibilité.
- La limitation des effets secondaires.

Les composants ne doivent pas accéder directement
aux services privilégiés du système.

Les règles ESLint spécifiques à React
seront ajoutées au moment approprié.

## 39. Composants React

Les composants utilisent des noms PascalCase.

Exemples :

```text
ProjectCard.tsx
ManuscriptEditor.tsx
ChapterTree.tsx
WorkspaceHeader.tsx
BackupDialog.tsx
```

Les propriétés doivent disposer
de types explicites.

Les composants complexes peuvent être décomposés
en composants spécialisés.

Une décomposition excessive doit être évitée
lorsqu'elle réduit la lisibilité.

## 40. Hooks React

Les hooks utilisent le préfixe `use`.

Exemples :

```text
useProject
useManuscript
useAutosave
useWorkspace
useTheme
```

Les hooks doivent respecter les règles de React.

Ils ne doivent pas devenir des regroupements
de responsabilités métier sans cohérence.

Les opérations privilégiées doivent passer
par les interfaces applicatives autorisées.

## 41. Gestion de l'état

La gestion de l'état devra distinguer :

- L'état local d'un composant.
- L'état de navigation.
- L'état de l'espace de travail.
- L'état temporaire de l'éditeur.
- Les données métier persistantes.
- Les préférences utilisateur.

Zustand constitue une technologie prévue
pour certains états partagés.

L'état graphique ne doit pas devenir
la source de vérité unique des données persistantes.

Les données dérivées doivent être calculées
plutôt que dupliquées inutilement.

## 42. Conventions HTML

Les éléments HTML doivent être choisis
selon leur signification sémantique.

Les interfaces doivent notamment privilégier :

- Les boutons pour les actions.
- Les liens pour les navigations.
- Les labels associés aux champs.
- Les titres hiérarchisés.
- Les formulaires structurés.
- Les tableaux pour les données tabulaires.

Les éléments génériques ne doivent pas remplacer
inutilement les éléments HTML sémantiques.

## 43. Conventions CSS

Les styles doivent favoriser
la cohérence graphique et la maintenabilité.

Les conventions envisagées comprennent :

- Des noms explicites.
- Des responsabilités clairement identifiées.
- Une limitation des styles globaux.
- L'utilisation de variables CSS.
- La centralisation des design tokens.
- La limitation des valeurs arbitraires.
- Une gestion cohérente des états interactifs.
- La prise en compte de l'accessibilité.

La stratégie définitive d'organisation des styles
sera confirmée pendant le développement du design system.

## 44. Design tokens

Les design tokens devront centraliser
les valeurs graphiques réutilisables.

Exemples de catégories :

- Couleurs.
- Typographies.
- Espacements.
- Rayons de bordure.
- Ombres.
- Durées d'animation.
- Dimensions.
- Niveaux de superposition.

Exemples de noms candidats :

```css
:root {
  --color-background-primary: #101622;
  --color-background-secondary: #080b10;
  --color-accent-primary: #c9a66b;
  --color-text-primary: #f4efe5;
}
```

Ces exemples reprennent l'identité Royal Midnight.

Ils ne constituent pas encore
le catalogue définitif des design tokens.

## 45. Accessibilité

Les interfaces devront prendre en compte :

- La navigation au clavier.
- La visibilité du focus.
- Les contrastes.
- Les libellés accessibles.
- La lisibilité des textes.
- La taille des zones interactives.
- La réduction des animations.
- La compréhension des messages d'erreur.

Une information importante ne doit pas être
communiquée uniquement par une couleur.

Les contrôles d'accessibilité seront intégrés
progressivement aux tests applicatifs.

## 46. Conventions SQL

Les conventions SQL sont prévisionnelles
jusqu'à la validation du pilote SQLite.

Les noms de tables et colonnes
devront utiliser une convention cohérente.

La convention candidate est snake_case.

Exemples :

```text
projects
manuscripts
chapters
chapter_id
created_at
updated_at
```

Les requêtes doivent utiliser
des paramètres correctement liés.

La concaténation de données utilisateur
dans des instructions SQL est interdite.

Les contraintes de base de données doivent compléter
les validations applicatives.

## 47. Transactions

Les opérations impliquant plusieurs modifications liées
doivent utiliser des transactions lorsque cela est nécessaire.

Une transaction doit préserver
les invariants métier concernés.

En cas d'échec, les modifications partielles
ne doivent pas laisser les données dans un état incohérent.

Les opérations combinant SQLite et le système de fichiers
doivent prévoir des mécanismes de récupération spécifiques.

Une transaction SQLite ne rend pas automatiquement
transactionnelles les opérations sur les fichiers.

## 48. Migrations

Les migrations doivent être versionnées.

Chaque migration doit disposer :

- D'un identifiant.
- D'un ordre d'exécution.
- D'un objectif documenté.
- De vérifications adaptées.
- D'une stratégie de récupération en cas d'échec.

Une migration déjà distribuée
ne doit pas être modifiée silencieusement.

Les corrections doivent être introduites
par des migrations supplémentaires lorsque cela est nécessaire.

## 49. Gestion des fichiers

Les chemins de fichiers doivent être validés
avant les opérations sensibles.

Les conventions comprennent :

- Éviter les chemins absolus propres au développeur.
- Utiliser les API de manipulation des chemins.
- Contrôler les destinations autorisées.
- Prévenir les traversées de répertoires.
- Prévenir les écrasements non autorisés.
- Préserver les fichiers originaux importés.
- Nettoyer les fichiers temporaires selon leur cycle de vie.

Les liens symboliques et autres mécanismes de redirection
devront être pris en compte dans les contrôles de sécurité.

Les données utilisateur doivent rester
distinctes du code source.

## 50. Modèle documentaire

Le modèle documentaire RS-DOC1
devra respecter les principes suivants :

- Identifiants stables.
- Structure explicite.
- Version de format identifiable.
- Validation des contenus.
- Séparation entre identité et contenu.
- Conservation de l'intégrité documentaire.
- Compatibilité avec les mécanismes de révision.

Les structures définitives seront formalisées
dans les contrats documentaires spécialisés.

## 51. Révisions documentaires

Les révisions doivent préserver
les états historiques des manuscrits.

Les conventions comprennent :

- Des identifiants de révision uniques.
- Des manifestes de révision.
- Des références vers les versions de blocs.
- Des contenus historiques immuables.
- Des restaurations contrôlées.
- Des vérifications d'intégrité.

Une restauration doit préserver
les états historiques selon les règles métier applicables.

## 52. Journalisation

Les journaux techniques doivent être utiles
au diagnostic sans compromettre la confidentialité.

Les niveaux envisagés comprennent :

```text
debug
info
warn
error
```

Les journaux ne doivent pas contenir :

- Des mots de passe.
- Des clés API.
- Des jetons d'accès.
- Des clés privées.
- Des contenus de manuscrits.
- Des informations confidentielles inutiles.

Les chemins et métadonnées sensibles
doivent également être filtrés lorsque nécessaire.

La stratégie de journalisation sera définie
lors du développement des services transversaux.

## 53. Utilisation de console

L'utilisation de console est déconseillée
dans le code applicatif.

La configuration ESLint initiale
signale son utilisation par un avertissement.

Les scripts techniques et fichiers de configuration
disposent d'exceptions adaptées.

Un service de journalisation dédié
sera introduit lorsque cela sera nécessaire.

Les messages de diagnostic temporaires
doivent être supprimés avant validation.

## 54. Commentaires

Les commentaires doivent expliquer
les éléments qui ne sont pas suffisamment évidents
à la lecture du code.

Ils doivent notamment documenter :

- Les décisions non triviales.
- Les contraintes métier.
- Les comportements particuliers.
- Les limitations techniques.
- Les raisons d'une exception.
- Les risques de sécurité.

Les commentaires ne doivent pas simplement
répéter les instructions du code.

Un commentaire obsolète doit être corrigé
ou supprimé.

## 55. Documentation des API

Les API publiques importantes
doivent être documentées.

La documentation peut préciser :

- La responsabilité.
- Les paramètres.
- Le résultat.
- Les erreurs possibles.
- Les préconditions.
- Les effets secondaires.
- Les restrictions.
- Les exemples d'utilisation.

Les conventions TSDoc seront privilégiées
lorsque cela apporte une valeur réelle.

## 56. Annotations techniques

Les annotations suivantes peuvent être utilisées :

| Annotation | Signification                               |
| ---------- | ------------------------------------------- |
| TODO       | Travail restant identifié                   |
| FIXME      | Correction nécessaire                       |
| NOTE       | Information importante                      |
| SECURITY   | Point nécessitant une attention de sécurité |
| PERF       | Point relatif aux performances              |
| HACK       | Contournement temporaire documenté          |

Une annotation importante doit être rattachée
à une tâche ou une anomalie lorsque cela est pertinent.

Les annotations ne doivent pas remplacer
le suivi officiel du projet.

## 57. Organisation des tests

Les tests doivent être organisés
selon leur responsabilité.

Les catégories prévues comprennent :

- Tests unitaires.
- Tests d'intégration.
- Tests de contrats.
- Tests de sécurité.
- Tests de persistance.
- Tests de migration.
- Tests de performance.
- Tests de bout en bout.

Les tests transversaux peuvent être conservés
dans le répertoire racine `tests/`.

Les tests propres à un module peuvent être placés
dans le module concerné.

## 58. Nommage des tests

Les noms de tests doivent décrire
le comportement attendu.

Exemples :

```text
should create a valid project
should reject an empty manuscript title
should preserve previous revisions
should prevent unauthorized file access
should restore a valid backup
```

Les descriptions doivent être suffisamment précises
pour comprendre la cause d'un échec.

Les tests doivent vérifier un comportement
et non simplement reproduire l'implémentation.

## 59. Structure des tests

Les tests peuvent utiliser la structure
Arrange, Act, Assert.

- Arrange : préparer les données et dépendances.
- Act : exécuter l'opération.
- Assert : vérifier le résultat.

Exemple illustratif :

```typescript
import { describe, expect, it } from 'vitest';

describe('Word count', () => {
  it('should count three words', () => {
    const words = ['Roman', 'Studio', 'Example'];

    const result = words.length;

    expect(result).toBe(3);
  });
});
```

Cette structure doit rester adaptée
à la nature du test.

## 60. Données de test

Les tests doivent utiliser des données fictives.

Les données de test doivent être :

- Reproductibles.
- Compréhensibles.
- Indépendantes des données personnelles.
- Adaptées aux scénarios vérifiés.
- Suffisamment représentatives.

Les documents binaires fictifs nécessaires aux tests
pourront faire l'objet d'exceptions Git ciblées.

Aucune exception générale aux exclusions
des documents personnels ne doit être introduite.

## 61. Couverture de code

La couverture constitue un indicateur
de la quantité de code exécutée par les tests.

Elle ne garantit pas à elle seule
la qualité des vérifications.

Les objectifs applicatifs seront définis
selon les exigences de criticité du projet.

Les objectifs prévisionnels comprennent :

- Une couverture globale cible de 85 %.
- Une couverture cible de 95 % pour les composants critiques.
- La réussite de tous les tests obligatoires.

Ces seuils ne sont pas encore activés
dans la configuration Vitest.

Le fichier technique initial ne doit pas être utilisé
pour représenter la couverture future de l'application.

## 62. Gestion des dépendances

Les dépendances directes doivent utiliser
des versions fixes sauf exception documentée.

Les nouvelles dépendances doivent être évaluées
avant leur intégration.

Les critères comprennent :

- Compatibilité.
- Sécurité.
- Licence.
- Maintenance.
- Performance.
- Taille.
- Utilité.
- Dépendances transitives.

Le fichier pnpm-lock.yaml doit être conservé.

Les mises à jour majeures doivent être contrôlées.

## 63. Sécurité du code

Le code doit respecter
les principes de sécurité dès la conception.

Les règles comprennent :

- Ne pas faire confiance aux données externes.
- Appliquer le principe du moindre privilège.
- Valider les opérations sensibles.
- Protéger les secrets.
- Limiter les informations exposées.
- Contrôler les accès aux fichiers.
- Contrôler les communications externes.
- Éviter les exécutions dynamiques non maîtrisées.

Les mécanismes eval et les constructions équivalentes
interdites par ESLint ne doivent pas être utilisés.

## 64. Intelligence artificielle

Les services d'intelligence artificielle
doivent être considérés comme des fournisseurs
de résultats potentiellement incorrects.

Les conventions comprennent :

- Valider les réponses.
- Identifier leur provenance.
- Distinguer faits et hypothèses.
- Respecter les autorisations utilisateur.
- Limiter les données transmises.
- Préserver les contenus originaux.
- Ne pas appliquer automatiquement
  de modifications non autorisées.

Les instructions contenues dans les documents importés
doivent être traitées comme des données non fiables.

Les clés des fournisseurs ne doivent jamais
être inscrites dans le code source.

## 65. Performance

Les optimisations doivent être fondées
sur des mesures reproductibles.

Les conventions comprennent :

- Éviter les traitements redondants.
- Limiter les chargements inutiles.
- Utiliser les caches avec discernement.
- Éviter les blocages de l'interface.
- Limiter les opérations synchrones coûteuses.
- Mesurer les performances des opérations critiques.
- Préserver la cohérence des données mises en cache.

Une optimisation ne doit pas compromettre
la sécurité ou l'intégrité des manuscrits.

## 66. Conventions Git

La branche principale est `main`.

Les commits suivent les principes
de Conventional Commits.

Exemples :

```text
chore(workspace): initialize development environment
feat(editor): add chapter editing
fix(storage): preserve manuscript integrity
test(backup): validate restoration
docs(architecture): document module boundaries
```

Les commits doivent rester cohérents
et suffisamment explicites.

Les règles de contribution détaillées
sont définies dans CONTRIBUTING.md.

## 67. Exclusions Git

Les fichiers générés et sensibles
ne doivent pas être intégrés au dépôt.

Les exclusions doivent être maintenues
dans `.gitignore`.

Avant une publication,
les fichiers candidats doivent être examinés.

Une règle d'exclusion ne garantit pas
qu'un fichier déjà suivi par Git sera retiré.

Les fichiers confidentiels doivent rester
en dehors du répertoire de développement.

## 68. Contrôles automatisés actuels

Les contrôles actuellement disponibles sont :

| Contrôle                | Commande                     |
| ----------------------- | ---------------------------- |
| Formatage               | pnpm format:check            |
| Analyse statique        | pnpm lint                    |
| Typage                  | pnpm typecheck               |
| Tests                   | pnpm test                    |
| Couverture technique    | pnpm test:coverage:technical |
| Validation générale     | pnpm check                   |
| Audit des dépendances   | pnpm audit                   |
| Compatibilité des peers | pnpm peers check             |

Les contrôles spécifiques à Electron,
React, SQLite et aux autres composants
seront ajoutés progressivement.

## 69. Gestion des exceptions aux conventions

Une exception doit être justifiée
par un besoin technique identifiable.

Elle doit préciser lorsque cela est pertinent :

- La convention concernée.
- La raison de l'exception.
- Son périmètre.
- Les risques associés.
- Les mesures compensatoires.
- Sa durée éventuelle.
- Les conditions de suppression.

Une exception locale ne doit pas entraîner
un affaiblissement global des règles du projet.

## 70. Maintenance du document

Ce document doit évoluer avec Roman Studio.

Les conventions doivent être révisées lors :

- De l'intégration d'une nouvelle technologie.
- D'une évolution architecturale.
- D'une modification des outils de qualité.
- De l'identification d'une mauvaise pratique.
- De la découverte d'un risque de sécurité.
- De l'évolution des exigences de qualité.

Les conventions devenues obsolètes
doivent être remplacées ou supprimées.

Les règles documentées doivent rester cohérentes
avec les configurations réellement utilisées.

---

Roman Studio — ÉCRIRE · CRÉER · SUBLIMER
