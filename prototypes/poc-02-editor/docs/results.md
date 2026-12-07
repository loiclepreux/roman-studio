# POC-02 — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                                              |
| -------------------- | ------------------------------------------------------------------- |
| Projet               | Roman Studio                                                        |
| Prototype            | POC-02                                                              |
| Intitulé             | Éditeur de texte et contrat RS-DOC                                  |
| Version cible        | V0.1                                                                |
| Lot                  | L02                                                                 |
| Version du rapport   | 1.0                                                                 |
| Version du protocole | 1.0                                                                 |
| Statut               | Essais conformes, arbitrages rendus — réception formelle en attente |
| Date                 | 2026-12-07                                                          |
| Branche              | `realign/l02-prototypes`                                            |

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

| Critère             | Objet                                  | Résultat                                                                                              |
| ------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| CRIT-001            | Saisie                                 | Conforme                                                                                              |
| CRIT-002            | Paragraphes                            | Conforme                                                                                              |
| CRIT-003            | Titres                                 | Conforme (aller-retour RS-DOC)                                                                        |
| CRIT-004 à 006      | Gras, italique, soulignement           | Conforme                                                                                              |
| CRIT-007            | Listes                                 | Conforme                                                                                              |
| CRIT-010            | 100 annulations et 100 rétablissements | **Conforme** : 101 états identiques, identifiants intacts                                             |
| CRIT-011            | Unicode                                | **Conforme** : 6 corpus (accents, ligatures, NFD/NFC, espaces fines, émojis, idéogrammes)             |
| CRIT-012            | IME                                    | **Conforme** (touches mortes françaises ; IME asiatique hors besoin, ARB-05)                          |
| CRIT-014            | Unicité des identifiants               | Conforme                                                                                              |
| CRIT-015            | Stabilité des identifiants             | Conforme (scission, fusion, déplacement, collage)                                                     |
| CRIT-016            | Sérialisation RS-DOC                   | Conforme (validée par le schéma POC-03A)                                                              |
| CRIT-017            | Rechargement                           | Conforme (aller-retour sans perte)                                                                    |
| CRIT-027            | Changement de document < 500 ms        | **Conforme** : 60,0 ms (PC de référence)                                                              |
| CRIT-018, 038 à 041 | Sauvegarde locale                      | **Non évalué** : éditeur non relié au stockage (lot L03)                                              |
| CRIT-019, 020       | Texte et ordre                         | Conforme                                                                                              |
| CRIT-021            | Mises en forme prises en charge        | Conforme ; pertes signalées pour les autres                                                           |
| CRIT-025            | Chargement 20 000 mots < 1 000 ms      | **Conforme** : 60,0 ms (ouverture du chapitre de 20 000 mots, PC de référence)                        |
| CRIT-026            | Saisie < 50 ms                         | **Conforme** : 200 frappes sur 20 000 mots, médiane 3,4 ms, p95 8,3 ms, max 28,7 ms (PC de référence) |

Les mesures de CRIT-025 à CRIT-027 ont été relevées le 2026-12-07 dans
Electron, sur le PC de référence, avec le panneau « Mesures » de
l'application (saisie : de l'événement `beforeinput` à la deuxième image
affichée ; changement de chapitre : du clic à l'affichage de l'éditeur).
Une première mesure a révélé l'anomalie bloquante A02-06 (p95 de 4,1 s),
corrigée avant la mesure retenue.

## 5. Essais manuels (PC Windows de référence, 2026-12-07)

Exécutés par l'auteur dans Electron (`pnpm --filter @roman-studio/poc-02-editor dev`),
sur du texte fictif. Les 8 contrôles sont conformes.

| #   | Contrôle                                         | Critères            | Résultat                         |
| --- | ------------------------------------------------ | ------------------- | -------------------------------- |
| 1   | Touches mortes françaises (`^e`, `¨i`, `` `a ``) | CRIT-011, 012       | Conforme                         |
| 2   | Typographie française (« », —, ’, espaces)       | CRIT-011            | Conforme                         |
| 3   | Ctrl+B, Ctrl+I, Ctrl+U                           | CRIT-004 à 006, 013 | Conforme                         |
| 4   | Ctrl+Z et Ctrl+Y                                 | CRIT-010, 013       | Conforme                         |
| 5   | Collage d'un paragraphe fictif depuis Word       | CRIT-009            | Conforme                         |
| 6   | Saisie rapide pendant 10 s                       | CRIT-026            | Conforme (appréciation visuelle) |
| 7   | Scission (Entrée) puis fusion (Retour arrière)   | CRIT-015, 037       | Conforme                         |
| 8   | Compteur de mots                                 | CRIT-021 (ED-021)   | Conforme                         |

### Sécurité du collage (automatisée)

`tests/paste.test.ts` colle 12 contenus hostiles (script, image distante,
`onerror`, lien `javascript:`, iframe, feuille de style distante,
`onclick`, objet, formulaire, SVG avec script, vidéo, balise `base`) :
**12/12 neutralisés** (CRIT-042, 045, 046, 047). Le schéma de l'éditeur
ne connaît aucun de ces éléments, et la CSP bloque toute requête externe
résiduelle. Un collage typique de Word conserve texte, ordre, titre, gras,
italique et soulignement (CRIT-009).

### Arbitrage ARB-05

La saisie IME asiatique est **hors besoin** (décision de l'auteur,
2026-12-07). CRIT-012 est évalué sur les touches mortes et la typographie
françaises : conforme.

## 6. Anomalies

| ID     | Gravité   | Description                                                                                                                                                                                                                                                | Statut                                                |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| A02-01 | Majeure   | Nombre de paragraphes toujours égal à 1 (séparateur incohérent)                                                                                                                                                                                            | Corrigé                                               |
| A02-02 | Mineure   | « Bonjour ! » compté comme deux mots                                                                                                                                                                                                                       | Corrigé                                               |
| A02-03 | Majeure   | CSP de production autorisant une connexion WebSocket locale                                                                                                                                                                                                | Corrigé                                               |
| A02-04 | Mineure   | `setTextAlign` crée une étape d'historique même sans changement                                                                                                                                                                                            | Ouvert (comportement Tiptap, sans perte)              |
| A02-06 | Bloquante | Saisie sur 20 000 mots : médiane 129,7 ms, p95 4 113 ms, max 4 763 ms (panneau de mesures, PC de référence). Cause : à chaque frappe, la pagination recréait un éditeur complet du chapitre, mesurait les lignes en O(n²) et s'exécutait avant l'affichage | Corrigé — médiane 3,4 ms, p95 8,3 ms après correction |
| A02-05 | Info      | Envelopper un paragraphe dans une citation ou une liste lui attribuait un nouvel identifiant                                                                                                                                                               | Corrigé (ARB-03 : l'identifiant est conservé)         |

## 7. Conclusion

Tiptap/ProseMirror permet de garantir des identifiants de blocs stables
et un historique sans perte sur 100 opérations, et de produire le contrat
RS-DOC de POC-03A. Tous les critères obligatoires évalués sont conformes sur le PC de
référence ; les arbitrages ARB-02, ARB-03 et ARB-05 sont rendus.
Décision proposée : **retenir Tiptap/ProseMirror** pour l'éditeur V0.1,
sous réserve de la réception formelle par l'auteur. Le raccordement au
stockage (CRIT-018, 038 à 041) relève du lot L03.

## 8. Historique

| Version | Date       | Modification        |
| ------- | ---------- | ------------------- |
| 1.0     | 2026-12-07 | Création du rapport |
