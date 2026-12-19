# Réception du lot L09 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L09 — Exportation et distribution                                         |
| Version   | V0.1                                                                      |
| Date      | 2026-12-19                                                                |
| Branche   | `main` (`7ef15cc`), puis `l09-reception`                                  |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-18) |
| Poste     | PC Windows de référence (A21), données fictives uniquement                |

## 2. Périmètre

Les 6 exigences affectées au lot L09 par la matrice de pilotage V0.3
(revue du 2026-12-18), toutes de version cible V0.1. Pour chacune : le
critère d'acceptation (CA) du cahier des charges V5.0, les preuves
(fichier de test › nom du test) et le résultat obtenu sur le poste
Windows de référence.

## 3. Campagnes exécutées sous Windows

Campagnes du 2026-12-19, sur la branche `l09-reception` (`7ef15cc` et le
correctif du constat L09-C2) :

| Campagne                                 | Commande                                       | Résultat                                                                                  |
| ---------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Contrôle complet du dépôt                | `pnpm run check`                               | 146 fichiers, 1 909 réussis, 1 ignoré, 0 échec                                            |
| Essais de bout en bout (Playwright)      | `pnpm --filter @roman-studio/desktop run e2e`  | 30 fichiers, 138 réussis, dont contrôles axe-core et zoom 200 %                           |
| Application empaquetée (`--dir`)         | `pack:dir`, puis `check:packaged`              | CONFORME, 10 contrôles sur 10 (exports Word et PDF publiés), 6 passages sur 6             |
| Vérification réseau au niveau du système | `check:network` (60 s, application empaquetée) | CONFORME, témoin détecté, aucune connexion externe, 199 relevés                           |
| Installateur réel                        | `pack:installer`, puis `check:installer`       | CONFORME : installation sans administrateur, programme installé contrôlé, désinstallation |
| Vérification manuelle de l'auteur        | installateur réel, 5 scénarios (§ 5)           | conforme                                                                                  |

Chaque étape (L09.01 à L09.04) a en outre été testée sous Windows par
l'auteur avant sa fusion (§ 3 de `l09-closure.md`).

## 4. Traçabilité des 6 exigences

Abréviations des fichiers de preuve :

- `e2e/…` : `apps/desktop/e2e/` (`exports`, `exportsPdf`, `exportScreen`,
  `firstLaunch`, `session`)
- `export/…` : `packages/export/tests/` (`build`, `pdf`, `styles`,
  `report`, `publish`, `interruptions`, `validate`)
- `desktop/…` : `apps/desktop/tests/` (`exportsModule`, `exportsPdf`,
  `exportStyles`, `exportWorker`, `pdfCheckWorker`, `workspaceLocation`,
  `packaging`)
- `check:packaged`, `check:installer` : `apps/desktop/scripts/`
- axe-core : contrôle automatique WCAG 2.1 A et AA, sans violation

