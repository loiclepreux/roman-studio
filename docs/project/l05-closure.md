# Clôture du lot L05 — Interface et design system

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L05 — Interface et design system (Royal Midnight)            |
| Version   | V0.1                                                         |
| Date      | 2026-12-16                                                   |
| Branche   | `l05-reception`                                              |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Statut    | Réceptionné par l'auteur le 2026-12-16                       |

## 2. Critère de réception du lot

Plan de pilotage V0.3 : interface et design system Royal Midnight. La
matrice V0.3 affecte 16 exigences au lot.

Choix de cadrage de l'auteur (2026-12-15) : composants Radix UI, contrôle
automatique axe-core, reprise de session proposée à l'accueil (rien ne
s'ouvre d'office), assistant de premier lancement et logo provisoire
inclus. Chaque étape a été cadrée par des points validés avant toute
construction.

## 3. Étapes réalisées

| Étape  | Objet                                                          | Commit    | Fusion     |
| ------ | -------------------------------------------------------------- | --------- | ---------- |
| L05.01 | Jetons Royal Midnight, contraste, composants accessibles       | `cca5d96` | 2026-12-16 |
| L05.02 | Structure de la fenêtre, ateliers, clavier, zoom et logo       | `3e61a84` | 2026-12-16 |
| L05.03 | Bibliothèque, nouveau roman, recherche par titre, roman ouvert | `5bbec0e` | 2026-12-16 |
| L05.04 | Indicateur de sauvegarde, reprise de session, assistant        | `1dba205` | 2026-12-16 |
| L05.05 | Contrôles de réception sous Windows, dossier de réception      | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreintes SHA-256,
testée sous Windows par l'auteur, puis fusionnée dans `main` en avance
rapide. Chaque protection a été vérifiée par mutation : la retirer fait
échouer au moins un test.

## 4. Résultats observés

| Critère                                   | Résultat                                                         |
| ----------------------------------------- | ---------------------------------------------------------------- |
| Design system                             | Paquet `packages/ui` : jetons, composants, styles, logo          |
| Accessibilité                             | axe-core sans violation sur chaque écran testé, et à 200 %       |
| Exigences du lot                          | 16 conformes, plus REQ-FUN-019.02 validée par anticipation (D32) |
| Contrôle complet sous Windows (`1dba205`) | 1 517 réussis, 1 ignoré, 0 échec                                 |
| Essais de bout en bout sous Windows       | 45 réussis                                                       |
| Application empaquetée                    | CONFORME (`check:packaged`, schéma 9)                            |
| Réseau au niveau du système               | CONFORME, aucune connexion externe sur 60 s (`check:network`)    |

Le détail par exigence et les preuves sont dans
`docs/project/l05-acceptance.md`.

## 5. Constats techniques du lot

| Réf.   | Constat                                                                                                                                                                                                       | Suite donnée                                                                                                               |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| L05-C1 | Sous Windows, pnpm avait mémorisé `tslib` 2.9.1 comme dépendance facultative ignorée ; devenue obligatoire (Radix), elle n'était pas installée et la construction prenait la 1.14.1. `--force` ne suffit pas. | Installation propre (`node_modules` supprimés). Tout poste mis à jour depuis une ancienne installation peut le rencontrer. |
| L05-C2 | Écritures de Git refusées par intermittence (« Permission denied ») alors que les droits sont corrects ; Defender arrêté : un antivirus tiers analyse les nouveaux fichiers de Git.                           | Commandes Git d'écriture relancées automatiquement ; exclure `.git` de l'analyse reste au choix de l'auteur.               |
| L05-C3 | `pnpm audit` : 3 failles, toutes dans des prototypes réceptionnés (`pdfjs-dist` dans POC-14A ; `minimatch` dans POC-01A et POC-05). Aucune dans l'application.                                                | À traiter avec la décision sur les prototypes (voir L03-C10).                                                              |
| L05-C4 | La fenêtre de dialogue Radix insère une feuille de style (blocage du défilement), refusée par la politique de sécurité.                                                                                       | Code aléatoire par chargement (`style-src 'nonce-…'`) ; une feuille sans code reste bloquée ; scripts inchangés.           |
| L05-C5 | axe-core ouvre un nouvel onglet pour certaines vérifications, ce qu'Electron refuse.                                                                                                                          | Mode sans nouvel onglet (`setLegacyMode`).                                                                                 |
| L05-C6 | Les touches simulées par Playwright n'atteignent pas le gestionnaire de raccourcis du processus principal (zoom).                                                                                             | Essai du zoom par de vraies frappes (`sendInputEvent`).                                                                    |

## 6. Décisions prises pendant le lot

**D32** — REQ-FUN-019.02 (navigation entre ateliers, projet courant
conservé), de version cible V0.2 et sans lot, a été prouvée pendant L05
(`e2e/library`). Elle est validée par anticipation et rattachée au lot
L05 ; sa version cible reste V0.2. Décision de l'auteur du 2026-12-16.

## 7. Points reportés aux lots suivants

| Origine                    | Point                                                             | Lot cible |
| -------------------------- | ----------------------------------------------------------------- | --------- |
| Bibliothèque               | Renommage et corbeille des romans                                 | L06       |
| REQ-FUN-019.03             | Indicateur de sauvegarde branché sur l'éditeur                    | L06       |
| REQ-FUN-017.03 (précision) | Comparaison des fichiers exportés après changement de thème       | L09       |
| Réglages                   | Choix du profil de confidentialité et des autorisations à l'écran | À décider |
| L05-C3                     | Failles des prototypes                                            | À décider |

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte, aucune réserve. L'application a ses
premiers écrans (bibliothèque, ateliers, réglages) mais pas encore
d'éditeur : on ne peut pas encore y écrire.

## 9. Décision de réception

**D31** — Lot L05 réceptionné par l'auteur le 2026-12-16 : 16 exigences
conformes, plus REQ-FUN-019.02 validée par anticipation (D32) ; contrôle
complet sous Windows sur `1dba205` (1 517 essais réussis, aucun échec),
45 essais de bout en bout, application empaquetée et vérification réseau
conformes.

## 10. Prochaine étape

Lot L06 — Projets, manuscrits et éditeur : renommage et corbeille des
romans, puis l'éditeur, branché sur l'indicateur de sauvegarde.
