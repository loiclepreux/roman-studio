# Clôture du lot L09 — Exportation et distribution

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L09 — Exportation et distribution                                         |
| Version   | V0.1                                                                      |
| Date      | 2026-12-19                                                                |
| Branche   | `l09-reception`                                                           |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-18) |
| Statut    | Réceptionné par l'auteur le 2026-12-19                                    |

## 2. Critère de réception du lot

Plan de pilotage V0.3 : exports Word et PDF vérifiés, installation et
désinstallation testées. La matrice V0.3 affecte 6 exigences au lot,
toutes en V0.1.

Choix de cadrage de l'auteur : exports Word et PDF, l'EPUB en V0.5 ;
manuscrit A4 ; styles d'exportation globaux ; installateur par
utilisateur (décisions D49 à D53). Le lot a été découpé en cinq étapes,
chacune cadrée par des points validés avant toute construction.

## 3. Étapes réalisées

| Étape  | Objet                                                           | Commit    | Fusion     |
| ------ | --------------------------------------------------------------- | --------- | ---------- |
| L09.01 | Export Word de la version enregistrée, `packages/export`        | `b549321` | 2026-12-18 |
| L09.02 | Export PDF en manuscrit A4, validateur indépendant              | `7133e08` | 2026-12-19 |
| L09.03 | Écran « Exporter » et styles d'exportation globaux              | `b84674d` | 2026-12-19 |
| L09.04 | Installateur par utilisateur et assistant de premier lancement  | `7ef15cc` | 2026-12-19 |
| L09.05 | Correctif du processus graphique (L09-C2), dossier de réception | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreinte SHA-256,
testée sous Windows par l'auteur, puis fusionnée dans `main` en avance
rapide. Chaque protection a été vérifiée par mutation : la retirer fait
échouer au moins un test.

## 4. Résultats observés

| Critère                             | Résultat                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| Export Word                         | Relu à l'identique par le lecteur de l'importation avant publication                  |
| Export PDF                          | Manuscrit A4, Noto Serif incorporée, relu par pdf.js et pdf-lib dans un worker isolé  |
| Destination                         | Jamais écrasée sans accord ; coupure à chaque étape sans perte ; reprise au démarrage |
| Styles                              | Réglages globaux, pris au moment de « Préparer », identiques en Word et en PDF        |
| Installation                        | Par utilisateur, sans administrateur ; désinstallation sans toucher aux romans        |
| Premier lancement                   | Dossier des romans et second dossier de sauvegarde proposés                           |
| Accessibilité                       | axe-core sans violation sur l'export, les styles et l'assistant ; zoom 200 %          |
| Exigences du lot                    | 6 validées (064.01 pour Word et PDF)                                                  |
| Contrôle complet sous Windows       | 1 909 réussis, 1 ignoré, 0 échec                                                      |
| Essais de bout en bout sous Windows | 138 réussis                                                                           |
| Application empaquetée              | CONFORME (`check:packaged`, 10 contrôles, exports Word et PDF publiés)                |
| Installateur réel                   | CONFORME (`check:installer`), vérification manuelle de l'auteur conforme              |
| Réseau au niveau du système         | CONFORME, aucune connexion externe sur 60 s (`check:network`)                         |

Le détail par exigence et les preuves sont dans
`docs/project/l09-acceptance.md`.

## 5. Constats techniques du lot

