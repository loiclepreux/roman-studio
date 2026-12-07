# POC-03A — Intégrité SQLite, révisions immuables et FTS5

Prototype du lot L02, sur **données exclusivement fictives**.

Il vérifie que SQLite (`node:sqlite`) peut porter le modèle documentaire
de Roman Studio : projets isolés, registre des entités, blocs à
identifiant stable, révisions immuables (décision D03), contrôle de
révision optimiste et recherche plein texte.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Modèle

```text
projects ─┬─ entities (registre : id, project_id, kind)
          │     ├─ manuscripts ─┬─ chapters
          │     │               ├─ scenes
          │     │               └─ blocks ── block_versions (contenu RS-DOC immuable, SHA-256)
          │     └─ characters / places / events / objects ── entity_relations
          │
manuscripts.head_revision_id ──► revisions (immuables, parente, séquence)
                                   ├─ revision_chapters (ordre, titre)
                                   └─ revision_scenes (ordre, titre, statut)
                                         └─► scene_manifests (partagés, immuables)
                                               └─ scene_manifest_blocks (bloc, version, ordre)
anchors ──► (révision, scène, manifeste, bloc, version)
search_index (FTS5, état publié uniquement)
```

Toutes les garanties d'isolation et d'immutabilité sont portées par
SQLite (clés étrangères composites, `CHECK`, déclencheurs) et testées en
contournant les services.

## Commandes

Depuis la racine du dépôt :

```bash
pnpm run check                                         # tests compris
pnpm --filter @roman-studio/poc-03a-sqlite dev         # démonstration
pnpm --filter @roman-studio/poc-03a-sqlite bench:small # mesures rapides
pnpm --filter @roman-studio/poc-03a-sqlite bench       # CORPUS-014 (≈ 4 min)
```

## Structure

```text
src/database/     connexion, migrations S1→S4, transactions
src/domain/       format RS-DOC (Zod), arbre éditorial, opérations, erreurs A13
src/services/     projets, révisions, recherche, intégrité, autosave
tests/            campagnes CAMP-001 à CAMP-008 (Vitest)
scripts/          CAMP-009 (performances)
fixtures/generators/  générateur de corpus déterministe
```

Les répertoires `fixtures/generated/`, `fixtures/expected/` et
`fixtures/evidence/` sont exclus de Git.
