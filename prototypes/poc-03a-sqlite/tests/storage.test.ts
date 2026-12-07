/**
 * CAMP-001 (connexions), CAMP-002 (transactions et interruptions),
 * CAMP-003 (migrations) et CAMP-007 (accès concurrents).
 * Traçabilité : REQ-FUN-010.02, 014.01 à 014.03, AC-038 (FK sur chaque connexion).
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, test } from 'vitest';

import { openDatabase, readPragma } from '../src/database/connection.ts';
import { currentSchemaVersion, migrateDatabase } from '../src/database/migrate.ts';
import { migrations, type Migration } from '../src/database/migrations/index.ts';
import { transaction } from '../src/database/transaction.ts';
import { isDomainError } from '../src/domain/errors.ts';
import { newId, nowIso } from '../src/domain/ids.ts';
import { IntegrityService } from '../src/services/integrityService.ts';
import { RevisionService } from '../src/services/revisionService.ts';
import {
  count,
  createDatabase,
  fingerprint,
  paragraph,
  seedMinimal,
  withTempDirectory,
  withTempDirectoryAsync,
} from './helpers.ts';

const FIXTURE = fileURLToPath(new URL('./fixtures/interruptedWrite.ts', import.meta.url));

describe('CAMP-001 — Initialisation et connexions', () => {
  test('CRIT-003 à 010 — configuration conforme sur une base fichier', () => {
    withTempDirectory((directory) => {
      const database = openDatabase(join(directory, 'base.sqlite'));

      expect(readPragma(database, 'foreign_keys')).toBe(1);
      expect(readPragma(database, 'journal_mode')).toBe('wal');
      expect(readPragma(database, 'synchronous')).toBe(2);
      expect(readPragma(database, 'busy_timeout')).toBe(5000);
      expect(readPragma(database, 'trusted_schema')).toBe(0);
      expect(readPragma(database, 'temp_store')).toBe(2);

      migrateDatabase(database);
      expect(new IntegrityService(database).check()).toEqual({ ok: true, issues: [] });
      database.close();
    });
  });

  test('CRIT-002 — 100 cycles d’ouverture et fermeture, FK actives à chaque connexion', () => {
    withTempDirectory((directory) => {
      const path = join(directory, 'cycles.sqlite');
      createDatabase(path).close();

      for (let cycle = 0; cycle < 100; cycle += 1) {
        const database = openDatabase(path);
        expect(readPragma(database, 'foreign_keys')).toBe(1);
        database.close();
      }
    });
  });

  test('CRIT-093 — chargement d’extensions désactivé', () => {
    const database = openDatabase(':memory:');
    expect(() => database.loadExtension('/tmp/inexistante.so')).toThrow();
    database.close();
  });

  test('Une connexion en lecture seule ne peut pas écrire', () => {
    withTempDirectory((directory) => {
      const path = join(directory, 'ro.sqlite');
      createDatabase(path).close();

      const reader = openDatabase(path, { readOnly: true });
      expect(() =>
        reader
          .prepare('INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
          .run(newId(), 'x', nowIso(), nowIso()),
      ).toThrow(/readonly/u);
      reader.close();
    });
  });
});

describe('CAMP-002 — Transactions', () => {
  function setup(): DatabaseSync {
    const database = openDatabase(':memory:');
    database.exec('CREATE TABLE t (v INTEGER NOT NULL CHECK (v >= 0)) STRICT');
    return database;
  }

  const total = (database: DatabaseSync) => count(database, 't');

  test('CRIT-011 — 10/10 transactions normales validées', () => {
    const database = setup();
    for (let i = 0; i < 10; i += 1) {
      transaction(database, () => database.prepare('INSERT INTO t VALUES (?)').run(i));
    }
    expect(total(database)).toBe(10);
  });

  test('CRIT-012 — 10/10 ROLLBACK volontaires restaurent l’état', () => {
    const database = setup();
    for (let i = 0; i < 10; i += 1) {
      expect(() =>
        transaction(database, () => {
          database.prepare('INSERT INTO t VALUES (?)').run(i);
          throw new Error('annulation');
        }),
      ).toThrow('annulation');
    }
    expect(total(database)).toBe(0);
  });

  test('CRIT-013 — 10/10 violations de contrainte annulent toute la transaction', () => {
    const database = setup();
    for (let i = 0; i < 10; i += 1) {
      expect(() =>
        transaction(database, () => {
          database.prepare('INSERT INTO t VALUES (?)').run(i);
          database.prepare('INSERT INTO t VALUES (?)').run(-1);
        }),
      ).toThrow(/CHECK/u);
    }
    expect(total(database)).toBe(0);
  });

  test('Transactions imbriquées : un savepoint isole son erreur', () => {
    const database = setup();

    transaction(database, () => {
      database.prepare('INSERT INTO t VALUES (1)').run();
      expect(() =>
        transaction(database, () => {
          database.prepare('INSERT INTO t VALUES (2)').run();
          throw new Error('interne');
        }),
      ).toThrow('interne');
    });

    expect(total(database)).toBe(1);
  });

  test('Une transaction asynchrone est refusée', () => {
    const database = setup();
    expect(() => transaction(database, async () => Promise.resolve())).toThrow(/synchrone/u);
    expect(database.isTransaction).toBe(false);
  });

  test('CRIT-016 — 10/10 erreurs d’écriture simulées : échec maîtrisé, dernier état conservé', () => {
    withTempDirectory((directory) => {
      for (let run = 0; run < 10; run += 1) {
        const database = createDatabase(join(directory, `plein-${String(run)}.sqlite`));
        const seed = seedMinimal(database);
        const before = fingerprint(database);

        // Simule un disque plein en bloquant la croissance du fichier.
        const pages = Number(database.prepare('PRAGMA page_count').get()?.['page_count']);
        database.exec(`PRAGMA max_page_count = ${String(pages)}`);

        let caught: unknown;
        try {
          seed.revisions.applyChanges(
            seed.manuscript.id,
            { expectedRevisionId: seed.revision.revisionId },
            Array.from({ length: 200 }, (_, i) => ({
              op: 'insertBlock' as const,
              sceneId: seed.ids.scene,
              node: paragraph(`Bloc volumineux ${String(i)} ${'x'.repeat(2000)}`),
            })),
          );
        } catch (error) {
          caught = error;
        }

        expect(isDomainError(caught, 'IO_ERROR')).toBe(true);
        expect(fingerprint(database)).toBe(before);
        expect(seed.revisions.headRevisionId(seed.manuscript.id)).toBe(seed.revision.revisionId);
        database.close();
      }
    });
  });

  async function interrupt(mode: 'before-commit' | 'after-commit') {
    return withTempDirectoryAsync(async (directory) => {
      const path = join(directory, 'interrompue.sqlite');
      const database = createDatabase(path);
      const seed = seedMinimal(database);
      database.close();

      const child = spawn(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', FIXTURE, path, seed.manuscript.id, mode],
        { stdio: ['ignore', 'pipe', 'pipe'] },
      );

      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
      });

      await new Promise<void>((resolve, reject) => {
        child.stdout.on('data', (chunk: Buffer) => {
          if (chunk.toString().includes('READY')) {
            resolve();
          }
        });
        child.on('exit', (code) => {
          reject(new Error(`Processus terminé (${String(code)}) : ${stderr}`));
        });
      });

      child.removeAllListeners('exit');
      const exited = new Promise((resolve) => child.on('exit', resolve));
      child.kill('SIGKILL');
      await exited;

      const reopened = openDatabase(path);
      const revisions = new RevisionService(reopened);
      const head = revisions.readHead(seed.manuscript.id);
      const report = new IntegrityService(reopened).check();
      reopened.close();

      return { head, report, initialRevision: seed.revision.revisionId };
    });
  }

  test('CRIT-014 — arrêt brutal avant COMMIT : 10/10 états précédents conservés', async () => {
    for (let i = 0; i < 10; i += 1) {
      const { head, report, initialRevision } = await interrupt('before-commit');
      expect(head.revisionId).toBe(initialRevision);
      expect(head.chapters[0]?.scenes[0]?.blocks[0]?.text).toBe('Premier bloc.');
      expect(report.ok).toBe(true);
    }
  }, 60000);

  test('CRIT-015 — arrêt brutal après COMMIT : 10/10 nouveaux états conservés', async () => {
    for (let i = 0; i < 10; i += 1) {
      const { head, report } = await interrupt('after-commit');
      expect(head.sequence).toBe(2);
      expect(head.chapters[0]?.scenes[0]?.blocks[0]?.text).toBe('Écrit par le processus.');
      expect(report.ok).toBe(true);
    }
  }, 60000);
});

describe('CAMP-003 — Migrations S1 → S4', () => {
  test('CRIT-021 — installation initiale au schéma S4', () => {
    const database = openDatabase(':memory:');
    expect(migrateDatabase(database)).toEqual([1, 2, 3, 4]);
    expect(currentSchemaVersion(database)).toBe(4);
    database.close();
  });

  test('CRIT-022/023 — migrations successives avec conservation des données', () => {
    const database = openDatabase(':memory:');
    const projectId = newId();

    expect(migrateDatabase(database, migrations, 1)).toEqual([1]);
    database
      .prepare('INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
      .run(projectId, 'Créé en S1', nowIso(), nowIso());

    expect(migrateDatabase(database, migrations, 2)).toEqual([2]);
    expect(migrateDatabase(database, migrations, 3)).toEqual([3]);
    expect(migrateDatabase(database)).toEqual([4]);

    expect(
      database.prepare('SELECT title FROM projects WHERE id = ?').get(projectId)?.['title'],
    ).toBe('Créé en S1');
    expect(new IntegrityService(database).check().ok).toBe(true);
    database.close();
  });

  test('CRIT-026 — une migration déjà appliquée n’est pas rejouée', () => {
    const database = createDatabase();
    expect(migrateDatabase(database)).toEqual([]);
    expect(count(database, 'schema_migrations')).toBe(4);
    database.close();
  });

  test('CRIT-027 — une migration modifiée après application est détectée', () => {
    const database = createDatabase();
    const altered: Migration[] = migrations.map((migration) =>
      migration.version === 2 ? { ...migration, sql: `${migration.sql}\n-- modifiée` } : migration,
    );

    expect(() => migrateDatabase(database, altered)).toThrow(/modifiée/u);
    database.close();
  });

  test('CRIT-028 — une base de version inconnue est refusée', () => {
    const database = createDatabase();
    expect(() => migrateDatabase(database, migrations.slice(0, 3))).toThrow(/incompatible/u);
    database.close();
  });

  test('CRIT-029 — 10/10 migrations interrompues récupérées sans perte', () => {
    withTempDirectory((directory) => {
      for (let i = 0; i < 10; i += 1) {
        const path = join(directory, `migration-${String(i)}.sqlite`);
        const database = createDatabase(path);
        const seed = seedMinimal(database);
        const before = fingerprint(database);

        const broken: Migration[] = [
          ...migrations,
          {
            version: 5,
            name: 'defectueuse',
            sql: `
              CREATE TABLE temporaire (id INTEGER PRIMARY KEY);
              INSERT INTO temporaire VALUES (1);
              ALTER TABLE manuscripts ADD COLUMN colonne_perdue TEXT;
              SELECT * FROM table_inexistante;
            `,
          },
        ];

        expect(() => migrateDatabase(database, broken)).toThrow();
        database.close();

        const reopened = openDatabase(path);
        expect(currentSchemaVersion(reopened)).toBe(4);
        expect(fingerprint(reopened)).toBe(before);
        expect(new RevisionService(reopened).readHead(seed.manuscript.id).sequence).toBe(1);
        reopened.close();
      }
    });
  });
});

describe('CAMP-007 — Accès concurrents', () => {
  test('CRIT-067 — une lecture reste cohérente pendant une écriture', () => {
    withTempDirectory((directory) => {
      const path = join(directory, 'concurrence.sqlite');
      const writer = createDatabase(path);
      const seed = seedMinimal(writer);
      const reader = openDatabase(path);

      writer.exec('BEGIN IMMEDIATE');
      seed.revisions.applyChanges(
        seed.manuscript.id,
        { expectedRevisionId: seed.revision.revisionId },
        [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('Non validé') }],
      );

      const during = new RevisionService(reader).readHead(seed.manuscript.id);
      expect(during.revisionId).toBe(seed.revision.revisionId);

      writer.exec('COMMIT');

      const after = new RevisionService(reader).readHead(seed.manuscript.id);
      expect(after.chapters[0]?.scenes[0]?.blocks[0]?.text).toBe('Non validé');

      reader.close();
      writer.close();
    });
  });

  test('CRIT-068/069 — écriture concurrente : LOCKED maîtrisé, aucune perte silencieuse', () => {
    withTempDirectory((directory) => {
      const path = join(directory, 'verrou.sqlite');
      const first = createDatabase(path);
      const seed = seedMinimal(first);
      const second = openDatabase(path, { busyTimeoutMs: 50 });
      const secondRevisions = new RevisionService(second);

      first.exec('BEGIN IMMEDIATE');

      let caught: unknown;
      try {
        secondRevisions.applyChanges(
          seed.manuscript.id,
          { expectedRevisionId: seed.revision.revisionId },
          [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('Deuxième') }],
        );
      } catch (error) {
        caught = error;
      }

      expect(isDomainError(caught, 'LOCKED')).toBe(true);
      first.exec('ROLLBACK');

      // Après libération, la même écriture réussit.
      const result = secondRevisions.applyChanges(
        seed.manuscript.id,
        { expectedRevisionId: seed.revision.revisionId },
        [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('Deuxième') }],
      );
      expect(result.sequence).toBe(2);

      // Le premier écrivain, resté sur l'ancienne révision, reçoit CONFLICT.
      let conflict: unknown;
      try {
        seed.revisions.applyChanges(
          seed.manuscript.id,
          { expectedRevisionId: seed.revision.revisionId },
          [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('Premier') }],
        );
      } catch (error) {
        conflict = error;
      }
      expect(isDomainError(conflict, 'CONFLICT')).toBe(true);

      expect(new IntegrityService(first).check().ok).toBe(true);
      second.close();
      first.close();
    });
  });

  test('CRIT-066 — dix connexions lisent le même état', () => {
    withTempDirectory((directory) => {
      const path = join(directory, 'lecteurs.sqlite');
      const writer = createDatabase(path);
      const seed = seedMinimal(writer);
      const expected = JSON.stringify(seed.revisions.readHead(seed.manuscript.id));

      const readers = Array.from({ length: 10 }, () => openDatabase(path, { readOnly: true }));
      for (const reader of readers) {
        expect(JSON.stringify(new RevisionService(reader).readHead(seed.manuscript.id))).toBe(
          expected,
        );
        reader.close();
      }
      writer.close();
    });
  });
});
