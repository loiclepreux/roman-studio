/**
 * Accès disque de l'exportation (L09.01). Toutes les opérations passent par
 * cette interface : les essais y injectent disque plein, droits refusés,
 * fichier verrouillé ou dossier disparu.
 */
import { createHash } from 'node:crypto';
import { constants as fsConstants } from 'node:fs';
import * as fsp from 'node:fs/promises';

export type ExportFsOperation =
  'write' | 'read' | 'link' | 'rename' | 'unlink' | 'stat' | 'mkdir' | 'readdir' | 'statfs';

/** Empreinte d'un fichier de destination : sert à voir s'il a changé. */
export interface FileFingerprint {
  readonly size: number;
  readonly mtimeMs: number;
}

export interface ExportFileSystem {
  /** Point d'injection des erreurs (essais). */
  check(operation: ExportFsOperation, path: string): void;
  /** Écrit un fichier neuf (échoue s'il existe) et le force sur le disque. */
  writeNew(path: string, data: Buffer): Promise<void>;
  readFile(path: string): Promise<Buffer>;
  /** Empreinte, ou null si le fichier n'existe pas. */
  fingerprint(path: string): Promise<FileFingerprint | null>;
  exists(path: string): Promise<boolean>;
  /** Lien physique : publie sans jamais remplacer un fichier existant. */
  link(from: string, to: string): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  /** Supprime si présent. */
  remove(path: string): Promise<void>;
  mkdir(path: string): Promise<void>;
  readdir(path: string): Promise<string[]>;
  availableBytes(path: string): Promise<number>;
  fsyncDir(path: string): Promise<void>;
}

const RETRY_ATTEMPTS = 5;

/** Sous Windows, un antivirus peut garder un fichier neuf ouvert un instant. */
async function retried<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;

      if (
        process.platform !== 'win32' ||
        attempt >= RETRY_ATTEMPTS ||
        (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')
      ) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
    }
  }
}

export class NodeExportFileSystem implements ExportFileSystem {
  check(_operation: ExportFsOperation, _path: string): void {
    // Aucune injection en fonctionnement normal.
  }

  async writeNew(path: string, data: Buffer): Promise<void> {
    this.check('write', path);
    const handle = await fsp.open(
      path,
      fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_WRONLY,
    );

    try {
      await handle.writeFile(data);
      await handle.sync();
    } finally {
      await handle.close();
    }
  }

  async readFile(path: string): Promise<Buffer> {
    this.check('read', path);
    return fsp.readFile(path);
  }

  async fingerprint(path: string): Promise<FileFingerprint | null> {
    this.check('stat', path);

    try {
      const stats = await fsp.stat(path);
      return { size: stats.size, mtimeMs: Math.trunc(stats.mtimeMs) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }

  async exists(path: string): Promise<boolean> {
    return (await this.fingerprint(path)) !== null;
  }

  async link(from: string, to: string): Promise<void> {
    this.check('link', to);
    await retried(() => fsp.link(from, to));
  }

  async rename(from: string, to: string): Promise<void> {
    this.check('rename', from);
    await retried(() => fsp.rename(from, to));
  }

  async remove(path: string): Promise<void> {
    this.check('unlink', path);

    try {
      await retried(() => fsp.unlink(path));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  async mkdir(path: string): Promise<void> {
    this.check('mkdir', path);
    await fsp.mkdir(path, { recursive: true });
  }

  async readdir(path: string): Promise<string[]> {
    this.check('readdir', path);

    try {
      return await fsp.readdir(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
  }

  async availableBytes(path: string): Promise<number> {
    this.check('statfs', path);
    const stats = await fsp.statfs(path);
    return Number(stats.bavail) * Number(stats.bsize);
  }

  async fsyncDir(path: string): Promise<void> {
    // Windows ne permet pas d'ouvrir un dossier pour fsync.
    if (process.platform === 'win32') return;

    const handle = await fsp.open(path, 'r');

    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  }
}

export function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}
