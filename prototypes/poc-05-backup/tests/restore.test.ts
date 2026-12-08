/**
 * CORPUS-016 — Restaurations de référence (REST-001 à REST-010), CRIT-039 à
 * CRIT-056 : l'espace restauré est identique à l'original selon un oracle
 * indépendant (contenu de chaque table, empreinte de chaque fichier).
 * Couvre aussi CRIT-001 à CRIT-015 (contenu des archives) et CRIT-158 à 160.
 */
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { describe, expect, test } from 'vitest';

import type { ProfileName } from '../fixtures/generators/workspaceCorpus.ts';
import { openDatabase } from '../../poc-03a-sqlite/src/database/connection.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { BACKUP_FORMAT_VERSION } from '../src/config.ts';
import type { ProgressEvent } from '../src/progress.ts';
import { restoreBackup } from '../src/restoreService.ts';
import {
  backupOf,
  fingerprint,
  listFiles,
  readZip,
  seed,
  TEST_LIMITS,
  withSandbox,
} from './helpers.ts';

/**
 * [libellé, profil, échelle des ressources, échelle de structure].
 * Les essais unitaires réduisent les volumes ; les volumes complets du
 * protocole sont mesurés par `pnpm --filter @roman-studio/poc-05-backup bench`.
 */
const REFERENCES: [string, ProfileName, number, number][] = [
  ['REST-001 espace vide', 'empty', 0, 1],
  ['REST-002 projet minimal', 'minimal', 0.05, 1],
  ['REST-003 roman standard', 'standard', 0.02, 1],
  ['REST-004 roman illustré', 'illustrated', 0.002, 0.5],
  ['REST-005 saga', 'saga', 0.001, 0.1],
  ['REST-006 plusieurs projets', 'multiprojects', 0.0005, 0.05],
  ['REST-007 révisions et snapshots', 'history', 0.01, 0.2],
];

describe('CORPUS-016 — restaurations de référence', () => {
  test.each(REFERENCES)(
    '%s : identique à l’original',
    async (_label, profile, scale, structure) => {
      await withSandbox(async (sandbox) => {
        await seed(sandbox, profile, scale, structure);
        const reference = fingerprint(sandbox.workspace);
        const backup = await backupOf(sandbox);

        // La source n'est pas modifiée par la sauvegarde (CRIT-015).
        expect(fingerprint(sandbox.workspace)).toEqual(reference);

        const target = join(sandbox.root, 'restauré');
        const result = await restoreBackup({
          fs: sandbox.fs,
          archive: backup.archivePath,
          workspace: target,
          runtime: sandbox.runtime,
          allowedRoots: [sandbox.root],
          limits: TEST_LIMITS,
        });

        expect(result.replacedExisting).toBe(false);
        expect(fingerprint(target)).toEqual(reference);
        expect(fingerprint(target).integrity).toBe('ok');
        expect(fingerprint(target).foreignKeyViolations).toBe(0);
        expect(listFiles(join(sandbox.runtime, 'staging'))).toEqual([]);
        expect(listFiles(join(sandbox.runtime, 'operations'))).toEqual([]);
      });
    },
    120000,
  );

  test('REST-008 sauvegarde avec WAL actif : transactions validées incluses, en cours exclues', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');

      // Écrivain qui garde le WAL ouvert, sans point de contrôle.
      const writer = openDatabase(join(sandbox.workspace, 'database', 'roman-studio.sqlite'));
      writer.exec('PRAGMA wal_autocheckpoint = 0');
      const projects = new ProjectService(writer);
      const committed = projects.createProject('Validé dans le WAL');

      writer.exec('BEGIN');
      projects.createProject('Jamais validé');

      const backup = await backupOf(sandbox);

      writer.exec('ROLLBACK');
      writer.close();

      const target = join(sandbox.root, 'restauré');
      await restoreBackup({
        fs: sandbox.fs,
        archive: backup.archivePath,
        workspace: target,
        runtime: sandbox.runtime,
        allowedRoots: [sandbox.root],
        limits: TEST_LIMITS,
      });

      const restored = new DatabaseSync(join(target, 'database', 'roman-studio.sqlite'), {
        readOnly: true,
      });
      const titles = restored
        .prepare('SELECT title FROM projects ORDER BY title')
        .all()
        .map((row) => row['title']);
      restored.close();

      expect(titles).toContain(committed.title);
      expect(titles).not.toContain('Jamais validé');
      expect(fingerprint(target)).toEqual(fingerprint(sandbox.workspace));
    });
  });

  test('REST-009 remplacement d’un espace existant', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const version1 = fingerprint(sandbox.workspace);
      const backup = await backupOf(sandbox);

      // L'espace évolue après la sauvegarde.
      const database = openDatabase(join(sandbox.workspace, 'database', 'roman-studio.sqlite'));
      new ProjectService(database).createProject('Ajouté après la sauvegarde');
      database.close();
      expect(fingerprint(sandbox.workspace)).not.toEqual(version1);

      const result = await restoreBackup({
        fs: sandbox.fs,
        archive: backup.archivePath,
        workspace: sandbox.workspace,
        runtime: sandbox.runtime,
        allowedRoots: [sandbox.root],
        limits: TEST_LIMITS,
      });

      expect(result.replacedExisting).toBe(true);
      expect(fingerprint(sandbox.workspace)).toEqual(version1);
      expect(listFiles(join(sandbox.runtime, 'recovery'))).toEqual([]);
    });
  });

  test('REST-010 espace volumineux (échelle réduite ; mesure complète : bench)', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'large', 0.0002, 0.02);
      const reference = fingerprint(sandbox.workspace);
      const backup = await backupOf(sandbox, { limits: { ...TEST_LIMITS, maxEntries: 20_000 } });
      const target = join(sandbox.root, 'restauré');

      await restoreBackup({
        fs: sandbox.fs,
        archive: backup.archivePath,
        workspace: target,
        runtime: sandbox.runtime,
        allowedRoots: [sandbox.root],
        limits: { ...TEST_LIMITS, maxEntries: 20_000 },
      });

      expect(fingerprint(target)).toEqual(reference);
    });
  }, 120000);
});

