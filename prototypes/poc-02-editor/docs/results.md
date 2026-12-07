# POC-02 — Rapport de résultats

## 1. Identification

| Propriété            | Valeur                                                                    |
| -------------------- | ------------------------------------------------------------------------- |
| Projet               | Roman Studio                                                              |
| Prototype            | POC-02                                                                    |
| Intitulé             | Éditeur de texte et contrat RS-DOC                                        |
| Version cible        | V0.1                                                                      |
| Lot                  | L02                                                                       |
| Version du rapport   | 1.0                                                                       |
| Version du protocole | 1.0                                                                       |
| Statut               | Essais automatisés et manuels conformes — mesures instrumentées à relever |
| Date                 | 2026-12-07                                                                |
| Branche              | `realign/l02-prototypes`                                                  |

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
| CRIT-012            | IME                                    | Touches mortes conformes ; IME asiatique non évalué                                       |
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

### Restent à faire pour une réception complète

1. **Réactivité instrumentée** (CRIT-025 à 027) : dans l'éditeur, cliquer
   sur le bouton **Mesures** (ou Ctrl+Maj+M) pour ouvrir le panneau de mesures, cliquer sur
   « Charger le chapitre de test (20 000 mots) », taper une centaine de
   caractères, puis changer de chapitre. Le panneau affiche les valeurs
   et leur conformité ; les reporter ici.
2. **IME asiatique** (CRIT-012) : seules les touches mortes françaises ont
   été testées. À arbitrer : le besoin est-il réel pour un auteur
   francophone ? (ARB-05)

## 6. Anomalies

| ID     | Gravité   | Description                                                                                                                                                                                                                                                | Statut                                   |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| A02-01 | Majeure   | Nombre de paragraphes toujours égal à 1 (séparateur incohérent)                                                                                                                                                                                            | Corrigé                                  |
| A02-02 | Mineure   | « Bonjour ! » compté comme deux mots                                                                                                                                                                                                                       | Corrigé                                  |
| A02-03 | Majeure   | CSP de production autorisant une connexion WebSocket locale                                                                                                                                                                                                | Corrigé                                  |
| A02-04 | Mineure   | `setTextAlign` crée une étape d'historique même sans changement                                                                                                                                                                                            | Ouvert (comportement Tiptap, sans perte) |
| A02-06 | Bloquante | Saisie sur 20 000 mots : médiane 129,7 ms, p95 4 113 ms, max 4 763 ms (panneau de mesures, PC de référence). Cause : à chaque frappe, la pagination recréait un éditeur complet du chapitre, mesurait les lignes en O(n²) et s'exécutait avant l'affichage | Corrigé, mesure à reprendre              |
| A02-05 | Info      | Envelopper un paragraphe dans une citation ou une liste lui attribue un nouvel identifiant                                                                                                                                                                 | Ouvert (à arbitrer avec POC-07 Ancres)   |

## 7. Conclusion

Tiptap/ProseMirror permet de garantir des identifiants de blocs stables
et un historique sans perte sur 100 opérations, et de produire le contrat
RS-DOC de POC-03A. La décision reste **en attente** des mesures instrumentées (§ 5)
et du raccordement au stockage
(lot L03).

## 8. Historique

| Version | Date       | Modification        |
| ------- | ---------- | ------------------- |
| 1.0     | 2026-12-07 | Création du rapport |
