# Clôture du lot L12 — Notes privées et commentaires ancrés

## 1. Identification

| Propriété | Valeur                                                                         |
| --------- | ------------------------------------------------------------------------------ |
| Lot       | L12 — Notes privées et commentaires ancrés                                     |
| Version   | V0.2                                                                           |
| Date      | 2027-01-02                                                                     |
| Branche   | `l12-annotations`                                                              |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-26, L11) |
| Statut    | Réceptionné par l'auteur le 2027-01-02 (D60)                                   |

## 2. Critère de réception du lot

Cahier des charges, chapitre 32 : conserver auteur, date, révision,
plage et contexte ; signaler les ancres ambiguës après édition ;
scénario « supprimer le texte annoté : note conservée, ancre
orpheline ». Cinq exigences : REQ-FUN-032.01 à 032.04 et 028.04. Le
modèle d'ancre a d'abord été éprouvé par le prototype POC-07 (lot L11,
décision D59).

Choix de cadrage de l'auteur (2026-12-27) : note attachée à une scène
(A), statuts Ouvert et Résolu (B), annotations jamais exportées (C),
commentaire sur un seul paragraphe (D), annoter un chapitre verrouillé
(E), notes d'une scène supprimée gardées (F). Description :
`docs/project/l12-spec.md`.

## 3. Étapes réalisées

| Étape  | Objet                                                                | Commit    | Fusion     |
| ------ | -------------------------------------------------------------------- | --------- | ---------- |
| L12.01 | Description de l'écran et des règles, choix A à F                    | `4cf4862` | 2026-12-30 |
| L12.02 | Stockage : migration 15, magasin, sauvegarde et restauration         | `dd9eee7` | 2026-12-30 |
| L12.03 | Suivi des passages dans l'éditeur (règle de POC-07)                  | `dd1e24c` | 2026-12-31 |
| L12.04 | Commandes ; ancres dans la révision du texte ; copie des annotations | `90aa91f` | 2027-01-01 |
| L12.05 | Panneau « Annotations », surlignage, « Aller au passage »            | `2a34a4e` | 2027-01-02 |
| L12.06 | Réception ; correctif du contrôle de l'application installée         | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreinte SHA-256,
testée sous Windows par l'auteur, vérifiée par l'intégration continue
Linux et Windows, puis fusionnée dans `main` en avance rapide. Chaque
garde-fou du suivi des passages a été vérifié par mutation : le retirer
fait échouer au moins un essai.

## 4. Résultats observés

| Critère                             | Résultat                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| Exigences du lot                    | 5 validées (032.01 à 032.04, 028.04)                                           |
| Suivi des passages                  | M01 à M30 sur l'éditeur réel ; 2 000 séquences aléatoires, aucune violation    |
| Enregistrement                      | Positions des commentaires dans la même révision que le texte                  |
| Hors de l'éditeur                   | « Remplacer », restauration, scènes : vérification à sa place, jamais ailleurs |
| Exports                             | Aucune annotation dans les fichiers Word et PDF                                |
| Sauvegarde et restauration          | Annotations comprises                                                          |
| Accessibilité                       | axe-core sans violation ; panneau atteignable à 200 % ; tout au clavier        |
| Contrôle complet sous Windows       | 156 fichiers, 2 025 réussis, 1 ignoré, 0 échec                                 |
| Essais de bout en bout sous Windows | 32 fichiers, 156 réussis                                                       |
| Installateur réel                   | CONFORME (`check:installer`, schéma 15, réseau, désinstallation)               |
| Vérification manuelle de l'auteur   | 7 scénarios sur 7 conformes dans l'application installée                       |

Le détail par exigence et les preuves sont dans
`docs/project/l12-acceptance.md`.

## 5. Constats techniques du lot

