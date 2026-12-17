# Clôture du lot L07 — Importation Word et recherche

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L07 — Importation Word et recherche (matrice : « Import et recherche »)   |
| Version   | V0.1                                                                      |
| Date      | 2026-12-17                                                                |
| Branche   | `l07-reception`                                                           |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-17) |
| Statut    | Réceptionné par l'auteur le 2026-12-17                                    |

## 2. Critère de réception du lot

Plan de pilotage V0.3 : importation Word et recherche. La matrice V0.3
affecte 8 exigences au lot, toutes en V0.1, dont 2 en priorité P0
(copie immuable du DOCX, import en zone d'attente).

Choix de cadrage de l'auteur (2026-12-17, décision D38) : reprendre le
prototype POC-01A ; Titre 1 = chapitre, Titre 2 = scène ; toujours un
nouveau roman ; recherche dans tout le roman, remplacement cas par cas.
Le lot a été découpé en six étapes, chacune cadrée par des points
validés avant toute construction.

## 3. Étapes réalisées

| Étape  | Objet                                                                     | Commit    | Fusion     |
| ------ | ------------------------------------------------------------------------- | --------- | ---------- |
| L07.01 | Paquet `packages/import` et worker « docx » isolé                         | `633f8ba` | 2026-12-17 |
| L07.02 | Zone d'attente, copie immuable, confirmation et annulation (migration 12) | `15e8761` | 2026-12-17 |
| L07.03 | Écran d'importation dans la Bibliothèque, rapport avant décision          | `c6df799` | 2026-12-17 |
| L07.04 | Rechercher dans tout le roman (FTS5, Ctrl+Maj+F)                          | `6200258` | 2026-12-17 |
| L07.05 | Remplacement prévisualisé, cas par cas                                    | `a85e3b6` | 2026-12-17 |
| L07.06 | Contrôles de réception sous Windows, dossier de réception                 | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreinte SHA-256,
testée sous Windows par l'auteur, puis fusionnée dans `main` en avance
rapide. Chaque protection a été vérifiée par mutation : la retirer fait
échouer au moins un test.

## 4. Résultats observés

| Critère                                   | Résultat                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| Importation                               | Worker isolé (sans réseau, disque ni processus), rapport avant décision    |
| Base de données                           | Migration 12 « importations » ; schéma 12                                  |
| Recherche                                 | 150 000 mots : 179 ms (mot rare), 515 ms (mot fréquent) sous Windows       |
| Accessibilité                             | axe-core sans violation sur l'import, la recherche et le remplacement      |
| Exigences du lot                          | 8 conformes, aucune réserve                                                |
| Contrôle complet sous Windows (`a85e3b6`) | 1 656 réussis, 1 ignoré, 0 échec                                           |
| Essais de bout en bout sous Windows       | 95 réussis                                                                 |
| Application empaquetée                    | CONFORME (`check:packaged`, schéma 12, worker « docx » hors de `app.asar`) |
| Réseau au niveau du système               | CONFORME, aucune connexion externe sur 60 s (`check:network`)              |

Le détail par exigence et les preuves sont dans
`docs/project/l07-acceptance.md`.

## 5. Constats techniques du lot

| Réf.   | Constat                                                                                                                                                                                                                             | Suite donnée                                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| L07-C1 | Pendant `check:packaged`, Chromium signale par moments le redémarrage de son service réseau interne (vu deux fois, en L07.04 et L07.05), dans le profil temporaire de l'essai.                                                      | Contrôles restés CONFORMES, aucune connexion externe. À surveiller : s'il revient avec un échec, il sera étudié.                     |
| L07-C2 | L'essai « archiver puis désarchiver » (L06) échouait une fois sur six : après un changement de vue, la Bibliothèque montrait un instant l'ancienne liste.                                                                           | Corrigé dans l'écran (L07.05) : la liste est vidée dès le clic ; 10 essais sur 10 ensuite.                                           |
| L07-C3 | Trois comportements de l'écran ne sont vérifiés que par relecture du code : le message après 30 minutes d'attente, l'annulation quand la fenêtre est fermée pendant l'analyse, la fenêtre impossible à fermer pendant « Importer ». | Le refus côté domaine (attente expirée, annulation) est, lui, couvert par des essais. Un essai d'écran pourra être ajouté si besoin. |
| L07-C4 | Limites connues de la recherche : seuls les accents des lettres latines sont ignorés, comme dans l'index FTS5 ; au-delà de 1 000 occurrences, seules les 1 000 premières sont affichées.                                            | Conforme au périmètre V0.1. Recherche approchée, phonétique, par expression (033.02) et dans l'historique (033.03) en V0.2 et V0.3.  |
| L07-C5 | Une occurrence qui contient un appel de note ne peut pas être remplacée automatiquement : la remplacer effacerait la note.                                                                                                          | Signalée dans l'aperçu (« à remplacer à la main ») et refusée par le domaine.                                                        |

Constats antérieurs toujours ouverts : L06-C4 (antivirus et `git`,
contourné par des relances enchaînées), L05-C3 et L03-C10 (prototypes).

## 6. Décisions prises pendant le lot

**D38** — Règles d'importation (2026-12-17) : toujours un nouveau roman ;
Titre 1 = chapitre, Titre 2 = scène, texte avant le premier titre dans
« Début » ; copie de l'original dans `sources/`, nommée par son empreinte
SHA-256, en lecture seule ; attente de 30 minutes au plus ; refus en cas
d'anomalie bloquante ; choix obligatoire pour les modifications suivies ;
roman non ouvert automatiquement après l'import.

**D39** — Règles de recherche (2026-12-17) : tout le roman ouvert,
chapitres verrouillés compris ; mots entiers, sans tenir compte des
majuscules ni des accents par défaut, apostrophes confondues ; titres,
notes, tableaux et légendes compris ; 1 000 résultats affichés au plus ;
texte en cours enregistré avant chaque recherche ; Ctrl+Maj+F.

**D40** — Règles de remplacement (2026-12-17) : aperçu avant tout, rien
de coché d'avance ; nouveau texte tel que tapé, avec la mise en forme du
premier caractère remplacé ; « Remplacer par » vide supprime ; chapitres
verrouillés et passages contenant un appel de note exclus ; une seule
révision, refusée si le texte a changé depuis l'aperçu ; « Annuler ce
remplacement » par restauration, dans une nouvelle version.

## 7. Points reportés aux lots suivants

| Origine           | Point                                                                   | Lot cible    |
| ----------------- | ----------------------------------------------------------------------- | ------------ |
| REQ-FUN-031.04    | Comparaison à trois versions lors d'une réimportation                   | V0.6         |
| REQ-FUN-002.04    | Aperçu graphique précoce (marges) à l'import                            | V0.5         |
| REQ-FUN-033.02/03 | Recherche approchée, phonétique, par expression, dans l'historique      | V0.2 et V0.3 |
| Recherche         | Rechercher dans plusieurs ouvrages à la fois                            | À décider    |
| Historique        | Consulter et restaurer les versions (dont celles d'avant remplacement)  | L08          |
| L07-C3            | Essais d'écran pour l'attente expirée et la fermeture pendant l'analyse | À décider    |
| L05-C3 et L03-C10 | Failles et instabilité des prototypes                                   | À décider    |

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte, aucune réserve. On peut désormais
importer un document Word en lisant d'abord le rapport de ce qui sera
gardé, perdu ou exclu, rechercher un mot dans tout le roman et le
remplacer cas par cas, avec retour en arrière possible. Les vrais
manuscrits restent interdits jusqu'à la réception des sauvegardes (L08)
et des exportations (L09).

## 9. Décision de réception

**D37** — Lot L07 réceptionné par l'auteur le 2026-12-17 : 8 exigences
conformes, sans réserve ; contrôle complet sous Windows sur `a85e3b6`
(1 656 essais réussis, aucun échec), 95 essais de bout en bout,
application empaquetée et vérification réseau conformes, essai manuel
d'import, de recherche et de remplacement par l'auteur.

## 10. Prochaine étape

Lot L08 — Révisions, sauvegardes et récupération.
