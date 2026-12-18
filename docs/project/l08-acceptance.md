# Réception du lot L08 — Dossier de preuves

## 1. Identification

| Propriété | Valeur                                                                                 |
| --------- | -------------------------------------------------------------------------------------- |
| Lot       | L08 — Révisions, sauvegardes et récupération (matrice : « Historique et sauvegardes ») |
| Version   | V0.1                                                                                   |
| Date      | 2026-12-18                                                                             |
| Branche   | `main` (`6d4e063`), puis `l08-reception`                                               |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-17)              |
| Poste     | PC Windows de référence (A21), données fictives uniquement                             |

## 2. Périmètre

Les 7 exigences affectées au lot L08 par la matrice de pilotage V0.3
(revue du 2026-12-17), toutes de version cible V0.1 et de priorité P0.
Pour chacune : le critère d'acceptation (CA) du cahier des charges V5.0,
les preuves (fichier de test › nom du test) et le résultat obtenu sur le
poste Windows de référence.

## 3. Campagnes exécutées sous Windows

| Campagne                                 | Commande                                       | Résultat                                                        |
| ---------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------- |
| Contrôle complet du dépôt (`6d4e063`)    | `pnpm run check`                               | 131 fichiers, 1 764 réussis, 1 ignoré, 0 échec (2026-12-18)     |
| Essais de bout en bout (Playwright)      | `pnpm --filter @roman-studio/desktop run e2e`  | 119 réussis, dont contrôles axe-core et zoom 200 % (2026-12-18) |
| Application empaquetée (`--dir`)         | `pack:dir`, puis `check:packaged`              | CONFORME, 5 contrôles sur 5, « schéma 14 », sauvegarde publiée  |
| Vérification réseau au niveau du système | `check:network` (60 s, application empaquetée) | CONFORME, témoin détecté, aucune connexion externe, 200 relevés |
| Vérification manuelle de l'auteur        | application empaquetée, 6 scénarios (§ 5)      | conforme (2026-12-18)                                           |

Chaque étape (L08.01 à L08.05) a en outre été testée sous Windows par
l'auteur avant sa fusion (§ 3 de `l08-closure.md`).

## 4. Traçabilité des 7 exigences

Abréviations des fichiers de preuve :

- `e2e/…` : `apps/desktop/e2e/` (`history`, `retention`, `backups`,
  `backupsScreen`, `restore`)
- `db/…` : `packages/database/tests/` (`snapshots`, `retention`)
- `backup/…` : `packages/backup/tests/` (`backup`, `rotation`,
  `archive`, `interruptions`, `service`, `secondary`, `restore`)
- axe-core : contrôle automatique WCAG 2.1 A et AA, sans violation

