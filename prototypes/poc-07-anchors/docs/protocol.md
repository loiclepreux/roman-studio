# POC-07 — Protocole expérimental des ancres persistantes

## 1. Identification

| Propriété            | Valeur                                              |
| -------------------- | --------------------------------------------------- |
| Projet               | Roman Studio                                        |
| Prototype            | POC-07                                              |
| Intitulé             | Ancres persistantes et invalidation                 |
| Version cible        | V0.2                                                |
| Lot                  | L11                                                 |
| Version du protocole | 1.1                                                 |
| Statut               | Approuvé (1.0) ; précisions 1.1 soumises à l'auteur |
| Date de création     | 26/12/2026                                          |
| Date de validation   | 26/12/2026 (version 1.0)                            |
| Responsable          | Auteur du projet                                    |

## 2. Objet du protocole

Démontrer qu'une ancre — la référence d'une note, d'un commentaire, puis
plus tard d'une correction ou d'un fait de l'univers à un passage précis
du texte — reste juste quand le texte est modifié, ou qu'elle signale
qu'elle ne l'est plus.

La décision attendue porte sur l'acceptation du modèle d'ancre et de sa
règle de résolution, l'essai d'une alternative ou le rejet.

Aucun résultat expérimental n'est disponible à ce stade.

## 3. Problématique technique

### 3.1. Problème

Un passage annoté peut être décalé (texte inséré avant), modifié
(« bleu » devenu « vert »), découpé (scène scindée), recollé (blocs
fusionnés), déplacé (couper-coller), dupliqué (copier-coller) ou
supprimé. Une ancre qui « suit » mal pointerait sur un autre passage
sans que l'auteur le sache : la note serait fausse en silence.

### 3.2. Règle du cahier des charges (chapitre 32)

- Ancre = `{blockId, revisionId, from, to, quote, prefix, suffix,
quoteHash, state}`, positions en unités UTF-16 dans la projection
  textuelle du bloc.
- Les transactions de l'éditeur (ProseMirror) remappent les positions.
- Une division de bloc conserve une table de correspondance ; une
  fusion conserve les identifiants historiques comme alias.
- À chaque modification : remapper, vérifier la citation exacte ; si
  elle diverge, rechercher une occurrence **unique** avec son contexte
  dans le bloc ou ses successeurs ; aucune ou plusieurs : orpheline ou
  ambiguë.
- Une citation modifiée devient obsolète même si la position reste
  valide.
- **Ne jamais déplacer silencieusement une ancre vers un autre
  passage.**

### 3.3. Risque principal

R09 du cahier : corruption des ancres après édition, à couvrir par des
tests de propriété.

## 4. Références documentaires

| Document              | Version   | Référence                                         |
| --------------------- | --------- | ------------------------------------------------- |
| Cahier des charges    | V5.0      | Chapitres 28 et 32, annexe A29 (POC-07), R09      |
| Plan de pilotage      | V0.3      | §§ 1 et 5 (porte de sortie V0.2 : ancres stables) |
| Matrice de pilotage   | V0.3      | Feuille « Prototypes », ligne 07                  |
| Format éditorial      | RS-DOC v2 | `packages/shared` (identifiants de blocs stables) |
| Conventions et règles | 1.0       | `docs/prototypes/`                                |

## 5. Exigences concernées

| Identifiant    | Description          | Criticité | Critère d'acceptation                                                              |
| -------------- | -------------------- | --------- | ---------------------------------------------------------------------------------- |
| REQ-FUN-028.04 | Ancres persistantes  | P1        | CA-028.04 : texte inséré avant un commentaire : l'ancre suit ou devient à résoudre |
| REQ-FUN-032.02 | Commentaires ancrés  | P1        | Préparé ici ; écran et stockage en L12                                             |
| REQ-FUN-032.04 | Réattachement manuel | P1        | Préparé ici (états à résoudre et orpheline) ; action manuelle en L12               |
| A29 / POC-07   | Seuil du prototype   | —         | 30 modifications, aucun rattachement silencieux à une source ambiguë               |

## 6. Hypothèses expérimentales

| Id  | Hypothèse                                                                                                | Vérification                        |
| --- | -------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| H1  | Le remappage des transactions de l'éditeur suffit pour suivre un passage décalé ou déplacé dans son bloc | Modifications M01 à M08             |
| H2  | La vérification de la citation détecte toute modification du passage                                     | Modifications M09 à M14             |
| H3  | La table de correspondance et les alias suffisent pour la division et la fusion de blocs                 | Modifications M15 à M20             |
| H4  | La recherche d'une occurrence unique avec contexte ne rattache jamais à un passage ambigu                | Modifications M21 à M26 ; propriété |
| H5  | La résolution de 1 000 ancres après une frappe reste sous 50 ms sur un chapitre de 20 000 mots           | Essai de performance                |

## 7. Périmètre inclus

