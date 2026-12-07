/**
 * CAMP-007 — Accès concurrents (CORPUS-012 : 6 configurations × 10 répétitions).
 * CRIT-066 à CRIT-072. Traçabilité : REQ-FUN-014.04, CA-027.04.
 *
 * Partie 1 : six configurations de connexions sur une même base fichier,
 * dix répétitions chacune (60 résultats attendus).
 * Partie 2 : écrivains dans des processus séparés, réellement parallèles.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, test } from 'vitest';

import { openDatabase } from '../src/database/connection.ts';
import { isDomainError } from '../src/domain/errors.ts';
import { newId } from '../src/domain/ids.ts';
import { IntegrityService } from '../src/services/integrityService.ts';
import { RevisionService } from '../src/services/revisionService.ts';
import { ProjectService } from '../src/services/projectService.ts';
import { createDatabase, paragraph, withTempDirectory, withTempDirectoryAsync } from './helpers.ts';

const WRITER = fileURLToPath(new URL('./fixtures/concurrentWriter.ts', import.meta.url));
const REPETITIONS = 10;

interface Fixture {
  path: string;
  manuscriptId: string;
  blockIds: string[];
}

/** Base fichier avec un manuscrit d'une scène et `blocks` blocs. */
function createFixture(directory: string, name: string, blocks: number): Fixture {
  const path = join(directory, `${name}.sqlite`);
  const database = createDatabase(path);
  const projects = new ProjectService(database);
  const project = projects.createProject('Concurrence');
  const blockIds = Array.from({ length: blocks }, () => newId());

  const { manuscript } = projects.createManuscript(project.id, 'Roman fictif', {
    chapters: [
      {
        title: 'Chapitre',
        scenes: [
          {
            title: 'Scène',
            blocks: blockIds.map((id, index) => ({
              id,
              node: paragraph(`initial ${String(index)}`),
            })),
          },
        ],
      },
    ],
  });

  database.close();
  return { path, manuscriptId: manuscript.id, blockIds };
}

function texts(database: DatabaseSync, manuscriptId: string): string[] {
  return (
    new RevisionService(database)
      .readHead(manuscriptId)
      .chapters[0]?.scenes[0]?.blocks.map((block) => block.text) ?? []
  );
}

/**
 * Écriture avec reprise : en cas de CONFLICT, relit la révision courante
 * et réapplique l'opération (comportement attendu d'un client correct).
 */
function writeWithRetry(
  revisions: RevisionService,
  manuscriptId: string,
  blockId: string,
  text: string,
  expected: string,
): { conflicts: number } {
  let conflicts = 0;
  let base = expected;

  for (;;) {
    try {
      revisions.applyChanges(manuscriptId, { expectedRevisionId: base }, [
        { op: 'setBlock', blockId, node: paragraph(text) },
      ]);
      return { conflicts };
    } catch (error) {
      if (!isDomainError(error, 'CONFLICT')) {
        throw error;
      }

      conflicts += 1;
      base = revisions.headRevisionId(manuscriptId);
    }
  }
}

