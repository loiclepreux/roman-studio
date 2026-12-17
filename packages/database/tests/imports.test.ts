import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { manuscriptsModule } from '@roman-studio/writing';

import { AssetStore } from '../src/assets.ts';
import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { SourceStore, SqliteImportStore, type ImportRecord } from '../src/imports.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { ASSET_MAX_BYTES } from '../src/schema/assets.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { seedManuscript } from './fixtures/manuscriptRows.ts';
import { withTempDirectory } from './helpers.ts';

/** Copies immuables et lignes d'importation (L07.02 ; REQ-FUN-002.01). Données fictives. */

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const DOCUMENT = Buffer.from('document Word fictif');
const OTHER = Buffer.from('autre document fictif');
const waiting = (root: string) =>
  existsSync(join(root, '.attente')) ? readdirSync(join(root, '.attente')) : [];

describe('Copies des documents importés (SourceStore)', () => {
  it('en attente puis confirmée : nommée par son empreinte, en lecture seule', async () => {
    await withTempDirectory(async (directory) => {
      const root = join(directory, 'sources');
      const store = new SourceStore(root);
      const staged = store.stage(DOCUMENT);

      expect(staged.sha256).toBe(sha256(DOCUMENT));
      expect(waiting(root)).toEqual([`${staged.stagingId}.docx`]);
      expect(store.currentSha256(staged.sha256)).toBeUndefined();

      const path = store.commit(staged.stagingId, staged.sha256);
      expect(path).toBe(join(root, `${sha256(DOCUMENT)}.docx`));
      expect(waiting(root)).toEqual([]);
      expect(statSync(path).mode & 0o222).toBe(0);
      expect(store.currentSha256(staged.sha256)).toBe(sha256(DOCUMENT));
    });
  });

  it('même document importé deux fois : une seule copie', async () => {
    await withTempDirectory(async (directory) => {
      const root = join(directory, 'sources');
      const store = new SourceStore(root);

      for (let round = 0; round < 2; round += 1) {
        const staged = store.stage(DOCUMENT);
        store.commit(staged.stagingId, staged.sha256);
      }

      expect(readdirSync(root).filter((name) => name.endsWith('.docx'))).toEqual([
        `${sha256(DOCUMENT)}.docx`,
      ]);
      expect(waiting(root)).toEqual([]);
    });
  });

  it('copie modifiée pendant l’attente : refusée et effacée', async () => {
    await withTempDirectory(async (directory) => {
      const root = join(directory, 'sources');
      const store = new SourceStore(root);
      const staged = store.stage(DOCUMENT);
      writeFileSync(join(root, '.attente', `${staged.stagingId}.docx`), OTHER);

      expect(() => store.commit(staged.stagingId, staged.sha256)).toThrow(
        expect.objectContaining({ code: 'CONFLICT' }),
      );
      expect(waiting(root)).toEqual([]);
      expect(store.currentSha256(staged.sha256)).toBeUndefined();
    });
  });

  it('annulée : la copie en attente disparaît ; confirmer ensuite est refusé', async () => {
    await withTempDirectory(async (directory) => {
      const root = join(directory, 'sources');
      const store = new SourceStore(root);
      const staged = store.stage(DOCUMENT);

      store.discard(staged.stagingId);
      expect(waiting(root)).toEqual([]);
      expect(() => store.commit(staged.stagingId, staged.sha256)).toThrow(
        expect.objectContaining({ code: 'NOT_FOUND' }),
      );
    });
  });

  it('identifiants forgés refusés (aucun chemin hors du dossier)', async () => {
    await withTempDirectory(async (directory) => {
      const store = new SourceStore(join(directory, 'sources'));

      expect(() => store.filePath('../secret')).toThrow(
        expect.objectContaining({ code: 'INVALID' }),
      );
      expect(() => store.discard('../../x')).toThrow(expect.objectContaining({ code: 'INVALID' }));
    });
  });

  it('au démarrage : attente vidée, copies non citées retirées, copies citées gardées', async () => {
    await withTempDirectory(async (directory) => {
      const root = join(directory, 'sources');
      const store = new SourceStore(root);
      const kept = store.stage(DOCUMENT);
      store.commit(kept.stagingId, kept.sha256);
      const orphan = store.stage(OTHER);
      store.commit(orphan.stagingId, orphan.sha256);
      store.stage(OTHER);

      expect(store.cleanup(new Set([kept.sha256]))).toBe(2);
      expect(store.currentSha256(kept.sha256)).toBe(kept.sha256);
      expect(store.currentSha256(orphan.sha256)).toBeUndefined();
      expect(waiting(root)).toEqual([]);
      expect(new SourceStore(join(directory, 'absent')).cleanup(new Set())).toBe(0);
    });
  });
});

