import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { openDatabase } from '../src/connection.ts';
import { currentSchemaVersion, migrateDatabase, migrationChecksum } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { socleMigration } from '../src/socle.ts';
import {
  insertBlockVersion,
  insertChild,
  insertEntity,
  insertManuscript,
  insertProject,
  insertRevision,
  seedManuscript,
} from './fixtures/manuscriptRows.ts';
import { withTempDirectory } from './helpers.ts';

const NOW = '2026-12-15T08:00:00.000Z';

async function withDatabase(work: (database: DatabaseSync) => void): Promise<void> {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));
    try {
      migrateDatabase(database, migrations);
      work(database);
    } finally {
      database.close();
    }
  });
}

function userTables(database: DatabaseSync): string[] {
  return database
    .prepare(
      "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'search_index_%' ORDER BY name",
    )
    .all()
    .map((row) => String(row['name']));
}

describe('Migrations versionnées du roman (REQ-FUN-014.03)', () => {
  it('le texte des migrations publiées ne change jamais (empreintes gelées)', () => {
    // Une migration déjà appliquée chez l'auteur et modifiée ensuite
    // bloquerait l'ouverture de sa base : toute correction passe par une
    // nouvelle migration. Ajouter ici l'empreinte de chaque nouvelle.
    expect(migrations.map((migration) => migrationChecksum(migration))).toEqual([
      'eee9c191006a5d035cc148961762d048a02124e1d642679390aacf28af76140a',
      'ea55ad52305c5fe623af2529f02596735427e003f215004671f869c6754bddb4',
      '81794018fe789a90cf029f425a5b6a6be6fc4ee879d524802a5d997017ea1e55',
      '8ec2369e85f091b3a34034d6615636b1398122995ebc974bfb50cfcc4f4704c1',
      '46bf43997c9e16b134dcdcd5d211359f5a7a8e271650da214b127e6ce51a7a32',
      '24c874a65f6f77b76ff331f325643e70a6cfeeaeab0f6239b155ee897290325f',
      '9d4ed8fa63a90cbcd1fa03ff7bde8cf6c18a64e1a6e440bb7543f97abe24f959',
      '2fab84d1b6130df4cc30a4948deb1b09cfb17796e659a32d45da0116d0dd7b27',
      'f4e214f4cf89a6c9dd907d388cb3f74fcc1fd19a5c6d5d4b3168fce5d7122cf9',
      '7ee46202192f33fc159549543fe2d1fa101db8fe38ec445c7eb3540546eea667',
      'afa7697addd03843f02c76543dcfbeb561e903b6f76421698a8449eb9cdfc85c',
      'd97f979d863ee182597be7525073052ca6302acaec418ee45fffa7022718b10f',
      '7711efad015a20ebc905470c26b99552012e6605f306602a7548cbb1ea3d732d',
      '5074fe079d00b55b7e1f3192bb2d685ba85919012d5f3af07dcd8a9399eb658e',
      '89d7504ce43e30fa991e5b2bed20d8f1c33331066ddc2d9849c1d56c0120d276',
    ]);
  });

  it('une base neuve reçoit les 15 migrations, une seule fois', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');

      for (const expected of [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], []]) {
        const database = openDatabase(path);
        try {
          expect(migrateDatabase(database, migrations)).toEqual(expected);
          expect(currentSchemaVersion(database)).toBe(15);
        } finally {
          database.close();
        }
      }

      const database = openDatabase(path);
      try {
        expect(userTables(database)).toEqual([
          'annotation_events',
          'annotations',
          'asset_links',
          'assets',
          'block_versions',
          'blocks',
          'chapters',
          'command_results',
          'entities',
          'event_receipts',
          'history_prunes',
          'imports',
          'manuscripts',
          'outbox_events',
          'project_purges',
          'projects',
          'provider_permissions',
          'revision_annexes',
          'revision_chapters',
          'revision_scenes',
          'revisions',
          'scene_manifest_blocks',
          'scene_manifests',
          'scenes',
          'schema_migrations',
          'search_index',
          'settings',
          'snapshots',
        ]);
      } finally {
        database.close();
      }
    });
  });

  it('une base ancienne du lot L03 est migrée sans perte, version et empreintes contrôlées (CA-014.03)', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'ancienne.db');
      const commandId = randomUUID();
      const eventId = randomUUID();

      const old = openDatabase(path);
      try {
        expect(migrateDatabase(old, [socleMigration])).toEqual([1]);
        old
          .prepare(
            'INSERT INTO command_results (command_id, command, payload_hash, response_json, created_at) VALUES (?, ?, ?, ?, ?)',
          )
          .run(commandId, 'system:status', 'a'.repeat(64), '{"ok":true}', NOW);
        old
          .prepare(
            'INSERT INTO outbox_events (event_id, type, subject_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)',
          )
          .run(eventId, 'note:changed', 'fictif', '{}', NOW);
      } finally {
        old.close();
      }

      const database = openDatabase(path);
      try {
        expect(migrateDatabase(database, migrations)).toEqual([
          2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
        ]);
        expect(currentSchemaVersion(database)).toBe(15);

        expect(
          database
            .prepare('SELECT command FROM command_results WHERE command_id = ?')
            .get(commandId),
        ).toEqual({ command: 'system:status' });
        expect(
          database.prepare('SELECT type FROM outbox_events WHERE event_id = ?').get(eventId),
        ).toEqual({ type: 'note:changed' });

        const history = database
          .prepare('SELECT version, name, checksum FROM schema_migrations ORDER BY version')
          .all();
        expect(history).toEqual(
          migrations.map((migration) => ({
            version: migration.version,
            name: migration.name,
            checksum: migrationChecksum(migration),
          })),
        );
        expect(database.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
        expect(database.prepare('PRAGMA integrity_check').get()).toEqual({
          integrity_check: 'ok',
        });
      } finally {
        database.close();
      }
    });
  });

  it('une migration suivante en échec laisse la base à la version 15, intacte', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const broken = { version: 16, name: 'cassée', sql: 'CREATE TABLE essai (x INTEGER); SELEC;' };

      expect(() => migrateDatabase(database, [...migrations, broken])).toThrow();
      expect(currentSchemaVersion(database)).toBe(15);
      expect(userTables(database)).not.toContain('essai');
      expect(
        database
          .prepare('SELECT head_revision_id FROM manuscripts WHERE id = ?')
          .get(seeded.manuscriptId),
      ).toEqual({ head_revision_id: seeded.revisionId });
    });
  });
});

