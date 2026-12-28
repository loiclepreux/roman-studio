# Lot L12 — Notes privées et commentaires ancrés : description

## 1. Identification

| Propriété  | Valeur                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------- |
| Lot        | L12 — Annotations (version cible V0.2)                                                          |
| Étape      | L12.01 — Description validée par l'auteur le 2026-12-27                                         |
| Version    | 1.0                                                                                             |
| Date       | 2026-12-27                                                                                      |
| Références | Cahier des charges V5.0 (chap. 28 et 32), plan de pilotage V0.3, matrice V0.3 (2026-12-26, L11) |
| Prérequis  | POC-07 accepté (D59), `prototypes/poc-07-anchors/docs/results.md`                               |
| Données    | Fictives uniquement dans les essais et les livraisons                                           |

## 2. Objet

Permettre à l'auteur d'annoter son roman dans l'application :

- des **notes privées**, attachées à une scène ;
- des **commentaires** accrochés à un passage précis, qui suivent le
  texte quand il change, ou signalent qu'ils ne le peuvent plus.

Rien n'est jamais déplacé ni perdu sans que l'auteur le décide.

## 3. Exigences couvertes

| Exigence       | Intitulé             | Critère d'acceptation (cahier)                                             |
| -------------- | -------------------- | -------------------------------------------------------------------------- |
| REQ-FUN-032.01 | Notes privées        | Créer une note privée ; l'export standard ne la contient pas               |
| REQ-FUN-032.02 | Commentaires ancrés  | Ancrer un commentaire à une phrase ; la navigation sélectionne le passage  |
| REQ-FUN-032.03 | Statuts              | Résoudre puis rouvrir un commentaire ; état et historique corrects         |
| REQ-FUN-032.04 | Réattachement manuel | Supprimer le passage ; commentaire orphelin, puis rattachement manuel      |
| REQ-FUN-028.04 | Ancres persistantes  | Insérer du texte avant un commentaire ; l'ancre suit ou devient à résoudre |

Règle métier RM-032 : conserver auteur, date, révision, plage et
contexte ; signaler les ancres ambiguës après édition. Scénario de
réception du chapitre 32 : supprimer le texte annoté, conserver la note
et marquer l'ancre orpheline.

## 4. Choix validés par l'auteur (27/12/2026)

| Id  | Choix                                                                                         |
| --- | --------------------------------------------------------------------------------------------- |
| A   | La note privée est attachée à une **scène**, pas à un passage                                 |
| B   | Deux statuts de commentaire : **Ouvert** et **Résolu** (on peut rouvrir)                      |
| C   | Les annotations ne sont **jamais exportées** (Word, PDF) ; pas d'export des commentaires Word |

## 5. Vocabulaire à l'écran

| Terme           | Sens                                                                     |
| --------------- | ------------------------------------------------------------------------ |
| Annotation      | Note privée ou commentaire                                               |
| Note privée     | Texte libre attaché à une scène                                          |
| Commentaire     | Texte libre accroché à un passage d'un paragraphe                        |
| Passage         | Le texte sélectionné au moment de créer le commentaire (la « citation ») |
| Ouvert / Résolu | Statut du commentaire, choisi par l'auteur                               |
| Attaché         | Le passage est retrouvé à l'identique                                    |
| Texte modifié   | Le passage est toujours là mais a changé (état « Obsolète » de POC-07)   |
| À résoudre      | Plusieurs passages identiques possibles ; le commentaire ne choisit pas  |
| Orphelin        | Le passage a disparu ; le commentaire et son historique sont gardés      |

## 6. Écran

### 6.1. Croquis

```text
┌ Barre d'outils ─────────────────────────────────────────────────────────┐
│ [Rechercher dans le roman] [Historique] [Annotations (3)] [Exporter…]   │
└─────────────────────────────────────────────────────────────────────────┘
┌ Plan ──────┐ ┌ Scène ouverte ───────────────────┐ ┌ Annotations ────────┐
│ Chapitre 1 │ │ Le matin, Élodie ▒ouvrit la      │ │ Scène : « L'aube »  │
│  · L'aube  │ │ porte▒. Le ciel était bleu.      │ │ [+ Note privée]     │
│  · Le puits│ │                                  │ │ [+ Commenter la     │
│ Chapitre 2 │ │ Marc attendait près du puits.    │ │    sélection]       │
│  · …       │ │                                  │ │                     │
│            │ │                                  │ │ Notes privées (1)   │
│            │ │                                  │ │  Revoir la météo.   │
│            │ │                                  │ │  [Modifier][Suppr.] │
│            │ │                                  │ │                     │
│            │ │                                  │ │ Commentaires (2)    │
│            │ │                                  │ │ ● Ouvert · Attaché  │
│            │ │                                  │ │  « ouvrit la porte »│
│            │ │                                  │ │  Trop rapide ?      │
│            │ │                                  │ │  [Aller au passage] │
│            │ │                                  │ │  [Résoudre] […]     │
│            │ │                                  │ │ ● Ouvert · Orphelin │
│            │ │                                  │ │  « le vieux puits » │
│            │ │                                  │ │  [Rattacher à la    │
│            │ │                                  │ │   sélection][Suppr.]│
│            │ │                                  │ │                     │
│            │ │                                  │ │ À traiter dans le   │
│            │ │                                  │ │ roman (1) ▸         │
└────────────┘ └──────────────────────────────────┘ └─────────────────────┘
  ▒…▒ : passage commenté, surligné dans le texte
```

