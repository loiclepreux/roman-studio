# Clôture du lot L04 — Données et protection

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L04 — Données et protection                                  |
| Version   | V0.1                                                         |
| Date      | 2026-12-15                                                   |
| Branche   | `l04-reception`                                              |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Statut    | Réceptionné par l'auteur le 2026-12-15                       |

## 2. Critère de réception du lot

Plan de pilotage V0.3, § 10 : « Transactions, migrations, intégrité et
protection des fichiers ; premiers tests de récupération ». La matrice
V0.3 affecte 13 exigences au lot ; s'y ajoutent les deux réserves de L03
(REQ-FUN-010.04, REQ-FUN-012.03) et les sujets ARB-07, ARB-11 et ARB-12
reportés par D27.

Décisions de cadrage validées par l'auteur le 2026-12-15 : base dans
`Documents\Roman Studio` ; ARB-12 reporté à L09 (D29) ; découpage en
cinq étapes (données, pannes, fichiers et images, confidentialité,
réception), chaque étape cadrée par des points validés avant toute
construction.

## 3. Étapes réalisées

| Étape   | Objet                                                                        | Commit    | Fusion     |
| ------- | ---------------------------------------------------------------------------- | --------- | ---------- |
| L04.01a | Structure de la base du roman (migrations 2 à 5)                             | `7f6cdb0` | 2026-12-15 |
| L04.01b | Opérations sur les manuscrits (projets, révisions, conflit, annulation)      | `bdbfbc3` | 2026-12-15 |
| L04.01c | RS-DOC v2 (tableau, image, note), annexes d'importation (migration 6)        | `be6528a` | 2026-12-15 |
| L04.02a | Disque plein : message explicite, dernier état conservé                      | `257264b` | 2026-12-15 |
| L04.02b | Copie avant migration, migration interrompue, contrôle au démarrage          | `f17fbd2` | 2026-12-15 |
| L04.03a | Ressources adressées par empreinte, copie en deux temps (migration 7)        | `02dce70` | 2026-12-15 |
| L04.03b | Liens indépendants, effacement confirmé, import d'images par jeton (migr. 8) | `c7eb805` | 2026-12-15 |
| L04.04a | Profils de confidentialité, porte de sortie unique, autorisations (migr. 9)  | `907504d` | 2026-12-15 |
| L04.04b | Journaux expurgés, causes d'erreur journalisées                              | `5f77752` | 2026-12-15 |
| L04.05  | Contrôles de réception sous Windows, dossier de réception                    | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreintes SHA-256,
testée sous Windows par l'auteur (lint, types, tests unitaires, essais de
bout en bout), puis fusionnée dans `main` en avance rapide (`--ff-only`).
Chaque protection a été vérifiée par mutation : la retirer fait échouer
au moins un test.

## 4. Résultats observés

| Critère                                   | Résultat                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Transactions et migrations                | 9 migrations, empreintes gelées ; copie vérifiée avant migration                                  |
| Intégrité                                 | Contrôle au démarrage en lecture seule ; base abîmée jamais modifiée                              |
| Protection des fichiers                   | Images par empreinte, copie en deux temps, effacement seulement confirmé                          |
| Premiers tests de récupération            | Arrêt brutal à chaque migration, pendant la copie avant migration et pendant l'import d'une image |
| Exigences du lot                          | 15 conformes, 0 réserve, 0 non conforme                                                           |
| Contrôle complet sous Windows (`5f77752`) | 1 457 réussis, 1 ignoré, 1 échec intermittent hors périmètre (L03-C10)                            |
| Essais de bout en bout sous Windows       | 22 réussis                                                                                        |
| Application empaquetée                    | CONFORME (`check:packaged`, schéma 9)                                                             |
| Réseau au niveau du système               | CONFORME, aucune connexion externe sur 60 s (`check:network`)                                     |

Le détail par exigence et les preuves sont dans
`docs/project/l04-acceptance.md`.

## 5. Constats techniques du lot