describe('Clés étrangères et isolation (REQ-FUN-014.02)', () => {
  it('scène rattachée à un chapitre absent : refusée (CA-014.02)', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const revisionId = insertRevision(
        database,
        seeded.projectId,
        seeded.manuscriptId,
        2,
        seeded.revisionId,
      );
      const absentChapter = randomUUID();

      expect(() =>
        database
          .prepare(
            `INSERT INTO revision_scenes
              (revision_id, manuscript_id, chapter_id, scene_id, scene_manifest_id, position, title, status)
             VALUES (?, ?, ?, ?, ?, 0, 'Scène', 'draft')`,
          )
          .run(revisionId, seeded.manuscriptId, absentChapter, seeded.sceneId, seeded.manifestId),
      ).toThrow(/FOREIGN KEY/u);
    });
  });

  it('scène sans manuscrit existant : refusée', async () => {
    await withDatabase((database) => {
      const projectId = insertProject(database);
      const id = insertEntity(database, projectId, 'scene');

      expect(() =>
        database
          .prepare(
            'INSERT INTO scenes (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)',
          )
          .run(id, projectId, randomUUID(), NOW),
      ).toThrow(/FOREIGN KEY/u);
    });
  });

  it('chapitre enregistré comme scène dans le registre : refusé', async () => {
    await withDatabase((database) => {
      const projectId = insertProject(database);
      const manuscriptId = insertManuscript(database, projectId);
      const id = insertEntity(database, projectId, 'scene');

      expect(() =>
        database
          .prepare(
            'INSERT INTO chapters (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)',
          )
          .run(id, projectId, manuscriptId, NOW),
      ).toThrow(/FOREIGN KEY/u);
    });
  });

  it('chapitre d’un projet rattaché au manuscrit d’un autre projet : refusé', async () => {
    await withDatabase((database) => {
      const first = insertProject(database, 'Premier');
      const second = insertProject(database, 'Second');
      const manuscriptId = insertManuscript(database, first);
      const id = insertEntity(database, second, 'chapter');

      expect(() =>
        database
          .prepare(
            'INSERT INTO chapters (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)',
          )
          .run(id, second, manuscriptId, NOW),
      ).toThrow(/FOREIGN KEY/u);
    });
  });

  it('projet en corbeille : aucune nouvelle entité', async () => {
    await withDatabase((database) => {
      const projectId = insertProject(database);
      database.prepare('UPDATE projects SET deleted_at = ? WHERE id = ?').run(NOW, projectId);

      expect(() => insertEntity(database, projectId, 'manuscript')).toThrow(/RS_PROJECT_IN_TRASH/u);
    });
  });

  it('parenté immuable : un chapitre ne change pas de manuscrit', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const other = insertManuscript(database, seeded.projectId);

      expect(() =>
        database
          .prepare('UPDATE chapters SET manuscript_id = ? WHERE id = ?')
          .run(other, seeded.chapterId),
      ).toThrow(/RS_IMMUTABLE_PARENT/u);
    });
  });
});

