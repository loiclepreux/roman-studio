/**
 * Processus enfant des essais de coupure (L08.03) : il sauvegarde l'espace
 * fictif décrit en argument et se tue brutalement au point demandé, ou
 * pendant la reprise, ou pendant la copie vers le second dossier. Sans point demandé, il sauvegarde jusqu'au bout et
 * peut être tué de l'extérieur à n'importe quel moment.
 *
 * Usage : node backupChild.ts <description JSON>
 */
import { migrations } from '@roman-studio/database';

import { createBackup } from '../../src/backup.ts';
import { copyToSecondary } from '../../src/copy.ts';
import type { InterruptionPoint } from '../../src/faults.ts';
import { recoverBackups } from '../../src/recovery.ts';
import { applyPendingRestore, prepareRestore } from '../../src/restore.ts';
import type { WorkspaceLayout } from '../../src/workspace.ts';

const [description] = process.argv.slice(2);

if (description === undefined) {
  process.exit(2);
}

const { layout, destination, runtime, crashAt, recover, copy, restore, prepare } = JSON.parse(
  description,
) as {
  layout: WorkspaceLayout;
  destination: string;
  runtime: string;
  crashAt?: InterruptionPoint;
  recover?: boolean;
  /** Copie d'une archive publiée vers un second dossier (L08.04). */
  copy?: { archivePath: string; name: string; folder: string };
  /** Bascule d'une restauration en attente, comme au démarrage (L08.05). */
  restore?: boolean;
  /** Préparation d'une restauration (relecture et extraction) de cette archive. */
  prepare?: string;
};

if (prepare !== undefined) {
  await prepareRestore({
    archivePath: prepare,
    workspace: layout,
    runtime,
    migrations,
    control: { crashAt },
  });
} else if (restore === true) {
  await applyPendingRestore({ workspace: layout, runtime, migrations, control: { crashAt } });
} else if (copy !== undefined) {
  await copyToSecondary({ ...copy, destination, workspace: layout, control: { crashAt } });
} else if (recover === true) {
  await recoverBackups({ runtime, destinations: [destination], control: { crashAt } });
} else {
  await createBackup({
    workspace: layout,
    destination,
    createDestination: true,
    runtime,
    migrations,
    trigger: 'close',
    appVersion: '0.1.0',
    control: { crashAt },
  });
}

process.exit(4);
