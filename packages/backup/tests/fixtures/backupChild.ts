/**
 * Processus enfant des essais de coupure (L08.03) : il sauvegarde l'espace
 * fictif décrit en argument et se tue brutalement au point demandé, ou
 * pendant la reprise. Sans point demandé, il sauvegarde jusqu'au bout et
 * peut être tué de l'extérieur à n'importe quel moment.
 *
 * Usage : node backupChild.ts <description JSON>
 */
import { migrations } from '@roman-studio/database';

import { createBackup } from '../../src/backup.ts';
import type { InterruptionPoint } from '../../src/faults.ts';
import { recoverBackups } from '../../src/recovery.ts';
import type { WorkspaceLayout } from '../../src/workspace.ts';

const [description] = process.argv.slice(2);

if (description === undefined) {
  process.exit(2);
}

const { layout, destination, runtime, crashAt, recover } = JSON.parse(description) as {
  layout: WorkspaceLayout;
  destination: string;
  runtime: string;
  crashAt?: InterruptionPoint;
  recover?: boolean;
};

if (recover === true) {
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
