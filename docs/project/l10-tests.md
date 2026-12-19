# Lot L10 — Bilan des tests et couverture (étape L10.02)

## 1. Identification

| Propriété | Valeur                                                                   |
| --------- | ------------------------------------------------------------------------ |
| Lot       | L10 — Réception de la version V0.1                                       |
| Étape     | L10.02 — Bilan des tests et mesure de la couverture                      |
| Date      | 2026-12-19                                                               |
| Branche   | `l10-tests` (depuis `main`, `60e1c28`)                                   |
| Référence | Cahier des charges V5.0 (chap. 75, annexe A19), plan de pilotage V0.3    |
| Exigences | REQ-FUN-075.01, 075.02, 075.04 (075.03, corpus narratif, relève de V0.6) |

## 2. Inventaire des essais

| Type                              | Où                                                          | Volume (2026-12-19)                      | Lancement                                     |
| --------------------------------- | ----------------------------------------------------------- | ---------------------------------------- | --------------------------------------------- |
| Unitaires et d'intégration        | `packages/*/tests`, `apps/desktop/tests`, `tests/technical` | 81 fichiers, 781 essais                  | `pnpm run check`                              |
| Prototypes (POC-01A à POC-14A)    | `prototypes/*/tests`                                        | 67 fichiers, 1 139 essais                | `pnpm run check`                              |
| Bout en bout (application réelle) | `apps/desktop/e2e`                                          | 30 fichiers, 138 essais, axe-core        | `pnpm --filter @roman-studio/desktop run e2e` |
| Application empaquetée            | `apps/desktop/scripts/check-packaged.mjs`                   | 10 contrôles                             | `pack:dir`, puis `check:packaged`             |
| Réseau au niveau du système       | `apps/desktop/scripts/check-network.mjs`                    | 60 s de relevés, témoin                  | `check:network`                               |
| Installateur réel                 | `apps/desktop/scripts/check-installer.mjs`                  | installation, contrôles, désinstallation | `pack:installer`, puis `check:installer`      |
| Règles du projet                  | `scripts/check-sensitive-files.mjs`, `scripts/licenses.mjs` | fichiers suivis, 172 licences            | `pnpm run check`                              |

Les essais unitaires et d'intégration exercent les paquets réels :
base SQLite sur disque, workers isolés lancés dans Electron, processus
tués pour simuler les coupures, système de fichiers défaillant pour
simuler le disque plein.

## 3. Cas transversaux obligatoires de l'annexe A19

| Cas A19                    | Essais                                                                                                                                                                                                                                                                                  | Statut V0.1                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Crash avant / après commit | `database/tests/crash.test.ts` › tué après le commit, avant la diffusion ; tué pendant un consommateur ; `e2e/autosave` › processus coupé après confirmation : révision retrouvée à l'identique ; POC-03A CRIT-014 et 015                                                               | Couvert                                                       |
| Disque plein               | `database/tests/diskFull.test.ts` › enregistrement refusé, rien d'écrit, dernière révision intacte ; `e2e/autosave` › disque plein : jamais « enregistré », dernier état intact ; place revenue : texte enregistré ; `backup/tests/restore.test.ts` › disque plein pendant l'extraction | Couvert                                                       |
| NAS absent                 | `backup/tests/secondary.test.ts` › second dossier débranché : copie en échec, sauvegarde locale intacte ; `e2e/backupsScreen` › clé débranchée puis rebranchée                                                                                                                          | Couvert                                                       |
| Archive tronquée           | `backup/tests/archive.test.ts` › archive tronquée ; un octet modifié ; `e2e/restore` › sauvegarde abîmée refusée                                                                                                                                                                        | Couvert                                                       |
| Mauvais secret             | —                                                                                                                                                                                                                                                                                       | Sans objet : aucun chiffrement en V0.1 (D43, ADR-0002) ; V0.3 |
| Migration interrompue      | `database/tests/startup.test.ts` › tuée pendant chaque migration : jamais à moitié, reprise au démarrage suivant                                                                                                                                                                        | Couvert                                                       |
| IPC interdit               | `apps/desktop/tests/security.test.ts` (57 essais) ; `e2e/app` › une autre fenêtre, même avec le preload et la même page, est refusée                                                                                                                                                    | Couvert                                                       |
| Injection de prompt        | —                                                                                                                                                                                                                                                                                       | Sans objet : aucune IA en V0.1 ; V0.3                         |
| Consentement refusé        | `core/tests/egress.test.ts` › local strict : appel externe refusé avant toute résolution d'adresse ; autre profil : sortie seulement avec une autorisation pour ce fournisseur                                                                                                          | Couvert (porte de sortie)                                     |
| Word modifié simultanément | `e2e/imports` › copie immuable du document importé, jamais relue ensuite                                                                                                                                                                                                                | Partiel : comparaison trois voies en V0.6 (REQ-FUN-031.04)    |
| Annulation d'export        | `e2e/exportScreen` › « Annuler » pendant l'export PDF : rien n'est écrit ; `export/tests/interruptions.test.ts` › coupure à chaque étape                                                                                                                                                | Couvert                                                       |
| Police manquante           | `export/tests/pdf.test.ts` › police de secours du système à la place de Noto Serif : PDF refusé ; `e2e/exportScreen` › caractère que le PDF ne sait pas afficher : expliqué, « Exporter » désactivé                                                                                     | Couvert                                                       |

