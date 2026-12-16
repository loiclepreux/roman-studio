# Réception du lot L05 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L05 — Interface et design system (Royal Midnight)            |
| Version   | V0.1                                                         |
| Date      | 2026-12-16                                                   |
| Branche   | `main` (`1dba205`), puis `l05-reception`                     |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Poste     | PC Windows de référence (A21), données fictives uniquement   |

## 2. Périmètre

Les 16 exigences affectées au lot L05 par la matrice de pilotage V0.3
(revue du 2026-12-15), plus REQ-FUN-019.02 (version cible V0.2), prouvée
pendant le lot et validée par anticipation sur décision de l'auteur
(D32). Pour chacune : le critère d'acceptation (CA) du cahier des charges
V5.0, les preuves (fichier de test › nom du test) et le résultat obtenu
sur le poste Windows de référence.

## 3. Campagnes exécutées sous Windows

| Campagne                                 | Commande                                       | Résultat                                                     |
| ---------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| Contrôle complet du dépôt (`1dba205`)    | `pnpm run check`                               | 1 517 réussis, 1 ignoré, 0 échec (2026-12-16)                |
| Tests unitaires du dépôt applicatif      | `pnpm exec vitest run packages apps/desktop`   | 371 réussis (2026-12-16)                                     |
| Essais de bout en bout (Playwright)      | `pnpm --filter @roman-studio/desktop run e2e`  | 45 réussis, dont contrôles axe-core (2026-12-16)             |
| Application empaquetée (`--dir`)         | `pack:dir`, puis `check:packaged`              | CONFORME, 4 contrôles sur 4, « schéma 9 » (2026-12-16)       |
| Vérification réseau au niveau du système | `check:network` (60 s, application empaquetée) | CONFORME, aucune connexion externe, 199 relevés (2026-12-16) |

Chaque étape (L05.01 à L05.04) a en outre été testée sous Windows par
l'auteur avant sa fusion (§ 3 de `l05-closure.md`).

## 4. Traçabilité des 17 exigences

Abréviations des fichiers de preuve :

- `ui/…` : `packages/ui/tests/` (`tokens`, `components`, `styleNonce`, `logo`)
- `desktop/…` : `apps/desktop/tests/` (`shell`, `library`, `saving`,
  `sessionModule`, `security`)
- `db/library`, `writing/module` : `packages/database/tests/library.test.ts`,
  `packages/writing/tests/module.test.ts`
- `e2e/…` : `apps/desktop/e2e/` (`ui`, `shell`, `library`, `session`)
- axe-core : contrôle automatique WCAG 2.1 A et AA, sans violation