| Réf.   | Constat                                                                                                                                                                                                         | Suite donnée                                                                                                |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| L04-C1 | Le nom de dossier `manuscripts/` est ignoré par Git et par le contrôle des fichiers sensibles : un paquet portant ce nom n'aurait jamais été versionné.                                                         | Paquet nommé `packages/writing`.                                                                            |
| L04-C2 | Disque plein : SQLite annule toute la transaction, point de sauvegarde compris ; l'annulation du point de sauvegarde échouait alors (« no such savepoint ») et masquait la vraie cause.                         | Annulation seulement si une transaction est encore ouverte ; test sur une base bornée.                      |
| L04-C3 | Le journal pouvait bloquer une réponse s'il ne parvenait pas à écrire (disque plein).                                                                                                                           | Écriture tolérante ; entrées perdues comptées.                                                              |
| L04-C4 | Une migration dont le texte dépend d'une constante du code change d'empreinte si la constante change : la base de l'auteur ne s'ouvrirait plus. La migration 7 cite la liste des types d'images de cette façon. | Test d'empreintes gelées des 9 migrations ; listes écrites en toutes lettres dans les migrations suivantes. |
| L04-C5 | Sous Windows, des dossiers créés dans `.git\objects` n'héritaient plus du droit d'écriture : commits refusés (« Permission denied ») à plusieurs reprises.                                                      | Héritage rétabli (`icacls /inheritance:e`, puis droit complet) ; problème non reproduit ensuite.            |
| L04-C6 | Le contrôle d'intégrité au démarrage (`quick_check`) parcourt toute la base : sa durée croîtra avec la taille des manuscrits.                                                                                   | À mesurer avec les corpus du lot L06 et le budget de démarrage.                                             |
| L04-C7 | Base abîmée au démarrage : la fenêtre d'erreur attend un clic, ce qui empêche un essai de bout en bout automatique.                                                                                             | Cas prouvé sur la fonction d'ouverture et sur les messages (`db/startup`, `desktop/startupMessages`).       |
| L04-C8 | L'intermittence L03-C10 de POC-14A s'est reproduite une fois pendant le contrôle complet du 2026-12-15 (fichier `interruptions.test.ts`), puis 12 réussites sur 12 à la relance.                                | Reste ouverte (L03-C10) ; correction du banc de test à décider par l'auteur.                                |
| L04-C9 | Pendant `check:packaged`, Chromium journalise de nouveau « Failed to grant sandbox access » sur ses caches temporaires.                                                                                         | Sans effet sur les contrôles ; suivi avec L03-C11 (POC-13 complet).                                         |

## 6. Décisions prises pendant le lot

**D29** — ARB-12 (post-traitement DOCX déterministe, si l'empreinte
binaire est exigée) concerne l'exportation et non les données : il est
reporté au lot L09 (« Exportation et distribution »). ARB-07 (RS-DOC v2)
et ARB-11 (annexes d'importation, migration 6) ont été réalisés en
L04.01c. Validée par l'auteur le 2026-12-15.

## 7. Points reportés aux lots suivants

| Origine                    | Point                                                                   | Lot cible              |
| -------------------------- | ----------------------------------------------------------------------- | ---------------------- |
| ARB-12 (D29)               | Post-traitement DOCX déterministe                                       | L09                    |
| Interface                  | Écrans : import d'images, profil de confidentialité, autorisations      | L05                    |
| REQ-FUN-071.01 (précision) | Différences fines entre les profils standard, privé et confidentiel     | V0.3                   |
| REQ-FUN-071.04 (précision) | Application aux extensions, quand elles existeront                      | Lot des extensions     |
| L04-C6                     | Durée du contrôle d'intégrité sur de gros manuscrits                    | L06                    |
| Restauration               | Restauration d'une copie avant migration, avec accord de l'auteur (A18) | L08                    |
| L03-C10 (L04-C8)           | Banc de test POC-14A                                                    | À décider par l'auteur |

Points de L03 soldés par ce lot : réserves REQ-FUN-010.04 (disque plein)
et REQ-FUN-012.03 (réindexation réelle) ; ARB-07 et ARB-11 (D27).

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte, aucune réserve. L'application gère
désormais projets, manuscrits, révisions, images et confidentialité par
ses commandes, mais n'a pas encore d'écran de rédaction : elle n'est pas
utilisable par l'auteur et n'est pas distribuée.

## 9. Décision de réception

**D30** — Lot L04 réceptionné par l'auteur le 2026-12-15 : 15 exigences
conformes, sans réserve ; contrôle complet sous Windows sur `5f77752`
(1 457 essais réussis, 1 échec intermittent hors périmètre, L03-C10),
22 essais de bout en bout, application empaquetée et vérification réseau
conformes. Les points du § 7 sont reportés aux lots indiqués.

## 10. Prochaine étape

Lot L05 — Interface et design system (« Royal Midnight »), avec les
écrans des fonctions livrées par L04 (§ 7).
