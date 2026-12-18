# Clôture du lot L08 — Révisions, sauvegardes et récupération

## 1. Identification

| Propriété | Valeur                                                                                 |
| --------- | -------------------------------------------------------------------------------------- |
| Lot       | L08 — Révisions, sauvegardes et récupération (matrice : « Historique et sauvegardes ») |
| Version   | V0.1                                                                                   |
| Date      | 2026-12-18                                                                             |
| Branche   | `l08-reception`                                                                        |
| Référence | Cahier des charges V5.0, plan de pilotage V0.3, matrice V0.3 (2026-12-17)              |
| Statut    | Réceptionné par l'auteur le 2026-12-18                                                 |

## 2. Critère de réception du lot

Plan de pilotage V0.3 : instantanés, sauvegardes et restauration
complète testés. La matrice V0.3 affecte 7 exigences au lot, toutes en
V0.1 et en priorité P0.

Choix de cadrage de l'auteur (2026-12-17) : sauvegarde à la fermeture et
une fois par jour ; dossier local et second dossier ; pas de chiffrement
en V0.1 ; restauration de tout l'espace ; tout l'historique sur 90 jours,
puis une version par jour (décisions D41 à D45). Le lot a été découpé en
six étapes, chacune cadrée par des points validés avant toute
construction.

## 3. Étapes réalisées

| Étape  | Objet                                                               | Commit    | Fusion     |
| ------ | ------------------------------------------------------------------- | --------- | ---------- |
| L08.01 | Historique d'un roman et instantanés (migration 13)                 | `d154b00` | 2026-12-17 |
| L08.02 | Rétention de l'historique au démarrage (migration 14)               | `19b9544` | 2026-12-18 |
| L08.03 | Moteur de sauvegarde `packages/backup`, repris du POC-05            | `2b7058e` | 2026-12-18 |
| L08.04 | Écran « Sauvegardes » dans Réglages, second dossier                 | `c638645` | 2026-12-18 |
| L08.05 | Restauration complète, bascule au redémarrage ; correctif de L08.03 | `6d4e063` | 2026-12-18 |
| L08.06 | Contrôles de réception sous Windows, dossier de réception           | branche   | —          |

Chaque étape a été livrée sous forme d'archive avec empreinte SHA-256,
testée sous Windows par l'auteur, puis fusionnée dans `main` en avance
rapide. Chaque protection a été vérifiée par mutation : la retirer fait
échouer au moins un test.

## 4. Résultats observés

