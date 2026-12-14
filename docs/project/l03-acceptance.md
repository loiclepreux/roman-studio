# Réception du lot L03 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                       |
| --------- | ------------------------------------------------------------ |
| Lot       | L03 — Socle applicatif et noyau                              |
| Version   | V0.1                                                         |
| Date      | 2026-12-14                                                   |
| Branche   | `l03-acceptance`                                             |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 |
| Poste     | PC Windows de référence (A21), données fictives uniquement   |

## 2. Périmètre

Les 23 exigences affectées au lot L03 par la matrice de pilotage V0.3
(feuille « Exigences », revue du 2026-12-12). Pour chacune : le critère
d'acceptation (CA) du cahier des charges V5.0, les preuves (fichier de
test › nom du test) et le résultat obtenu sur le poste Windows de
référence.

## 3. Campagnes exécutées sous Windows

| Campagne                                      | Commande                                       | Résultat                                          |
| --------------------------------------------- | ---------------------------------------------- | ------------------------------------------------- |
| Contrôle complet du dépôt (`dbeeba7`)         | `pnpm run check`                               | 1 327 essais réussis, 1 ignoré (2026-12-14)       |
| Tests unitaires de l'application de bureau    | `pnpm exec vitest run apps/desktop`            | 62 réussis (2026-12-14, branche `l03-acceptance`) |
| Essais de bout en bout (Playwright)           | `pnpm --filter @roman-studio/desktop run e2e`  | 17 réussis (2026-12-14)                           |
| Application empaquetée (`--dir`)              | `pack:dir`, puis `check:packaged`              | CONFORME, 4 contrôles sur 4 (2026-12-14)          |
| Vérification réseau au niveau du système      | `check:network` (60 s, application empaquetée) | CONFORME (2026-12-14), voir § 5                   |
| Essai manuel (choix d'un fichier, annulation) | `start`, bouton « Analyser un fichier texte… » | Conforme, journal sans chemin (2026-12-14)        |

Les essais de bout en bout et les vérifications de l'application
empaquetée ne font pas partie de `pnpm run check` : ils lancent
l'application réelle et sont exécutés séparément.

## 4. Traçabilité des 23 exigences

Abréviations des fichiers de preuve :

- `shared/envelope` : `packages/shared/tests/envelope.test.ts`
- `core/commands`, `core/modules`, `core/tasks` : `packages/core/tests/`
- `db/transactions`, `db/outbox`, `db/crash`, `db/migrations` : `packages/database/tests/`
- `desktop/security`, `desktop/fileTokens`, `desktop/filesModule`, `desktop/isolatedWorker` : `apps/desktop/tests/`
- `e2e/app`, `e2e/files`, `e2e/scenario13` : `apps/desktop/e2e/`

| Exigence       | Libellé                      | P   | Critère d'acceptation (résumé)                               | Preuves                                                                                                                                                                                      | Statut proposé        |
| -------------- | ---------------------------- | --- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| REQ-FUN-001.04 | Ouverture hors réseau        | P1  | L'application s'ouvre et fonctionne sans réseau              | `check:network` (aucune connexion externe sur 60 s) ; `e2e/app` › Hors réseau (3 essais) ; `desktop/security` › Filtre réseau hors ligne                                                     | Conforme              |
| REQ-FUN-004.03 | Fonctions hors ligne         | P1  | Les fonctions du socle n'utilisent aucun service externe     | `check:network` (utilisation de l'écran et du worker pendant la mesure) ; `e2e/app` › requête externe depuis la fenêtre et depuis le processus principal refusées                            | Conforme              |
| REQ-FUN-006.01 | Local-first                  | P1  | Données locales, hors du dossier d'installation              | Base et journal dans `%APPDATA%\Roman Studio` (essai manuel du 2026-12-14, D24) ; `check:network`                                                                                            | Conforme              |
| REQ-FUN-007.01 | Main propriétaire des accès  | P0  | Seul le processus principal accède au disque                 | `e2e/app` › lecture directe d'un fichier local refusée, remontée hors du dossier refusée ; `desktop/security` › Fichiers servis par app://                                                   | Conforme              |
| REQ-FUN-007.02 | Preload minimal              | P0  | Le preload n'expose que l'API déclarée                       | `e2e/app` › seule la méthode déclarée est exposée, et elle est figée ; `desktop/security` › le preload n'expose qu'une méthode                                                               | Conforme              |
| REQ-FUN-007.03 | Renderer sans Node           | P0  | Aucune API Node dans la fenêtre                              | `e2e/app` › require, process, module et Buffer indisponibles ; `desktop/security` › Fenêtre sans accès Node ni noyau ; règle ESLint `boundaries-renderer` ; `shared/envelope` › Indépendance | Conforme              |
| REQ-FUN-007.04 | Workers isolés               | P0  | Un worker ne reçoit ni clé d'API ni accès disque global      | `desktop/isolatedWorker` › ni clé d'API, ni disque, ni processus, ni thread (sous Windows) ; `e2e/files` › analyse par le worker isolé ; `check:packaged` (application empaquetée)           | Conforme              |
| REQ-FUN-010.01 | Commandes typées             | P1  | Commande invalide refusée avant le service                   | `core/commands` › Commandes typées ; `e2e/app` › Validation des messages                                                                                                                     | Conforme              |
| REQ-FUN-010.02 | Transactions                 | P0  | Erreur en cours d'écriture : tout est annulé                 | `db/transactions` › erreur après la première écriture : transaction entière annulée ; Unité de travail SQLite                                                                                | Conforme              |
| REQ-FUN-010.03 | Tâches annulables            | P1  | Annulation confirmée seulement après l'arrêt du travail      | `core/tasks` › Tâches annulables (4 essais)                                                                                                                                                  | Conforme              |
| REQ-FUN-010.04 | Erreurs et notifications     | P1  | Disque plein simulé : notification explicite, état conservé  | `core/commands` › Erreurs et journal ; `desktop/filesModule` › erreurs sans chemin ; affichage dans la fenêtre (`e2e/files` › choix annulé). **Disque plein non simulé** : voir § 6          | Conforme avec réserve |
| REQ-FUN-011.01 | Ports stockage et IA         | P1  | Le service fonctionne avec un dépôt en mémoire, sans SQLite  | `core/commands` › le service fonctionne avec un dépôt en mémoire, sans SQLite ni Electron                                                                                                    | Conforme              |
| REQ-FUN-011.02 | Domaine indépendant de React | P1  | Le domaine n'importe ni React ni Electron                    | `core/modules` › Domaine indépendant de React et d'Electron ; règle ESLint `boundaries-core`                                                                                                 | Conforme              |
| REQ-FUN-011.03 | Adaptateurs testables        | P1  | Les adaptateurs se remplacent dans les tests                 | `core/commands` › Ports et adaptateurs ; `desktop/filesModule` (fenêtre de choix et worker remplacés)                                                                                        | Conforme              |
| REQ-FUN-011.04 | Registre modules             | P1  | Modules enregistrés sans conflit                             | `core/modules` › Registre des modules ; modules `system` et `files` de l'application                                                                                                         | Conforme              |
| REQ-FUN-012.01 | Outbox transactionnelle      | P1  | Rollback forcé : aucun événement publié                      | `db/transactions` › erreur après la première écriture : aucun événement ; une réussite écrit ensemble la note et son événement                                                               | Conforme              |
| REQ-FUN-012.02 | Événements idempotents       | P1  | Même eventId rejoué : effet consommateur unique              | `db/outbox` › rejouer le même eventId : effet consommateur unique                                                                                                                            | Conforme              |
| REQ-FUN-012.03 | Réindexation ciblée          | P1  | Un bloc modifié : seuls les index dépendants invalidés       | `db/outbox` › modifier une note : seul son index est invalidé et refait (fixture). **Aucun index réel en L03** : voir § 6                                                                    | Conforme avec réserve |
| REQ-FUN-012.04 | Reprise après panne          | P1  | Processus tué après commit : événement repris au redémarrage | `db/crash` › tué après le commit, avant la diffusion ; tué pendant un consommateur (processus réellement tués)                                                                               | Conforme              |
| REQ-FUN-013.01 | Validation Zod               | P0  | Message invalide rejeté                                      | `shared/envelope` ; `core/commands` ; `e2e/app` › message sans requestId, contenu inattendu ; `e2e/scenario13`                                                                               | Conforme              |
| REQ-FUN-013.02 | Vérification sender          | P0  | Expéditeur non autorisé refusé et journalisé                 | `e2e/app` › une autre fenêtre, même avec le preload et la même page, est refusée ; `desktop/security` › Vérification de l'expéditeur (9 essais)                                              | Conforme              |
| REQ-FUN-013.03 | Jetons de fichiers choisis   | P0  | Jeton expiré réutilisé : import refusé                       | `desktop/fileTokens` (9 essais, horloge simulée) ; `e2e/files` › jeton expiré, jeton réutilisé ; `desktop/filesModule` › chemin à la place d'un jeton                                        | Conforme              |
| REQ-FUN-013.04 | CSP restrictive              | P0  | Script distant et script en ligne bloqués                    | `e2e/app` › script distant, script en ligne et cadre bloqués ; `desktop/security` › CSP stricte                                                                                              | Conforme              |

