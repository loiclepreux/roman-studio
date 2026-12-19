# Lot L10 — Parcours de réception sur un roman fictif (étape L10.03)

## 1. Identification

| Propriété | Valeur                                                                |
| --------- | --------------------------------------------------------------------- |
| Lot       | L10 — Réception de la version V0.1                                    |
| Étape     | L10.03 — Parcours complet sur un roman fictif                         |
| Date      | 2026-12-19                                                            |
| Branche   | `l10-scenario` (depuis `main`, `86c5c22`)                             |
| Référence | Plan de pilotage V0.3 (§ 27.3), cahier des charges V5.0 (chap. 3)     |
| Exigences | REQ-FUN-003.01 (parcours complet), REQ-FUN-003.04 (validation finale) |
| Données   | Fictives uniquement (vrais manuscrits interdits : D57)                |

## 2. Parcours automatique

Fichier : `apps/desktop/e2e/reception.e2e.ts`. Un seul profil, dans
l'application réelle et par ses écrans ; chaque étape part de l'état
laissé par la précédente.

| Étape | Opérations du plan (§ 27.3)                                               | Ce que l'essai vérifie                                                                                                                                   |
| ----- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Création d'un projet et d'un manuscrit                                    | Roman créé depuis la Bibliothèque, sans compte ni réseau                                                                                                 |
| 2, 3  | Rédaction de chapitres, scènes, modifications, enregistrement automatique | Deux paragraphes, une seconde scène, un second chapitre, la scène déplacée vers lui ; chaque fois « enregistré » sans Ctrl+S ; arbre publié exact        |
| 4     | Fermeture inattendue, récupération                                        | Processus coupé brutalement après « enregistré », relance : texte confirmé retrouvé à l'identique                                                        |
| 5, 6  | Sauvegarde, restauration                                                  | « Sauvegarder maintenant », puis texte ajouté ; restauration confirmée, redémarrage, message : le texte ajouté a disparu, l'état sauvegardé est revenu   |
| 7     | Importation Word                                                          | Rapport, roman créé ; copie immuable identique à l'original                                                                                              |
| 8     | Correction                                                                | « fautte » remplacé par « faute » après aperçu ; le reste du roman inchangé                                                                              |
| 9     | Mise en forme                                                             | Réglages d'exportation : titres de chapitre à 24 pt pour tout le roman                                                                                   |
| 10    | Exportation Word et PDF (CA-003.01)                                       | Deux fichiers publiés et relus : correction présente, faute absente, titre à 24 pt (Word et PDF), texte à 12 pt ; document importé et sa copie inchangés |
| 11    | Validation finale refusée (CA-003.04)                                     | Rapport lu, fichier choisi, puis fenêtre fermée (Échap, puis « Fermer ») : aucun fichier publié, aucun fichier provisoire                                |

Mutations, une à la fois : enregistrement automatique retardé de 10
minutes (étapes 2 à 6 en échec) ; taille des titres ignorée dans le
Word (étape 10 en échec) ; fichier de destination créé dès son choix
(étapes 10 et 11 en échec).

## 3. Vérification manuelle de l'auteur

Avec l'application installée (`pack:installer`, puis l'installateur) et
des données fictives uniquement. Cocher chaque ligne.

| N°  | Action                                                                                             | Résultat attendu                                                        |
| --- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | Bibliothèque : « Nouveau roman », titre fictif                                                     | Le roman apparaît dans la bibliothèque                                  |
| 2   | L'ouvrir ; « Nouveau chapitre » ; écrire deux paragraphes ; « + Nouvelle scène » ; écrire          | « Enregistré à hh:mm » apparaît seul, sans Ctrl+S                       |
| 3   | « Nouveau chapitre », puis « Déplacer vers… » la seconde scène dans le chapitre 2                  | La scène est dans le chapitre 2, son texte intact                       |
| 4   | Écrire une phrase, attendre « Enregistré », puis tuer Roman Studio dans le Gestionnaire des tâches | À la relance, la phrase est là                                          |
| 5   | Réglages : « Sauvegarder maintenant »                                                              | Sauvegarde réussie, listée avec sa date                                 |
| 6   | Écrire une phrase de plus ; Réglages : « Restaurer la sauvegarde du… », confirmer                  | Redémarrage, message « Espace restauré… » ; la phrase de plus a disparu |
| 7   | Bibliothèque : « Importer un document Word », un document fictif                                   | Rapport lisible ; roman créé ; le document d'origine n'a pas changé     |
| 8   | Rechercher un mot, le remplacer après aperçu, une seule occurrence cochée                          | Seule l'occurrence cochée change                                        |
| 9   | Réglages d'exportation : titre de chapitre à 24 pt                                                 | « Réglages d'exportation enregistrés. »                                 |
| 10  | « Exporter… » en Word, puis en PDF ; ouvrir les deux fichiers                                      | Texte complet et corrigé, titres plus grands, A4, numéros de page       |
| 11  | « Exporter… », choisir un fichier, puis fermer sans exporter                                       | Aucun fichier dans le dossier choisi                                    |

## 4. Résultats sous Windows

Campagne de l'auteur du 2026-12-19, branche `l10-scenario` :

| Campagne                               | Résultat                                         |
| -------------------------------------- | ------------------------------------------------ |
| Parcours de réception seul             | 9 étapes sur 9                                   |
| Essais de bout en bout (Playwright)    | 31 fichiers, 147 essais sur 147                  |
| Installateur réel                      | Fabriqué (`Roman-Studio-Installation-0.1.0.exe`) |
| Vérification manuelle (§ 3, 11 lignes) | Conforme                                         |

Aucun fichier de l'application ni des paquets n'a changé à cette étape :
le contrôle complet de L10.02 (`86c5c22`) reste valable.

## 5. Statuts proposés

| Exigence       | Libellé                                           | Statut proposé |
| -------------- | ------------------------------------------------- | -------------- |
| REQ-FUN-003.01 | Parcours import-écriture-correction-design-export | Validé         |
| REQ-FUN-003.04 | Validation finale                                 | Validé         |
