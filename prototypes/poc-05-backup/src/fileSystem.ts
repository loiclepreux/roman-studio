/**
 * Accès au système de fichiers (TECH-019 : adaptateurs indépendants).
 *
 * Toutes les opérations passent par cette interface afin que les essais
 * puissent injecter des erreurs de stockage (CORPUS-014) : disque plein,
 * erreur d'écriture ou de lecture, destination absente, permissions,
 * fichier verrouillé, échec de renommage ou de suppression.
 */
import { createReadStream, createWriteStream, constants as fsConstants, type Stats } from 'node:fs';
import * as fsp from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Transform, Writable, type Readable } from 'node:stream';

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

export class NodeFileSystem implements FileSystem {
  check(_operation: FsOperation, _path: string): void {
    // Aucune injection en fonctionnement normal.
  }

  async mkdir(path: string): Promise<void> {
    this.check('mkdir', path);
    await fsp.mkdir(path, { recursive: true });
  }

  async rename(from: string, to: string): Promise<void> {
    this.check('rename', from);
    await fsp.rename(from, to);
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
    const temporary = `${path}.tmp-${String(process.pid)}`;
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

// -----------------------------------------------------------------------------
// Injection d'erreurs (essais uniquement)

export interface FaultRule {
  operation: FsOperation;
  /** Chemin concerné (sous-chaîne ou expression). Par défaut : tous. */
  match?: RegExp;
  /** Code système simulé : ENOSPC, EIO, EACCES, EBUSY, ENOENT… */
  code: string;
  /** Pour les flux : nombre d'octets transmis avant l'erreur. */
  afterBytes?: number;
  /** Nombre d'occurrences (par défaut : toutes). */
  times?: number;
}

function systemError(code: string, path: string): NodeJS.ErrnoException {
  const error = new Error(`${code}: erreur simulée`) as NodeJS.ErrnoException;
  error.code = code;
  error.path = path;
  return error;
}

export class FaultyFileSystem extends NodeFileSystem {
  readonly rules: FaultRule[];

  /** Espace disponible simulé (disque plein). */
  simulatedAvailableBytes: number | null = null;

  constructor(rules: FaultRule[] = []) {
    super();
    this.rules = rules.map((rule) => ({ ...rule }));
  }

  private take(operation: FsOperation, path: string, streaming: boolean): FaultRule | null {
    for (const rule of this.rules) {
      if (rule.operation !== operation || (rule.match && !rule.match.test(path))) {
        continue;
      }

      if ((rule.afterBytes !== undefined) !== streaming) {
        continue;
      }

      if (rule.times !== undefined) {
        if (rule.times <= 0) {
          continue;
        }
        rule.times -= 1;
      }

      return rule;
    }

    return null;
  }

  override check(operation: FsOperation, path: string): void {
    const rule = this.take(operation, path, false);

    if (rule) {
      throw systemError(rule.code, path);
    }
  }

  override async availableBytes(path: string): Promise<number> {
    const real = await super.availableBytes(path);
    return this.simulatedAvailableBytes ?? real;
  }

  override createReadStream(path: string): Readable {
    const stream = super.createReadStream(path);
    const rule = this.take('read', path, true);

    if (!rule) {
      return stream;
    }

    let transferred = 0;
    const limit = rule.afterBytes ?? 0;
    const guard = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        if (transferred + chunk.length > limit) {
          callback(systemError(rule.code, path));
          return;
        }

        transferred += chunk.length;
        callback(null, chunk);
      },
    });

    stream.on('error', (error) => guard.destroy(error));
    return stream.pipe(guard);
  }

  override createWriteStream(path: string): Writable {
    const target = super.createWriteStream(path);
    const rule = this.take('write', path, true);

    if (!rule) {
      return target;
    }

    let transferred = 0;
    const limit = rule.afterBytes ?? 0;
    // Les erreurs du fichier réel sont transmises au flux enveloppant.
    let wrapper: Writable | null = null;
    target.on('error', (error) => wrapper?.destroy(error));

    wrapper = new Writable({
      write(chunk: Buffer, _encoding, callback) {
        if (transferred + chunk.length > limit) {
          callback(systemError(rule.code, path));
          return;
        }

        transferred += chunk.length;
        target.write(chunk, callback);
      },
      final(callback) {
        target.once('error', callback);
        target.end(() => callback());
      },
      destroy(error, callback) {
        target.destroy();
        callback(error);
      },
    });

    return wrapper;
  }
}