| Exigence       | Libellé                        | P   | Critère d'acceptation (résumé)                                                        | Preuves                                                                                                                                                                                                                                                                                                                                                               | Statut |
| -------------- | ------------------------------ | --- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| REQ-FUN-069.01 | Snapshots                      | P0  | CA-069.01 : snapshot nommé puis modification : l'ancien texte est restitué            | `db/snapshots` › instantané nommé, renommé, jamais effacé hors suppression du roman ; `e2e/history` › créer un instantané nommé, puis modifier : l'instantané rend l'ancien texte ; instantanés automatiques avant restauration et avant remplacement ; axe-core                                                                                                      | Validé |
| REQ-FUN-069.02 | Historique                     | P0  | CA-069.02 : versions de la plus récente à la plus ancienne, nature et auteur          | `db/snapshots` › historique paginé ; `e2e/history` › versions de la plus récente à la plus ancienne, nature et auteur visibles ; restaurer une version (nouvelle version, rien d'effacé) ; après relance : historique retrouvé ; axe-core, zoom 200 %                                                                                                                 | Validé |
| REQ-FUN-069.04 | Rétention                      | P0  | CA-069.04 : historique ancien réduit selon la règle, rien de protégé perdu            | `db/retention` › au-delà de 90 jours, une version par jour ; version initiale, courante, imports et instantanés gardés ; processus tué pendant le tri : rien n'est retiré ; `e2e/retention` › tri au démarrage, une fois par jour                                                                                                                                     | Validé |
| REQ-FUN-073.01 | Sauvegarde cohérente DB/actifs | P0  | CA-073.01 : sauvegarde pendant l'écriture : archive valide, restaurable à l'identique | `backup/backup` › une sauvegarde faite pendant l'écriture est restaurée à l'identique ; archive limitée à la base, aux images et aux documents importés ; `backup/interruptions` › processus tué à chaque étape et à cinq moments observés ; `backup/archive` › archive altérée détectée ; `e2e/backups` › sauvegarde à la fermeture, quotidienne, journal sans texte | Validé |
| REQ-FUN-073.02 | Rotation                       | P0  | CA-073.02 : au-delà de la limite, les plus anciennes supprimées selon la règle        | `backup/rotation` › 400 jours de sauvegardes : 14 gardées selon la règle ; archives altérées, provisoires ou étrangères jamais supprimées ; `.keep` toujours gardées ; `backup/backup` › échec d'une nouvelle sauvegarde : les précédentes intactes                                                                                                                   | Validé |
| REQ-FUN-073.03 | NAS/USB/cloud optionnels       | P0  | CA-073.03 : NAS déconnecté : la tâche échoue sans affecter la copie locale            | `backup/secondary` › second dossier débranché : la copie échoue, la sauvegarde locale est intacte ; copie abîmée détectée ; second dossier plein ; `backup/interruptions` › coupure pendant la copie ; `e2e/backupsScreen` › clé débranchée puis rebranchée ; axe-core, zoom 200 %                                                                                    | Validé |
| REQ-FUN-073.04 | Restauration staging           | P0  | CA-073.04 : restaurer une archive corrompue : projet actif intact                     | `backup/restore` › archive altérée : restauration refusée, rien d'inscrit, espace intact ; coupure à chaque étape de la bascule : ancien ou nouvel espace, jamais un mélange ; `e2e/restore` › sauvegarde abîmée refusée avec un message clair ; restauration complète avec redémarrage ; axe-core                                                                    | Validé |

Bilan : **7 exigences validées**, aucune réserve, aucune non conforme.

Scénario de réception du chapitre 73 (« NAS indisponible et archive
corrompue : conserver la dernière copie valide et refuser la
restauration ») : `backup/secondary` › second dossier débranché ;
`backup/restore` › archive altérée refusée ; `e2e/backupsScreen` et
`e2e/restore` › les deux depuis l'écran.

## 5. Vérification manuelle de l'auteur (2026-12-18)

Avec l'application empaquetée et des données fictives :

1. Instantané « Avant essai », puis restauration d'une version : texte
   rendu, instantané listé.
2. « Sauvegarder maintenant » : sauvegarde listée, archive et empreinte
   dans `Documents\Roman Studio\Sauvegardes`.
3. Second dossier choisi : sauvegarde copiée, « local et second
   dossier ».
4. Second dossier débranché : sauvegarde locale faite, indisponibilité
   signalée, puis copie reprise une fois rebranché.
5. Restauration d'une sauvegarde : redémarrage, roman ajouté ensuite
   disparu, message de restauration.
6. Fermeture après une modification : « Sauvegarde avant fermeture… »,
   puis sauvegarde listée au lancement suivant.

Résultat : conforme.

## 6. Précisions

- **REQ-FUN-069.01, 069.02** : un instantané est un nom posé sur une
  version immuable (migration 13), sans copie du texte. Restaurer une
  version crée une nouvelle version, précédée d'un instantané
  automatique ; rien n'est effacé.
- **REQ-FUN-069.04** : le tri a lieu au démarrage, au plus une fois par
  jour, roman par roman, en une transaction (migration 14) ; seules les
  versions de plus de 90 jours sont concernées.
- **REQ-FUN-073.01** : l'archive `.rsbackup` (format repris du POC-05)
  contient une copie cohérente de la base (API de sauvegarde de SQLite),
  les images et les documents importés, un manifeste et les empreintes
  SHA-256. Elle est écrite sous un nom provisoire, relue en entier, puis
  publiée d'un coup ; une coupure ne publie jamais d'archive abîmée.
- **REQ-FUN-073.03** : le « cloud » est un dossier synchronisé choisi
  comme second dossier ; l'application ne se connecte jamais à Internet.
- **REQ-FUN-073.04** : la restauration se prépare application ouverte
  (relecture, extraction dans une zone isolée, sauvegarde « avant
  restauration ») et la bascule a lieu au redémarrage, base fermée.
- **Mutations** : chaque protection livrée a été retirée volontairement
  au moins une fois ; un test a chaque fois échoué (environ 70 mutations
  sur les étapes L08.03 à L08.05, en plus de celles de L08.01 et
  L08.02). Cinq mutations restent sans effet observable, par
  construction : deux nettoyages de la reprise que le balayage du dossier
  refait, la protection `.keep` que la règle de rotation garantit déjà,
  le contrôle de fermeture que la sauvegarde de fermeture refait, et un
  contrôle de version de la base doublé par un second.
- **Réseau** : pendant `check:packaged`, Chromium a de nouveau signalé le
  redémarrage de son service réseau interne (constat L08-C3) ; les deux
  contrôles sont restés conformes.