describe('Lignes d’importation (SqliteImportStore, migration 12)', () => {
  it('enregistrée, relue, jamais modifiée ; effacée avec le roman supprimé définitivement', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'roman-studio.db'));

      try {
        migrateDatabase(database, migrations);
        const registry = new ModuleRegistry();
        registry.register(manuscriptsModule(new SqliteManuscriptStore(database)));
        const bus = new CommandBus(registry, {
          idempotency: new SqliteIdempotencyStore(database),
          journal: new MemoryJournal(),
          unitOfWork: new SqliteUnitOfWork(database),
        });
        let sequence = 0;
        const invoke = async (command: string, payload: unknown) => {
          sequence += 1;
          const suffix = sequence.toString(16).padStart(12, '0');
          const response = (await bus.dispatch(command, {
            requestId: `11111111-1111-4111-8111-${suffix}`,
            commandId: `22222222-2222-4222-8222-${suffix}`,
            payload,
          })) as { ok: boolean; data?: unknown };
          expect(response.ok).toBe(true);
          return response.data as Record<string, string>;
        };
        const created = await invoke('manuscripts:createNovel', { title: 'Roman importé fictif' });
        const manuscriptId = created['manuscriptId'] ?? '';
        const projectId = created['projectId'] ?? '';
        const revisionId = String(
          database
            .prepare('SELECT head_revision_id AS id FROM manuscripts WHERE id = ?')
            .get(manuscriptId)?.['id'],
        );

        const imports = new SqliteImportStore(database);
        const record: ImportRecord = {
          manuscriptId,
          projectId,
          revisionId,
          sourceSha256: sha256(DOCUMENT),
          sourceName: 'roman-fictif.docx',
          sourceSize: DOCUMENT.length,
          trackedChanges: 'accepted',
          report: { version: 1, inventory: { paragraphs: 3 } },
          importedAt: '2026-12-17T10:00:00.000Z',
        };
        imports.record(record);

        expect(imports.get(manuscriptId)).toEqual(record);
        expect(imports.get('00000000-0000-4000-8000-000000000000')).toBeUndefined();
        expect(imports.referencedSources()).toEqual(new Set([sha256(DOCUMENT)]));

        expect(() =>
          database.prepare("UPDATE imports SET source_name = 'autre.docx'").run(),
        ).toThrow();
        expect(() => database.prepare('DELETE FROM imports').run()).toThrow();
        expect(() =>
          database.prepare("UPDATE imports SET tracked_changes = 'peut-être'").run(),
        ).toThrow();

        await invoke('manuscripts:trashNovel', { manuscriptId, trashed: true });
        await invoke('manuscripts:purgeNovel', {
          manuscriptId,
          confirmTitle: 'Roman importé fictif',
        });
        expect(imports.get(manuscriptId)).toBeUndefined();
        expect(imports.referencedSources()).toEqual(new Set());
        expect(database.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
      } finally {
        database.close();
      }
    });
  });

  it('contraintes : choix des modifications suivies, rapport objet, taille positive', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'roman-studio.db'));

      try {
        migrateDatabase(database, migrations);
        const seeded = seedManuscript(database);
        const insert = (overrides: Record<string, unknown>) => {
          const row = {
            tracked: 'none',
            report: '{}',
            size: 10,
            ...overrides,
          };
          database
            .prepare(
              `INSERT INTO imports (manuscript_id, project_id, revision_id, source_sha256, source_name,
                 source_size, tracked_changes, report_json, imported_at)
               VALUES (?, ?, ?, ?, 'x.docx', ?, ?, ?, '2026-12-17T10:00:00.000Z')`,
            )
            .run(
              seeded.manuscriptId,
              seeded.projectId,
              seeded.revisionId,
              sha256(DOCUMENT),
              row.size as number,
              row.tracked as string,
              row.report as string,
            );
        };

        expect(() => insert({ tracked: 'peut-être' })).toThrow();
        expect(() => insert({ report: '[1]' })).toThrow();
        expect(() => insert({ size: 0 })).toThrow();
        expect(() => insert({ tracked: 'rejected', report: '{"version":1}' })).not.toThrow();
      } finally {
        database.close();
      }
    });
  });
});

describe('Images reçues en mémoire (AssetStore.importBytes)', () => {
  it('stockée comme une image choisie ; rien ne reste en préparation ; trop grande refusée', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'roman-studio.db'));

      try {
        migrateDatabase(database, migrations);
        const root = join(directory, 'ressources');
        const store = new AssetStore(database, root);
        const image = Buffer.concat([
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          Buffer.alloc(500, 3),
        ]);

        const stored = await store.importBytes(image);
        expect(stored.sha256).toBe(sha256(image));
        expect(store.get(stored.sha256)).toMatchObject({
          mediaType: 'image/png',
          size: image.length,
        });
        expect(readdirSync(join(root, '.staging'))).toEqual([]);

        await expect(store.importBytes(Buffer.alloc(ASSET_MAX_BYTES + 1))).rejects.toMatchObject({
          code: 'INVALID',
        });
        await expect(store.importBytes(Buffer.from('pas une image'))).rejects.toThrow();
        expect(readdirSync(join(root, '.staging'))).toEqual([]);

        // Coupure entre l'écriture et la copie : le reste est effacé au démarrage.
        mkdirSync(join(root, '.staging'), { recursive: true });
        writeFileSync(join(root, '.staging', 'coupe.entrant'), image);
        expect(store.cleanupStaging()).toBe(1);
        expect(readdirSync(join(root, '.staging'))).toEqual([]);
      } finally {
        database.close();
      }
    });
  });
});
