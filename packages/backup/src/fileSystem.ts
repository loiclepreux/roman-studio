/**
 * Accès au système de fichiers (repris du POC-05).
 *
 * Toutes les opérations passent par cette interface afin que les essais
 * puissent injecter des erreurs de stockage : disque plein, erreur
 * d'écriture ou de lecture, destination absente, permissions, fichier
 * verrouillé, échec de renommage ou de suppression.
 */
import { randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream, constants as fsConstants, type Stats } from 'node:fs';
import * as fsp from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Readable, Writable } from 'node:stream';

export type FsOperation =
  | 'mkdir'
  | 'rename'
  | 'rm'
  | 'unlink'
  | 'stat'
  | 'readdir'
  | 'read'
  | 'write'
  | 'statfs'
  | 'access'
  | 'sqlite';

export interface FileSystem {
  /** Point d'injection explicite (ex. copie SQLite qui ne passe pas par l'adaptateur). */
  check(operation: FsOperation, path: string): void;
  mkdir(path: string): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  rm(path: string): Promise<void>;
  unlink(path: string): Promise<void>;
  stat(path: string): Promise<Stats>;
  lstat(path: string): Promise<Stats>;
  realpath(path: string): Promise<string>;
  exists(path: string): Promise<boolean>;
  readdir(path: string): Promise<string[]>;
  readFile(path: string): Promise<Buffer>;
  /** Écriture atomique et durable : fichier temporaire, fsync, renommage, fsync du répertoire. */
  writeFileAtomic(path: string, data: string | Buffer): Promise<void>;
  createReadStream(path: string): Readable;
  createWriteStream(path: string): Writable;
  fsyncFile(path: string): Promise<void>;
  fsyncDir(path: string): Promise<void>;
  availableBytes(path: string): Promise<number>;
  assertWritable(path: string): Promise<void>;
}

const RENAME_ATTEMPTS = 5;

export class NodeFileSystem implements FileSystem {
  check(_operation: FsOperation, _path: string): void {
    // Aucune injection en fonctionnement normal.
  }

  async mkdir(path: string): Promise<void> {
    this.check('mkdir', path);
    await fsp.mkdir(path, { recursive: true });
  }

  /**
   * Sous Windows, un antivirus ou l'indexation peuvent garder un fichier
   * neuf ouvert un court instant : le renommage est retenté quelques fois.
   */
  async rename(from: string, to: string): Promise<void> {
    this.check('rename', from);

    for (let attempt = 1; ; attempt += 1) {
      try {
        await fsp.rename(from, to);
        return;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;

        if (
          process.platform !== 'win32' ||
          attempt >= RENAME_ATTEMPTS ||
          (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')
        ) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
      }
    }
  }

  async rm(path: string): Promise<void> {
    this.check('rm', path);
    await fsp.rm(path, { recursive: true, force: true, maxRetries: 3 });
  }

  async unlink(path: string): Promise<void> {
    this.check('unlink', path);
    await fsp.unlink(path);
  }

  async stat(path: string) {
    this.check('stat', path);
    return fsp.stat(path);
  }

  async lstat(path: string) {
    this.check('stat', path);
    return fsp.lstat(path);
  }

  async realpath(path: string): Promise<string> {
    this.check('stat', path);
    return fsp.realpath(path);
  }

  async exists(path: string): Promise<boolean> {
    try {
      await fsp.lstat(path);
      return true;
    } catch {
      return false;
    }
  }

  async readdir(path: string): Promise<string[]> {
    this.check('readdir', path);
    return fsp.readdir(path);
  }

  async readFile(path: string): Promise<Buffer> {
    this.check('read', path);
    return fsp.readFile(path);
  }

  async writeFileAtomic(path: string, data: string | Buffer): Promise<void> {
    this.check('write', path);
    // Nom provisoire unique : deux écritures du même fichier ne se mêlent pas.
    const temporary = `${path}.tmp-${String(process.pid)}-${randomUUID().slice(0, 8)}`;
    const handle = await fsp.open(temporary, 'w');

    try {
      await handle.writeFile(data);
      await handle.sync();
    } finally {
      await handle.close();
    }

    await this.rename(temporary, path);
    await this.fsyncDir(dirname(path));
  }

  createReadStream(path: string): Readable {
    this.check('read', path);
    return createReadStream(path);
  }

  createWriteStream(path: string): Writable {
    this.check('write', path);
    return createWriteStream(path, { flags: 'wx' });
  }

  async fsyncFile(path: string): Promise<void> {
    const handle = await fsp.open(path, 'r+');

    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  }

  async fsyncDir(path: string): Promise<void> {
    // Windows ne permet pas d'ouvrir un répertoire pour fsync : le
    // renommage NTFS est journalisé, l'opération est ignorée.
    if (process.platform === 'win32') {
      return;
    }

    const handle = await fsp.open(path, 'r');

    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  }

  async availableBytes(path: string): Promise<number> {
    this.check('statfs', path);
    const stats = await fsp.statfs(path);
    return Number(stats.bavail) * Number(stats.bsize);
  }

  async assertWritable(path: string): Promise<void> {
    this.check('access', path);
    await fsp.access(path, fsConstants.W_OK);

    // Le contrôle d'accès ne suffit pas sous Windows : sonde réelle.
    const probe = join(path, `.rs-probe-${String(process.pid)}-${String(Date.now())}`);
    await fsp.writeFile(probe, '');
    await fsp.unlink(probe);
  }
}
