import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { openDatabase } from '../src/connection.ts';
import { migrateDatabase } from '../src/migrations.ts';
import {
  LAST_PRUNE_KEY,
  localDay,
  pruneHistory,
  pruneHistoryDaily,
  revisionsToPrune,
} from '../src/retention.ts';
import { SqliteSettingsStore } from '../src/settings.ts';
import { migrations } from '../src/schema/index.ts';
import type { SqliteManuscriptStore } from '../src/writing.ts';
import { agedNovel, MANUSCRIPT, NOW } from './fixtures/agedNovel.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Rétention de l'historique (L08.02 ; REQ-FUN-069.04, CA-069.04) : au-delà
 * de 90 jours, une version par jour ; jamais un instantané. Historique
 * fictif « vieilli ».
 */

const CHILD = fileURLToPath(new URL('./fixtures/pruneChild.ts', import.meta.url));

async function withAgedNovel(
  work: (context: {
    database: ReturnType<typeof openDatabase>;
    store: SqliteManuscriptStore;
    path: string;
  }) => Promise<void>,
) {
  await withTempDirectory(async (directory) => {
    const path = join(directory, 'roman-studio.db');
    const database = openDatabase(path);

    try {
      migrateDatabase(database, migrations);
      const store = await agedNovel(database);
      await work({ database, store, path });
    } finally {
      database.close();
    }
  });
}

const sequences = (database: ReturnType<typeof openDatabase>) =>
  database
    .prepare('SELECT sequence FROM revisions WHERE manuscript_id = ? ORDER BY sequence')
    .all(MANUSCRIPT)
    .map((row) => Number(row['sequence']));

const count = (database: ReturnType<typeof openDatabase>, table: string) =>
  Number(database.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.['n']);

