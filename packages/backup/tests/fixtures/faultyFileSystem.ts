import { Transform, Writable, type Readable } from 'node:stream';

import { NodeFileSystem, type FsOperation } from '../../src/fileSystem.ts';

/**
 * Système de fichiers à pannes injectées (repris du POC-05, essais
 * uniquement) : disque plein, erreur d'écriture ou de lecture, refus.
 */

export interface FaultRule {
  operation: FsOperation;
  /** Chemin concerné (sous-chaîne ou expression). Par défaut : tous. */
  match?: RegExp;
  /** Code système simulé : ENOSPC, EIO, EACCES, EBUSY, ENOENT… ; CORRUPT : octet inversé. */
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
        // Corruption silencieuse : un octet inversé, sans erreur signalée.
        if (rule.code === 'CORRUPT') {
          const copy = Buffer.from(chunk);
          const offset = limit - transferred;

          if (offset >= 0 && offset < copy.length) {
            copy[offset] = (copy[offset] ?? 0) ^ 0xff;
          }

          transferred += chunk.length;
          target.write(copy, callback);
          return;
        }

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