| Id     | Constat                                                                                                                                                                                                      | Suite                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| L12-C1 | L'éditeur regroupe les frappes rapprochées en une étape d'annulation : un passage effacé puis une frappe groupée n'étaient pas rendus par un seul Ctrl+Z                                                     | Corrigé en L12.03 : référence au début de l'étape ; essai dédié             |
| L12-C2 | Le suivi doit lire l'historique d'annulation après sa mise à jour, sinon « annuler » ne rend rien                                                                                                            | Corrigé en L12.03 (ordre des greffons) ; un essai échoue si on le défait    |
| L12-C3 | Passage modifié en retapant sa fin lettre à lettre : seule la première lettre tapée est comprise dans le passage modifié                                                                                     | Limite connue ; « Texte actuel » affiché avant « Garder le nouveau texte »  |
| L12-C4 | Le contrôle de l'application installée attendait encore le schéma 14 : la recherche des valeurs à mettre à jour en L12.02 n'avait pas couvert les scripts de contrôle                                        | Corrigé en L12.06 ; contrôle CONFORME                                       |
| L12-C5 | Plantages Linux de Chromium (POC-14A) : le diagnostic a montré « Missing X server or $DISPLAY » (écran virtuel chargé)                                                                                       | Corrigé : rendu toujours sans écran sous Linux ; plus aucun plantage depuis |
| L12-C6 | Plantage 0xC0000005 deux fois dans le même essai d'interruption de POC-14A, sous Windows (INT-011 sur GitHub, INT-006 sur le poste de l'auteur) : la tentative unique (« B étendu ») ne suffit plus toujours | Passé à la relance ; à traiter à la clôture de L10                          |
| L12-C7 | Recherche dans un roman de 150 000 mots : plus d'une seconde sur les machines partagées de GitHub (1,27 s sous Windows, 1,8 s sous Linux) ; conforme sur le poste de l'auteur                                | Passé à la relance ; seuil à revoir à la clôture de L10                     |

## 6. Décisions prises pendant le lot

- Choix A à F de l'auteur (2026-12-27).
- Règle de POC-07 reprise dans l'application (D59), avec deux
  précisions : référence au début de l'étape d'annulation (L12-C1) ;
  une ancre publiée pour un commentaire supprimé entre-temps est
  ignorée, l'enregistrement du texte n'échoue jamais pour elle.
- Un commentaire orphelin ou à résoudre n'est jamais rattaché seul,
  même si un texte identique revient à sa place (§ 7.3 de la
  description) : l'auteur le rattache.
- Correctif du rendu Chromium sous Linux (L12-C5), accepté par l'auteur.

## 7. Points reportés

- Commentaire sur plusieurs paragraphes (point D).
- Recherche dans le texte des annotations.
- Export et import des commentaires Word.
- Marqueurs et liens vers les faits de l'univers (versions suivantes).
- Numéro de version de l'application : encore 0.1.0 ; à porter à 0.2.0
  à la réception de la V0.2 (L18).

## 8. Anomalies restantes et réserves

Aucune anomalie ouverte sur le lot. Réserves : la limite L12-C3 ;
les constats L12-C6 et L12-C7, qui touchent les essais et non
l'application, sont renvoyés à la clôture de L10.

## 9. Décision de réception

**D60** — Lot L12 réceptionné par l'auteur le 2027-01-02 : 5 exigences
validées (REQ-FUN-032.01 à 032.04, REQ-FUN-028.04) ; contrôle complet
sous Windows (2 025 essais réussis, aucun échec), 156 essais de bout en
bout, installateur réel conforme, vérification manuelle conforme (7 sur
7). Le lot L11 (POC-07) est réceptionné avec lui. Réserve : limite
L12-C3. Matrice : `Roman_Studio_Matrice_de_pilotage_V0.3_revue_2027-01-02_L12.xlsx`
(V0.2 : 6 exigences validées sur 40 ; 8 prototypes validés).

## 10. Prochaine étape

Lot L13 — Statistiques et objectifs (V0.2). En parallèle, clôture de
L10 à la fin de l'usage réel (vers le 2027-01-09).
