/**
 * CAMP-006 — Révisions documentaires (décision D03).
 * Variantes REV-001 à REV-016 (CRIT-065 : 16/16 rejetées) et CRIT-051 à CRIT-064.
 * Traçabilité : AC-040, REQ-FUN-014.04, REQ-FUN-027.01 à 027.04.
 */
import type { DatabaseSync } from 'node:sqlite';

import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import type { ChangeOperation } from '../src/domain/changes.ts';
import { isDomainError } from '../src/domain/errors.ts';
import { newId, nowIso } from '../src/domain/ids.ts';
import type { RevisionSnapshot } from '../src/domain/manuscriptTree.ts';
import {
  count,
  createDatabase,
  expectRejected,
  fingerprint,
  openDraftRevision,
  paragraph,
  seedMinimal,
} from './helpers.ts';

let database: DatabaseSync;
let a: ReturnType<typeof seedMinimal>;

beforeEach(() => {
  database = createDatabase();
  a = seedMinimal(database, 'Projet A');
});

afterEach(() => {
  database.close();
});

function run(sql: string, ...parameters: (string | number | null)[]): void {
  database.prepare(sql).run(...parameters);
}

function edit(
  operations: ChangeOperation[],
  expected = a.revisions.headRevisionId(a.manuscript.id),
) {
  return a.revisions.applyChanges(a.manuscript.id, { expectedRevisionId: expected }, operations);
}

