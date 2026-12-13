import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { count, openNoteApp } from './fixtures/noteApp.ts';
import { withTempDirectory } from './helpers.ts';

const CHILD = fileURLToPath(new URL('./fixtures/crashChild.ts', import.meta.url));
const COMMAND_ID = '33333333-3333-4333-8333-333333333333';

/** Lance l'enfant et attend sa mort ; renvoie son code et son signal. */
function runChild(path: string, mode: string) {
  return new Promise<{ code: number | null; signal: NodeJS.Signals | null; stderr: string }>(
    (resolve, reject) => {
      const child = spawn(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', CHILD, path, mode, COMMAND_ID],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
      child.on('error', reject);
      child.on('exit', (code, signal) => resolve({ code, signal, stderr }));
    },
  );
}

/** Mort brutale : signal SIGKILL (Linux) ou code 1 sans message (Windows). */
function expectKilled(result: {
  code: number | null;
  signal: NodeJS.Signals | null;
  stderr: string;
}) {
  expect(result.stderr).toBe('');
  expect(result.signal === 'SIGKILL' || result.code === 1).toBe(true);
}

describe('Reprise après panne (REQ-FUN-012.04 et scénario de réception du chapitre 12)', () => {
  it('tué après le commit, avant la diffusion : événement repris au redémarrage, sans double effet', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'notes.db');

      expectKilled(await runChild(path, 'after-commit'));

      const app = openNoteApp(path);
      try {
        expect(count(app.database, 'SELECT COUNT(*) FROM notes')).toBe(1);
        expect(app.dispatcher.pending()).toHaveLength(1);

        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 1 });
        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 0 });
        expect(count(app.database, 'SELECT SUM(reindex_count) FROM search_state')).toBe(1);

        // La commande renvoyée après la panne est rejouée, pas réexécutée.
        const replay = await app.bus.dispatch('note:create', {
          requestId: '11111111-1111-4111-8111-000000000002',
          commandId: COMMAND_ID,
          payload: { title: 'Avant la panne' },
        });
        expect(replay.ok).toBe(true);
        expect(count(app.database, 'SELECT COUNT(*) FROM notes')).toBe(1);
        expect(count(app.database, 'SELECT COUNT(*) FROM outbox_events')).toBe(1);
      } finally {
        app.close();
      }
    });
  });

  it('tué pendant le traitement d’un consommateur : effet annulé, puis appliqué une seule fois', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'notes.db');

      expectKilled(await runChild(path, 'after-commit'));
      expectKilled(await runChild(path, 'in-consumer'));

      const app = openNoteApp(path);
      try {
        expect(count(app.database, 'SELECT COUNT(*) FROM event_receipts')).toBe(0);
        expect(count(app.database, 'SELECT COUNT(*) FROM search_state')).toBe(0);

        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 1 });
        expect(count(app.database, 'SELECT SUM(reindex_count) FROM search_state')).toBe(1);
        expect(count(app.database, 'SELECT COUNT(*) FROM event_receipts')).toBe(1);
      } finally {
        app.close();
      }
    });
  });
});