## 4. Couverture (REQ-FUN-075.04)

Mesure du 2026-12-19 sur `main` (`60e1c28`), essais unitaires et
d'intégration, par `pnpm run coverage:report` (`scripts/coverage-report.mjs`) :

| Zone                    | Lignes     | Branches   | Remarque                |
| ----------------------- | ---------- | ---------- | ----------------------- |
| Noyau                   | 97,4 %     | 93,9 %     | critique (cible 95 %)   |
| Base de données         | 93,9 %     | 83,7 %     | critique (cible 95 %)   |
| Écriture                | 98,0 %     | 90,9 %     | critique (cible 95 %)   |
| Schéma partagé (RS-DOC) | 97,7 %     | 87,7 %     | critique (cible 95 %)   |
| Sauvegardes             | 90,0 %     | 80,9 %     | critique (cible 95 %)   |
| Export Word et PDF      | 95,1 %     | 86,1 %     | critique (cible 95 %)   |
| Import Word             | 79,7 %     | 62,7 %     |                         |
| Éditeur                 | 68,4 %     | 57,6 %     |                         |
| Composants d'interface  | 100,0 %    | 84,5 %     |                         |
| Processus principal     | 56,3 %     | 56,9 %     | e2e                     |
| Workers isolés          | 37,8 %     | 56,8 %     | e2e                     |
| Pont de la fenêtre      | 0,0 %      | —          | e2e                     |
| Fenêtre (écrans)        | 7,1 %      | 7,0 %      | e2e                     |
| **Code critique**       | **93,8 %** | **85,3 %** | cible 95 % non atteinte |
| **Total**               | **70,5 %** | **61,4 %** | cible 85 % non atteinte |

Même mesure sur le poste Windows de l'auteur (2026-12-19, branche
`l10-tests`) : code critique 93,7 % des lignes, total 70,5 % ; écarts
inférieurs à 1 point par zone.

Évaluation :

- **Code critique** (ce qui protège le texte : noyau, base, écriture,
  schéma, sauvegardes, export) : 93,8 % des lignes, proche de la cible
  de 95 % ; les sauvegardes (90 %) et la base (93,9 %) sont les plus
  éloignées. Les branches non couvertes sont surtout des messages
  d'erreur secondaires ; les chemins de coupure, de disque plein et de
  reprise sont tous éprouvés (§ 3).
- **Total** : 70,5 %, tiré vers le bas par les écrans (7 %), le
  processus principal (56 %) et les workers (38 %). Ces zones sont
  exercées par les 138 essais de bout en bout et par les contrôles de
  l'application empaquetée, que cette mesure ne compte pas ; le code
  des workers tourne dans des processus séparés, non mesurés.