### 6.2. Panneau « Annotations »

- S'ouvre et se ferme par un bouton de la barre d'outils, comme
  « Historique ». Le nombre entre parenthèses compte les commentaires
  ouverts de la scène.
- Trois parties : les notes privées de la scène ; les commentaires de la
  scène (ouverts d'abord, puis résolus, repliés) ; « À traiter dans le
  roman » : tous les commentaires qui ne sont pas « Attaché », toutes
  scènes confondues, et les notes dont la scène n'existe plus.
- Chaque commentaire affiche : statut, état du passage, la citation
  (début), son texte, la date de création, et un lien « Historique » qui
  déplie les actions datées.

### 6.3. Actions

| Action                   | Disponible quand                                 | Effet                                                               |
| ------------------------ | ------------------------------------------------ | ------------------------------------------------------------------- |
| + Note privée            | Une scène est ouverte                            | Note vide, curseur dedans                                           |
| + Commenter la sélection | Du texte est sélectionné dans un seul paragraphe | Commentaire créé sur ce passage, curseur dans son texte             |
| Modifier / Supprimer     | Toujours (suppression confirmée)                 | Texte modifié, ou annotation supprimée définitivement               |
| Aller au passage         | Commentaire « Attaché »                          | Ouvre la scène, sélectionne et montre le passage                    |
| Résoudre / Rouvrir       | Toujours                                         | Change le statut ; inscrit dans l'historique                        |
| Rattacher à la sélection | Commentaire non « Attaché » et texte sélectionné | Le commentaire prend le passage sélectionné comme nouvelle citation |
| Garder le nouveau texte  | Commentaire « Texte modifié »                    | Le texte actuel du passage devient la citation                      |

Le surlignage du passage ne fait pas partie du texte : il n'est ni
enregistré dans le roman, ni exporté, ni vu par la recherche.

### 6.4. Accessibilité et clavier

Comme le reste de l'application : tout est faisable au clavier, chaque
bouton a un nom lisible, contrôle axe-core et affichage à 200 % dans les
essais de bout en bout. Raccourci proposé : `Ctrl + Maj + M` pour
« Commenter la sélection ».

## 7. Règles

### 7.1. Création et contenu

- Une note privée ou un commentaire contient du texte simple, jusqu'à
  10 000 caractères ; il peut y en avoir autant que voulu par scène.
- Un commentaire porte sur un passage d'**un seul paragraphe** (modèle
  du cahier : une ancre par bloc). Une sélection sur plusieurs
  paragraphes est refusée avec le message « Un commentaire porte sur un
  seul paragraphe : sélectionnez un passage plus court. » (point D).
- Auteur : l'auteur du poste (application mono-utilisateur, sans
  compte) ; date et révision du texte sont enregistrées (RM-032).
- Chapitre verrouillé : le texte reste protégé, mais les annotations
  restent possibles, car elles ne modifient pas le texte (point E).

### 7.2. Suivi du passage pendant l'écriture

Règle de POC-07 (D59), appliquée dans l'éditeur à chaque modification :

- le passage retrouvé à l'identique, même décalé ou déplacé par
  glisser-déposer, reste « Attaché » ;
- modifié : « Texte modifié » ; plusieurs copies possibles : « À
  résoudre » ; disparu : « Orphelin » ;
- « Annuler » (`Ctrl + Z`) qui défait exactement la disparition rend le
  passage ;
- jamais de rattachement automatique à un autre passage.

Les positions des commentaires sont enregistrées **dans le même
enregistrement que le texte** (même révision) : après une coupure de
courant, texte et commentaires restent cohérents.

### 7.3. Modifications faites hors de l'éditeur

« Remplacer » dans tout le roman, restauration d'une version de
l'historique, scinder, fusionner ou déplacer des scènes : ces opérations
ne passent pas par l'éditeur. Après chacune, chaque commentaire est
vérifié à sa place :

