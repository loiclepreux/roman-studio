# Clôture du lot L03 — Socle applicatif et noyau

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L03 — Socle applicatif et noyau                              |
| Version   | V0.1                                                         |
| Date      | 2026-12-14                                                   |
| Branche   | `l03-acceptance`                                             |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Statut    | Réceptionné par l'auteur le 2026-12-14                       |

## 2. Critère de réception du lot

Plan de pilotage V0.3, § 10 : « Fenêtre Electron, IPC sécurisé et noyau
minimal testés ». La matrice V0.3 affecte 23 exigences au lot (feuille
« Exigences »).

## 3. Étapes réalisées

| Étape   | Objet                                                                | Commit(s)                | Fusion     |
| ------- | -------------------------------------------------------------------- | ------------------------ | ---------- |
| L03.01  | Paquet partagé RS-DOC v1 (`packages/shared`), compatible POC-03A     | `7ec596b`                | 2026-12-13 |
| L03.02  | Noyau (`packages/core`), enveloppe A13, frontières d'import          | `5e2bbcb`                | 2026-12-13 |
| L03.03  | Persistance SQLite (`packages/database`), unité de travail, outbox   | `acdcc94`, `af644e6`     | 2026-12-13 |
| L03.04a | Application de bureau sécurisée (fenêtre, preload, IPC, hors réseau) | `e0fb9a9`                | 2026-12-14 |
| L03.04b | Jetons de fichier et worker isolé                                    | `dbeeba7`                | 2026-12-14 |
| L03.05  | Application empaquetée, vérification réseau, dossier de réception    | branche `l03-acceptance` | —          |

Chaque étape a été cadrée par des décisions validées par l'auteur avant
toute construction, livrée fichier par fichier avec empreintes SHA-256,
testée sous Windows par l'auteur, puis fusionnée dans `main` en avance
rapide (`--ff-only`).

## 4. Résultats observés

| Critère                                   | Résultat                                                        |
| ----------------------------------------- | --------------------------------------------------------------- |
| Fenêtre Electron                          | Fenêtre sandboxée, servie par `app://roman-studio`, CSP stricte |
| IPC sécurisé                              | Canal unique, expéditeur vérifié, enveloppe A13 validée par Zod |
| Noyau minimal testé                       | Commandes, transactions, outbox, tâches, registre de modules    |
| Exigences du lot                          | 21 conformes, 2 conformes avec réserve, 0 non conforme          |
| Contrôle complet sous Windows (`dbeeba7`) | 1 327 essais réussis                                            |
| Essais de bout en bout sous Windows       | 17 réussis                                                      |
| Application empaquetée                    | CONFORME (`check:packaged`)                                     |
| Réseau au niveau du système               | CONFORME, aucune connexion externe sur 60 s (`check:network`)   |

Le détail par exigence et les preuves sont dans
`docs/project/l03-acceptance.md`.

## 5. Constats techniques du lot

