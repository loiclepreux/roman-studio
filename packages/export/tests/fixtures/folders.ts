/**
 * Dossiers fictifs des essais de publication : un dossier « Documents »
 * choisi par l'auteur et le dossier de travail de l'application.
 */
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { NodeExportFileSystem, type ExportFsOperation } from '../../src/fileSystem.ts';

export interface Folders {
  readonly root: string;
  readonly documents: string;
  readonly journal: string;
  readonly destination: string;
  /** Tous les fichiers du dossier choisi, triés. */
  readonly listing: () => string[];
  readonly dispose: () => void;
}

export function folders(): Folders {
  const root = mkdtempSync(join(tmpdir(), 'rs-poc-l09-export-'));
  const documents = join(root, 'Documents');
  const journal = join(root, 'runtime', 'exports');
  mkdirSync(documents, { recursive: true });

  return {
    root,
    documents,
    journal,
    destination: join(documents, 'Roman fictif.docx'),
    listing: () => readdirSync(documents).sort(),
    dispose: () => rmSync(root, { recursive: true, force: true }),
  };
}

export interface Fault {
  readonly operation: ExportFsOperation;
  /** Partie du chemin visé (par défaut : tout chemin). */
  readonly match?: string;
  readonly code: string;
  /** Nombre d'échecs (par défaut : toujours). */
  times?: number;
}

/** Système de fichiers qui échoue comme demandé (disque plein, verrou…). */
export class FaultyFileSystem extends NodeExportFileSystem {
  readonly faults: Fault[] = [];
  available = Number.POSITIVE_INFINITY;

  override check(operation: ExportFsOperation, path: string): void {
    for (const fault of this.faults) {
      if (
        fault.operation === operation &&
        (fault.match === undefined || path.includes(fault.match)) &&
        (fault.times === undefined || fault.times > 0)
      ) {
        if (fault.times !== undefined) fault.times -= 1;
        throw Object.assign(new Error(`essai : ${fault.code}`), { code: fault.code });
      }
    }
  }

  override async availableBytes(path: string): Promise<number> {
    return Math.min(this.available, await super.availableBytes(path));
  }
}