describe('Contenu et publication des archives', () => {
  test('CRIT-001 à CRIT-013 : manifeste, identifiant, horodatage, format, contenu', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'standard', 0.01);
      const first = await backupOf(sandbox);
      const second = await backupOf(sandbox);
      const entries = await readZip(first.archivePath);
      const manifest = JSON.parse(
        (entries.get('manifest.json') ?? Buffer.alloc(0)).toString('utf8'),
      ) as {
        backupId: string;
        createdAt: string;
        formatVersion: number;
        statistics: Record<string, number>;
      };

      expect(first.backupId).not.toBe(second.backupId);
      expect(first.archivePath).not.toBe(second.archivePath);
      expect(manifest.backupId).toBe(first.backupId);
      expect(manifest.formatVersion).toBe(BACKUP_FORMAT_VERSION);
      expect(Math.abs(Date.parse(manifest.createdAt) - Date.now())).toBeLessThan(60_000);
      expect(manifest.statistics).toMatchObject({
        projects: 1,
        manuscripts: 1,
        revisions: 20,
        snapshots: 5,
        assets: 20,
      });
      expect([...entries.keys()].filter((name) => name.startsWith('assets/'))).toHaveLength(20);
      expect(entries.has('database/roman-studio.sqlite')).toBe(true);
      expect(entries.has('metadata/project.json')).toBe(true);
      expect(entries.has('checksums.json')).toBe(true);

      // Aucun secret ni fichier technique dans l'archive (CRIT-143).
      expect([...entries.keys()].some((name) => /\.lock|-wal|-shm|\.env|secret/iu.test(name))).toBe(
        false,
      );

      // Publication : pas de .partial, empreinte de l'archive à côté.
      const published = listFiles(sandbox.backups);
      expect(published.some((name) => name.endsWith('.partial'))).toBe(false);
      expect(published.filter((name) => name.endsWith('.rsbackup.sha256'))).toHaveLength(2);
    });
  });

  test('CRIT-159/160 : progression monotone, 100 % uniquement à la fin', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'standard', 0.02);
      const backupEvents: ProgressEvent[] = [];
      const backup = await backupOf(sandbox, { onProgress: (event) => backupEvents.push(event) });

      const restoreEvents: ProgressEvent[] = [];
      await restoreBackup({
        fs: sandbox.fs,
        archive: backup.archivePath,
        workspace: join(sandbox.root, 'restauré'),
        runtime: sandbox.runtime,
        allowedRoots: [sandbox.root],
        limits: TEST_LIMITS,
        onProgress: (event) => restoreEvents.push(event),
      });

      for (const events of [backupEvents, restoreEvents]) {
        const percents = events.map((event) => event.percent);
        expect(percents.length).toBeGreaterThan(3);
        expect(percents).toEqual([...percents].sort((left, right) => left - right));
        expect(percents.filter((percent) => percent === 100)).toHaveLength(1);
        expect(percents.at(-1)).toBe(100);
      }
    });
  });
});