Bilan proposé : **21 exigences conformes, 2 conformes avec réserve**
(REQ-FUN-010.04 et REQ-FUN-012.03), aucune non conforme.

Scénario de réception du chapitre 13 (canal inconnu, chemin hors racine,
message trop volumineux : trois refus journalisés sans contenu) :
`e2e/scenario13`, conforme. Scénario du chapitre 10 (même commandId deux
fois : une seule modification) : `core/commands` › Idempotence, conforme.
Scénario du chapitre 12 (processus tué après commit) : `db/crash`,
conforme.

## 5. Vérification réseau au niveau du système

Sortie obtenue sur le poste Windows de référence le 2026-12-14, avec
l'application empaquetée (`release\win-unpacked\Roman Studio.exe`) :

```
OK     témoin : connexion vers 100.120.124.171 détectée
       utilisation : chapitre-fictif.txt : 7 mots, 34 caractères
       201 relevés en 60 s, 4 processus suivis
OK     aucune connexion externe
CONFORME
```

Méthode (`apps/desktop/scripts/check-network.mjs`) : un témoin ouvre
d'abord une vraie connexion vers l'adresse réseau du poste et vérifie que
`netstat -ano` la détecte. L'application est ensuite lancée et utilisée
(écran du socle, analyse d'un fichier fictif par le worker isolé), et les
connexions de tous ses processus sont relevées toutes les 250 ms.

Limites déclarées : une connexion de moins de 250 ms peut échapper au
relevé ; les résolutions DNS passent par le service DNS de Windows et ne
sont pas attribuées à l'application ; le worker isolé, lancé à la demande,
n'est pas suivi (son code n'importe aucun module réseau, contrôlé par
`desktop/isolatedWorker`).

## 6. Réserves

| Exigence       | Réserve                                                                                                                                                             | Lot cible              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| REQ-FUN-010.04 | Le CA exige un disque plein simulé. Les erreurs typées, sans chemin, et leur affichage sont prouvés ; le disque plein (`SQLITE_FULL` → `IO_ERROR`) reste à prouver. | L04 (Constat 2 de L02) |
| REQ-FUN-012.03 | Prouvé sur une fixture (une note modifiée : seul son index refait). Aucun index réel n'existe encore : blocs et recherche arrivent avec les tables métier.          | L04                    |