describe('Rétention de l’historique (CA-069.04)', () => {
  it('au-delà de 90 jours : la dernière version de chaque jour ; l’instantané, la création, l’import et les versions récentes restent', async () => {
    await withAgedNovel(async ({ database }) => {
      expect(sequences(database)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const manifestsBefore = count(database, 'scene_manifests');
      const blocksBefore = count(database, 'block_versions');

      const result = pruneHistory(database, { now: NOW });

      // 200 jours : 2 import gardé, 3 et 4 retirés, 5 dernière du jour ;
      // 150 jours : 6 retirée, 7 dernière ; 100 jours : 8 instantané, 9 dernière.
      expect(sequences(database)).toEqual([1, 2, 5, 7, 8, 9, 10, 11, 12]);
      expect(result).toMatchObject({ manuscripts: 1, revisions: 3 });
      expect(result.manifests).toBe(3);
      expect(result.blockVersions).toBe(3);
      // Réellement retirés : un plan et une version de bloc par version retirée ;
      // le plan de la scène immobile, partagé, reste.
      expect(count(database, 'scene_manifests')).toBe(manifestsBefore - 3);
      expect(count(database, 'block_versions')).toBe(blocksBefore - 3);
      expect(count(database, 'scene_manifest_blocks')).toBe(count(database, 'scene_manifests'));
      // Plus aucune autorisation d'effacement après le tri.
      expect(count(database, 'history_prunes')).toBe(0);
      expect(database.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
      expect(database.prepare('PRAGMA integrity_check').get()?.['integrity_check']).toBe('ok');
    });
  });

  it('texte de chaque version gardée identique après le tri ; versions raccrochées dans l’ordre', async () => {
    await withAgedNovel(async ({ database, store }) => {
      const kept = [1, 2, 5, 7, 8, 9, 10, 11, 12];
      const before = new Map<number, string>();

      for (const sequence of kept) {
        before.set(sequence, JSON.stringify((await store.revision(MANUSCRIPT, sequence)).state));
      }

      pruneHistory(database, { now: NOW });

      for (const sequence of kept) {
        expect(
          JSON.stringify((await store.revision(MANUSCRIPT, sequence)).state),
          String(sequence),
        ).toBe(before.get(sequence));
      }

      const parents = database
        .prepare(
          `SELECT r.sequence, p.sequence AS parent FROM revisions r
           LEFT JOIN revisions p ON p.id = r.parent_id
           WHERE r.manuscript_id = ? ORDER BY r.sequence`,
        )
        .all(MANUSCRIPT)
        .map((row) => [
          Number(row['sequence']),
          row['parent'] === null ? null : Number(row['parent']),
        ]);
      expect(parents).toEqual([
        [1, null],
        [2, 1],
        [5, 2],
        [7, 5],
        [8, 7],
        [9, 8],
        [10, 9],
        [11, 10],
        [12, 11],
      ]);

      // Version retirée : refus clair.
      await expect(store.revision(MANUSCRIPT, 3)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect(
        (await store.historyPage(MANUSCRIPT, undefined, 50)).revisions.map((r) => r.sequence),
      ).toEqual([12, 11, 10, 9, 8, 7, 5, 2, 1]);
    });
  });

  it('deuxième passage : rien de plus ; la recherche, l’écriture et la suppression définitive fonctionnent', async () => {
    await withAgedNovel(async ({ database, store }) => {
      pruneHistory(database, { now: NOW });
      expect(pruneHistory(database, { now: NOW })).toEqual({
        manuscripts: 0,
        revisions: 0,
        manifests: 0,
        blockVersions: 0,
      });

      expect((await store.findBlocks(MANUSCRIPT, ['version', '12'])).size).toBe(1);

      database.exec('BEGIN');
      await store.commit({
        manuscriptId: MANUSCRIPT,
        expectedSequence: 12,
        kind: 'edit',
        commandId: undefined,
        message: 'Après le tri',
        state: (await store.revision(MANUSCRIPT, 5)).state,
        now: NOW.toISOString(),
      });
      database.exec('COMMIT');
      expect(sequences(database).at(-1)).toBe(13);

      database.exec('BEGIN');
      await store.setTrashed(MANUSCRIPT, true, NOW.toISOString());
      database.exec('COMMIT');
      database.exec('BEGIN');
      await store.purge(MANUSCRIPT, NOW.toISOString());
      database.exec('COMMIT');
      expect(count(database, 'revisions')).toBe(0);
      expect(count(database, 'block_versions')).toBe(0);
    });
  });

  it('hors tri, la base refuse toujours ; pendant un tri, jamais la version publiée, la première, ni un instantané', async () => {
    await withAgedNovel(async ({ database }) => {
      const id = (sequence: number) =>
        String(
          database
            .prepare('SELECT id FROM revisions WHERE manuscript_id = ? AND sequence = ?')
            .get(MANUSCRIPT, sequence)?.['id'],
        );

      expect(() => database.prepare('DELETE FROM revisions WHERE id = ?').run(id(3))).toThrow(
        /RS_IMMUTABLE/u,
      );
      expect(() =>
        database.prepare('UPDATE revisions SET parent_id = ? WHERE id = ?').run(id(1), id(4)),
      ).toThrow(/RS_IMMUTABLE/u);
      expect(() => database.prepare('DELETE FROM block_versions').run()).toThrow(/RS_IMMUTABLE/u);

      database.exec('BEGIN');
      database
        .prepare('INSERT INTO history_prunes (manuscript_id, requested_at) VALUES (?, ?)')
        .run(MANUSCRIPT, NOW.toISOString());

      for (const sequence of [12, 1, 8]) {
        expect(
          () => database.prepare('DELETE FROM revisions WHERE id = ?').run(id(sequence)),
          String(sequence),
        ).toThrow(/RS_IMMUTABLE/u);
      }

      // Raccrocher à une version plus récente, ou changer le message : refusé.
      expect(() =>
        database.prepare('UPDATE revisions SET parent_id = ? WHERE id = ?').run(id(9), id(4)),
      ).toThrow(/RS_IMMUTABLE/u);
      expect(() =>
        database.prepare("UPDATE revisions SET message = 'autre' WHERE id = ?").run(id(4)),
      ).toThrow(/RS_IMMUTABLE/u);
      database.exec('ROLLBACK');
      expect(sequences(database)).toHaveLength(12);
    });
  });

  it('processus tué pendant le tri, juste avant la validation : rien n’est retiré ; le tri suivant aboutit', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      let database = openDatabase(path);
      migrateDatabase(database, migrations);
      await agedNovel(database);
      database.close();

      const result = await new Promise<{
        code: number | null;
        signal: NodeJS.Signals | null;
        stderr: string;
      }>((resolve, reject) => {
        const child = spawn(
          process.execPath,
          ['--experimental-strip-types', '--no-warnings', CHILD, path],
          {
            stdio: ['ignore', 'ignore', 'pipe'],
          },
        );
        let stderr = '';
        child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
        child.on('error', reject);
        child.on('exit', (code, signal) => resolve({ code, signal, stderr }));
      });
      expect(result.stderr).toBe('');
      expect(result.signal === 'SIGKILL' || result.code === 1).toBe(true);

      database = openDatabase(path);

      try {
        expect(sequences(database)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        expect(count(database, 'history_prunes')).toBe(0);
        expect(pruneHistory(database, { now: NOW }).revisions).toBe(3);
        expect(sequences(database)).toEqual([1, 2, 5, 7, 8, 9, 10, 11, 12]);
      } finally {
        database.close();
      }
    });
  }, 60_000);
});

describe('Choix des versions à retirer', () => {
  const day = (iso: string) => new Date(iso);
  const row = (id: string, sequence: number, at: string, isProtected = false) => ({
    id,
    sequence,
    createdAt: day(at),
    protected: isProtected,
  });
  const cutoff = day('2026-09-18T12:00:00.000Z');

  it('à la limite exacte des 90 jours, la version est gardée ; juste avant, elle est triée', () => {
    const pruned = revisionsToPrune(
      [
        row('a', 2, '2026-09-18T08:00:00.000Z'),
        row('b', 3, '2026-09-18T11:59:59.999Z'),
        row('c', 4, '2026-09-18T12:00:00.000Z'),
      ],
      cutoff,
      (date) => date.toISOString().slice(0, 10),
    );
    expect([...pruned]).toEqual(['a']);
  });

  it('jour du poste : deux versions de part et d’autre de minuit sont deux jours différents', () => {
    const first = new Date(2026, 5, 1, 23, 50);
    const second = new Date(2026, 5, 2, 0, 10);
    expect(localDay(first)).toBe('2026-06-01');
    expect(localDay(second)).toBe('2026-06-02');
    expect([
      ...revisionsToPrune(
        [row('a', 2, first.toISOString()), row('b', 3, second.toISOString())],
        cutoff,
        localDay,
      ),
    ]).toEqual([]);
  });

  it('version protégée : jamais proposée, même la plus ancienne d’un jour', () => {
    expect([
      ...revisionsToPrune(
        [row('a', 2, '2026-06-01T08:00:00.000Z', true), row('b', 3, '2026-06-01T09:00:00.000Z')],
        cutoff,
        (date) => date.toISOString().slice(0, 10),
      ),
    ]).toEqual([]);
  });
});

describe('Tri au démarrage, au plus une fois par jour', () => {
  it('premier démarrage du jour : tri fait et jour noté ; démarrage suivant le même jour : sauté', async () => {
    await withAgedNovel(async ({ database }) => {
      const settings = new SqliteSettingsStore(database);

      expect(pruneHistoryDaily(database, settings, { now: NOW })).toMatchObject({
        outcome: 'pruned',
        revisions: 3,
      });
      expect(settings.get(LAST_PRUNE_KEY)).toBe(localDay(NOW));
      expect(pruneHistoryDaily(database, settings, { now: NOW })).toEqual({ outcome: 'skipped' });

      const tomorrow = new Date(NOW.getTime() + 24 * 60 * 60 * 1000);
      expect(pruneHistoryDaily(database, settings, { now: tomorrow })).toMatchObject({
        outcome: 'pruned',
        revisions: 0,
      });
      expect(settings.get(LAST_PRUNE_KEY)).toBe(localDay(tomorrow));
    });
  });

  it('tri en échec : le jour n’est pas noté, le tri sera retenté', async () => {
    await withAgedNovel(async ({ database }) => {
      const settings = new SqliteSettingsStore(database);

      expect(() =>
        pruneHistoryDaily(database, settings, {
          now: NOW,
          checkpoint: () => {
            throw new Error('panne simulée');
          },
        }),
      ).toThrow('panne simulée');
      expect(settings.get(LAST_PRUNE_KEY)).toBeUndefined();
      expect(sequences(database)).toHaveLength(12);
      expect(count(database, 'history_prunes')).toBe(0);
    });
  });
});