- Modèle d'ancre du § 3.2, sur un seul bloc (paragraphe, titre…).
- Quatre états, validés par l'auteur le 26/12/2026 :

  | État       | Valeur technique | Signification                                                    |
  | ---------- | ---------------- | ---------------------------------------------------------------- |
  | Attachée   | `attached`       | Passage retrouvé à l'identique, même déplacé                     |
  | Obsolète   | `stale`          | Passage toujours en place, mais son texte a changé               |
  | À résoudre | `ambiguous`      | Plusieurs passages identiques possibles ; l'ancre ne choisit pas |
  | Orpheline  | `orphaned`       | Passage supprimé ; la note et son historique sont conservés      |

- Règle de résolution stricte (§ 3.2), sans recherche approximative.
- Division et fusion de blocs, couper-coller, copier-coller, annuler et
  rétablir, caractères accentués, combinés et émojis (UTF-16).
- Une ancre qui n'est plus attachée ne se réattache jamais seule à un
  autre passage ; elle peut redevenir attachée si son propre passage
  revient à l'identique (par exemple après « annuler »).
- Précisions de la version 1.1 (issues de la mise au point, plus
  strictes que le § 3.2) :
  - quand le passage disparaît, la recherche ne porte que sur le texte
    **inséré par la même transaction** (glisser-déposer) et l'extrait
    inséré doit reproduire à l'identique le texte d'origine autour du
    passage : un texte qui existait déjà n'est **jamais** candidat ;
  - l'unicité est vérifiée dans tout le document ; l'occurrence retenue
    doit se trouver dans le bloc, ses successeurs de la même scène, ou
    le bloc qui porte toujours l'identifiant d'origine (bloc déplacé) ;
  - une ancre perdue ne revient que par l'« annuler » (ou le
    « rétablir ») qui défait exactement sa disparition et redonne le même
    document ; elle reprend alors ses positions d'avant ;
  - un couper puis coller en deux temps laisse l'ancre orpheline : le
    réattachement manuel est prévu en L12.

## 8. Périmètre exclu

- Écran des notes et commentaires, stockage en base, réattachement
  manuel par l'auteur : lot L12.
- Ancres couvrant plusieurs blocs : hors du modèle du cahier (un
  `blockId` par ancre) ; une sélection sur plusieurs blocs sera
  découpée en plusieurs ancres en L12.
- Fusion de versions (V0.6) et vue livre (L14).
- Aucune modification de l'application ni de `packages/*`.

## 9. Prérequis

- RS-DOC v2 et identifiants de blocs stables (L06, validés).
- Éditeur Tiptap 3.35.1 (`@tiptap/core`, `@tiptap/pm`), utilisé sans
  écran dans Node : seules les couches modèle et transformation de
  ProseMirror servent.
- Dépendances : aucune nouvelle ; Vitest pour les essais, `fast-check`
  n'est pas ajouté — le générateur aléatoire à graine est écrit dans le
  prototype.

## 10. Environnement

Linux (intégration continue et poste de développement) et PC Windows de
référence de l'auteur (`pnpm run check`). Données fictives uniquement.

## 11. Corpus expérimental

Un chapitre fictif généré à graine fixe, avec volontairement :

