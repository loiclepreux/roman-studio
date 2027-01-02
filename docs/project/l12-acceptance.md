# Réception du lot L12 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                                              |
| --------- | ----------------------------------------------------------------------------------- |
| Lot       | L12 — Notes privées et commentaires ancrés (réceptionné le 2027-01-02, D60)         |
| Version   | V0.2                                                                                |
| Date      | 2027-01-02                                                                          |
| Branche   | `main` (`2a34a4e`), puis `l12-annotations` (réception)                              |
| Référence | Cahier des charges V5.0 (chap. 28 et 32), plan de pilotage V0.3, matrice V0.3 (L11) |
| Cadrage   | `docs/project/l12-spec.md` (choix A à F validés par l'auteur le 2026-12-27)         |
| Poste     | PC Windows de référence (A21) ; données fictives dans les essais et les livraisons  |

## 2. Périmètre

Les 5 exigences du lot : REQ-FUN-032.01 à 032.04 (notes et
commentaires) et REQ-FUN-028.04 (ancres persistantes), dont le modèle a
été éprouvé par le prototype POC-07 (lot L11, décision D59). Pour
chacune : le critère d'acceptation (CA) du cahier, les preuves (fichier
d'essai › nom de l'essai) et le résultat sur le poste Windows de
référence.

## 3. Campagnes exécutées sous Windows

| Campagne                            | Commande                                      | Résultat                                                                                                                                                                                                                                  |
| ----------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrôle complet du dépôt           | `pnpm run check`                              | 156 fichiers, 2 025 réussis, 1 ignoré, 0 échec (2027-01-01)                                                                                                                                                                               |
| Essais de bout en bout (Playwright) | `pnpm --filter @roman-studio/desktop run e2e` | 32 fichiers, 156 réussis, dont axe-core et zoom 200 % (2027-01-01)                                                                                                                                                                        |
| Installateur réel                   | `pack:installer`, puis `check:installer`      | CONFORME (2027-01-02) : installation sans administrateur ; application installée au schéma 15, 10 contrôles, exports Word et PDF publiés ; aucune connexion externe (205 relevés en 60 s) ; désinstallation, données de l'auteur intactes |
| Vérification manuelle de l'auteur   | application installée, scénarios du § 6       | conforme, 7 sur 7 (2027-01-02)                                                                                                                                                                                                            |

Chaque étape (L12.01 à L12.05) a été testée sous Windows par l'auteur,
puis vérifiée par l'intégration continue Linux et Windows avant sa
fusion (§ 3 de `l12-closure.md`).

## 4. Traçabilité des 5 exigences

| Exigence       | Intitulé             | Critère d'acceptation                                                    | Preuves                                                                                                                                                                                                                                                                                                                         |
| -------------- | -------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-FUN-032.01 | Notes privées        | CA-032.01 : créer une note privée ; l'export standard ne la contient pas | `database/annotations` › création attachée à une scène ; `database/annotationsCommands` › note sur une scène, scène inconnue refusée ; `e2e/annotations` › note créée, exportée en Word et en PDF : aucune trace dans les fichiers                                                                                              |
| REQ-FUN-032.02 | Commentaires ancrés  | CA-032.02 : ancrer à une phrase ; la navigation sélectionne le passage   | `database/annotationsCommands` › passage vérifié dans la révision publiée, contexte et empreinte ; `e2e/annotations` › Ctrl+Maj+M, passage surligné ; relance puis « Aller au passage » : la phrase est sélectionnée ; sélection sur deux paragraphes refusée (point D)                                                         |
| REQ-FUN-032.03 | Statuts              | CA-032.03 : résoudre puis rouvrir ; état et historique corrects          | `database/annotations` › résoudre puis rouvrir ; `database/annotationsCommands` › statuts, texte, suppression ; `e2e/annotations` › résoudre puis rouvrir, historique « Créé, modifié, Résolu, Rouvert »                                                                                                                        |
| REQ-FUN-032.04 | Réattachement manuel | CA-032.04 : supprimer le passage ; orphelin, puis rattachement manuel    | `database/annotationsCommands` › orphelin puis « Rattacher à la sélection », « Garder le nouveau texte » ; orphelin jamais rattaché seul ; `e2e/annotations` › passage supprimé : orphelin, note gardée, rattaché à la sélection (scénario du chapitre 32)                                                                      |
| REQ-FUN-028.04 | Ancres persistantes  | CA-028.04 : insérer du texte avant ; l'ancre suit ou devient à résoudre  | POC-07 (D59) ; `editor/anchors` › M01 à M30 sur l'éditeur réel ; `editor/anchorsProperty` › 2 000 séquences aléatoires, aucune violation ; `database/annotationsCommands` › positions dans la même révision que le texte, enregistrement refusé : ancres inchangées ; `e2e/annotations` › texte inséré avant, relance : attaché |

