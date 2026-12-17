# Réception du lot L06 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L06 — Projets, manuscrits et éditeur (matrice : « Atelier écriture »)     |
| Version   | V0.1                                                                      |
| Date      | 2026-12-17                                                                |
| Branche   | `main` (`c341624`), puis `l06-reception`                                  |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-16) |
| Poste     | PC Windows de référence (A21), données fictives uniquement                |

## 2. Périmètre

Les 15 exigences affectées au lot L06 par la matrice de pilotage V0.3
(revue du 2026-12-16), toutes de version cible V0.1. Pour chacune : le
critère d'acceptation (CA) du cahier des charges V5.0, les preuves
(fichier de test › nom du test) et le résultat obtenu sur le poste
Windows de référence.

## 3. Campagnes exécutées sous Windows

| Campagne                                 | Commande                                       | Résultat                                                        |
| ---------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------- |
| Contrôle complet du dépôt (`c341624`)    | `pnpm run check`                               | 113 fichiers, 1 574 réussis, 1 ignoré, 0 échec (2026-12-17)     |
| Tests unitaires du dépôt applicatif      | `pnpm exec vitest run packages apps/desktop`   | 428 réussis (2026-12-17)                                        |
| Essais de bout en bout (Playwright)      | `pnpm --filter @roman-studio/desktop run e2e`  | 72 réussis, dont contrôles axe-core (2026-12-17)                |
| Application empaquetée (`--dir`)         | `pack:dir`, puis `check:packaged`              | CONFORME, 4 contrôles sur 4, « schéma 11 » (2026-12-17)         |
| Vérification réseau au niveau du système | `check:network` (60 s, application empaquetée) | CONFORME, témoin détecté, aucune connexion externe, 200 relevés |

Chaque étape (L06.01 à L06.05) a en outre été testée sous Windows par
l'auteur avant sa fusion (§ 3 de `l06-closure.md`).

## 4. Traçabilité des 15 exigences

Abréviations des fichiers de preuve :

- `e2e/…` : `apps/desktop/e2e/` (`works`, `editor`, `autosave`,
  `structure`, `media`)
- `editor/…` : `packages/editor/tests/` (`convert`, `editor`)
- `writing/…` : `packages/writing/tests/` (`module`, `changes`)
- `db/…` : `packages/database/tests/` (`works`, `writing`, `schema`)
- `desktop/…` : `apps/desktop/tests/` (`structure`, `saving`,
  `assetsModule`)
- axe-core : contrôle automatique WCAG 2.1 A et AA, sans violation

