import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { StartupFailureReason } from '@roman-studio/database';

import { startupFailureMessage } from '../src/main/startupMessages.ts';
import { workspaceMigrationBackupDirectory } from '../src/main/workspace.ts';

const DOCUMENTS = join('/', 'utilisateur', 'Documents');
const BACKUPS = workspaceMigrationBackupDirectory(DOCUMENTS, '');
const REASONS: StartupFailureReason[] = [
  'CORRUPTED',
  'BACKUP_FAILED',
  'DISK_FULL',
  'TOO_RECENT',
  'MIGRATION_FAILED',
  'OPEN_FAILED',
];

describe('Messages d’ouverture de la base (L04.02b)', () => {
  it('copies dans Documents\\Roman Studio\\sauvegardes-migration', () => {
    expect(BACKUPS).toBe(join(DOCUMENTS, 'Roman Studio', 'sauvegardes-migration'));
  });

  it('chaque cas a un message en français, distinct, qui indique la dernière copie', () => {
    const latest = join(BACKUPS, '2026-12-15T10-00-00-000Z_v5-vers-v6.db');
    const messages = REASONS.map((reason) => startupFailureMessage(reason, latest, BACKUPS));

    expect(new Set(messages.map((entry) => entry.message.split('\n')[0])).size).toBe(
      REASONS.length,
    );

    for (const entry of messages) {
      expect(entry.title).toBe('Roman Studio ne peut pas ouvrir vos romans');
      expect(entry.message).toContain(
        'Dernière copie disponible : 2026-12-15T10-00-00-000Z_v5-vers-v6.db',
      );
      expect(entry.message).toContain(BACKUPS);
    }
  });

  it('sans copie : le message le dit', () => {
    expect(startupFailureMessage('CORRUPTED', undefined, BACKUPS).message).toContain(
      'Aucune copie avant mise à jour',
    );
  });
});
