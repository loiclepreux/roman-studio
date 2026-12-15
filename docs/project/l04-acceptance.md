# Réception du lot L04 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L04 — Données et protection                                  |
| Version   | V0.1                                                         |
| Date      | 2026-12-15                                                   |
| Branche   | `main` (`5f77752`), puis `l04-reception`                     |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Poste     | PC Windows de référence (A21), données fictives uniquement   |

## 2. Périmètre

Les 13 exigences affectées au lot L04 par la matrice de pilotage V0.3
(feuille « Exigences », revue du 2026-12-14), plus les deux exigences
reçues avec réserve au lot L03 et reportées à L04 (REQ-FUN-010.04,
REQ-FUN-012.03 ; décision D28). Pour chacune : le critère d'acceptation
(CA) du cahier des charges V5.0, les preuves (fichier de test › nom du
test) et le résultat obtenu sur le poste Windows de référence.

## 3. Campagnes exécutées sous Windows

| Campagne                                 | Commande                                       | Résultat                                                     |
| ---------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| Contrôle complet du dépôt (`5f77752`)    | `pnpm run check`                               | 1 457 réussis, 1 ignoré, 1 échec intermittent POC-14A (§ 6)  |
| Relance du fichier en échec              | `vitest run …/poc-14a…/interruptions.test.ts`  | 12 réussis sur 12, INT-006 compris (2026-12-15)              |
| Tests unitaires du dépôt applicatif      | `pnpm exec vitest run packages apps/desktop`   | 312 réussis (2026-12-15)                                     |
| Essais de bout en bout (Playwright)      | `pnpm --filter @roman-studio/desktop run e2e`  | 22 réussis (2026-12-15)                                      |
| Application empaquetée (`--dir`)         | `pack:dir`, puis `check:packaged`              | CONFORME, 4 contrôles sur 4, « schéma 9 » (2026-12-15)       |
| Vérification réseau au niveau du système | `check:network` (60 s, application empaquetée) | CONFORME, aucune connexion externe, 201 relevés (2026-12-15) |

Chaque étape (L04.01a à L04.04b) a en outre été testée sous Windows par
l'auteur avant sa fusion : lint, types, tests unitaires et essais de bout
en bout (§ 3 de `l04-closure.md`).

## 4. Traçabilité des 15 exigences

Abréviations des fichiers de preuve :

- `db/…` : `packages/database/tests/` (`schema`, `writing`, `startup`,
  `diskFull`, `assets`, `assetLinks`, `privacy`)
- `writing/module` : `packages/writing/tests/module.test.ts`
- `core/egress`, `core/redact` : `packages/core/tests/`
- `desktop/…` : `apps/desktop/tests/` (`workspace`, `journal`,
  `assetsModule`, `privacyModule`, `startupMessages`)
- `e2e/…` : `apps/desktop/e2e/` (`writing`, `migration`, `assets`,
  `privacy`, `app`)