describe('Révisions immuables (modèle D07)', () => {
  it('versions de blocs et révisions ne se modifient ni ne se suppriment', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);

      for (const statement of [
        ["UPDATE block_versions SET content_text = 'x' WHERE id = ?", seeded.blockVersionId],
        ['DELETE FROM block_versions WHERE id = ?', seeded.blockVersionId],
        ["UPDATE revisions SET message = 'x' WHERE id = ?", seeded.revisionId],
        ['DELETE FROM revisions WHERE id = ?', seeded.revisionId],
        ['DELETE FROM scene_manifest_blocks WHERE manifest_id = ?', seeded.manifestId],
      ] as const) {
        expect(() => database.prepare(statement[0]).run(statement[1])).toThrow(/RS_IMMUTABLE/u);
      }
    });
  });

  it('contenu qui n’est pas un bloc RS-DOC du bon identifiant : refusé', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const insert = database.prepare(
        `INSERT INTO block_versions
          (id, project_id, manuscript_id, block_id, content_json, content_text, content_hash, created_at)
         VALUES (?, ?, ?, ?, ?, '', ?, ?)`,
      );

      for (const json of [
        '{"schema":"autre","version":1}',
        `{"schema":"rs-block","version":1,"id":"${randomUUID()}"}`,
        `{"schema":"rs-block","version":"1","id":"${seeded.blockId}"}`,
        'pas du JSON',
      ]) {
        expect(() =>
          insert.run(
            randomUUID(),
            seeded.projectId,
            seeded.manuscriptId,
            seeded.blockId,
            json,
            'b'.repeat(64),
            NOW,
          ),
        ).toThrow(/CHECK/u);
      }
    });
  });

  it('une révision ne peut ni précéder sa parente, ni faire reculer la révision publiée', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const second = insertRevision(
        database,
        seeded.projectId,
        seeded.manuscriptId,
        3,
        seeded.revisionId,
      );

      expect(() =>
        insertRevision(database, seeded.projectId, seeded.manuscriptId, 2, second),
      ).toThrow(/RS_REVISION_ORDER/u);

      database
        .prepare('UPDATE manuscripts SET head_revision_id = ? WHERE id = ?')
        .run(second, seeded.manuscriptId);

      expect(() =>
        database
          .prepare('UPDATE manuscripts SET head_revision_id = ? WHERE id = ?')
          .run(seeded.revisionId, seeded.manuscriptId),
      ).toThrow(/RS_HEAD_REVISION/u);
    });
  });

  it('une révision publiée et ses manifestes sont figés', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const blockId = insertChild(database, 'blocks', seeded.projectId, seeded.manuscriptId);
      const versionId = insertBlockVersion(
        database,
        seeded.projectId,
        seeded.manuscriptId,
        blockId,
        'Ajout tardif.',
      );

      expect(() =>
        database
          .prepare(
            `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
             VALUES (?, ?, ?, 1, 'Tardif')`,
          )
          .run(
            seeded.revisionId,
            seeded.manuscriptId,
            insertChild(database, 'chapters', seeded.projectId, seeded.manuscriptId),
          ),
      ).toThrow(/RS_REVISION_SEALED/u);

      expect(() =>
        database
          .prepare(
            `INSERT INTO scene_manifest_blocks (manifest_id, manuscript_id, scene_id, position, block_id, block_version_id)
             VALUES (?, ?, ?, 1, ?, ?)`,
          )
          .run(seeded.manifestId, seeded.manuscriptId, seeded.sceneId, blockId, versionId),
      ).toThrow(/RS_MANIFEST_SEALED/u);
    });
  });
});

describe('Recherche plein texte (FTS5)', () => {
  it('insensible aux accents et à la casse', async () => {
    await withDatabase((database) => {
      const seeded = seedManuscript(database);
      const insert = database.prepare(
        'INSERT INTO search_index (text, block_id, manuscript_id, project_id) VALUES (?, ?, ?, ?)',
      );
      insert.run("L'été arrive à Nîmes.", seeded.blockId, seeded.manuscriptId, seeded.projectId);

      const search = database.prepare(
        'SELECT block_id FROM search_index WHERE search_index MATCH ?',
      );

      for (const query of ['ete', 'ÉTÉ', 'nimes']) {
        expect(search.all(query)).toEqual([{ block_id: seeded.blockId }]);
      }

      expect(search.all('hiver')).toEqual([]);
    });
  });
});