describe('CAMP-007 — six configurations × 10 répétitions', () => {
  const results: Record<string, number> = {};

  const record = (configuration: string): void => {
    results[configuration] = (results[configuration] ?? 0) + 1;
  };

  test('C1 — une connexion en lecture', () => {
    withTempDirectory((directory) => {
      for (let run = 0; run < REPETITIONS; run += 1) {
        const fixture = createFixture(directory, `c1-${String(run)}`, 3);
        const reader = openDatabase(fixture.path, { readOnly: true });

        expect(texts(reader, fixture.manuscriptId)).toEqual([
          'initial 0',
          'initial 1',
          'initial 2',
        ]);
        reader.close();
        record('C1');
      }
    });
  });

  test('C2 — deux lectures simultanées', () => {
    withTempDirectory((directory) => {
      for (let run = 0; run < REPETITIONS; run += 1) {
        const fixture = createFixture(directory, `c2-${String(run)}`, 3);
        const first = openDatabase(fixture.path, { readOnly: true });
        const second = openDatabase(fixture.path, { readOnly: true });

        // Deux transactions de lecture ouvertes en même temps.
        first.exec('BEGIN');
        second.exec('BEGIN');
        expect(texts(first, fixture.manuscriptId)).toEqual(texts(second, fixture.manuscriptId));
        first.exec('COMMIT');
        second.exec('COMMIT');

        first.close();
        second.close();
        record('C2');
      }
    });
  });

  test('C3 — lecture pendant une écriture (deux connexions)', () => {
    withTempDirectory((directory) => {
      for (let run = 0; run < REPETITIONS; run += 1) {
        const fixture = createFixture(directory, `c3-${String(run)}`, 3);
        const writer = openDatabase(fixture.path);
        const reader = openDatabase(fixture.path, { readOnly: true });
        const revisions = new RevisionService(writer);
        const blockId = fixture.blockIds[0] ?? '';

        writer.exec('BEGIN IMMEDIATE');
        revisions.applyChanges(
          fixture.manuscriptId,
          { expectedRevisionId: revisions.headRevisionId(fixture.manuscriptId) },
          [{ op: 'setBlock', blockId, node: paragraph(`écriture ${String(run)}`) }],
        );

        // Le lecteur voit le dernier état validé, jamais un état partiel.
        expect(texts(reader, fixture.manuscriptId)[0]).toBe('initial 0');

        writer.exec('COMMIT');
        expect(texts(reader, fixture.manuscriptId)[0]).toBe(`écriture ${String(run)}`);

        reader.close();
        writer.close();
        record('C3');
      }
    });
  });

  test('C4 — écritures concurrentes (deux connexions)', () => {
    withTempDirectory((directory) => {
      for (let run = 0; run < REPETITIONS; run += 1) {
        const fixture = createFixture(directory, `c4-${String(run)}`, 2);
        const a = openDatabase(fixture.path);
        const b = openDatabase(fixture.path, { busyTimeoutMs: 20 });
        const revisionsA = new RevisionService(a);
        const revisionsB = new RevisionService(b);
        const base = revisionsA.headRevisionId(fixture.manuscriptId);

        // A tient le verrou d'écriture : B reçoit LOCKED (CRIT-069).
        a.exec('BEGIN IMMEDIATE');
        revisionsA.applyChanges(fixture.manuscriptId, { expectedRevisionId: base }, [
          { op: 'setBlock', blockId: fixture.blockIds[0] ?? '', node: paragraph('A') },
        ]);

        let caught: unknown;
        try {
          revisionsB.applyChanges(fixture.manuscriptId, { expectedRevisionId: base }, [
            { op: 'setBlock', blockId: fixture.blockIds[1] ?? '', node: paragraph('B') },
          ]);
        } catch (error) {
          caught = error;
        }
        expect(isDomainError(caught, 'LOCKED')).toBe(true);

        a.exec('COMMIT');

        // B, resté sur l'ancienne révision, reçoit CONFLICT puis reprend.
        const { conflicts } = writeWithRetry(
          revisionsB,
          fixture.manuscriptId,
          fixture.blockIds[1] ?? '',
          'B',
          base,
        );
        expect(conflicts).toBe(1);

        // Aucune perte : les deux écritures sont présentes.
        expect(texts(a, fixture.manuscriptId)).toEqual(['A', 'B']);
        expect(new IntegrityService(a).check().ok).toBe(true);

        b.close();
        a.close();
        record('C4');
      }
    });
  });

  for (const [name, connections] of [
    ['C5 — charge intermédiaire (5 connexions)', 5],
    ['C6 — charge élevée (10 connexions)', 10],
  ] as const) {
    test(name, () => {
      withTempDirectory((directory) => {
        for (let run = 0; run < REPETITIONS; run += 1) {
          const fixture = createFixture(
            directory,
            `${name.slice(0, 2)}-${String(run)}`,
            connections,
          );
          const databases = Array.from({ length: connections }, () => openDatabase(fixture.path));
          const services = databases.map((database) => new RevisionService(database));

          // Chaque connexion lit la même révision, puis toutes écrivent :
          // seule la première passe directement, les autres reprennent.
          const bases = services.map((service) => service.headRevisionId(fixture.manuscriptId));
          let conflicts = 0;

          for (const [index, service] of services.entries()) {
            conflicts += writeWithRetry(
              service,
              fixture.manuscriptId,
              fixture.blockIds[index] ?? '',
              `connexion ${String(index)}`,
              bases[index] ?? '',
            ).conflicts;
          }

          expect(conflicts).toBe(connections - 1);
          expect(texts(databases[0] as DatabaseSync, fixture.manuscriptId)).toEqual(
            Array.from({ length: connections }, (_, index) => `connexion ${String(index)}`),
          );
          expect(
            new RevisionService(databases[0] as DatabaseSync).listRevisions(fixture.manuscriptId),
          ).toHaveLength(connections + 1);
          expect(new IntegrityService(databases[0] as DatabaseSync).check().ok).toBe(true);

          for (const database of databases) {
            database.close();
          }
          record(name.slice(0, 2));
        }
      });
    });
  }

  test('CRIT-072 — 60/60 résultats attendus', () => {
    expect(results).toEqual({ C1: 10, C2: 10, C3: 10, C4: 10, C5: 10, C6: 10 });
  });
});

describe('Écrivains dans des processus séparés', () => {
  async function runWriters(writers: number, commits: number) {
    return withTempDirectoryAsync(async (directory) => {
      const fixture = createFixture(directory, `processus-${String(writers)}`, writers);

      const outputs = await Promise.all(
        fixture.blockIds.map(
          (blockId, index) =>
            new Promise<{ conflicts: number; locked: number }>((resolve, reject) => {
              const child = spawn(
                process.execPath,
                [
                  '--experimental-strip-types',
                  '--no-warnings',
                  WRITER,
                  fixture.path,
                  fixture.manuscriptId,
                  blockId,
                  String(commits),
                  `écrivain ${String(index)}`,
                ],
                { stdio: ['ignore', 'pipe', 'pipe'] },
              );
              let stdout = '';
              let stderr = '';
              child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
              child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
              child.on('exit', (code) => {
                if (code === 0) {
                  resolve(JSON.parse(stdout) as { conflicts: number; locked: number });
                } else {
                  reject(new Error(`Écrivain ${String(index)} : ${stderr}`));
                }
              });
            }),
        ),
      );

      const database = openDatabase(fixture.path);
      const result = {
        revisions: new RevisionService(database).listRevisions(fixture.manuscriptId).length,
        texts: texts(database, fixture.manuscriptId),
        integrity: new IntegrityService(database).check(),
        conflicts: outputs.reduce((total, output) => total + output.conflicts, 0),
      };
      database.close();

      return result;
    });
  }

  test('10 processus × 20 révisions : aucune perte, aucun écrasement', async () => {
    const result = await runWriters(10, 20);

    expect(result.revisions).toBe(1 + 10 * 20);
    expect(result.texts).toEqual(
      Array.from({ length: 10 }, (_, index) => `écrivain ${String(index)} 20`),
    );
    expect(result.integrity).toEqual({ ok: true, issues: [] });
  }, 120000);
});