| Réf.   | Constat                                                                                                                                                                                                        | Suite donnée                                                                                                                                                                                                                                                                                          |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L09-C1 | Essai de bout en bout de la restauration instable : il lisait la liste des sauvegardes avant son affichage.                                                                                                    | Corrigé en L09.02 : l'essai attend la première ligne de la liste.                                                                                                                                                                                                                                     |
| L09-C2 | Pendant `check:packaged`, le processus graphique de Chromium a planté (« GPU process isn't usable »), 2 passages sur 4 en L09.03 et L09.04. Le cache graphique était alors « utilisé par un autre processus ». | Choix de l'auteur (2026-12-19) : accélération graphique coupée (rendu logiciel), contrôlée par `check:packaged`. Ensuite, 1 plantage sur 7 passages, vérification restée CONFORME. Plus rare, non éliminé ; cause probable : verrouillage des fichiers du cache par l'antivirus. À surveiller en L10. |
| L09-C3 | Écritures de `git` bloquées par l'antivirus à chaque étape (« Permission denied » pendant `git add`).                                                                                                          | Suite de L08-C4. Choix de l'auteur (2026-12-19) : garder les relances enchaînées, sans exclusion dans l'antivirus ; dépôt contrôlé sain (`git fsck`) à chaque fusion.                                                                                                                                 |
| L09-C4 | `check:network` pouvait conclure CONFORME sans aucun relevé : l'option `--executable=` décalait la lecture de la durée, devenue invalide.                                                                      | Corrigé en L09.04 : durée lue hors des options ; aucun relevé signifie désormais non conforme.                                                                                                                                                                                                        |
| L09-C5 | « Annuler » ne pouvait pas interrompre un export : la confirmation occupait la file des commandes, qui bloquait aussi l'enregistrement automatique.                                                            | Corrigé en L09.02 : les commandes longues qui n'écrivent pas en base passent hors de la file (D54) ; interdit aux commandes qui modifient.                                                                                                                                                            |
| L09-C6 | La couverture des caractères de la police était surestimée : « ⁂ », annoncé par la plage déclarée, est absent de Noto Serif.                                                                                   | Corrigé en L09.03 : couverture lue dans les glyphes réels de la police ; séparateur « ⁂ » remplacé par « • • • » (choix de l'auteur).                                                                                                                                                                 |
| L09-C7 | Pendant le contrôle de L09.04, l'essai INT-006 du prototype POC-14A a de nouveau échoué : Chromium s'est planté pendant son arrêt volontaire (`0xC0000005`).                                                   | Suite de L08-C2. Fichier relancé : 12 sur 12 ; passé du premier coup à la réception. Prototype non modifié. Rattaché à L03-C10.                                                                                                                                                                       |

Constats antérieurs toujours ouverts : L08-C3 et L07-C1 (service réseau
interne de Chromium), L05-C3 et L03-C10 (prototypes).

## 6. Décisions prises pendant le lot

**D49** — Formats d'export (2026-12-18) : Word et PDF en V0.1 ; l'EPUB
est reporté à la V0.5.

**D50** — Mise en page du PDF (2026-12-18) : manuscrit A4, police Noto
Serif incorporée.

**D51** — Notes de bas de page en PDF (2026-12-19) : regroupées en fin de
chapitre, adaptation annoncée dans le rapport avant l'export.

**D52** — Styles d'exportation globaux (2026-12-19) : un seul jeu de
réglages pour tous les romans (taille du texte, interligne, tailles des
titres, chapitre sur une nouvelle page, numéros de page, séparateur de
scène parmi « * * * », « # » et « • • • »), pris au moment de
« Préparer ».

**D53** — Installateur par utilisateur (2026-12-19) : installation dans
le profil de l'auteur sans droits d'administrateur, raccourci du bureau
toujours créé, pas de signature de code en V0.1 (avertissement
SmartScreen attendu).

**D54** — Commandes longues hors de la file (2026-12-19) : une commande
qui n'écrit pas en base peut s'exécuter hors de la file des commandes,
pour qu'« Annuler » et l'enregistrement automatique restent possibles ;
interdit aux commandes qui modifient.

**D55** — Dossier des romans (2026-12-19) : choisi au premier lancement
uniquement, avant tout roman ; le choix enregistré l'emporte sur l'option
de lancement `--rs-workspace`.

## 7. Points reportés aux lots suivants

| Origine         | Point                                                                | Lot cible |
| --------------- | -------------------------------------------------------------------- | --------- |
| REQ-FUN-064.01  | Export EPUB                                                          | V0.5      |
| D53             | Signature de code de l'installateur                                  | À décider |
| D55             | Déplacer les romans vers un autre dossier après le premier lancement | À décider |
| L09-C2          | Plantages restants du processus graphique                            | L10       |
| L05-C3, L03-C10 | Failles et instabilité des prototypes (dont L09-C7)                  | À décider |

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte, aucune réserve. On peut désormais
exporter un roman en Word et en PDF, vérifiés avant d'être publiés, sans
jamais écraser un fichier sans accord, et installer puis désinstaller
Roman Studio sans droits d'administrateur et sans toucher aux romans.

Les vrais manuscrits restent interdits tant que les protections du plan
de pilotage (§ 3) ne sont pas vérifiées sur le poste de l'auteur :
chiffrement des disques (BitLocker ou protection équivalente validée),
permissions restrictives, sauvegardes externes protégées, fichiers
temporaires dans un espace protégé. Dans tous les cas, ils restent
interdits dans le dépôt Git (`manuscripts/` ignoré), dans les essais et
dans les livraisons.

Rectification du 2026-12-19 (étape L10.01, décision D57) : la première
version de ce paragraphe autorisait les vrais manuscrits dès la
réception du lot, sans ces vérifications. L'audit L10.01 a constaté que
le poste de l'auteur (Windows 11 Famille) n'a ni BitLocker ni
chiffrement de l'appareil : la condition n'est pas remplie.

## 9. Décision de réception

**D56** — Lot L09 réceptionné par l'auteur le 2026-12-19 : 6 exigences
validées (REQ-FUN-064.01 pour Word et PDF), sans réserve ; contrôle
complet sous Windows (1 909 essais réussis, aucun échec), 138 essais de
bout en bout, application empaquetée, installateur réel et vérification
réseau conformes, vérification manuelle de l'installation, des exports
et de la désinstallation par l'auteur.

## 10. Prochaine étape

Lot L10 — Réception de la version V0.1.
