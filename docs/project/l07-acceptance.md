# Réception du lot L07 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Lot       | L07 — Importation Word et recherche (matrice : « Import et recherche »)   |
| Version   | V0.1                                                                      |
| Date      | 2026-12-17                                                                |
| Branche   | `main` (`a85e3b6`), puis `l07-reception`                                  |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-17) |
| Poste     | PC Windows de référence (A21), données fictives uniquement                |

## 2. Périmètre

Les 8 exigences affectées au lot L07 par la matrice de pilotage V0.3
(revue du 2026-12-17), toutes de version cible V0.1. Pour chacune : le
critère d'acceptation (CA) du cahier des charges V5.0, les preuves
(fichier de test › nom du test) et le résultat obtenu sur le poste
Windows de référence.

## 3. Campagnes exécutées sous Windows

| Campagne                                 | Commande                                       | Résultat                                                        |
| ---------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------- |
| Contrôle complet du dépôt (`a85e3b6`)    | `pnpm run check`                               | 122 fichiers, 1 656 réussis, 1 ignoré, 0 échec (2026-12-17)     |
| Essais de bout en bout (Playwright)      | `pnpm --filter @roman-studio/desktop run e2e`  | 95 réussis, dont contrôles axe-core (2026-12-17)                |
| Application empaquetée (`--dir`)         | `pack:dir`, puis `check:packaged`              | CONFORME, 4 contrôles sur 4, « schéma 12 », worker hors asar    |
| Vérification réseau au niveau du système | `check:network` (60 s, application empaquetée) | CONFORME, témoin détecté, aucune connexion externe, 201 relevés |
| Rapidité de la recherche (150 000 mots)  | inclus dans le contrôle complet                | recherche rare 179 ms, fréquente 515 ms (limite : 1 s)          |

Chaque étape (L07.01 à L07.05) a en outre été testée sous Windows par
l'auteur avant sa fusion (§ 3 de `l07-closure.md`).

## 4. Traçabilité des 8 exigences

Abréviations des fichiers de preuve :

- `e2e/…` : `apps/desktop/e2e/` (`imports`, `importScreen`, `find`,
  `replace`)
- `desktop/…` : `apps/desktop/tests/` (`importsModule`, `docxWorker`,
  `importReport`)
- `import/…` : `packages/import/tests/import.test.ts`
- `db/…` : `packages/database/tests/` (`imports`, `find`, `replace`,
  `schema`)
- `shared/…`, `writing/…` : `packages/shared/tests/find.test.ts`,
  `packages/writing/tests/find.test.ts`
- axe-core : contrôle automatique WCAG 2.1 A et AA, sans violation