- des phrases répétées (pour créer de l'ambiguïté) ;
- des phrases presque identiques (un mot change) ;
- des accents, caractères combinés (e + accent), émojis composés ;
- des paragraphes de longueurs variées, jusqu'à 20 000 mots pour la
  performance.

Aucun texte réel ; le corpus est recréé à chaque exécution et n'est pas
versionné (`fixtures/generated/` ignoré par Git).

## 12. Les 30 modifications de référence

Pour chacune : état attendu de l'ancre et position attendue.

| N°  | Modification                                                        | État attendu                           |
| --- | ------------------------------------------------------------------- | -------------------------------------- |
| M01 | Texte inséré avant le passage, même bloc (TEST-ANCH-01)             | Attachée, décalée                      |
| M02 | Texte inséré après le passage                                       | Attachée, inchangée                    |
| M03 | Paragraphe inséré avant le bloc                                     | Attachée                               |
| M04 | Texte supprimé avant le passage                                     | Attachée, décalée                      |
| M05 | Bloc déplacé (paragraphe monté)                                     | Attachée                               |
| M06 | Insertion juste au bord gauche du passage                           | Attachée, passage non élargi           |
| M07 | Insertion juste au bord droit du passage                            | Attachée, passage non élargi           |
| M08 | Mise en forme (gras) appliquée au passage                           | Attachée                               |
| M09 | Un mot remplacé dans le passage (« bleu » → « vert », TEST-ANCH-02) | Obsolète                               |
| M10 | Caractère inséré au milieu du passage                               | Obsolète                               |
| M11 | Passage entièrement retapé à l'identique                            | Attachée                               |
| M12 | Accent ajouté (« e » → « é »)                                       | Obsolète                               |
| M13 | Caractère combiné normalisé autrement                               | Obsolète                               |
| M14 | Émoji composé modifié dans le passage                               | Obsolète                               |
| M15 | Bloc scindé avant le passage                                        | Attachée, dans le nouveau bloc         |
| M16 | Bloc scindé après le passage                                        | Attachée, bloc d'origine               |
| M17 | Bloc scindé au milieu du passage                                    | Obsolète                               |
| M18 | Bloc fusionné avec le précédent                                     | Attachée, alias conservé               |
| M19 | Bloc fusionné avec le suivant                                       | Attachée                               |
| M20 | Scène scindée au curseur (`Ctrl+Maj+Entrée`), passage dans la suite | Attachée, dans la scène suite          |
| M21 | Passage glissé-déposé ailleurs dans le bloc (une transaction)       | Attachée, relocalisée                  |
| M22 | Passage copié-collé (deux occurrences identiques)                   | Attachée à l'original (remappage)      |
| M23 | Paragraphe remplacé par un collage qui le contient deux fois        | À résoudre                             |
| M24 | Passage glissé-déposé dans un bloc précédent                        | Orpheline (hors zone de recherche)     |
| M25 | Phrase identique déjà présente ailleurs, passage modifié            | Obsolète, jamais rattachée à l'autre   |
| M26 | Contexte (préfixe) modifié, passage intact                          | Attachée                               |
| M27 | Passage supprimé                                                    | Orpheline                              |
| M28 | Bloc supprimé (TEST-ANCH-03)                                        | Orpheline, historique conservé         |
| M29 | Suppression annulée (« annuler »)                                   | Attachée de nouveau                    |
| M30 | Annuler puis rétablir une modification du passage                   | Obsolète, puis attachée, puis obsolète |

## 13. Essai de propriété (R09)

Au moins **10 000 séquences** de 20 modifications aléatoires (insertion,
suppression dans un bloc ou à cheval sur deux blocs, remplacement,
division, fusion, suppression de bloc, glisser-déposer, glisser et
dupliquer en une transaction, copier-coller, gras, annuler, rétablir), à
graines fixes (1 à 10 000).

Un **modèle témoin** suit l'identité de chaque caractère d'origine à
travers les modifications (indépendant de la résolution testée). Après
chaque modification, pour chaque ancre :

- **I1** — attachée ⇒ le texte à sa position est exactement sa citation ;
- **I2** — attachée ⇒ jamais sur un passage qui existait déjà ailleurs,
  et, si l'original est resté intact, sur cet original et nul autre ;
- **I3** — si le modèle témoin montre que son passage d'origine est
  intact et contigu, l'ancre est attachée **à cet endroit** (pas de
  fausse alerte quand le texte a seulement bougé) ;
- **I4** — l'état est l'un des quatre ; aucune exception.

Toute violation est un échec, avec la graine et la séquence de
modifications qui la reproduit.

## 14. Critères de validation

| Id      | Critère                                                                 | Seuil                       |
| ------- | ----------------------------------------------------------------------- | --------------------------- |
| CRIT-01 | Modifications de référence M01 à M30 : état et position attendus        | 30 sur 30                   |
| CRIT-02 | TEST-ANCH-01 à 03 du cahier                                             | 3 sur 3                     |
| CRIT-03 | Rattachement silencieux (I1, I2) sur l'essai de propriété               | 0                           |
| CRIT-04 | Fausses alertes (I3) sur l'essai de propriété                           | 0                           |
| CRIT-05 | Exceptions ou états inconnus (I4)                                       | 0                           |
| CRIT-06 | 1 000 ancres résolues après une frappe, chapitre de 20 000 mots         | médiane < 50 ms (Windows)   |
| CRIT-07 | Mutations : retirer la vérification de citation, l'unicité ou les alias | un essai échoue chaque fois |

## 15. Procédure et preuves

1. Écrire le modèle (`src/anchor.ts`), la résolution (`src/resolve.ts`)
   et le modèle témoin (`tests/oracle.ts`).
2. Essais Vitest : `tests/reference.test.ts` (M01–M30, TEST-ANCH),
   `tests/property.test.ts`, `tests/performance.test.ts`.
3. Mutations consignées dans les résultats.
4. Campagne Windows : `pnpm run check`.
5. Résultats et décision : `docs/results.md`.

Preuves conservées : sorties des essais, graines, mesures (médiane,
maximum, 10 répétitions), version du code (commit).

## 16. Conditions d'arrêt et de décision

- Une violation I1 ou I2 non corrigeable dans le modèle du cahier :
  arrêt, analyse, arbitrage avec l'auteur avant de modifier le modèle.
- CRIT-06 non atteint : décision « accepté sous réserve » possible, avec
  optimisation à faire en L12 (la performance ne remet pas en cause la
  justesse).
- Décisions possibles : accepté ; alternative à essayer ; rejeté.

## 17. Historique

| Version | Date       | Objet                                                              |
| ------- | ---------- | ------------------------------------------------------------------ |
| 1.0     | 26/12/2026 | Création (étape L11.01), validée par l'auteur                      |
| 1.1     | 26/12/2026 | Précisions de la mise au point (L11.02) : § 7, M21, M23, M24, § 13 |

## 18. Approbation avant expérimentation

Version 1.0 : « je valide » de l'auteur, 26/12/2026.
Version 1.1 : à valider par l'auteur avec la livraison L11.02.