- même paragraphe (par son identifiant), même position, même texte :
  « Attaché » ;
- paragraphe présent, texte différent : « Texte modifié » ;
- paragraphe absent : « Orphelin ».

Aucune recherche ailleurs. Un commentaire suit son paragraphe quand la
scène est scindée, fusionnée ou déplacée (l'identifiant du paragraphe ne
change pas) et apparaît alors dans le panneau de sa nouvelle scène.

### 7.4. Scènes et romans

- Scène supprimée : ses commentaires deviennent « Orphelin » ; ses
  notes privées sont gardées dans « À traiter dans le roman », où l'on
  peut les rattacher à une autre scène ou les supprimer (point F).
- Roman dupliqué : ses annotations sont copiées avec lui.
- Roman mis à la corbeille : annotations gardées ; roman purgé :
  annotations effacées avec lui.

### 7.5. Ce qui ne change pas

- Le format du texte (RS-DOC) n'est pas modifié : les annotations sont
  rangées à part, dans la base du roman.
- Exports Word et PDF : aucune annotation, jamais (choix C) ; vérifié
  par les essais.
- Sauvegarde et restauration : les annotations sont comprises (la
  sauvegarde copie toute la base) ; vérifié par les essais.

## 8. Stockage (pour information)

Une nouvelle migration de la base (version 15) ajoute deux tables :
les annotations (type, scène ou ancre, statut, texte, auteur, dates,
révision) et leur historique d'actions. Les migrations existantes ne
sont pas modifiées. Aucune nouvelle dépendance.

## 9. Hors périmètre

- Marqueurs et liens vers les faits de l'univers (versions suivantes).
- Export des commentaires dans Word ; import des commentaires d'un
  fichier Word.
- Recherche dans le texte des annotations.
- Commentaire sur plusieurs paragraphes (point D).

## 10. Découpage

| Étape  | Contenu                                                                                       | Essais                                           |
| ------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| L12.02 | Stockage : migration 15, lecture et écriture, sauvegarde et restauration                      | Base, migration, sauvegarde                      |
| L12.03 | Suivi des ancres dans l'éditeur (repris de POC-07) et vérification hors éditeur               | M01–M30, propriété, cas du § 7.3                 |
| L12.04 | Commandes : créer, modifier, résoudre, rouvrir, rattacher, garder le nouveau texte, supprimer | Commandes, historique, coupures                  |
| L12.05 | Panneau, surlignage, navigation, raccourci                                                    | Bout en bout, axe-core, 200 %                    |
| L12.06 | Réception du lot                                                                              | Campagne complète Windows, vérification manuelle |

Chaque étape : livraison testée chez moi, `pnpm run check` chez
l'auteur, intégration continue verte sous Linux et Windows avant fusion.

## 11. Essais de réception prévus

| Essai       | Scénario                                                         | Attendu                                            |
| ----------- | ---------------------------------------------------------------- | -------------------------------------------------- |
| TEST-032.01 | Créer une note privée, exporter en Word et en PDF                | Aucune trace de la note dans les fichiers          |
| TEST-032.02 | Commenter une phrase, fermer, rouvrir, « Aller au passage »      | La phrase est sélectionnée                         |
| TEST-032.03 | Résoudre puis rouvrir un commentaire                             | Statut Ouvert ; historique : créé, résolu, rouvert |
| TEST-032.04 | Supprimer le passage commenté, puis « Rattacher à la sélection » | Orphelin, puis Attaché au nouveau passage          |
| TEST-028.04 | Insérer du texte avant le passage, enregistrer, relancer         | Commentaire toujours Attaché au bon passage        |
| Chap. 32    | Supprimer le texte annoté                                        | Note gardée, ancre orpheline                       |
| Sauvegarde  | Sauvegarder, supprimer un commentaire, restaurer                 | Le commentaire est revenu                          |
| Coupure     | Écrire avant un passage commenté, couper l'application           | Texte et commentaire cohérents au redémarrage      |

## 12. Points validés par l'auteur (2026-12-27)

| Id  | Proposition                                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D   | Sélection sur plusieurs paragraphes : refusée avec un message (au lieu de découper le commentaire en plusieurs ancres, évoqué au § 12 des résultats de POC-07) |
| E   | Chapitre verrouillé : annotations toujours possibles                                                                                                           |
| F   | Scène supprimée : notes privées gardées dans « À traiter dans le roman »                                                                                       |

## 13. Historique

| Version | Date       | Objet                                                        |
| ------- | ---------- | ------------------------------------------------------------ |
| 1.0     | 2026-12-27 | Création (étape L12.01), validée par l'auteur avec D, E et F |