| Exigence       | Libellé              | Critère d'acceptation (résumé)                                          | Preuves                                                                                                                                                                                                                                                                                                                                                                          | Statut                                       |
| -------------- | -------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| REQ-FUN-056.01 | Styles sémantiques   | CA-056.01 : style de titre appliqué à deux chapitres, changement global | `export/styles` › Word et PDF relus avec les réglages choisis ; séparateurs « * * * » et « • • • » ; réglages différents de ceux du rendu détectés ; `desktop/exportStyles` › réglages pris au moment de « Préparer » ; `e2e/exportScreen` › titre de chapitre à 24 pt : les deux chapitres changent, en Word et en PDF ; réglages gardés après relance                          | Validé                                       |
| REQ-FUN-064.01 | Export Word/PDF/EPUB | CA-064.01 : fichiers ouvrables et rapport associé                       | `export/build` › roman fictif relu à l'identique par le validateur indépendant ; `export/pdf` › PDF relu par pdf.js et pdf-lib, Noto Serif incorporée, texte hostile écrit tel quel ; `e2e/exports`, `e2e/exportsPdf` › préparer, choisir, exporter, relu à l'identique ; `check:packaged` et `check:installer` › exports Word et PDF publiés dans l'application installée ; § 5 | Validé pour Word et PDF ; EPUB en V0.5 (D49) |
| REQ-FUN-064.03 | Rapport pertes       | CA-064.03 : note non prise en charge identifiée dans le rapport         | `export/report` › adaptations nommées (notes en fin de chapitre en PDF, D51), commentaires et objets de l'importation Word non exportés, caractère interdit signalé par chapitre, sans texte ; `e2e/exportScreen` › rapport lisible, nom du fichier seulement ; caractère que le PDF ne sait pas afficher : expliqué, « Exporter » désactivé ; axe-core                          | Validé                                       |
| REQ-FUN-064.04 | Fichiers temporaires | CA-064.04 : export interrompu, destination précédente intacte           | `export/interruptions` › coupure à chaque étape, nouveau fichier et remplacement accordé ; reprise interrompue reprise sans perte ; `export/publish` › jamais d'écrasement sans accord ; `desktop/exportsModule` › sûreté de la destination ; `e2e/exportScreen` › « Annuler » pendant l'export PDF : rien n'est écrit ; fichier existant : case « Remplacer » obligatoire ; § 5 | Validé                                       |
| REQ-FUN-076.01 | Installateur Windows | CA-076.01 : lancement et désinstallation testés sur Windows             | `desktop/packaging` › installateur par utilisateur, sans administrateur, en français ; la désinstallation ne retire jamais romans, sauvegardes ni réglages ; `check:installer` › installation, inscription, raccourci, application installée contrôlée (10 contrôles et réseau), désinstallation, données de l'auteur intactes ; § 5                                             | Validé                                       |
| REQ-FUN-076.03 | Assistant initial    | CA-076.03 : choix du stockage et de la sauvegarde proposés              | `desktop/workspaceLocation` › dossier vérifié (vide, hors de l'application, accessible) ; `e2e/firstLaunch` › dossier proposé ou autre dossier, redémarrage dessus ; dossiers refusés ; second dossier de sauvegarde facultatif, nom seulement ; accessible à 200 % ; `e2e/session` › 5 étapes, retour possible                                                                  | Validé                                       |

Bilan : **6 exigences validées**, dont REQ-FUN-064.01 pour Word et PDF ;
l'EPUB est hors de la V0.1 (D49).

Scénario de réception du chapitre 64 (« Annuler export en cours ;
destination existante intacte et temporaire nettoyé ») :
`export/interruptions` › coupures pendant un remplacement accordé ;
`e2e/exportScreen` › « Annuler » pendant l'export PDF, rien n'est écrit.

Scénario de réception du chapitre 76 (« Installer sans admin si profil
compatible ; désinstaller sans effacer projets par défaut ») :
`check:installer` › installation sans droits d'administrateur, puis
désinstallation, romans et réglages de l'auteur intacts ; § 5, étapes 1
et 5.

## 5. Vérification manuelle de l'auteur (2026-12-19)

Avec l'installateur réel (`Roman-Studio-Installation-0.1.0.exe`) et des
données fictives :

1. Installation : avertissement SmartScreen attendu (programme non
   signé, D53), aucun droit d'administrateur demandé, raccourci sur le
   bureau.
2. Lancement depuis le menu Démarrer : l'espace de l'auteur s'ouvre.
3. Roman fictif exporté en Word et en PDF, puis ouvert : texte complet,
   A4, numéros de page, séparateur choisi.
4. Nouvel export vers le même fichier : « Exporter » attend la case
   « Remplacer », puis le fichier est remplacé.
5. Désinstallation : romans, sauvegardes et fichiers exportés intacts
   dans `Documents\Roman Studio`.

Résultat : conforme.

## 6. Précisions

- **REQ-FUN-064.01** : l'export part toujours de la version enregistrée
  du roman, figée au moment de « Préparer ». Le fichier est écrit sous
  un nom provisoire, relu en entier par un validateur indépendant (le
  lecteur Word de l'importation pour Word ; pdf.js et pdf-lib dans un
  worker isolé pour le PDF), puis publié d'un coup.
- **PDF** : rendu par une fenêtre Chromium cachée, sans réseau, police
  Noto Serif incorporée ; la couverture des caractères est lue dans les
  glyphes réels de la police (constat L09-C6).
- **REQ-FUN-064.04** : un fichier existant n'est remplacé qu'avec
  l'accord explicite de l'auteur ; l'ancien reste disponible tant que
  le nouveau n'est pas vérifié ; un journal permet la reprise au
  démarrage après une coupure.
- **REQ-FUN-076.01** : installateur NSIS par utilisateur, dans le profil
  de l'auteur, sans signature de code (D53). La désinstallation ne
  touche jamais `Documents\Roman Studio` ni les réglages (D24).
- **REQ-FUN-076.03** : le dossier des romans se choisit au premier
  lancement uniquement, avant tout roman (D55) ; un changement
  redémarre l'application sur le nouveau dossier.
- **Mutations** : chaque protection livrée a été retirée volontairement
  au moins une fois ; un test a chaque fois échoué.
- **Processus graphique** : pendant l'un des six passages de
  `check:packaged`, le processus graphique de Chromium a planté
  (constat L09-C2) ; la vérification est restée CONFORME.
