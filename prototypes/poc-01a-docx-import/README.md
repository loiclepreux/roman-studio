# POC-01A — Importation DOCX locale et non destructive

Prototype du lot L02, sur **données exclusivement fictives**.

Il vérifie qu'un document Word peut être importé dans Roman Studio sans
jamais perdre de texte en silence : copie indépendante, inspection
sécurisée, conversion vers RS-DOC v1, rapport complet **avant**
confirmation, puis activation transactionnelle (manuscrit, révision
initiale, ressources) ou annulation sans trace.

- Protocole : [`docs/protocol.md`](docs/protocol.md)
- Résultats : [`docs/results.md`](docs/results.md)

## Chaîne de traitement

```text
source.docx ──(lecture seule, SHA-256)──► copie indépendante (zone de préparation)
   │
   ▼  worker d'analyse (garde réseau, aucune écriture)
ZIP contrôlé (yauzl) ─► XML restreint (saxes : sans DTD) ─► paquet OOXML
   ─► parcours des histoires (corps, cellules, notes, commentaires,
      en-têtes, zones de texte) en deux représentations des révisions
   ─► RS-DOC v1 + annexe (tableaux, images, notes, liens, champs…)
   ─► contrôles : extraction indépendante, Mammoth comparatif, schéma
   ▼
rapport JSON versionné (activationAllowed) ── AWAITING_CONFIRMATION
   │ confirmation explicite (+ politique des révisions si présentes)
   ▼
ressources écrites ─► transaction SQLite unique ─► COMPLETED
```

| Niveau | Éléments                                                                                      |
| ------ | --------------------------------------------------------------------------------------------- |
| N1     | Texte, ordre, paragraphes vides, titres, sauts de page, séparateurs de scène, gras, italique  |
| N2     | Listes imbriquées, tableaux, images, notes, commentaires, liens, champs, révisions, sections  |
| N3     | Table des matières, en-têtes, pieds de page, équations, formes, OLE, macros (jamais exécutés) |
| N4     | Contenus actifs : SVG actifs, URL dangereuses, ressources déguisées (refusés)                 |

## Commandes

Depuis la racine du dépôt :

```bash
pnpm run check                                              # tests compris
pnpm --filter @roman-studio/poc-01a-docx-import dev         # démonstration
pnpm --filter @roman-studio/poc-01a-docx-import bench:small # mesures rapides
pnpm --filter @roman-studio/poc-01a-docx-import bench       # CORPUS-026 (10 à froid + 10 à chaud)
pnpm --filter @roman-studio/poc-01a-docx-import bench --complementary
pnpm --filter @roman-studio/poc-01a-docx-import word:inputs # origine Word (CORPUS-018)
```

`POC01A_REPETITIONS=3 pnpm exec vitest run prototypes/poc-01a-docx-import`
réduit les campagnes répétées (10 par défaut, conforme au protocole).

## Structure

```text
src/source.ts          contrôles de la source, copie indépendante, empreintes
src/zip/archive.ts     lecture ZIP contrôlée (noms, liens, chiffrement, tailles, ratio, CRC)
src/xml/tree.ts        analyse XML restrictive (DTD interdite, profondeur, nœuds, encodage)
src/ooxml/             paquet, relations, styles, numérotation, parcours des histoires
src/convert/rsdoc.ts   conversion RS-DOC v1, provenance, structure, pertes
src/analyze.ts         orchestration, annexe, ressources, contrôle indépendant
src/mammothCheck.ts    conversion comparative Mammoth et assainissement HTML
src/report.ts          rapport JSON versionné (Zod)
src/worker.ts          worker d'analyse avec garde réseau
src/prepare.ts         préparation isolée, progression, annulation
src/activate.ts        confirmation et activation transactionnelle
src/recovery.ts        reprise après interruption
fixtures/generators/   générateur OOXML, corpus fictifs, oracle indépendant
scripts/               mesures, entrées Word et réenregistrement par Word
tests/                 campagnes du protocole (voir docs/results.md)
```

Les fichiers générés (`fixtures/generated/`, `fixtures/evidence/`,
`*.docx`) sont exclus de Git.
