# POC-07 — Ancres persistantes et invalidation

Prototype du lot L11 (version cible V0.2), sur **données exclusivement
fictives**. Aucun écran, aucune base : l'application n'est pas modifiée.

Une ancre relie une note ou un commentaire à un passage précis du texte.
Le prototype vérifie qu'elle reste juste quand le texte change, ou
qu'elle signale qu'elle ne l'est plus — sans jamais se déplacer seule
vers un autre passage.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Les quatre états

| État       | Valeur      | Quand                                                            |
| ---------- | ----------- | ---------------------------------------------------------------- |
| Attachée   | `attached`  | Passage retrouvé à l'identique (même décalé ou déplacé)          |
| Obsolète   | `stale`     | Passage toujours en place, mais son texte a changé               |
| À résoudre | `ambiguous` | Plusieurs passages identiques possibles ; l'ancre ne choisit pas |
| Orpheline  | `orphaned`  | Passage disparu ; la note et son historique sont conservés       |

## Organisation

```text
src/schema.ts     document > scènes > paragraphes (identifiants stables)
src/anchor.ts     modèle d'ancre du chapitre 32, empreinte SHA-256
src/resolve.ts    règle de résolution après chaque transaction
src/blocks.ts     unicité des identifiants, divisions et alias de fusion
src/session.ts    édition sans écran avec annuler / rétablir
src/benchmark.ts  mesure CRIT-06 (20 000 mots, 1 000 ancres)
tests/reference.test.ts    M01 à M30 et TEST-ANCH-01 à 03
tests/property.test.ts     10 000 séquences aléatoires (modèle témoin)
tests/performance.test.ts  CRIT-06
```

## Commandes

Depuis la racine du dépôt :

```bash
pnpm run check                                        # tests compris
pnpm --filter @roman-studio/poc-07-anchors run bench  # mesure CRIT-06
```