| Exigence       | Libellé                           | P   | Critère d'acceptation (résumé)                                | Preuves                                                                                                                                                                                                                                                     | Statut   |
| -------------- | --------------------------------- | --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| REQ-FUN-004.01 | Romans et nouvelles               | P1  | Créer un roman et une nouvelle : type visible et filtrable    | `e2e/works` › roman ou nouvelle à la création, type visible et filtrable ; `writing/module` ; `db/works` ; axe-core                                                                                                                                         | Conforme |
| REQ-FUN-025.01 | Créer, dupliquer, archiver        | P1  | Dupliquer : copie distincte, original intact                  | `e2e/works` › dupliquer : une copie distincte, l'original intact ; `writing/module` › copie avec nouveaux identifiants                                                                                                                                      | Conforme |
| REQ-FUN-025.02 | Métadonnées                       | P1  | Modifier titre, type, synopsis : conservés                    | `e2e/works` › modifier titre, type et synopsis : conservés après relance                                                                                                                                                                                    | Conforme |
| REQ-FUN-025.03 | Corbeille                         | P1  | Archiver, mettre à la corbeille, restaurer : rien n'est perdu | `e2e/works` › archiver puis désarchiver ; corbeille : restaurer ; `db/works`                                                                                                                                                                                | Conforme |
| REQ-FUN-025.04 | Suppression confirmée             | P0  | Suppression définitive : annuler ne supprime rien             | `e2e/works` › suppression définitive seulement après le titre retapé, « Annuler » ne supprime rien ; `writing/module` › titre différent refusé ; `db/works` › purge complète, historique compris                                                            | Conforme |
| REQ-FUN-027.01 | Arbre éditorial canonique         | P1  | Chapitres et scènes : arbre unique, enregistré                | `e2e/editor` › roman neuf : plan vide, puis un chapitre et sa première scène ; axe-core                                                                                                                                                                     | Conforme |
| REQ-FUN-027.02 | Identifiants de blocs             | P0  | Déplacer un bloc : identifiant inchangé                       | `e2e/editor` › déplacer un paragraphe : identifiants inchangés, après relance aussi ; `editor/editor` › Entrée au milieu d'un paragraphe ; `editor/convert` › un seul déplacement écrit                                                                     | Conforme |
| REQ-FUN-027.03 | Enregistrement automatique        | P0  | Saisie puis attente : enregistré sans action                  | `e2e/autosave` › 2 s après la dernière frappe, sans Ctrl+S ; processus coupé après confirmation : révision retrouvée à l'identique ; aucune écriture inutile ; `e2e/editor` › fermer sans Ctrl+S                                                            | Conforme |
| REQ-FUN-027.04 | États durable et erreur           | P0  | Échec d'écriture : erreur affichée, jamais « enregistré »     | `e2e/autosave` › disque plein : état d'erreur, jamais « enregistré », dernier état intact, sortie retenue ; « Réessayer » ; `desktop/saving` › relance du texte actuel                                                                                      | Conforme |
| REQ-FUN-028.01 | Scinder, fusionner, déplacer      | P1  | Scinder puis fusionner : texte et ordre conservés             | `e2e/structure` › scinder au curseur ; fusionner avec la suivante : texte, ordre et identifiants d'origine ; déplacement conservé après relance ; `writing/changes` ; `desktop/structure`                                                                   | Conforme |
| REQ-FUN-028.02 | Statuts (CA : verrou de chapitre) | P1  | Verrouiller un chapitre : édition refusée jusqu'à réouverture | `e2e/structure` › chapitre verrouillé : lecture seule, commande directe refusée ; déverrouiller : le texte se modifie de nouveau ; statuts conservés après relance ; `writing/changes` › 11 modifications refusées par le domaine ; `db/writing` ; axe-core | Conforme |
| REQ-FUN-029.01 | Texte riche                       | P1  | Gras, italique, titre : enregistrés et relus                  | `e2e/editor` › gras, italique, titre au raccourci : nœuds sémantiques enregistrés ; relance ; `editor/convert` › aller-retour sans perte                                                                                                                    | Conforme |
| REQ-FUN-029.02 | Tableaux, images, notes           | P1  | Insérer tableau, image et note : structure persistante        | `e2e/media` › enregistré en RS-DOC v2, retrouvé à l'identique après relance ; tableau au clavier ; note ; image avec texte alternatif obligatoire ; `editor/editor` › passage par le vrai éditeur ; `desktop/assetsModule` › assets:read ; axe-core         | Conforme |
| REQ-FUN-029.03 | Annuler, rétablir                 | P1  | Modifier, annuler, rétablir : texte initial puis modifié      | `e2e/editor` › annuler puis rétablir ; `editor/editor` › modifier, annuler, rétablir                                                                                                                                                                        | Conforme |
| REQ-FUN-029.04 | Raccourcis et styles sémantiques  | P1  | Titre au raccourci : nœud de titre, pas un texte agrandi      | `e2e/editor` › titre au raccourci ; `editor/editor` › Ctrl+Alt+2 : un vrai titre de niveau 2 ; AltGr (AZERTY) ne change jamais le paragraphe ; essai manuel de l'auteur sous Windows (« @ » et Ctrl+Alt+2), 2026-12-16                                      | Conforme |

Bilan : **15 exigences conformes**, aucune réserve, aucune non conforme.

Scénario de réception du chapitre 27 (« couper le processus après
confirmation ; retrouver exactement la révision confirmée ») :
`e2e/autosave` › processus coupé après confirmation, conforme sous
Windows (coupure de tout l'arbre de processus, constat L06-C1).

## 5. Précisions

- **REQ-FUN-028.02** : le cahier des charges intitule l'exigence
  « Statuts » et son critère CA-028.02 porte sur le verrou de chapitre.
  Les deux sont livrés : statuts Brouillon, Révision, Final, et verrou
  refusé par le domaine.
- **REQ-FUN-029.02** : les fusions de cases venues d'une importation sont
  conservées, mais on ne peut pas encore en créer. Les changements de
  scène et sauts de page restent protégés (lecture seule) jusqu'à
  l'export (lot L09).
- **Mutations** : chaque protection livrée a été retirée volontairement
  au moins une fois ; un test a chaque fois échoué (34 mutations sur
  les étapes L06.01 à L06.05).
- **Réseau** : pendant `check:packaged`, Chromium a signalé des accès
  refusés à son dossier temporaire et le redémarrage de son service
  réseau interne ; les deux contrôles sont restés conformes.
