# POC-02 — Éditeur de texte et contrat RS-DOC

Prototype du lot L02, sur **données exclusivement fictives**.

Il évalue Tiptap/ProseMirror dans Electron : saisie, mise en forme
sémantique, historique d'annulation, identifiants de blocs stables et
conversion vers le format RS-DOC persisté par POC-03A.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Commandes

Depuis la racine du dépôt :

```bash
pnpm --filter @roman-studio/poc-02-editor dev     # application Electron
pnpm --filter @roman-studio/poc-02-editor build   # build de contrôle
pnpm run check                                    # tests compris
```

## Points clés

- `src/renderer/extensions/BlockId.ts` : identifiant UUID stable par bloc.
- `src/renderer/document/rsDoc.ts` : conversion éditeur ↔ RS-DOC v1 avec
  rapport des pertes.
- La pagination visuelle (règles, marges, en-têtes, pieds de page) relève
  de POC-06 (V0.5) : elle est conservée mais gelée.
- Le manuscrit reste en mémoire : le raccordement au stockage passe par
  l'IPC validé du lot L03.
