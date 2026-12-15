import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FileJournal } from '../src/main/journal.ts';

const ENTRY = {
  requestId: '11111111-1111-4111-8111-000000000001',
  commandId: undefined,
  command: 'manuscripts:change',
  outcome: 'IO_ERROR',
  durationMs: 3,
} as const;

describe('Journal local et disque plein (L04.02a, REQ-FUN-010.04)', () => {
  it('une écriture impossible ne bloque jamais la réponse : entrée perdue et comptée', () => {
    // Préfixe « rs-poc » obligatoire (contrôle CONF-008/009 de POC-01A).
    const directory = mkdtempSync(join(tmpdir(), 'rs-poc-l04-journal-'));

    try {
      const ok = new FileJournal(join(directory, 'logs', 'journal.jsonl'));
      ok.record(ENTRY);
      expect(ok.dropped).toBe(0);
      expect(readFileSync(join(directory, 'logs', 'journal.jsonl'), 'utf8')).toContain(
        '"outcome":"IO_ERROR"',
      );

      // Un dossier à la place du fichier : toute écriture échoue.
      const blocked = join(directory, 'bloque.jsonl');
      mkdirSync(blocked);
      const journal = new FileJournal(blocked);

      expect(() => {
        journal.record(ENTRY);
        journal.security({ kind: 'window-blocked' });
      }).not.toThrow();
      expect(journal.dropped).toBe(2);
    } finally {
      rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  });
});