## 5. Choix de l'auteur appliqués

| Id  | Choix                                                               | Preuve                                                      |
| --- | ------------------------------------------------------------------- | ----------------------------------------------------------- |
| A   | Note privée attachée à une scène                                    | `e2e/annotations` › note créée sur la scène                 |
| B   | Statuts Ouvert et Résolu                                            | `e2e/annotations` › résoudre puis rouvrir                   |
| C   | Annotations jamais exportées                                        | `e2e/annotations` › Word et PDF sans trace                  |
| D   | Sélection sur plusieurs paragraphes refusée avec un message         | `e2e/annotations` › sélection sur deux paragraphes          |
| E   | Annoter possible dans un chapitre verrouillé                        | `e2e/annotations` › chapitre verrouillé                     |
| F   | Notes d'une scène supprimée gardées, rattachables à une autre scène | `database/annotationsCommands` › note d'une scène supprimée |

## 6. Vérification manuelle dans l'application installée

À faire par l'auteur, sur un roman d'essai créé pour l'occasion (puis
mis à la corbeille et supprimé définitivement), après une sauvegarde
immédiate de son espace. Réalisée le 2027-01-02 : 7 scénarios
conformes.

| N°  | Scénario                                                                               | Attendu                                             | Résultat |
| --- | -------------------------------------------------------------------------------------- | --------------------------------------------------- | -------- |
| 1   | Sélectionner une phrase, `Ctrl + Maj + M`, écrire un commentaire, « Enregistrer »      | Phrase surlignée ; commentaire « Ouvert · Attaché » | conforme |
| 2   | Taper du texte avant la phrase, fermer l'application, la rouvrir, « Aller au passage » | La phrase est sélectionnée                          | conforme |
| 3   | « Résoudre », puis ouvrir « Résolus » et « Rouvrir » ; déplier « Historique »          | Créé, Résolu, Rouvert, datés                        | conforme |
| 4   | Supprimer la phrase commentée                                                          | Commentaire gardé, « Orphelin »                     | conforme |
| 5   | Sélectionner une autre phrase, « Rattacher à la sélection »                            | « Attaché », nouvelle phrase surlignée              | conforme |
| 6   | « + Note privée », écrire, « Enregistrer » ; exporter en Word et en PDF                | Note absente des deux fichiers                      | conforme |
| 7   | À 200 % (`Ctrl + +`), ouvrir le panneau                                                | Panneau sous le texte, tout lisible et atteignable  | conforme |

## 7. Limites connues

- Passage modifié en retapant sa fin lettre à lettre : le passage
  modifié ne garde que la première lettre tapée ; le panneau affiche le
  « Texte actuel » avant « Garder le nouveau texte ». Un mot collé ou
  remplacé d'un coup est suivi en entier.
- Couper puis coller en deux temps laisse le commentaire orphelin : il
  se rattache à la main (règle stricte de POC-07, D59).
- Un commentaire porte sur un seul paragraphe (point D).
