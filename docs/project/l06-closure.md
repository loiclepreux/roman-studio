# Clôture du lot L06 — Projets, manuscrits et éditeur

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L06 — Projets, manuscrits et éditeur (matrice : « Atelier écriture »)     |
| Version   | V0.1                                                                      |
| Date      | 2026-12-17                                                                |
| Branche   | `l06-reception`                                                           |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-16) |
| Statut    | Réceptionné par l'auteur le 2026-12-17                                    |

## 2. Critère de réception du lot

Plan de pilotage V0.3 : vie des ouvrages et atelier d'écriture. La
matrice V0.3 affecte 15 exigences au lot, toutes en V0.1, dont 4 en
priorité P0 (suppression confirmée, identifiants de blocs,
enregistrement automatique, états durable et erreur).

Choix de cadrage de l'auteur (2026-12-16, décision D34) : une scène
ouverte à la fois, défilement continu, enregistrement automatique
2 secondes après la dernière frappe, suppression définitive seulement
après avoir retapé le titre. Le lot a été découpé en six étapes, chacune
cadrée par des points validés avant toute construction.

## 3. Étapes réalisées

| Étape  | Objet                                                                          | Commit    | Fusion     |
| ------ | ------------------------------------------------------------------------------ | --------- | ---------- |
| L06.01 | Vie des ouvrages : roman ou nouvelle, modifier, dupliquer, archiver, corbeille | `342e8bb` | 2026-12-16 |
| L06.02 | Éditeur de scène : plan du roman, texte riche, raccourcis, identifiants        | `61bb3fe` | 2026-12-16 |
| L06.03 | Enregistrement automatique et états d'enregistrement                           | `a61ff96` | 2026-12-16 |
| L06.04 | Structure : scinder, fusionner, déplacer, statuts, verrou de chapitre          | `cc1a281` | 2026-12-17 |
| L06.05 | Tableaux, images et notes dans l'éditeur                                       | `c341624` | 2026-12-17 |
| L06.06 | Contrôles de réception sous Windows, dossier de réception                      | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreintes SHA-256,
testée sous Windows par l'auteur, puis fusionnée dans `main` en avance
rapide. Chaque protection a été vérifiée par mutation : la retirer fait
échouer au moins un test (34 mutations, toutes détectées).

## 4. Résultats observés

| Critère                                   | Résultat                                                              |
| ----------------------------------------- | --------------------------------------------------------------------- |
| Éditeur                                   | Paquet `packages/editor` : Tiptap limité au format RS-DOC, sans perte |
| Base de données                           | Migrations 10 « ouvrages » et 11 « verrous » ; schéma 11              |
| Accessibilité                             | axe-core sans violation sur chaque écran et fenêtre testés            |
| Exigences du lot                          | 15 conformes, aucune réserve                                          |
| Contrôle complet sous Windows (`c341624`) | 1 574 réussis, 1 ignoré, 0 échec                                      |
| Essais de bout en bout sous Windows       | 72 réussis                                                            |
| Application empaquetée                    | CONFORME (`check:packaged`, schéma 11)                                |
| Réseau au niveau du système               | CONFORME, aucune connexion externe sur 60 s (`check:network`)         |

Le détail par exigence et les preuves sont dans
`docs/project/l06-acceptance.md`.

## 5. Constats techniques du lot

| Réf.   | Constat                                                                                                                                                                                                 | Suite donnée                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| L06-C1 | Sous Windows, couper le processus principal d'Electron laisse vivre ses processus enfants (rendu, GPU) ; ils gardent le verrou d'instance unique et la relance se ferme aussitôt (code 0).              | Le lanceur d'essais coupe tout l'arbre de processus (`taskkill /T /F`), ce qui reste une coupure brutale. L'application n'est pas en cause. |
| L06-C2 | Sous Windows, Ctrl+Alt équivaut à AltGr : AltGr+à (« @ ») déclencherait Ctrl+Alt+0, et en AZERTY Ctrl+Alt+chiffre ne donne pas le chiffre attendu.                                                      | Raccourcis lus sur la touche physique (`event.code`) ; AltGr ignoré. Vérifié par l'auteur sur son clavier.                                  |
| L06-C3 | L'annulation de Tiptap regroupe les modifications à moins de 500 ms d'écart.                                                                                                                            | Comportement normal ; les essais automatiques marquent une pause réaliste entre deux modifications.                                         |
| L06-C4 | L'antivirus tiers bloque encore par intermittence `git add` et `git commit` (suite de L05-C2) ; une première livraison a envoyé une branche vide parce que les commandes ne s'arrêtaient pas à l'échec. | Commandes enchaînées pour s'arrêter au premier échec, relances plus nombreuses, contrôle `git fsck` avant chaque fusion.                    |
| L06-C5 | Le prototype POC-14A a échoué une fois par dépassement de délai pendant un contrôle complet sur le poste de développement, puis a réussi seul.                                                          | Instabilité déjà connue (L03-C10), hors périmètre ; non reproduite sous Windows pendant la réception.                                       |

## 6. Décisions prises pendant le lot

**D34** — Cadrage de l'éditeur par l'auteur (2026-12-16) : une scène
ouverte à la fois, défilement continu, enregistrement automatique
2 secondes après la dernière frappe (ainsi qu'au changement de scène ou
d'atelier et à la fermeture), suppression définitive seulement après
avoir retapé le titre.

**D35** — Verrou de chapitre enregistré dans chaque révision (migration
11, colonne `revision_chapters.locked`) et refusé par le domaine : toute
modification d'un chapitre verrouillé, de son texte ou de ses scènes est
rejetée, même envoyée directement. Restent permis : déplacer le chapitre,
en ajouter un autre, le déverrouiller.

**D36** — Notes placées seulement là où RS-DOC les admet (paragraphe de
premier niveau ou de tableau) ; images insérées seulement si rattachées
au roman, avec un texte alternatif obligatoire ; la fenêtre ne reçoit
jamais de chemin de fichier (`assets:read` en data: URL).

## 7. Points reportés aux lots suivants

| Origine           | Point                                                                     | Lot cible     |
| ----------------- | ------------------------------------------------------------------------- | ------------- |
| REQ-FUN-028.03    | Synopsis et point de vue de scène                                         | Après la V0.1 |
| REQ-FUN-028.04    | Ancres persistantes (commentaires) ; les identifiants stables y préparent | Après la V0.1 |
| REQ-FUN-029.02    | Créer des fusions de cases dans un tableau                                | À décider     |
| RS-DOC            | Modifier les changements de scène et sauts de page                        | L09 (export)  |
| Images            | Détacher une image d'un roman quand elle n'apparaît plus dans le texte    | À décider     |
| L05-C3 et L03-C10 | Failles et instabilité des prototypes                                     | À décider     |

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte, aucune réserve. On peut désormais
écrire dans l'application : créer des romans et des nouvelles, les
organiser en chapitres et scènes, les mettre en forme, y insérer
tableaux, images et notes ; le texte est enregistré automatiquement et
retrouvé après une coupure.

## 9. Décision de réception

**D33** — Lot L06 réceptionné par l'auteur le 2026-12-17 : 15 exigences
conformes, sans réserve ; contrôle complet sous Windows sur `c341624`
(1 574 essais réussis, aucun échec), 72 essais de bout en bout,
application empaquetée et vérification réseau conformes.

## 10. Prochaine étape

Lot L07 — Importation Word et recherche.
