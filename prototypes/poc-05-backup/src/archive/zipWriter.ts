/**
 * Écriture d'une archive ZIP en flux (TECH-002, TECH-003, TECH-011).
 *
 * Chaque entrée est lue en flux, comptée et hachée (SHA-256) pendant la
 * compression : la mémoire utilisée ne dépend pas de la taille des
 * ressources, et chaque fichier n'est lu qu'une fois.
 */
import { createHash } from 'node:crypto';
import { PassThrough, type Readable } from 'node:stream';
import { finished } from 'node:stream/promises';

import { ZipArchive } from 'archiver';

import { BackupError, toBackupError } from '../errors.ts';
import type { FileSystem } from '../fileSystem.ts';

export interface ZipSource {
  name: string;
  open: () => Readable | Buffer;
  /** Taille attendue (contrôle d'une source modifiée pendant la lecture). */
  expectedSize?: number;
}

export interface WrittenEntry {
  name: string;
  size: number;
  sha256: string;
}

export interface ZipWriteOptions {
  level: number;
  signal?: AbortSignal | undefined;
  onBytes?: (bytes: number) => void;
  /** Appelé avant chaque entrée (points d'interruption). */
  beforeEntry?: (name: string) => void;
}

/**
 * Écrit les entrées dans `path` (fichier qui ne doit pas exister) et
 * retourne la taille et l'empreinte de chaque entrée.
 * `finalEntries` est appelé après les sources, avec leurs empreintes,
 * pour produire les entrées finales (manifeste et empreintes).
 */
export async function writeZip(
  fs: FileSystem,
  path: string,
  sources: readonly ZipSource[],
  finalEntries: (written: readonly WrittenEntry[]) => { name: string; data: Buffer }[],
  options: ZipWriteOptions,
): Promise<{ entries: WrittenEntry[]; archiveBytes: number }> {
  const output = fs.createWriteStream(path);
  const archive = new ZipArchive({ zlib: { level: options.level } });
  const entries: WrittenEntry[] = [];

  let failure: unknown = null;
  let signalFailure: () => void = () => undefined;
  // Se résout dès le premier échec : aucune attente ne peut rester bloquée.
  const failed = new Promise<void>((resolve) => {
    signalFailure = resolve;
  });
  const fail = (error: unknown): void => {
    if (failure) {
      return;
    }
    failure = error;
    archive.abort();
    output.destroy();
    signalFailure();
  };

  archive.on('error', fail);
  archive.on('warning', fail);
  output.on('error', fail);
  archive.pipe(output);

  const onAbort = (): void => fail(new BackupError('CANCELLED', 'Opération annulée.'));
  options.signal?.addEventListener('abort', onAbort, { once: true });

  try {
    for (const source of sources) {
      if (failure) {
        break;
      }

      options.beforeEntry?.(source.name);

      const hash = createHash('sha256');
      let size = 0;
      const content = source.open();

      if (Buffer.isBuffer(content)) {
        hash.update(content);
        size = content.length;
        options.onBytes?.(content.length);
        archive.append(content, { name: source.name, date: new Date(0) });
      } else {
        const counter = new PassThrough();
        counter.on('data', (chunk: Buffer) => {
          hash.update(chunk);
          size += chunk.length;
          options.onBytes?.(chunk.length);
        });
        content.on('error', (error) => counter.destroy(error));
        counter.on('error', fail);
        archive.append(content.pipe(counter), { name: source.name, date: new Date(0) });
        // Une entrée à la fois : la lecture séquentielle borne la mémoire.
        await Promise.race([
          new Promise<void>((resolve) => archive.once('entry', () => resolve())),
          failed,
        ]);
      }

      if (failure) {
        break;
      }

      if (source.expectedSize !== undefined && source.expectedSize !== size) {
        fail(
          new BackupError('SOURCE_INVALID', `Source modifiée pendant la lecture : ${source.name}`),
        );
        break;
      }

      entries.push({ name: source.name, size, sha256: hash.digest('hex') });
    }

    if (!failure) {
      for (const entry of finalEntries(entries)) {
        archive.append(entry.data, { name: entry.name, date: new Date(0) });
        entries.push({
          name: entry.name,
          size: entry.data.length,
          sha256: createHash('sha256').update(entry.data).digest('hex'),
        });
      }

      await Promise.race([archive.finalize(), failed]);
      await Promise.race([finished(output), failed]);
    }
  } catch (error) {
    fail(error);
  } finally {
    options.signal?.removeEventListener('abort', onAbort);
  }

  if (failure) {
    throw toBackupError(failure, 'IO_ERROR', 'Échec de l’écriture de l’archive.');
  }

  await fs.fsyncFile(path);

  return { entries, archiveBytes: archive.pointer() };
}
