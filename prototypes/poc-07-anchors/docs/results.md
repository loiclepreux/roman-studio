# POC-07 — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                      |
| -------------------- | ------------------------------------------- |
| Projet               | Roman Studio                                |
| Prototype            | POC-07                                      |
| Intitulé             | Ancres persistantes et invalidation         |
| Version cible        | V0.2                                        |
| Lot                  | L11                                         |
| Version du rapport   | 1.0                                         |
| Version du protocole | 1.1                                         |
| Statut               | Réceptionné par l'auteur le 26/12/2026      |
| Date                 | 26/12/2026                                  |
| Branche / code       | `l11-ancres`, commit `23039d0` (sur `main`) |

## 2. Références

| Document               | Version | Référence                                              |
| ---------------------- | ------- | ------------------------------------------------------ |
| Cahier des charges     | V5.0    | Chap. 28 et 32, A29 (POC-07), risque R09               |
| Plan de pilotage       | V0.3    | §§ 1 et 5                                              |
| Matrice de pilotage    | V0.3    | Prototypes, ligne 07 ; REQ-FUN-028.04                  |
| Protocole expérimental | 1.1     | `docs/protocol.md` (1.0 et 1.1 validées le 26/12/2026) |

## 3. Ce qui a été construit

Un prototype sans écran, sur la couche modèle de l'éditeur
(`@tiptap/pm` 3.35.1, déjà utilisé par l'application), avec annuler et
rétablir. Aucune nouvelle dépendance ; l'application n'est pas modifiée.

| Élément               | Réalisation                                                                 |
| --------------------- | --------------------------------------------------------------------------- |
| Modèle d'ancre        | Champs du chapitre 32, positions UTF-16, empreinte SHA-256 de la citation   |
| États                 | Attachée, Obsolète, À résoudre, Orpheline                                   |
| Remappage             | Positions suivies transaction par transaction (bords non élargis)           |
| Vérification          | Citation exacte, sinon Obsolète                                             |
| Passage disparu       | Recherche limitée au texte inséré par la même transaction (glisser-déposer) |
| Annuler / rétablir    | Retour uniquement par l'opération qui défait exactement la disparition      |
| Identifiants de blocs | Unicité après division ; table des divisions ; alias des fusions            |
| Historique            | Chaque changement d'état est conservé et consultable                        |

## 4. Environnement

| Environnement                 | Détail                                                      |
| ----------------------------- | ----------------------------------------------------------- |
| PC Windows de référence (A21) | Windows 11 Famille, `pnpm run check` et `bench`, 26/12/2026 |
| Développement                 | Linux x64, 2 cœurs, Node.js 22.23.5                         |
| Intégration continue          | GitHub Actions, Ubuntu et Windows, exécution 51985927705    |

## 5. Commandes

```bash
pnpm run check                                        # format, lint, types, tests
pnpm --filter @roman-studio/poc-07-anchors run bench  # CRIT-06
```

## 6. Synthèse par critère

| Critère | Seuil                                 | Résultat                    | Verdict  |
| ------- | ------------------------------------- | --------------------------- | -------- |
| CRIT-01 | M01 à M30 : état et position attendus | 30/30                       | Conforme |
| CRIT-02 | TEST-ANCH-01 à 03                     | 3/3 (M01, M09, M28)         | Conforme |
| CRIT-03 | 0 rattachement silencieux (I1, I2)    | 0 sur 10 000 séquences      | Conforme |
| CRIT-04 | 0 fausse alerte (I3)                  | 0 sur 459 637 vérifications | Conforme |
| CRIT-05 | 0 exception ou état inconnu (I4)      | 0                           | Conforme |
| CRIT-06 | Médiane < 50 ms (Windows)             | 1,82 ms (maximum 8,25 ms)   | Conforme |
| CRIT-07 | Chaque mutation fait échouer un essai | 3/3 détectées (§ 9)         | Conforme |

Campagne complète sur le PC de référence : 151 fichiers, 1956 essais
réussis, 1 ignoré. Intégration continue verte sous Linux et Windows.

## 7. Modifications de référence (M01 à M30)

| N°  | Modification                                | Attendu                        | Obtenu                                  |
| --- | ------------------------------------------- | ------------------------------ | --------------------------------------- |
| M01 | Texte inséré avant (TEST-ANCH-01)           | Attachée, décalée              | Attachée, décalée de 14 (émoji compris) |
| M02 | Texte inséré après                          | Attachée, inchangée            | Conforme                                |
| M03 | Paragraphe inséré avant le bloc             | Attachée                       | Conforme                                |
| M04 | Texte supprimé avant                        | Attachée, décalée              | Conforme                                |
| M05 | Bloc déplacé (monté)                        | Attachée                       | Attachée, même identifiant de bloc      |
| M06 | Insertion au bord gauche                    | Non élargie                    | Conforme                                |
| M07 | Insertion au bord droit                     | Non élargie                    | Conforme                                |
| M08 | Mise en gras                                | Attachée                       | Conforme                                |
| M09 | « bleu » → « vert » (TEST-ANCH-02)          | Obsolète                       | Conforme                                |
| M10 | Caractère inséré au milieu                  | Obsolète                       | Conforme                                |
| M11 | Passage retapé à l'identique                | Attachée                       | Conforme                                |
| M12 | Accent ajouté                               | Obsolète                       | Conforme                                |
| M13 | Caractère combiné normalisé autrement       | Obsolète                       | Conforme                                |
| M14 | Émoji composé modifié                       | Obsolète                       | Conforme                                |
| M15 | Bloc scindé avant le passage                | Attachée, nouveau bloc         | Conforme, division enregistrée          |
| M16 | Bloc scindé après le passage                | Attachée, bloc d'origine       | Conforme                                |
| M17 | Bloc scindé au milieu du passage            | Obsolète                       | Conforme                                |
| M18 | Fusion avec le précédent                    | Attachée, alias                | Conforme, alias p2 → p1                 |
| M19 | Fusion avec le suivant                      | Attachée                       | Conforme                                |
| M20 | Scène scindée, passage dans la suite        | Attachée, scène suite          | Conforme                                |
| M21 | Glissé-déposé dans le bloc                  | Attachée, relocalisée          | Conforme                                |
| M22 | Copié-collé                                 | Reste sur l'original           | Conforme                                |
| M23 | Paragraphe remplacé par deux copies collées | À résoudre                     | Conforme                                |
| M24 | Glissé-déposé dans un bloc précédent        | Orpheline                      | Conforme                                |
| M25 | Phrase identique ailleurs, passage modifié  | Jamais rattachée à l'autre     | Obsolète ; puis Orpheline si supprimé   |
| M26 | Contexte modifié, passage intact            | Attachée                       | Conforme                                |
| M27 | Passage supprimé                            | Orpheline                      | Conforme                                |
| M28 | Bloc supprimé (TEST-ANCH-03)                | Orpheline, historique          | Conforme, historique et citation gardés |
| M29 | Suppression annulée                         | Attachée de nouveau            | Conforme (passage et bloc entier)       |
| M30 | Annuler puis rétablir une modification      | Obsolète → Attachée → Obsolète | Conforme                                |

## 8. Essai de propriété (R09)

10 000 séquences de 20 modifications aléatoires, graines 1 à 10 000,
5 ancres par séquence, vérification après chaque modification.

| Mesure                                      | Valeur  |
| ------------------------------------------- | ------- |
| Modifications effectives                    | 173 529 |
| Vérifications « pas de fausse alerte » (I3) | 459 637 |
| Passages devenus « À résoudre »             | 350     |
| Retours à « Attachée » (annuler / rétablir) | 1 424   |
| Glisser-déposer suivis sans perte           | 322     |
| Violations I1, I2, I3, I4                   | **0**   |

États finals des 50 000 ancres : 9 956 attachées, 21 340 obsolètes,
18 393 orphelines, 311 à résoudre. La forte proportion d'obsolètes et
d'orphelines est voulue : 20 modifications aléatoires sur un texte court
touchent presque toujours les passages annotés.

## 9. Contre-épreuves (mutations)

Chaque garde-fou a été retiré volontairement du code, puis la campagne
du prototype relancée.

| Mutation                                           | Essais en échec                                               |
| -------------------------------------------------- | ------------------------------------------------------------- |
| Sans vérification de la citation                   | 7 de référence (M09, M10, M12–M14, M25, M30) + 4 de propriété |
| Sans exigence d'unicité                            | M23 + 4 de propriété (193 séquences en violation)             |
| Recherche dans tout le texte, pas seulement inséré | M25 + 4 de propriété (1 180 séquences)                        |
| Sans limite de zone (bloc et successeurs)          | M24                                                           |
| Sans contrôle de profondeur d'historique           | Aucun (garde-fou redondant, voir § 10)                        |
| Sans contrôle d'égalité du document                | Aucun (garde-fou redondant, voir § 10)                        |
| Sans aucun des deux                                | Essai de propriété en erreur                                  |

## 10. Écarts par rapport au protocole

- **Précisions 1.1**, validées par l'auteur le 26/12/2026 : recherche
  limitée au texte inséré par la même transaction, retour par annuler
  uniquement sur l'opération exacte, reformulation de M21, M23 et M24.
- **Séquence minimale** : en cas d'échec, l'essai donne la graine et la
  séquence complète (20 modifications au plus), sans réduction
  automatique ; suffisant pour reproduire.
- **Deux garde-fous redondants** pour le retour par annuler (profondeur
  d'historique et égalité du document) : chacun suffit dans les essais ;
  ils sont gardés ensemble par prudence (l'historique est limité à
  100 étapes, au-delà la profondeur seule ne serait plus fiable).
- Le contexte (`prefix`, `suffix`) est enregistré mais ne sert pas à la
  résolution automatique : il servira à l'affichage et au réattachement
  manuel en L12.

## 11. Anomalies

Aucune anomalie ouverte. Deux défauts trouvés et corrigés pendant la
mise au point, avant livraison, grâce à l'essai de propriété :

1. Après « annuler », une ancre pouvait se rattacher à une phrase
   identique voisine quand le texte se répète. Corrigé : le retour se
   fait uniquement par l'opération qui défait exactement la disparition.
2. Deux copies collées côte à côte étaient vues comme un seul extrait et
   l'ambiguïté passait inaperçue. Corrigé : chaque insertion est
   examinée séparément.

## 12. Limitations

- Prototype sans écran ni stockage : l'intégration (notes,
  commentaires, base de données, réattachement manuel) relève de L12.
- Une ancre couvre un seul bloc (modèle du cahier) ; une sélection sur
  plusieurs blocs sera découpée en L12.
- Couper puis coller en deux temps laisse l'ancre orpheline (choix de
  sécurité) ; l'auteur la réattachera à la main.