| Réf.    | Constat                                                                                                                                                                                                                                   | Suite donnée                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| L03-C1  | Le test CONF-008/009 de POC-01A signale tout dossier temporaire créé pendant le contrôle complet.                                                                                                                                         | Règle : tout dossier temporaire de test commence par `rs-poc`.                        |
| L03-C2  | Sous Node.js, `new URL('app://x').origin` vaut `null`, comme pour `file:` : comparer les origines aurait fait confiance à `file://`.                                                                                                      | Comparaison explicite du schéma et de l'hôte ; test de non-régression.                |
| L03-C3  | Sous Windows, un chemin d'application terminé par `\` empêche Playwright de prendre la main sur Electron.                                                                                                                                 | Chemin calculé sans séparateur final dans `e2e/launch.ts`.                            |
| L03-C4  | Dans un `utilityProcess` d'Electron 45, l'option `--permission` de Node est acceptée puis ignorée, sans message.                                                                                                                          | Worker lancé avec Electron en mode Node (`ELECTRON_RUN_AS_NODE`), où elle s'applique. |
| L03-C5  | Le modèle de permissions de Node 24 ne bloque pas le réseau.                                                                                                                                                                              | Le code des workers n'importe aucun module ; contrôlé par un test.                    |
| L03-C6  | Sous Windows, libuv recopie dans tout processus lancé une liste fixe de variables du système (`PATH`, `TEMP`, `USERNAME`, `USERPROFILE`…).                                                                                                | Aucune n'est un secret ; le test refuse toute autre variable.                         |
| L03-C7  | Dans l'application empaquetée, le modèle de permissions refuse la lecture de l'archive `app.asar` : le worker échouait.                                                                                                                   | Worker sorti de l'archive (`asarUnpack`), lancé depuis `app.asar.unpacked`.           |
| L03-C8  | Le worker exige que le fusible RunAsNode d'Electron reste actif dans l'application installée (déconseillé par les guides de durcissement : `Roman Studio.exe` peut alors servir de moteur Node à qui dispose déjà de la session).         | Risque accepté (validation du 2026-12-14) ; à reconsidérer à POC-13 complet.          |
| L03-C9  | Tentatives vers `redirector.gvt1.com` observées pendant le contrôle complet, qui ne lance jamais Roman Studio : elles viennent des moteurs Chromium des prototypes.                                                                       | Roman Studio : correcteur orthographique désactivé, aucune connexion mesurée.         |
| L03-C10 | INT-006, INT-007 et INT-009 de POC-14A ont échoué ponctuellement sous forte charge (`0xC0000005`), puis réussi 6 fois sur 6, sur `main` comme sur la branche. Cause probable : arrêt simulé pendant la fermeture du thread de validation. | Correction du banc de test POC-14A à proposer séparément (prototype réceptionné).     |
| L03-C11 | Avec un dossier de données dans `%TEMP%`, l'application empaquetée journalise des erreurs Chromium « Failed to grant sandbox access » sur ses caches. Sans effet sur les contrôles.                                                       | À observer avec le dossier de données réel lors de POC-13 complet.                    |

## 6. Décision prise pendant le lot

**D27** — Les sujets ARB-07 (RS-DOC v2 : tableaux, images, notes), ARB-11
(migration S7 `annexes`) et ARB-12 (post-traitement DOCX déterministe, si
l'empreinte binaire est exigée), affectés à L03 par la clôture de L02
(`l02-closure.md`, § 5), concernent les données des manuscrits et non le
socle. Ils sont reportés au lot L04 (« Données et protection »), avec les
tables métier S1 à S6. Proposée le 2026-12-14 et validée par l'auteur.

## 7. Points reportés aux lots suivants

| Origine                      | Point                                                                           | Lot cible              |
| ---------------------------- | ------------------------------------------------------------------------------- | ---------------------- |
| REQ-FUN-010.04 (réserve)     | Disque plein simulé : `SQLITE_FULL` → `IO_ERROR`, jamais de faux « enregistré » | L04                    |
| REQ-FUN-012.03 (réserve)     | Réindexation ciblée sur les index réels (blocs, recherche)                      | L04                    |
| ARB-07, ARB-11, ARB-12 (D27) | RS-DOC v2, migration S7, post-traitement DOCX                                   | L04                    |
| L03-C8, L03-C11              | Fusible RunAsNode ; erreurs de sandbox Chromium avec le dossier réel            | POC-13 complet (V1.0)  |
| L03-C10                      | Banc de test POC-14A (INT-006)                                                  | À décider par l'auteur |

Points de L02 soldés par ce lot : ARB-04 (arborescence `apps/`,
`packages/`, schéma RS-DOC dans `packages/shared`) et ECT-011
(validation Zod de l'IPC).

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte. Deux exigences sont conformes avec
réserve (§ 7). L'application reste un socle : elle ne gère encore ni
projet ni manuscrit, et n'est pas distribuée.

## 9. Décision de réception

**D28** — Lot L03 réceptionné par l'auteur le 2026-12-14, après le
contrôle complet conforme sous Windows sur la branche `l03-acceptance`
(1 328 essais réussis). Les deux réserves (REQ-FUN-010.04, REQ-FUN-012.03)
et les points du § 7 sont reportés aux lots indiqués.

## 10. Prochaine étape

Lot L04 — Données et protection (plan de pilotage, § 10 : « Transactions,
migrations, intégrité et protection des fichiers ; premiers tests de
récupération »), avec les points reportés du § 7.