- **Couverture et qualité** : la couverture ne dit pas si un essai
  vérifie le bon résultat. C'est pourquoi chaque protection livrée
  depuis L03 a été vérifiée par mutation (retirée volontairement : un
  essai échoue).
- **Cibles** : évaluées, non exigées en V0.1 (matrice V0.3 :
  « couverture mesurée dès V0.1 ; cible A19 visée pour V1.0 »). La
  mesure des essais de bout en bout dans Electron est reportée à la
  V1.0, avec POC-12.

## 5. Un essai en échec empêche la validation (REQ-FUN-075.01)

**Constat L10-C7** : l'intégration continue (`Contrôle qualité`,
GitHub Actions) est en échec sur `main` à chaque envoi depuis le
2026-12-08 (POC-01B), sans que cela ait été vu. Deux causes, aucune dans
l'application : sous Linux, Chromium n'a pas d'écran et les essais PDF
échouent (« Échec du moteur de rendu Chromium ») ; sous Windows, le
contrôle est arrêté à la limite de 20 minutes. Les campagnes Windows de
l'auteur, seules regardées, étaient vertes.

Correction (`.github/workflows/check.yml`) : écran virtuel Xvfb sous
Linux, bac à sable d'Electron autorisé (Ubuntu 24.04), limite portée à
45 minutes, contrôle lancé sur toutes les branches envoyées.

Règle de validation (décision de l'auteur du 2026-12-19) :

1. chaque étape n'est fusionnée qu'après la campagne Windows de
   l'auteur ; `pnpm run check` s'arrête au premier essai en échec
   (code de retour non nul), ce que les mutations ont montré à chaque
   étape ;
2. aucun lot n'est réceptionné si l'intégration continue n'est pas
   verte sur `main`, sous Windows et sous Linux.

Aucun réglage de protection de GitHub n'est modifié.

Essais instables (constat L09-C7) : l'essai INT-006 du prototype
POC-14A a échoué dans 3 des 4 dernières campagnes complètes sous
Windows, chaque fois par un plantage de Chromium pendant son arrêt
volontaire (`0xC0000005`), et passé chaque fois seul ; sur le serveur
Windows de GitHub, plus lent, le même plantage a touché INT-009 et
INT-011. Décisions de l'auteur du 2026-12-19 (« B », puis « B étendu »
à l'étape L10.03) : pour chacun des essais d'interruption après
confirmation de POC-14A (INT-004 à INT-012), une seule nouvelle
tentative par campagne, pour ce plantage précis ; l'état de l'export
doit rester cohérent même après le plantage ; un second plantage dans
le même essai reste un échec, comme tout autre code de sortie
(`prototypes/poc-14a-pdf-export/tests/interruptions.test.ts`, vérifié
par plantages simulés). Le prototype lui-même n'est pas modifié.

## 6. Révision confirmée récupérable (REQ-FUN-075.02)

Critère : « simuler crash et disque plein : révision confirmée
récupérable ». Preuves : § 3, lignes « Crash avant / après commit » et
« Disque plein » ; en particulier `e2e/autosave` › processus coupé après
confirmation : la révision confirmée est retrouvée à l'identique ; disque
plein : état d'erreur, jamais « enregistré », dernier état intact ;
place revenue, « Réessayer » : texte enregistré et retrouvé après
coupure.

## 7. Statuts proposés

| Exigence       | Libellé                         | Statut proposé                                        |
| -------------- | ------------------------------- | ----------------------------------------------------- |
| REQ-FUN-075.01 | Tests unitaires/intégration/E2E | Validé, sous réserve d'une intégration continue verte |
| REQ-FUN-075.02 | Sécurité et reprise             | Validé                                                |
| REQ-FUN-075.04 | Couverture                      | Validé : mesurée et évaluée ; cibles visées pour V1.0 |
