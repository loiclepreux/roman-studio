/**
 * CAMP-004 — Intégrité relationnelle.
 * Variantes INV-001 à INV-024 (CRIT-043 : 24/24 rejetées sans altération).
 * Traçabilité : AC-038, AC-039, AC-041, AC-042.
 */
import type { DatabaseSync } from 'node:sqlite';

import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { newId, nowIso } from '../src/domain/ids.ts';
import { isDomainError } from '../src/domain/errors.ts';
import {
  createDatabase,
  expectRejected,
  insertEntity,
  openDraftRevision,
  paragraph,
  seedMinimal,
} from './helpers.ts';

let database: DatabaseSync;
let a: ReturnType<typeof seedMinimal>;
let b: ReturnType<typeof seedMinimal>;

beforeEach(() => {
  database = createDatabase();
  a = seedMinimal(database, 'Projet A');
  b = seedMinimal(database, 'Projet B');
});

afterEach(() => {
  database.close();
});

function run(sql: string, ...parameters: (string | number | null)[]): void {
  database.prepare(sql).run(...parameters);
}

describe('Variantes relationnelles invalides', () => {
  test('INV-001 — clé primaire dupliquée', () => {
    expectRejected(
      database,
      () =>
        run(
          'INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
          a.project.id,
          'Doublon',
          nowIso(),
          nowIso(),
        ),
      /UNIQUE constraint failed: projects\.id/u,
    );
  });

  test('INV-002 — clé étrangère inexistante', () => {
    expectRejected(database, () => insertEntity(database, newId(), 'character'), /FOREIGN KEY/u);
  });

  test('INV-003 — champ obligatoire absent', () => {
    expectRejected(
      database,
      () =>
        run(
          'INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, NULL, ?, ?)',
          newId(),
          nowIso(),
          nowIso(),
        ),
      /NOT NULL constraint failed: projects\.title/u,
    );
  });

  test('INV-004 — violation d’une contrainte UNIQUE', () => {
    const one = a.projects.createEntity(a.project.id, 'character', 'Anna');
    const two = a.projects.createEntity(a.project.id, 'character', 'Bruno');

    a.projects.relate(a.project.id, one.id, two.id, 'friend');

    expectRejected(
      database,
      () => a.projects.relate(a.project.id, one.id, two.id, 'friend'),
      /UNIQUE/u,
    );
  });

  test('INV-005 — identifiant invalide', () => {
    expectRejected(
      database,
      () =>
        run(
          'INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
          'projet-1',
          'Titre',
          nowIso(),
          nowIso(),
        ),
      /CHECK constraint failed/u,
    );
  });

  test('INV-006 — type d’entité inconnu', () => {
    expectRejected(
      database,
      () => insertEntity(database, a.project.id, 'dragon'),
      /CHECK constraint failed/u,
    );
  });

  test('INV-007 — statut inconnu', () => {
    const error = expectRejected(database, () =>
      a.revisions.applyChanges(
        a.manuscript.id,
        { expectedRevisionId: a.revision.revisionId },
        // @ts-expect-error statut volontairement invalide
        [{ op: 'setSceneStatus', sceneId: a.ids.scene, status: 'published' }],
      ),
    );
    expect(isDomainError(error, 'INVALID')).toBe(true);

    const draft = openDraftRevision(database, a.manuscript.id);
    run(
      `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
       VALUES (?, ?, ?, 0, 'C')`,
      draft,
      a.manuscript.id,
      a.ids.chapter,
    );

    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO revision_scenes
           (revision_id, manuscript_id, chapter_id, scene_id, scene_manifest_id, position, title, status)
           VALUES (?, ?, ?, ?, (SELECT id FROM scene_manifests WHERE scene_id = ?), 0, 'S', 'published')`,
          draft,
          a.manuscript.id,
          a.ids.chapter,
          a.ids.scene,
          a.ids.scene,
        ),
      /CHECK constraint failed/u,
    );
  });

  test('INV-008 — valeur numérique négative interdite', () => {
    expectRejected(
      database,
      () => run('UPDATE manuscripts SET target_word_count = -1 WHERE id = ?', a.manuscript.id),
      /CHECK constraint failed/u,
    );
  });

  test('INV-009 — pourcentage supérieur à 100', () => {
    expectRejected(
      database,
      () => run('UPDATE manuscripts SET completion_percent = 101 WHERE id = ?', a.manuscript.id),
      /CHECK constraint failed/u,
    );
  });

  test('INV-010 — pourcentage inférieur à 0', () => {
    expectRejected(
      database,
      () => run('UPDATE manuscripts SET completion_percent = -1 WHERE id = ?', a.manuscript.id),
      /CHECK constraint failed/u,
    );
  });

  test('INV-011 — valeur booléenne invalide', () => {
    expectRejected(
      database,
      () => run('UPDATE projects SET is_demo = 2 WHERE id = ?', a.project.id),
      /CHECK constraint failed/u,
    );
    expectRejected(
      database,
      () => run("UPDATE projects SET is_demo = 'oui' WHERE id = ?", a.project.id),
      /cannot store TEXT value in INTEGER column/u,
    );
  });

  test('INV-012 — manuscrit rattaché à un projet incompatible', () => {
    // Projet en corbeille.
    a.projects.trashProject(b.project.id);

    const error = expectRejected(database, () =>
      a.projects.createManuscript(b.project.id, 'Refusé'),
    );
    expect(isDomainError(error, 'FORBIDDEN')).toBe(true);

    expectRejected(
      database,
      () => insertEntity(database, b.project.id, 'manuscript'),
      /RS_PROJECT_IN_TRASH/u,
    );

    // Registre et table spécialisée en désaccord sur le projet.
    const id = insertEntity(database, a.project.id, 'manuscript');
    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO manuscripts (id, project_id, title, created_at, updated_at)
           VALUES (?, ?, 'X', ?, ?)`,
          id,
          b.project.id,
          nowIso(),
          nowIso(),
        ),
      /FOREIGN KEY/u,
    );
  });

  for (const [code, kind, table] of [
    ['INV-013', 'chapter', 'chapters'],
    ['INV-014', 'scene', 'scenes'],
    ['INV-015', 'block', 'blocks'],
  ] as const) {
    test(`${code} — ${kind} rattaché à un autre projet`, () => {
      // Entité enregistrée dans le projet B mais rattachée au manuscrit du projet A.
      const id = insertEntity(database, b.project.id, kind);

      expectRejected(
        database,
        () =>
          run(
            `INSERT INTO ${table} (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)`,
            id,
            b.project.id,
            a.manuscript.id,
            nowIso(),
          ),
        /FOREIGN KEY/u,
      );

      // Par le service : réutiliser un élément du projet B dans le manuscrit A.
      const foreignId =
        kind === 'chapter' ? b.ids.chapter : kind === 'scene' ? b.ids.scene : b.ids.blocks[0];

      const operation =
        kind === 'chapter'
          ? { op: 'addChapter' as const, chapterId: foreignId, title: 'Intrus' }
          : kind === 'scene'
            ? { op: 'addScene' as const, chapterId: a.ids.chapter, sceneId: foreignId, title: 'X' }
            : {
                op: 'insertBlock' as const,
                sceneId: a.ids.scene,
                blockId: foreignId,
                node: paragraph('Intrus'),
              };

      const error = expectRejected(database, () =>
        a.revisions.applyChanges(a.manuscript.id, { expectedRevisionId: a.revision.revisionId }, [
          operation,
        ]),
      );
      expect(isDomainError(error, 'FORBIDDEN')).toBe(true);
    });
  }

  test('INV-016 — relation interprojets interdite', () => {
    const anna = a.projects.createEntity(a.project.id, 'character', 'Anna');
    const port = b.projects.createEntity(b.project.id, 'place', 'Port');

    expectRejected(
      database,
      () => a.projects.relate(a.project.id, anna.id, port.id, 'located-in'),
      /FOREIGN KEY/u,
    );
  });

  test('INV-017 — modification interdite du projet parent', () => {
    expectRejected(
      database,
      () =>
        run('UPDATE manuscripts SET project_id = ? WHERE id = ?', b.project.id, a.manuscript.id),
      /RS_IMMUTABLE_PARENT/u,
    );
    expectRejected(
      database,
      () => run('UPDATE entities SET project_id = ? WHERE id = ?', b.project.id, a.ids.chapter),
      /RS_IMMUTABLE_PARENT/u,
    );
  });

  test('INV-018 — modification interdite du manuscrit parent', () => {
    const other = a.projects.createManuscript(a.project.id, 'Autre roman');

    expectRejected(
      database,
      () =>
        run(
          'UPDATE chapters SET manuscript_id = ? WHERE id = ?',
          other.manuscript.id,
          a.ids.chapter,
        ),
      /RS_IMMUTABLE_PARENT/u,
    );
  });

  test('INV-019 — modification interdite du chapitre parent (manifeste publié)', () => {
    const result = a.revisions.applyChanges(
      a.manuscript.id,
      { expectedRevisionId: a.revision.revisionId },
      [{ op: 'addChapter', title: 'Chapitre 2' }],
    );
    const other = a.revisions.read(result.revisionId).chapters[1];

    expectRejected(
      database,
      () =>
        run(
          'UPDATE revision_scenes SET chapter_id = ? WHERE revision_id = ? AND scene_id = ?',
          other?.id ?? null,
          result.revisionId,
          a.ids.scene,
        ),
      /RS_IMMUTABLE/u,
    );
  });

  test('INV-020 — modification interdite de la scène parente (manifeste publié)', () => {
    expectRejected(
      database,
      () =>
        run(
          'UPDATE scene_manifest_blocks SET scene_id = ? WHERE block_id = ?',
          newId(),
          a.ids.blocks[0],
        ),
      /RS_IMMUTABLE/u,
    );
  });

  test('INV-021 — entité spécialisée sans registre correspondant', () => {
    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO characters (id, project_id, name, created_at, updated_at)
           VALUES (?, ?, 'Fantôme', ?, ?)`,
          newId(),
          a.project.id,
          nowIso(),
          nowIso(),
        ),
      /FOREIGN KEY/u,
    );
  });

  test('INV-022 — type spécialisé incompatible', () => {
    const id = insertEntity(database, a.project.id, 'place');

    expectRejected(
      database,
      () =>
        run(
          `INSERT INTO characters (id, project_id, name, created_at, updated_at)
           VALUES (?, ?, 'Lieu déguisé', ?, ?)`,
          id,
          a.project.id,
          nowIso(),
          nowIso(),
        ),
      /FOREIGN KEY/u,
    );
  });

  test('INV-023 — suppression d’un parent encore protégé', () => {
    expectRejected(
      database,
      () => run('DELETE FROM projects WHERE id = ?', a.project.id),
      /FOREIGN KEY/u,
    );
    expectRejected(
      database,
      () => run('DELETE FROM manuscripts WHERE id = ?', a.manuscript.id),
      /FOREIGN KEY/u,
    );
  });

  test('INV-024 — suppression d’une entité encore référencée', () => {
    const anna = a.projects.createEntity(a.project.id, 'character', 'Anna');
    const port = a.projects.createEntity(a.project.id, 'place', 'Port');
    a.projects.relate(a.project.id, anna.id, port.id, 'located-in');

    expectRejected(
      database,
      () => run('DELETE FROM entities WHERE id = ?', port.id),
      /FOREIGN KEY/u,
    );
    expectRejected(
      database,
      () => run('DELETE FROM entities WHERE id = ?', a.ids.blocks[0]),
      /FOREIGN KEY/u,
    );
  });
});

describe('Cas positifs', () => {
  test('Les projets indépendants restent isolés', () => {
    const headA = a.revisions.readHead(a.manuscript.id);
    const headB = b.revisions.readHead(b.manuscript.id);

    expect(headA.projectId).toBe(a.project.id);
    expect(headB.projectId).toBe(b.project.id);
    expect(a.projects.listManuscripts(a.project.id).map((item) => item.id)).toEqual([
      a.manuscript.id,
    ]);
  });

  test('Registre : 30 personnages, 20 lieux, 30 événements, 20 objets', () => {
    const counts = { character: 30, place: 20, event: 30, object: 20 } as const;

    for (const [kind, total] of Object.entries(counts) as [keyof typeof counts, number][]) {
      for (let index = 0; index < total; index += 1) {
        a.projects.createEntity(a.project.id, kind, `${kind} ${String(index + 1)}`);
      }
    }

    const rows = database
      .prepare(
        `SELECT kind, COUNT(*) AS total FROM entities
         WHERE project_id = ? AND kind IN ('character', 'place', 'event', 'object')
         GROUP BY kind ORDER BY kind`,
      )
      .all(a.project.id);

    expect(rows.map((row) => [row['kind'], Number(row['total'])])).toEqual([
      ['character', 30],
      ['event', 30],
      ['object', 20],
      ['place', 20],
    ]);
  });

  test('La corbeille conserve les données et peut être annulée', () => {
    a.projects.trashProject(a.project.id);
    expect(a.projects.listProjects().map((project) => project.id)).toEqual([b.project.id]);

    a.projects.restoreProject(a.project.id);
    expect(a.revisions.readHead(a.manuscript.id).chapters).toHaveLength(1);
  });
});