- La zone de recherche s'arrête à la fin de la scène.
- Corpus fictif court et répétitif ; pas de texte réel (règle du projet).

## 13. Conclusion et décision proposée

Les hypothèses H1 à H5 sont confirmées. Tous les critères CRIT-01 à
CRIT-07 sont conformes sur le PC Windows de référence et en intégration
continue. Aucune ancre ne s'est jamais rattachée seule à un autre
passage.

Décision : **accepté** — le modèle d'ancre et la règle stricte 1.1 sont
retenus pour L12 (notes et commentaires). Réception prononcée par
l'auteur le 26/12/2026 (décision D59).

Mise à jour de la matrice (`…_2026-12-26_L11.xlsx`) :

- Prototypes, ligne 07 : Validé, preuve `prototypes/poc-07-anchors/docs/results.md`,
  mesures ci-dessus, décision avec la date de réception ;
- REQ-FUN-028.04 et TEST-028.04 : En cours (prototype conforme ;
  validés à l'intégration en L12) ;
- Lots : ajout de L11 ;
- Décisions : D59 (D57 et D58 restent réservées à la réception du lot L10).

## 14. Historique

| Version | Date       | Objet                                      |
| ------- | ---------- | ------------------------------------------ |
| 1.0     | 26/12/2026 | Création (étape L11.03), soumis à l'auteur |
| 1.1     | 26/12/2026 | Réception par l'auteur, décision D59       |