| Exigence       | Libellé                         | P   | Critère d'acceptation (résumé)                                     | Preuves                                                                                                                                                                              | Statut   |
| -------------- | ------------------------------- | --- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| REQ-FUN-001.01 | Bibliothèque locale             | P1  | Trois romans hors ligne, une recherche : trois fiches, un résultat | `e2e/library` › trois romans, une recherche : trois fiches et un résultat exact ; `db/library` › trois romans créés hors ligne ; `desktop/library` › recherche sans casse ni accents | Conforme |
| REQ-FUN-001.02 | Création sans compte            | P1  | Profil vierge : aucun identifiant distant demandé                  | `e2e/library` › profil vierge : création sans compte ni réseau (un seul champ, aucune requête bloquée) ; `writing/module` › nouveau roman                                            | Conforme |
| REQ-FUN-001.03 | Ateliers disponibles            | P1  | Module désactivé : entrée signalée, les autres ouvrent             | `desktop/shell` › module désactivé : seule son entrée devient indisponible ; `e2e/shell` › ateliers sans module signalés, ne s'ouvrent pas                                           | Conforme |
| REQ-FUN-005.01 | Assistant de démarrage français | P2  | Premier lancement : étapes en français, retour possible            | `e2e/session` › étapes en français, retour possible, accessible ; terminé, il ne revient pas                                                                                         | Conforme |
| REQ-FUN-017.01 | Royal Midnight                  | P1  | Premier démarrage : palette appliquée                              | `ui/tokens` › palette du cahier des charges ; `e2e/ui` › palette appliquée                                                                                                           | Conforme |
| REQ-FUN-017.03 | Identité livre indépendante     | P1  | Changer le thème de l'interface : livre inchangé                   | `e2e/session` › changer le thème de l'interface ne modifie pas les données du roman ; `ui/tokens` › police du manuscrit distincte                                                    | Conforme |
| REQ-FUN-017.04 | Logo provisoire                 | P2  | Logo candidat : remplacement sans migration de manuscrit           | `ui/logo` › un seul fichier SVG ; ni la base, ni le domaine, ni les migrations ne le citent ; `e2e/shell` › logo affiché                                                             | Conforme |
| REQ-FUN-018.01 | Tokens CSS                      | P1  | Modifier l'accent : boutons mis à jour                             | `e2e/ui` › modifier le jeton or met à jour les boutons ; `ui/components` › thème appliqué par variables                                                                              | Conforme |
| REQ-FUN-018.02 | Composants accessibles          | P1  | Dialogue au clavier : focus visible, libellés accessibles          | `ui/components` › dialogue ouvert au clavier, focus enfermé, Échap rend le focus ; `e2e/ui` › focus visible en or ; axe-core                                                         | Conforme |
| REQ-FUN-018.03 | États focus, erreur, chargement | P1  | Erreur de chargement : état et reprise                             | `ui/components` › trois états distincts, l'erreur propose de reprendre ; `desktop/saving` › échec puis « Réessayer »                                                                 | Conforme |
| REQ-FUN-019.01 | Accueil et bibliothèque         | P1  | Accueil avec deux projets : titres et actions visibles             | `e2e/library` › trois fiches, titres et boutons « Ouvrir » visibles                                                                                                                  | Conforme |
| REQ-FUN-019.02 | Navigation ateliers (V0.2)      | P1  | Changer d'atelier : projet courant conservé                        | `e2e/library` › roman ouvert conservé d'un atelier à l'autre (Écriture, Réglages, Écriture) ; validée par anticipation (D32)                                                         | Conforme |
| REQ-FUN-019.03 | État sauvegarde                 | P1  | Sauvegarde lente puis succès : en cours, puis durable              | `desktop/saving` › sauvegarde lente puis réussie ; deux écritures en parallèle ; `e2e/session` › création : « Enregistré »                                                           | Conforme |
| REQ-FUN-019.04 | Reprise session                 | P1  | Fermer puis relancer : session restaurée sur autorisation          | `e2e/session` › fermeture et relance réelles : reprise proposée, rien d'ouvert sans l'auteur ; « Ignorer » ; `desktop/sessionModule`                                                 | Conforme |
| REQ-FUN-024.01 | Zoom                            | P1  | Zoom à 200 % : fonctions essentielles accessibles                  | `e2e/shell` › à 200 % : navigation repliée, actions visibles et accessibles, sans débordement ; Ctrl + / - / 0 ; `desktop/shell` › paliers                                           | Conforme |
| REQ-FUN-024.02 | Contraste                       | P1  | Texte : au moins 4,5:1                                             | `ui/tokens` › 15 combinaisons utilisées au moins 4,5:1 ; le rouge d'erreur jamais sur l'ardoise ; axe-core (règle color-contrast)                                                    | Conforme |
| REQ-FUN-024.03 | Navigation clavier              | P1  | Parcours au clavier : aucune impasse                               | `e2e/shell` › lien d'évitement, tout se parcourt avec Tab sans impasse ; `e2e/ui` et `ui/components` › dialogue                                                                      | Conforme |

Bilan : **17 exigences conformes**, aucune réserve, aucune non conforme.

Scénario de réception du chapitre 19 (« fermer puis relancer après
changement de panneau ; retrouver le projet et l'état durable ») :
`e2e/session` › fermer après changement de panneau, relancer : reprise
proposée, conforme.

## 5. Précisions

- **REQ-FUN-017.03** : la preuve porte sur les données du roman en base.
  La comparaison des fichiers exportés viendra avec l'export (lot L09).
- **REQ-FUN-001.03** : aujourd'hui, Écriture et Réglages s'ouvrent ; les
  cinq autres ateliers s'ouvriront avec les lots qui apportent leurs
  modules.
- **Renommage et corbeille** des romans : avec l'éditeur (lot L06).