function insertRevision(
  manuscriptId: string,
  projectId: string,
  parentId: string | null,
  sequence: number,
  id = newId(),
): void {
  run(
    `INSERT INTO revisions (id, project_id, manuscript_id, parent_id, sequence, kind, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id,
    projectId,
    manuscriptId,
    parentId,
    sequence,
    sequence === 1 ? 'initial' : 'edit',
    nowIso(),
  );
}

function versionOf(blockId: string, revisionId = a.revisions.headRevisionId(a.manuscript.id)) {
  const row = database
    .prepare(
      `SELECT smb.block_version_id FROM revision_scenes AS rs
       JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
       WHERE rs.revision_id = ? AND smb.block_id = ?`,
    )
    .get(revisionId, blockId);

  return String(row?.['block_version_id']);
}

function manifestOf(sceneId: string, revisionId = a.revisions.headRevisionId(a.manuscript.id)) {
  return String(
    database
      .prepare(
        'SELECT scene_manifest_id FROM revision_scenes WHERE revision_id = ? AND scene_id = ?',
      )
      .get(revisionId, sceneId)?.['scene_manifest_id'],
  );
}

/** Manifeste de scène brouillon (non référencé) créé par SQL direct. */
function draftManifest(sceneId = a.ids.scene): string {
  const id = newId();
  run(
    `INSERT INTO scene_manifests
     (id, project_id, manuscript_id, scene_id, content_hash, block_count, created_at)
     VALUES (?, ?, ?, ?, ?, 1, ?)`,
    id,
    a.project.id,
    a.manuscript.id,
    sceneId,
    id.replaceAll('-', '').padEnd(64, '0'),
    nowIso(),
  );
  return id;
}

function insertManifestBlock(
  manifestId: string,
  position: number,
  blockId: string,
  versionId: string,
): void {
  run(
    `INSERT INTO scene_manifest_blocks
     (manifest_id, manuscript_id, scene_id, position, block_id, block_version_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    manifestId,
    a.manuscript.id,
    a.ids.scene,
    position,
    blockId,
    versionId,
  );
}

describe('Variantes de révisions invalides', () => {
  test('REV-001 — révision parente inexistante', () => {
    expectRejected(database, () => insertRevision(a.manuscript.id, a.project.id, newId(), 2));
  });

  test('REV-002 — révision parente d’un autre manuscrit', () => {
    const other = a.projects.createManuscript(a.project.id, 'Autre roman');

    expectRejected(
      database,
      () => insertRevision(other.manuscript.id, a.project.id, a.revision.revisionId, 2),
      /FOREIGN KEY/u,
    );
  });

  test('REV-003 — révision parente d’un autre projet', () => {
    const b = seedMinimal(database, 'Projet B');

    expectRejected(
      database,
      () => insertRevision(b.manuscript.id, b.project.id, a.revision.revisionId, 2),
      /FOREIGN KEY/u,
    );
  });

  test('REV-004 — révision référencée comme son propre parent', () => {
    const id = newId();

    expectRejected(
      database,
      () => insertRevision(a.manuscript.id, a.project.id, id, 2, id),
      /CHECK constraint failed|RS_REVISION_ORDER/u,
    );
  });

  test('REV-005 — cycle entre deux révisions', () => {
    const second = edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('v2') }]);

    // Rattacher la révision 1 à la révision 2 créerait un cycle.
    expectRejected(
      database,
      () =>
        run(
          'UPDATE revisions SET parent_id = ? WHERE id = ?',
          second.revisionId,
          a.revision.revisionId,
        ),
      /RS_IMMUTABLE/u,
    );
  });

  test('REV-006 — cycle entre plusieurs révisions', () => {
    edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('v2') }]);
    const third = edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('v3') }]);

    expectRejected(
      database,
      () =>
        run(
          'UPDATE revisions SET parent_id = ? WHERE id = ?',
          third.revisionId,
          a.revision.revisionId,
        ),
      /RS_IMMUTABLE/u,
    );

    // Une révision ne peut pas avoir pour parente une révision plus récente.
    expectRejected(
      database,
      () => insertRevision(a.manuscript.id, a.project.id, third.revisionId, 2),
      /RS_REVISION_ORDER|UNIQUE/u,
    );
  });

  test('REV-007 — modification interdite d’une révision existante', () => {
    expectRejected(
      database,
      () => run("UPDATE revisions SET message = 'x' WHERE id = ?", a.revision.revisionId),
      /RS_IMMUTABLE/u,
    );
    expectRejected(
      database,
      () => run('DELETE FROM revisions WHERE id = ?', a.revision.revisionId),
      /RS_IMMUTABLE/u,
    );
    expectRejected(
      database,
      () =>
        run(
          "UPDATE revision_chapters SET title = 'x' WHERE revision_id = ?",
          a.revision.revisionId,
        ),
      /RS_IMMUTABLE/u,
    );
    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
           VALUES (?, ?, ?, 9, 'Ajout tardif')`,
          a.revision.revisionId,
          a.manuscript.id,
          a.ids.chapter,
        ),
      /RS_REVISION_SEALED/u,
    );
  });

  test('REV-008 — modification d’une version de bloc immuable', () => {
    expectRejected(
      database,
      () =>
        run(
          "UPDATE block_versions SET content_text = 'falsifié' WHERE id = ?",
          versionOf(a.ids.blocks[0]),
        ),
      /RS_IMMUTABLE/u,
    );
  });

  test('REV-009 — version de bloc inexistante', () => {
    const manifest = draftManifest();

    expectRejected(
      database,
      () => insertManifestBlock(manifest, 0, a.ids.blocks[0], newId()),
      /FOREIGN KEY/u,
    );
  });

  test('REV-010 — version appartenant à un bloc incompatible', () => {
    const manifest = draftManifest();

    expectRejected(
      database,
      () => insertManifestBlock(manifest, 0, a.ids.blocks[0], versionOf(a.ids.blocks[1])),
      /FOREIGN KEY/u,
    );
  });

  test('REV-011 — manifeste contenant une référence interprojets', () => {
    const b = seedMinimal(database, 'Projet B');
    const draft = openDraftRevision(database, a.manuscript.id);

    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
           VALUES (?, ?, ?, 0, 'C')`,
          draft,
          a.manuscript.id,
          b.ids.chapter,
        ),
      /FOREIGN KEY/u,
    );

    const manifest = draftManifest();
    const foreignVersion = String(
      database.prepare('SELECT id FROM block_versions WHERE block_id = ?').get(b.ids.blocks[0])?.[
        'id'
      ],
    );

    expectRejected(
      database,
      () => insertManifestBlock(manifest, 0, b.ids.blocks[0], foreignVersion),
      /FOREIGN KEY/u,
    );
  });

  test('REV-012 — position dupliquée dans le manifeste', () => {
    const draft = openDraftRevision(database, a.manuscript.id);
    const other = newId();

    run(
      `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
       VALUES (?, ?, ?, 0, 'C')`,
      draft,
      a.manuscript.id,
      a.ids.chapter,
    );

    run(
      'INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)',
      other,
      a.project.id,
      'chapter',
      nowIso(),
    );
    run(
      'INSERT INTO chapters (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)',
      other,
      a.project.id,
      a.manuscript.id,
      nowIso(),
    );

    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
           VALUES (?, ?, ?, 0, 'C bis')`,
          draft,
          a.manuscript.id,
          other,
        ),
      /UNIQUE constraint failed: revision_chapters\.revision_id, revision_chapters\.position/u,
    );

    const manifest = draftManifest();
    insertManifestBlock(manifest, 0, a.ids.blocks[0], versionOf(a.ids.blocks[0]));

    expectRejected(
      database,
      () => insertManifestBlock(manifest, 0, a.ids.blocks[1], versionOf(a.ids.blocks[1])),
      /UNIQUE constraint failed: scene_manifest_blocks\.manifest_id, scene_manifest_blocks\.position/u,
    );
  });

  test('REV-013 — empreinte de contenu incorrecte', () => {
    // La base n'accepte qu'une empreinte SHA-256 bien formée…
    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO block_versions
           (id, project_id, manuscript_id, block_id, content_json, content_text, content_hash, created_at)
           VALUES (?, ?, ?, ?, ?, 'x', 'pas-une-empreinte', ?)`,
          newId(),
          a.project.id,
          a.manuscript.id,
          a.ids.blocks[0],
          JSON.stringify({
            schema: 'rs-block',
            version: 1,
            id: a.ids.blocks[0],
            node: paragraph('x'),
          }),
          nowIso(),
        ),
      /CHECK constraint failed/u,
    );

    // …et une empreinte bien formée mais fausse est refusée à la lecture.
    database.exec('DROP TRIGGER block_versions_no_update');
    run(
      `UPDATE block_versions SET content_hash = ? WHERE id = ?`,
      'f'.repeat(64),
      versionOf(a.ids.blocks[0]),
    );

    const error = expectRejected(database, () => a.revisions.readHead(a.manuscript.id));
    expect(isDomainError(error, 'INVALID')).toBe(true);
  });

  test('REV-014 — suppression d’une version encore référencée', () => {
    expectRejected(
      database,
      () => run('DELETE FROM block_versions WHERE id = ?', versionOf(a.ids.blocks[0])),
      /RS_IMMUTABLE/u,
    );
  });

  test('REV-015 — ancre vers un bloc absent du manifeste', () => {
    const second = edit([{ op: 'removeBlock', blockId: a.ids.blocks[2] }]);

    const error = expectRejected(database, () =>
      a.revisions.createAnchor({
        revisionId: second.revisionId,
        blockId: a.ids.blocks[2],
        start: 0,
        end: 1,
        kind: 'comment',
      }),
    );
    expect(isDomainError(error, 'NOT_FOUND')).toBe(true);

    // Insertion directe : le bloc n'est pas dans le manifeste de la scène.
    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO anchors (
            id, project_id, manuscript_id, revision_id, scene_id, scene_manifest_id,
            block_id, block_version_id, start_offset, end_offset, kind, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'comment', ?)`,
          newId(),
          a.project.id,
          a.manuscript.id,
          second.revisionId,
          a.ids.scene,
          manifestOf(a.ids.scene, second.revisionId),
          a.ids.blocks[2],
          versionOf(a.ids.blocks[2], a.revision.revisionId),
          nowIso(),
        ),
      /FOREIGN KEY/u,
    );
  });

  test('REV-016 — ancre vers une version incompatible', () => {
    const oldVersion = versionOf(a.ids.blocks[0]);
    const second = edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('Neuf.') }]);

    expectRejected(
      database,
      () =>
        a.revisions.createAnchor({
          revisionId: second.revisionId,
          blockId: a.ids.blocks[0],
          blockVersionId: oldVersion,
          start: 0,
          end: 1,
          kind: 'note',
        }),
      /FOREIGN KEY/u,
    );

    expectRejected(
      database,
      () =>
        a.revisions.createAnchor({
          revisionId: second.revisionId,
          blockId: a.ids.blocks[0],
          start: 0,
          end: 999,
          kind: 'note',
        }),
      /RS_ANCHOR_RANGE/u,
    );
  });
});

describe('Révisions valides', () => {
  test('CORPUS-002 — révision initiale, manifeste et trois versions', () => {
    const head = a.revisions.readHead(a.manuscript.id);

    expect(head.sequence).toBe(1);
    expect(head.chapters[0]?.scenes[0]?.blocks.map((block) => block.id)).toEqual([...a.ids.blocks]);
    expect(count(database, 'block_versions')).toBe(3);
    expect(a.revision.createdVersions).toBe(3);
  });

  test('CRIT-056/057 — seules les versions modifiées sont créées', () => {
    const result = edit([
      { op: 'setBlock', blockId: a.ids.blocks[1], node: paragraph('Deuxième bloc révisé.') },
    ]);

    expect(result.createdVersions).toBe(1);
    expect(result.reusedVersions).toBe(2);
    expect(count(database, 'block_versions')).toBe(4);
  });

  test('CRIT-051 — un bloc déplacé conserve son identifiant et sa version', () => {
    const before = versionOf(a.ids.blocks[2]);
    const result = edit([{ op: 'addScene', chapterId: a.ids.chapter, title: 'Scène 2' }]);
    const sceneTwo = a.revisions.read(result.revisionId).chapters[0]?.scenes[1]?.id ?? '';

    const moved = edit([
      { op: 'moveBlock', blockId: a.ids.blocks[2], sceneId: sceneTwo, index: 0 },
    ]);
    const head = a.revisions.read(moved.revisionId);

    expect(head.chapters[0]?.scenes[1]?.blocks[0]?.id).toBe(a.ids.blocks[2]);
    expect(versionOf(a.ids.blocks[2])).toBe(before);
    expect(moved.createdVersions).toBe(0);
  });

  test('REQ-FUN-028.01 — scinder puis fusionner une scène sans perdre les blocs', () => {
    const split = edit([
      { op: 'splitScene', sceneId: a.ids.scene, atBlockIndex: 1, title: 'Suite' },
    ]);
    const afterSplit = a.revisions.read(split.revisionId).chapters[0]?.scenes ?? [];

    expect(afterSplit.map((scene) => scene.blocks.length)).toEqual([1, 2]);

    const merged = edit([
      { op: 'mergeScenes', sceneId: afterSplit[1]?.id ?? '', intoSceneId: a.ids.scene },
    ]);
    const blocks = a.revisions.read(merged.revisionId).chapters[0]?.scenes[0]?.blocks ?? [];

    expect(blocks.map((block) => block.id)).toEqual([...a.ids.blocks]);
    expect(merged.createdVersions).toBe(0);
  });

  test('REQ-FUN-014.04 — deux enregistrements sur la même révision : CONFLICT sans écrasement', () => {
    const base = a.revision.revisionId;

    edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('Version A') }], base);

    const error = expectRejected(database, () =>
      edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('Version B') }], base),
    );

    expect(isDomainError(error, 'CONFLICT')).toBe(true);
    expect(a.revisions.readHead(a.manuscript.id).chapters[0]?.scenes[0]?.blocks[0]?.text).toBe(
      'Version A',
    );
  });

  test('Une commande rejouée ne produit qu’une seule révision', () => {
    const commandId = newId();
    const options = { expectedRevisionId: a.revision.revisionId, commandId };
    const operations: ChangeOperation[] = [
      { op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('Une fois') },
    ];

    const first = a.revisions.applyChanges(a.manuscript.id, options, operations);
    const second = a.revisions.applyChanges(a.manuscript.id, options, operations);

    expect(second.replayed).toBe(true);
    expect(second.revisionId).toBe(first.revisionId);
    expect(count(database, 'revisions')).toBe(2);
  });

  test('La restauration crée une nouvelle révision sans effacer l’historique', () => {
    edit([{ op: 'removeBlock', blockId: a.ids.blocks[0] }]);
    const restored = a.revisions.restore(a.manuscript.id, a.revision.revisionId, {
      expectedRevisionId: a.revisions.headRevisionId(a.manuscript.id),
    });

    const head = a.revisions.read(restored.revisionId);

    expect(head.sequence).toBe(3);
    expect(head.chapters[0]?.scenes[0]?.blocks.map((block) => block.id)).toEqual([...a.ids.blocks]);
    expect(restored.createdVersions).toBe(0);
    expect(a.revisions.listRevisions(a.manuscript.id).map((revision) => revision.kind)).toEqual([
      'initial',
      'edit',
      'restore',
    ]);
  });

  test('La révision publiée ne peut pas reculer', () => {
    edit([{ op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('v2') }]);

    expectRejected(
      database,
      () =>
        run(
          'UPDATE manuscripts SET head_revision_id = ? WHERE id = ?',
          a.revision.revisionId,
          a.manuscript.id,
        ),
      /RS_HEAD_REVISION/u,
    );
  });

  test('Partage structurel : seule la scène modifiée reçoit un nouveau manifeste', () => {
    const scenes = edit([
      { op: 'addScene', chapterId: a.ids.chapter, title: 'Scène 2' },
      { op: 'addScene', chapterId: a.ids.chapter, title: 'Scène 3' },
    ]);
    const untouched = a.revisions.read(scenes.revisionId).chapters[0]?.scenes[2]?.id ?? '';
    const before = manifestOf(untouched);

    const result = edit([
      { op: 'setBlock', blockId: a.ids.blocks[0], node: paragraph('Seule modification.') },
    ]);

    expect(result.createdManifests).toBe(1);
    expect(result.reusedManifests).toBe(2);
    expect(manifestOf(untouched)).toBe(before);
  });

  test('Un manifeste de scène publié est figé', () => {
    expectRejected(
      database,
      () =>
        insertManifestBlock(
          manifestOf(a.ids.scene),
          3,
          a.ids.blocks[0],
          versionOf(a.ids.blocks[0]),
        ),
      /RS_MANIFEST_SEALED/u,
    );
    expectRejected(
      database,
      () =>
        run(
          'UPDATE revision_scenes SET scene_manifest_id = ? WHERE revision_id = ?',
          newId(),
          a.revision.revisionId,
        ),
      /RS_IMMUTABLE/u,
    );
  });

  test('CRIT-063 — une révision invalide ne laisse aucune écriture partielle', () => {
    const before = fingerprint(database);

    expect(() =>
      edit([
        { op: 'insertBlock', sceneId: a.ids.scene, node: paragraph('Bloc valide') },
        { op: 'addChapter', title: 'Chapitre valide' },
        // Titre vide interdit par la règle métier RS-DOC.
        { op: 'insertBlock', sceneId: a.ids.scene, node: { type: 'heading', attrs: { level: 2 } } },
      ]),
    ).toThrow();

    expect(fingerprint(database)).toBe(before);
  });

  test('CRIT-064 — historique de 101 révisions : 101/101 états attendus', () => {
    // Structure initiale : 5 chapitres, 20 scènes, 100 blocs.
    const chapters = Array.from({ length: 5 }, (_, c) => ({
      id: newId(),
      title: `Chapitre ${String(c + 1)}`,
      scenes: Array.from({ length: 4 }, (_, s) => ({
        id: newId(),
        title: `Scène ${String(c * 4 + s + 1)}`,
        status: 'draft' as const,
        blocks: Array.from({ length: 5 }, (_, b) => ({
          id: newId(),
          node: paragraph(`Bloc ${String((c * 4 + s) * 5 + b + 1)}.`),
        })),
      })),
    }));

    const { manuscript } = a.projects.createManuscript(a.project.id, 'Historique', { chapters });

    const sceneIds = chapters.flatMap((chapter) => chapter.scenes.map((scene) => scene.id));
    const blockIds = chapters.flatMap((chapter) =>
      chapter.scenes.flatMap((scene) => scene.blocks.map((block) => block.id)),
    );
    const chapterIds = chapters.map((chapter) => chapter.id);

    const history: RevisionSnapshot[] = [a.revisions.readHead(manuscript.id)];

    const plan: ((step: number) => ChangeOperation)[] = [];

    for (let i = 0; i < 30; i += 1) {
      plan.push((step) => ({
        op: 'setBlock',
        blockId: blockIds[i] ?? '',
        node: paragraph(`Contenu modifié à l’étape ${String(step)}.`),
      }));
    }

    for (let i = 0; i < 20; i += 1) {
      plan.push(() => ({
        op: 'setBlock',
        blockId: blockIds[30 + i] ?? '',
        node: {
          type: 'paragraph',
          attrs: { textAlign: 'justify' },
          content: [{ type: 'text', text: `Bloc ${String(31 + i)}.`, marks: [{ type: 'italic' }] }],
        },
      }));
    }

    for (let i = 0; i < 15; i += 1) {
      plan.push((step) => ({
        op: 'insertBlock',
        sceneId: sceneIds[i] ?? '',
        index: 0,
        node: paragraph(`Nouveau bloc ${String(step)}.`),
      }));
    }

    for (let i = 0; i < 15; i += 1) {
      plan.push(() => ({ op: 'removeBlock', blockId: blockIds[99 - i] ?? '' }));
    }

    for (let i = 0; i < 10; i += 1) {
      plan.push(() => ({
        op: 'moveBlock',
        blockId: blockIds[50 + i] ?? '',
        sceneId: sceneIds[19 - i] ?? '',
        index: 0,
      }));
    }

    for (let i = 0; i < 10; i += 1) {
      plan.push(() =>
        i % 2 === 0
          ? { op: 'moveChapter', chapterId: chapterIds[i % 5] ?? '', index: 4 }
          : {
              op: 'moveScene',
              sceneId: sceneIds[i] ?? '',
              chapterId: chapterIds[0] ?? '',
              index: 0,
            },
      );
    }

    expect(plan).toHaveLength(100);

    for (const [index, operation] of plan.entries()) {
      const result = a.revisions.applyChanges(
        manuscript.id,
        { expectedRevisionId: a.revisions.headRevisionId(manuscript.id) },
        [operation(index + 1)],
      );

      history.push(a.revisions.read(result.revisionId));
    }

    const revisions = a.revisions.listRevisions(manuscript.id);

    expect(revisions).toHaveLength(101);
    expect(revisions.map((revision) => revision.sequence)).toEqual(
      Array.from({ length: 101 }, (_, index) => index + 1),
    );

    let matching = 0;

    for (const snapshot of history) {
      if (JSON.stringify(a.revisions.read(snapshot.revisionId)) === JSON.stringify(snapshot)) {
        matching += 1;
      }
    }

    expect(matching).toBe(101);

    // Contrôles indépendants de quelques états attendus.
    const blocksOf = (snapshot: RevisionSnapshot | undefined) =>
      (snapshot?.chapters ?? []).flatMap((chapter) =>
        chapter.scenes.flatMap((scene) => scene.blocks),
      );

    expect(blocksOf(history[0])).toHaveLength(100);
    expect(blocksOf(history[1]).find((block) => block.id === blockIds[0])?.text).toBe(
      'Contenu modifié à l’étape 1.',
    );
    expect(blocksOf(history[65])).toHaveLength(115);
    expect(blocksOf(history[80])).toHaveLength(100);
    expect(blocksOf(history[100])).toHaveLength(100);
  });
});