| Exigence       | Libellé                    | P   | Critère d'acceptation (résumé)                                  | Preuves                                                                                                                                                                                                                                | Statut proposé |
| -------------- | -------------------------- | --- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| REQ-FUN-006.04 | Réversibilité              | P0  | Accepter une correction puis l'annuler : texte initial restauré | `writing/module` › accepter une correction puis l'annuler : texte initial restauré, historique conservé ; `db/writing` › annuler une correction : texte initial restauré                                                               | Conforme       |
| REQ-FUN-014.01 | SQLite local               | P1  | Projet créé sans réseau : fichier de base dans la racine locale | `db/writing` › la base du projet est un fichier local, créé sans réseau ; `desktop/workspace` (Documents\Roman Studio, D24) ; `e2e/writing` ; `check:network`                                                                          | Conforme       |
| REQ-FUN-014.02 | Clés étrangères actives    | P0  | Scène avec chapitre absent : refusée                            | `db/schema` › scène rattachée à un chapitre absent : refusée, et 5 autres refus (manuscrit absent, type d'entité, projet croisé, corbeille, parenté immuable)                                                                          | Conforme       |
| REQ-FUN-014.03 | Migration versionnée       | P0  | Fixture ancienne migrée : données et version contrôlées         | `db/schema` › base ancienne du lot L03 migrée sans perte ; empreintes des 9 migrations gelées ; `db/startup` › copie vérifiée avant migration, migration interrompue à chaque étape ; `e2e/migration` (base fictive en schéma 5)       | Conforme       |
| REQ-FUN-014.04 | Contrôle de révision       | P0  | Deux sauvegardes sur la même révision : conflit sans écrasement | `writing/module` et `db/writing` › deux sauvegardes sur la même révision : CONFLICT, rien n'est écrit ; le stockage refuse lui-même une révision périmée                                                                               | Conforme       |
| REQ-FUN-015.01 | Actifs adressés par hash   | P1  | Deux fichiers identiques importés : un seul actif physique      | `db/assets` › deux imports du même contenu : un seul fichier, une seule ligne ; `e2e/assets` › même image une seconde fois : aucun nouveau fichier                                                                                     | Conforme       |
| REQ-FUN-015.02 | Écriture staging           | P0  | Copie interrompue : aucun actif incomplet référencé             | `db/assets` › processus tué pendant la copie, à 8 moments différents : aucune ressource incomplète enregistrée ; restes effacés au démarrage                                                                                           | Conforme       |
| REQ-FUN-015.03 | Liens indépendants         | P0  | Image liée à deux livres : retirer un lien conserve l'autre     | `db/assetLinks` › une image liée à deux livres : retirer un lien conserve l'autre et le fichier                                                                                                                                        | Conforme       |
| REQ-FUN-015.04 | Collecte différée          | P1  | Dernier lien retiré avec une révision active : fichier conservé | `db/assetLinks` › image citée par une révision : conservée, effacement refusé (y compris par la base) ; effacement seulement sur demande confirmée ; `desktop/assetsModule`                                                            | Conforme       |
| REQ-FUN-071.01 | Profils de confidentialité | P0  | Local strict activé : appels externes refusés                   | `core/egress` › local strict : appel refusé avant toute résolution d'adresse ; chaque catégorie refusée ; `db/privacy` ; `e2e/privacy`                                                                                                 | Conforme       |
| REQ-FUN-071.02 | Réseau interdit par défaut | P0  | Profil neuf : aucune transmission sans autorisation             | `db/privacy` › base neuve : « local-strict », aucune autorisation ; `e2e/privacy` › installation neuve : toute sortie refusée ; `check:network`                                                                                        | Conforme       |
| REQ-FUN-071.03 | Journaux expurgés          | P0  | Erreur simulée contenant un secret : journaux expurgés          | `core/redact` › 18 formats de secrets masqués, valeurs ordinaires lisibles, erreur inattendue journalisée sans secret ; `desktop/journal` › erreur simulée avec secrets : aucun secret écrit                                           | Conforme       |
| REQ-FUN-071.04 | Permissions                | P0  | Autorisation révoquée : appel suivant refusé                    | `core/egress` › autorisation retirée : l'appel suivant est refusé ; `desktop/privacyModule` › autorisation accordée puis retirée                                                                                                       | Conforme       |
| REQ-FUN-010.04 | Erreurs et notifications   | P1  | Disque plein simulé : notification explicite, état conservé     | `db/diskFull` › enregistrement refusé : message explicite, rien d'écrit, dernière révision intacte, y compris après réouverture ; nouvel essai réussi une fois la place libérée ; `desktop/journal` › écriture impossible sans blocage | Conforme       |
| REQ-FUN-012.03 | Réindexation ciblée        | P1  | Un bloc modifié : seuls les index dépendants invalidés          | `db/writing` › réindexation ciblée : seul le bloc modifié est réindexé (index plein texte FTS5 réel, même transaction)                                                                                                                 | Conforme       |

Bilan : **15 exigences conformes**, aucune réserve, aucune non conforme.
Les deux réserves de L03 sont levées.

Scénario de réception du chapitre 71 (« activer le mode local strict
puis lancer une action externe : refus avant toute connexion ») :
`core/egress` › local strict : appel externe refusé avant toute
résolution d'adresse, conforme.

## 5. Précisions

- **REQ-FUN-071.04** : le CA parle de révoquer la permission d'une
  extension. Les extensions n'existent pas encore ; le mécanisme livré
  (autorisation par fournisseur et par catégorie, vérifiée à chaque
  appel par la porte de sortie unique) s'appliquera à elles.
- **REQ-FUN-071.01** : les quatre profils existent ; hors local strict,
  ils exigent tous une autorisation explicite. Leurs différences fines
  sont prévues en V0.3 (matrice : « profils avancés V0.3 »).
- **Interface** : import d'images, profil et autorisations sont des
  commandes testées depuis la fenêtre, sans écran dédié. Les écrans
  viennent avec le lot L05.

## 6. Échec intermittent hors du périmètre

Pendant le contrôle complet du 2026-12-15, un essai du fichier
`prototypes/poc-14a-pdf-export/tests/interruptions.test.ts` a échoué ; le
fichier, relancé seul, a réussi ses 12 essais. Ce prototype n'a pas été
modifié depuis sa réception : c'est l'intermittence déjà connue L03-C10,
qui reste ouverte (`l04-closure.md`, § 5).
