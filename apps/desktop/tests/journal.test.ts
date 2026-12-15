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

describe('Journal expurgé sur le disque (L04.04b, CA-071.03)', () => {
  it('erreur simulée avec secrets : aucun secret écrit, entrées lisibles', () => {
    const directory = mkdtempSync(join(tmpdir(), 'rs-poc-l04-redact-'));

    try {
      const path = join(directory, 'journal.jsonl');
      const journal = new FileJournal(path);
      journal.record({
        ...ENTRY,
        outcome: 'IO_ERROR',
        detail: 'Error: refus pour Bearer FICTIF.jeton-0123456789 (auteur.fictif@exemple.fr)',
      });
      journal.security({
        kind: 'request-blocked',
        target: 'https://api.exemple.invalid/v1?key=FICTIF0123456789',
      });
      journal.startup({
        outcome: 'OPEN_FAILED',
        backup: false,
        detail:
          'EBUSY: C:\\Users\\auteur\\Documents\\Roman Studio\\roman-studio.db password=FICTIF',
      });

      const written = readFileSync(path, 'utf8');
      const lines = written
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line) as Record<string, unknown>);

      for (const fragment of ['FICTIF', 'auteur', 'exemple.fr']) {
        expect(written).not.toContain(fragment);
      }

      expect(lines.map((line) => line['type'])).toEqual(['command', 'security', 'startup']);
      expect(lines[0]).toMatchObject({ command: 'manuscripts:change', outcome: 'IO_ERROR' });
      expect(String(lines[2]?.['detail'])).toContain('EBUSY');
    } finally {
      rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  });
});
