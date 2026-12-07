# POC-02 — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                               |
| -------------------- | ---------------------------------------------------- |
| Projet               | Roman Studio                                         |
| Prototype            | POC-02                                               |
| Intitulé             | Éditeur de texte et contrat RS-DOC                   |
| Version cible        | V0.1                                                 |
| Lot                  | L02                                                  |
| Version du rapport   | 1.0                                                  |
| Version du protocole | 1.0                                                  |
| Statut               | Essais automatisés exécutés — essais manuels à faire |
| Date                 | 2026-12-07                                           |
| Branche              | `realign/l02-prototypes`                             |

## 2. Constat initial

Le prototype contenait un éditeur Tiptap complet sur le plan visuel
(ruban, typographie, règles, marges, en-têtes et pieds de page, aperçu
paginé), mais :

- aucun identifiant de bloc (REQ-FUN-027.02, P0, CRIT-014/015) ;
- aucun contrat RS-DOC ni rapport de pertes (CRIT-016, 021) ;
- aucun test des seuils POC-02 : 100 annuler/rétablir, accents/IME,
  20 000 mots (matrice V0.3, A29) ;
- des statistiques fausses : nombre de paragraphes toujours égal à 1,
  ponctuation française comptée comme des mots ;
- une CSP de production autorisant `ws://127.0.0.1:*`.

La pagination visuelle (règles, marges miroir, en-têtes, pieds de page)
relève de POC-06, prévu en V0.5 (cahier des charges, chap. 30 : « pagination
différée »). Elle est **conservée mais gelée** : aucun développement
supplémentaire avant POC-06.

## 3. Travaux réalisés

| Élément                          | Fichier                                 |
| -------------------------------- | --------------------------------------- |
| Identifiants de blocs stables    | `src/renderer/extensions/BlockId.ts`    |
| Conversion éditeur ↔ RS-DOC v1   | `src/renderer/document/rsDoc.ts`        |
| Statistiques corrigées           | `src/renderer/utils/textStatistics.ts`  |
| CSP sans WebSocket en production | `electron.vite.config.ts`, `index.html` |
| Tests de seuil                   | `tests/editor.test.ts`                  |

Règles des identifiants : un bloc nouveau, collé ou importé reçoit un
UUID ; lors d'une scission, le fragment qui garde le plus de texte garde
l'identifiant (le premier en cas d'égalité) ; une fusion garde
l'identifiant du premier bloc ; un déplacement conserve l'identifiant ;
les attributions suivent l'historique d'annulation.

La conversion RS-DOC ne conserve que la structure sémantique (RM-029).
La mise en forme directe (police, taille, couleur, retraits en mm,
interlignes, liens) est **signalée dans le rapport de pertes**, jamais
supprimée silencieusement. Un test croisé valide les blocs produits avec
le schéma Zod de POC-03A.

## 4. Résultats

Environnement : Linux x64, Node.js 22.23.5, Tiptap 3.35, DOM de test
happy-dom (sans moteur de rendu).

| Critère             | Objet                                  | Résultat                                                                                  |
| ------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------- |
| CRIT-001            | Saisie                                 | Conforme                                                                                  |
| CRIT-002            | Paragraphes                            | Conforme                                                                                  |
| CRIT-003            | Titres                                 | Conforme (aller-retour RS-DOC)                                                            |
| CRIT-004 à 006      | Gras, italique, soulignement           | Conforme                                                                                  |
| CRIT-007            | Listes                                 | Conforme                                                                                  |
| CRIT-010            | 100 annulations et 100 rétablissements | **Conforme** : 101 états identiques, identifiants intacts                                 |
| CRIT-011            | Unicode                                | **Conforme** : 6 corpus (accents, ligatures, NFD/NFC, espaces fines, émojis, idéogrammes) |
| CRIT-012            | IME                                    | **Non évalué** : saisie réelle requise                                                    |
| CRIT-014            | Unicité des identifiants               | Conforme                                                                                  |
| CRIT-015            | Stabilité des identifiants             | Conforme (scission, fusion, déplacement, collage)                                         |
| CRIT-016            | Sérialisation RS-DOC                   | Conforme (validée par le schéma POC-03A)                                                  |
| CRIT-017            | Rechargement                           | Conforme (aller-retour sans perte)                                                        |
| CRIT-018, 038 à 041 | Sauvegarde locale                      | **Non évalué** : éditeur non relié au stockage (lot L03)                                  |
| CRIT-019, 020       | Texte et ordre                         | Conforme                                                                                  |
| CRIT-021            | Mises en forme prises en charge        | Conforme ; pertes signalées pour les autres                                               |
| CRIT-025            | Chargement 20 000 mots < 1 000 ms      | Indicatif conforme (DOM sans rendu)                                                       |
| CRIT-026            | Saisie < 50 ms                         | Indicatif conforme (médiane sur 50 frappes, sans rendu)                                   |

Les mesures de CRIT-025 et CRIT-026 ne sont pas opposables : elles
n'incluent ni le rendu ni la mise en page. Elles doivent être reprises
dans Electron sur le PC de référence.

## 5. Essais manuels restant à exécuter (PC Windows de référence)

1. **IME** (CRIT-012) : clavier japonais (Microsoft IME) et touches mortes
   françaises (`^` + `e`, `¨` + `i`) ; 50 saisies ; aucune perte ni
   duplication ; vérifier les identifiants de blocs après composition.
2. **Raccourcis** (CRIT-013) : Ctrl+B/I/U, Ctrl+Z/Y, Ctrl+Entrée.
3. **Presse-papiers** (CRIT-009, 042, 045) : coller depuis Word et une
   page web ; aucun script exécuté, aucune ressource distante chargée.
4. **Réactivité réelle** (CRIT-025 à 027) dans Electron avec le chapitre
   de 20 000 mots, outils de performance Chromium.

## 6. Anomalies

| ID     | Gravité | Description                                                                                | Statut                                   |
| ------ | ------- | ------------------------------------------------------------------------------------------ | ---------------------------------------- |
| A02-01 | Majeure | Nombre de paragraphes toujours égal à 1 (séparateur incohérent)                            | Corrigé                                  |
| A02-02 | Mineure | « Bonjour ! » compté comme deux mots                                                       | Corrigé                                  |
| A02-03 | Majeure | CSP de production autorisant une connexion WebSocket locale                                | Corrigé                                  |
| A02-04 | Mineure | `setTextAlign` crée une étape d'historique même sans changement                            | Ouvert (comportement Tiptap, sans perte) |
| A02-05 | Info    | Envelopper un paragraphe dans une citation ou une liste lui attribue un nouvel identifiant | Ouvert (à arbitrer avec POC-07 Ancres)   |

## 7. Conclusion

Tiptap/ProseMirror permet de garantir des identifiants de blocs stables
et un historique sans perte sur 100 opérations, et de produire le contrat
RS-DOC de POC-03A. La décision reste **en attente** des essais manuels
(IME, presse-papiers, réactivité réelle) et du raccordement au stockage
(lot L03).

## 8. Historique

| Version | Date       | Modification        |
| ------- | ---------- | ------------------- |
| 1.0     | 2026-12-07 | Création du rapport |