| Critère                                   | Résultat                                                                      |
| ----------------------------------------- | ----------------------------------------------------------------------------- |
| Historique                                | Instantanés nommés, restauration sans rien effacer, tri au-delà de 90 jours   |
| Base de données                           | Migrations 13 « instantanés » et 14 « élagage » ; schéma 14                   |
| Sauvegardes                               | Archive vérifiée avant publication ; fermeture, quotidienne, manuelle ; 7/4/6 |
| Restauration                              | Zone isolée, bascule au redémarrage, jamais d'état mélangé                    |
| Accessibilité                             | axe-core sans violation sur l'historique, les sauvegardes et la restauration  |
| Exigences du lot                          | 7 validées, aucune réserve                                                    |
| Contrôle complet sous Windows (`6d4e063`) | 1 764 réussis, 1 ignoré, 0 échec                                              |
| Essais de bout en bout sous Windows       | 119 réussis                                                                   |
| Application empaquetée                    | CONFORME (`check:packaged`, schéma 14, sauvegarde publiée dans l'application) |
| Réseau au niveau du système               | CONFORME, aucune connexion externe sur 60 s (`check:network`)                 |

Le détail par exigence et les preuves sont dans
`docs/project/l08-acceptance.md`.

## 5. Constats techniques du lot

| Réf.   | Constat                                                                                                                                                                                                                                                            | Suite donnée                                                                                                                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L08-C1 | Pendant le contrôle de L08.02, deux essais du prototype POC-01A (`interruptions.test.ts`) ont échoué : Node s'est arrêté sur une assertion interne de zlib (code 134 au lieu de 137).                                                                              | Fichier relancé seul : 11 sur 11. Prototype non modifié par le lot. Même famille que L03-C10.                                                                                                                                          |
| L08-C2 | Pendant le contrôle de L08.05, l'essai INT-006 du prototype POC-14A a échoué : Chromium s'est planté pendant son arrêt volontaire (`0xC0000005` au lieu de 137).                                                                                                   | Contrôle suivant complet sans échec. Prototype non modifié par le lot. Rattaché à L03-C10.                                                                                                                                             |
| L08-C3 | Pendant `check:packaged`, Chromium a de nouveau signalé le redémarrage de son service réseau interne (L08.03 et L08.04).                                                                                                                                           | Suite de L07-C1. Contrôles restés CONFORMES, aucune connexion externe. À surveiller.                                                                                                                                                   |
| L08-C4 | Écritures de `git` bloquées par moments par l'antivirus (« Permission denied » pendant `git add` en L08.03 et `git commit` en L08.04).                                                                                                                             | Suite de L06-C4. Contourné par les relances enchaînées ; dépôt contrôlé sain (`git fsck`) à chaque fusion.                                                                                                                             |
| L08-C5 | Défaut trouvé sous Windows pendant le contrôle de L08.05 : l'accusé « Compris » d'un échec de sauvegarde pouvait être perdu, l'application se fermant avant la fin d'une écriture lente (antivirus). Le message du commit `6d4e063` ne mentionne pas ce correctif. | Corrigé dans `6d4e063` : écritures de l'état dans l'ordre, attendues avant de quitter ; « Compris » retiré une fois l'accusé enregistré. Reproduit puis vérifié en ralentissant l'écriture. Tracé ici, l'historique n'est pas réécrit. |
| L08-C6 | `git pull --ff-only` a une fois refusé avec « Cannot fast-forward to multiple branches », alors que la configuration est saine (une seule branche suivie, une seule règle de récupération).                                                                        | Cause probable : récupération automatique de VS Code en même temps. Sans effet ; contourné par `git fetch origin && git merge --ff-only origin/main`.                                                                                  |

Constats antérieurs toujours ouverts : L07-C1 (suivi par L08-C3),
L06-C4 (suivi par L08-C4), L05-C3 et L03-C10 (prototypes).

## 6. Décisions prises pendant le lot

**D41** — Quand sauvegarder (2026-12-17) : à la fermeture si la base a
changé, en 2 minutes au plus (au-delà, rien n'est publié et l'échec est
signalé au démarrage suivant) ; une fois par jour, 10 minutes après
l'ouverture si aucune sauvegarde n'a moins de 24 heures, puis contrôle
chaque heure.

**D42** — Où sauvegarder (2026-12-17) : `Documents\Roman Studio\Sauvegardes`,
et un second dossier facultatif (clé USB, NAS, dossier synchronisé) ;
copie vérifiée après chaque sauvegarde ; un second dossier absent
n'affecte jamais la sauvegarde locale.

**D43** — Pas de chiffrement des sauvegardes en V0.1 (2026-12-17).

**D44** — Restauration de tout l'espace (2026-12-17) : base, images et
documents importés, jamais le dossier des sauvegardes ; sauvegarde
« avant restauration » d'abord ; bascule au redémarrage.

**D45** — Rétention (2026-12-17) : toutes les versions sur 90 jours,
puis une par jour ; version initiale, version courante, imports et
instantanés toujours gardés. Sauvegardes : 7 quotidiennes,
4 hebdomadaires, 6 mensuelles ; la plus récente et les archives `.keep`
toujours gardées.

**D46** — Chemins des dossiers de sauvegarde (2026-12-18) : seule
exception à la règle « jamais de chemin transmis à la fenêtre » ; le
chemin complet des deux dossiers est affiché dans Réglages uniquement,
jamais au journal.

**D47** — Zone isolée de restauration (2026-12-18) : dans
`Documents\Roman Studio\.restauration`, sur le même disque que l'espace,
pour que la bascule ne soit que des renommages ; l'état de la
restauration reste dans le dossier de l'application. Le bouton affiche
« Restaurer » (nom accessible « Restaurer la sauvegarde du … »).

## 7. Points reportés aux lots suivants

| Origine         | Point                                                                  | Lot cible |
| --------------- | ---------------------------------------------------------------------- | --------- |
| REQ-FUN-073.03  | Copie vers un service en ligne (le dossier synchronisé suffit en V0.1) | À décider |
| D43             | Chiffrement des sauvegardes                                            | À décider |
| Second dossier  | Recopie des sauvegardes manquées pendant qu'il était absent            | À décider |
| Restauration    | Restaurer un seul roman (aujourd'hui : tout l'espace)                  | À décider |
| L05-C3, L03-C10 | Failles et instabilité des prototypes (dont L08-C1 et L08-C2)          | À décider |

## 8. Anomalies restantes et réserves

Aucune anomalie bloquante ouverte, aucune réserve. On peut désormais
nommer des instantanés et revenir à une version, l'historique ancien est
allégé sans rien perdre d'important, l'espace est sauvegardé
automatiquement (à la fermeture et chaque jour), avec une copie sur une
clé ou un NAS, et une sauvegarde peut être restaurée en entier sans
risque de mélange. Les vrais manuscrits restent interdits jusqu'à la
réception des exportations et de l'installation (L09).

## 9. Décision de réception

**D48** — Lot L08 réceptionné par l'auteur le 2026-12-18 : 7 exigences
validées, sans réserve ; contrôle complet sous Windows sur `6d4e063`
(1 764 essais réussis, aucun échec), 119 essais de bout en bout,
application empaquetée et vérification réseau conformes, vérification
manuelle de l'historique, des sauvegardes, du second dossier et de la
restauration par l'auteur.

## 10. Prochaine étape

Lot L09 — Exportation et distribution (exports Word et PDF, installation
et réinstallation).
