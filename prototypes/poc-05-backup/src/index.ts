/**
 * Démonstration POC-05 (données fictives) : création d'un espace de travail,
 * sauvegarde .rsbackup, vérification, archive altérée rejetée, restauration.
 *
 * Usage : pnpm --filter @roman-studio/poc-05-backup dev
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { generateWorkspace } from '../fixtures/generators/workspaceCorpus.ts';
import { validateArchive } from './archive/validator.ts';
import { createBackup } from './backupService.ts';
import { DEFAULT_LIMITS } from './config.ts';
import { isBackupError } from './errors.ts';
import { NodeFileSystem } from './fileSystem.ts';
import { restoreBackup } from './restoreService.ts';

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

const fs = new NodeFileSystem();
const root = mkdtempSync(join(tmpdir(), 'rs-poc05-demo-'));
const workspace = join(root, 'active');
const backups = join(root, 'backups');
const runtime = join(root, 'runtime');
mkdirSync(backups);
mkdirSync(runtime);

try {
  await generateWorkspace(fs, workspace, 'standard', { seed: 20261208, assetScale: 0.05 });
  print('Espace de travail fictif « standard » créé.');

  let last = -1;
  const backup = await createBackup({
    fs,
    workspace,
    destination: backups,
    runtime,
    allowedRoots: [root],
    onProgress: (event) => {
      if (event.percent >= last + 25 || event.percent === 100) {
        last = event.percent;
        print(`  sauvegarde ${String(event.percent).padStart(3)} %  ${event.phase}`);
      }
    },
  });
  print(
    `Archive : ${backup.archivePath.slice(root.length + 1)} (${(backup.archiveBytes / 1024 ** 2).toFixed(1)} Mio, ${String(backup.manifest.files.length)} fichiers)`,
  );

  const scratch = join(runtime, 'verify');
  mkdirSync(scratch);
  await validateArchive(fs, backup.archivePath, { limits: DEFAULT_LIMITS, scratch });
  print('Vérification : archive conforme.');

  const tampered = join(backups, 'alteree.rsbackup');
  const bytes = readFileSync(backup.archivePath);
  const middle = Math.floor(bytes.length / 2);
  bytes[middle] = (bytes[middle] ?? 0) ^ 0xff;
  writeFileSync(tampered, bytes);
  try {
    await restoreBackup({ fs, archive: tampered, workspace, runtime, allowedRoots: [root] });
    print('ERREUR : archive altérée acceptée.');
    process.exitCode = 1;
  } catch (error) {
    print(
      `Archive altérée rejetée (${isBackupError(error) ? error.code : 'erreur'}) ; espace actif intact.`,
    );
  }

  const restored = await restoreBackup({
    fs,
    archive: backup.archivePath,
    workspace,
    runtime,
    allowedRoots: [root],
  });
  print(
    `Restauration : ${restored.replacedExisting ? 'espace existant remplacé' : 'nouvel espace créé'}, contrôles réussis.`,
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