| Exigence       | Libellé                          | P   | Critère d'acceptation (résumé)                                                | Preuves                                                                                                                                                                                                                                                                                                             | Statut   |
| -------------- | -------------------------------- | --- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| REQ-FUN-002.01 | Copie immuable du DOCX           | P0  | CA-002.01 : importer puis éditer : SHA-256 source et copie inchangés          | `desktop/importsModule` › importer puis écrire dans le roman : original et copie inchangés, copie en lecture seule ; `db/imports` › copie nommée par son empreinte, en lecture seule ; copie modifiée pendant l'attente refusée ; `e2e/imports` › copie immuable, aucun chemin transmis                             | Conforme |
| REQ-FUN-002.02 | Inventaire des éléments importés | P1  | CA-002.02 : titre, image et tableau : trois catégories à l'inventaire         | `import/import` › titre, image et tableau : les trois catégories à l'inventaire ; `e2e/importScreen` › rapport lisible avant tout : contenu trouvé ; axe-core                                                                                                                                                       | Conforme |
| REQ-FUN-002.03 | Rapport des pertes               | P1  | CA-002.03 : objet OLE nommé dans le rapport, sans exécution                   | `import/import` › objet OLE : nommé dans le rapport, jamais ouvert ; pertes de mise en forme nommées, en français ; images non reprises nommées ; `desktop/docxWorker` › analyse par le worker isolé réel, sans rien exécuter ; `e2e/importScreen` › pertes et exclusions affichées                                 | Conforme |
| REQ-FUN-031.01 | Inventaire OOXML                 | P1  | CA-031.01 : DOCX avec sections et notes : éléments comptés                    | `import/import` › sections et notes : comptées, chaque note à sa place ; anomalies regroupées par sorte, les plus graves d'abord ; `desktop/importReport`                                                                                                                                                           | Conforme |
| REQ-FUN-031.02 | Import staging                   | P0  | CA-031.02 : annuler l'import en attente : aucun nouveau manuscrit             | `desktop/importsModule` › annuler : aucun nouveau roman, aucune trace ; attente expirée après 30 minutes ; processus tué à chaque étape de la confirmation : aucun roman, rien ne reste ; `e2e/importScreen` › Échap ou Annuler : rien n'est créé, copie en attente effacée ; `db/imports` › nettoyage au démarrage | Conforme |
| REQ-FUN-031.03 | Rapport pertes                   | P1  | CA-031.03 : macro signalée comme exclue, sans exécution                       | `import/import` › macro : signalée comme exclue, jamais exécutée ; `desktop/docxWorker` › macro exclue ; `e2e/importScreen` › « Macros : exclues, jamais exécutées » ; anomalie bloquante : « Importer » désactivé                                                                                                  | Conforme |
| REQ-FUN-033.01 | FTS5                             | P1  | CA-033.01 : trois chapitres indexés : occurrences exactes                     | `db/find` › trois chapitres indexés : occurrences attendues, dans l'ordre ; index FTS5 = lecture complète sur 300 recherches ; 150 000 mots en moins d'une seconde ; `shared/find` ; `writing/find` ; `e2e/find` › résultats par chapitre et par scène, passage sélectionné ; axe-core, zoom 200 %                  | Conforme |
| REQ-FUN-033.04 | Remplacement prévisualisé        | P1  | CA-033.04 : trois occurrences prévisualisées, une acceptée : une seule change | `db/replace` › une seule acceptée : une seule change ; remplacement refusé : texte et historique intacts (CA-033) ; aperçu périmé refusé ; chapitre verrouillé refusé par le domaine ; `e2e/replace` › même scénario depuis l'écran ; « Annuler ce remplacement » ; axe-core, zoom 200 %                            | Conforme |

Bilan : **8 exigences conformes**, aucune réserve, aucune non conforme.

Scénario de réception du chapitre 33 (« un remplacement global refusé
laisse le texte intact ») : `db/replace` › remplacement refusé (rien
coché, ou fenêtre fermée) : texte et historique intacts ; `e2e/replace`
› « Annuler le remplacement » ou « Tout décocher » : texte et historique
intacts.

## 5. Précisions

- **REQ-FUN-002.01** : la copie de l'original est gardée dans
  `sources/<empreinte>.docx`, en lecture seule ; la table `imports`
  (migration 12) la relie au roman et garde le rapport. Le document de
  l'auteur n'est jamais modifié.
- **REQ-FUN-031.02** : rien n'entre dans la base avant « Importer » ;
  l'attente expire après 30 minutes. La confirmation se fait en une
  transaction : une coupure à n'importe quelle étape ne laisse ni roman
  partiel ni fichier orphelin (vérifié par processus réellement tué).
- **REQ-FUN-033.01** : l'index FTS5 présélectionne les passages, puis le
  texte est vérifié mot à mot ; titres de chapitres et de scènes, notes,
  tableaux et légendes compris. Mots entiers, sans tenir compte des
  majuscules ni des accents des lettres latines (option « Respecter
  majuscules et accents »).
- **REQ-FUN-033.04** : le remplacement est fait par le domaine, en une
  révision ; seuls les cas cochés changent. Les modes approché,
  phonétique, par expression (033.02) et la recherche dans l'historique
  (033.03) sont prévus en V0.2 et V0.3.
- **Mutations** : chaque protection livrée a été retirée volontairement
  au moins une fois ; un test a chaque fois échoué (près de 80 mutations
  sur les étapes L07.01 à L07.05). Trois mutations restent sans effet
  observable, par construction : forcer l'écriture sur disque (`fsync`),
  le second contrôle de taille d'une image, et la présélection par
  l'index (qui accélère sans changer le résultat, ce que vérifie l'essai
  sur 300 recherches).
- **Réseau** : pendant `check:packaged`, Chromium a de nouveau signalé
  le redémarrage de son service réseau interne (constat L07-C1) ; les
  deux contrôles sont restés conformes.
