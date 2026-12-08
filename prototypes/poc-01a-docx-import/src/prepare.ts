/**
 * Préparation isolée d'une importation (IMP-137) : copie indépendante,
 * analyse dans un worker, contrôles, rapport. Rien n'est activé : le
 * résultat attend une confirmation explicite (AWAITING_CONFIRMATION).
 *
 *     <runtime>/imports/<id>/
 *       state.json     journal (état, empreintes)
 *       source.docx    copie indépendante (seule lue par l'analyse)
 *       package.json   RS-DOC + annexe (une variante par représentation)
 *       report.json    rapport structuré
 *       media/         ressources extraites, nommées par empreinte
 */
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';

import { manuscriptInputSchema } from '../../poc-03a-sqlite/src/domain/manuscriptTree.ts';
import {
  parseRsBlock,
  RS_BLOCK_SCHEMA,
  RS_BLOCK_VERSION,
} from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import type { Analysis, Variant } from './analyze.ts';
import { DEFAULT_LIMITS, PACKAGE_SCHEMA_VERSION, type ImportLimits } from './config.ts';
import { ImportError, isImportError, toImportError, type ImportErrorCode } from './errors.ts';
import {
  crashIfRequested,
  importDirectory,
  readJournal,
  transition,
  writeJournal,
  type ImportJournal,
  type ImportState,
} from './lifecycle.ts';
import type { MammothComparison } from './mammothCheck.ts';
import { buildReport, type ImportReport } from './report.ts';
import { copySource, inspectSource, sha256Of } from './source.ts';

export interface ProgressEvent {
  state: ImportState;
  percent: number;
}

export interface PrepareOptions {
  fs: FileSystem;
  source: string;
  runtime: string;
  limits?: ImportLimits;
  signal?: AbortSignal;
  onProgress?: (event: ProgressEvent) => void;
  compareMammoth?: boolean;
  crashAt?: string;
  workerFault?: 'crash' | 'throw';
  /** Point d'observation des essais (ex. modification concurrente simulée). */
  onState?: (state: ImportState) => Promise<void> | void;
}

export interface PreparedImport {
  importId: string;
  directory: string;
  report: ImportReport;
  journal: ImportJournal;
  networkAttempts: number;
}

export interface PackageVariant {
  mode: Variant['mode'];
  manuscript: Variant['manuscript'];
  chapters: Variant['chapters'];
  annex: Variant['annex'];
}

export interface ImportPackage {
  schemaVersion: number;
  importId: string;
  variants: { final: PackageVariant; original?: PackageVariant };
  media: { file: string; sha256: string; size: number; format: string }[];
}

const PERCENT: Record<string, number> = {
  PREPARING: 0,
  INSPECTING: 10,
  EXTRACTING: 30,
  CONVERTING: 40,
  VALIDATING: 80,
  AWAITING_CONFIRMATION: 100,
};

export function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Validation RS-DOC indépendante du convertisseur (CRIT-134, 136, 146). */
export function validateVariant(variant: PackageVariant): boolean {
  try {
    manuscriptInputSchema.parse(variant.manuscript);
    const ids = new Set<string>();
    let count = 0;
    for (const chapter of variant.manuscript.chapters) {
      for (const scene of chapter.scenes) {
        for (const block of scene.blocks) {
          if (!block.id || ids.has(block.id)) return false;
          ids.add(block.id);
          parseRsBlock(
            { schema: RS_BLOCK_SCHEMA, version: RS_BLOCK_VERSION, id: block.id, node: block.node },
            block.id,
          );
          count += 1;
        }
      }
    }
    if (count !== variant.annex.blocks.length) return false;
    for (const block of variant.annex.blocks) if (!ids.has(block.id)) return false;
    const references = [
      ...variant.annex.images.map((image) => image.position),
      ...variant.annex.notes.map((note) => note.position),
      ...variant.annex.comments.flatMap((comment) => [
        comment.start,
        comment.end,
        comment.reference,
      ]),
      ...variant.annex.links.map((link) => link.position),
      ...variant.annex.tables.flatMap((table) =>
        table.rows.flatMap((row) =>
          row.cells.flatMap((cell) => cell.blockIds.map((blockId) => ({ blockId, offset: 0 }))),
        ),
      ),
    ];
    for (const reference of references) {
      if (reference && reference.blockId !== '' && !ids.has(reference.blockId)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function toPackageVariant(variant: Variant): PackageVariant {
  return {
    mode: variant.mode,
    manuscript: variant.manuscript,
    chapters: variant.chapters,
    annex: variant.annex,
  };
}

interface WorkerResult {
  analysis: Analysis;
  mammoth: MammothComparison | null;
  networkAttempts: number;
}

function runWorker(
  options: PrepareOptions,
  copy: string,
  limits: ImportLimits,
  onState: (state: ImportState) => void,
): Promise<WorkerResult> {
  return new Promise((resolve, reject) => {
    const workerData = {
      path: copy,
      limits,
      compareMammoth: options.compareMammoth ?? true,
      ...(options.workerFault ? { fault: options.workerFault } : {}),
    };
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData });
    let settled = false;
    const settle = (action: () => void): void => {
      if (settled) return;
      settled = true;
      options.signal?.removeEventListener('abort', abort);
      action();
    };
    const abort = (): void => {
      settle(() => reject(new ImportError('CANCELLED', 'Importation annulée.')));
      void worker.terminate();
    };
    if (options.signal?.aborted) {
      abort();
      return;
    }
    options.signal?.addEventListener('abort', abort, { once: true });
    worker.on(
      'message',
      (
        message: {
          type: string;
          state?: ImportState;
          point?: string;
          code?: ImportErrorCode;
          message?: string;
        } & Partial<WorkerResult>,
      ) => {
        if (message.type === 'state' && message.state) onState(message.state);
        else if (message.type === 'checkpoint' && message.point)
          crashIfRequested(message.point, options.crashAt);
        else if (message.type === 'result') {
          settle(() =>
            resolve({
              analysis: message.analysis as Analysis,
              mammoth: message.mammoth ?? null,
              networkAttempts: message.networkAttempts ?? 0,
            }),
          );
          void worker.terminate();
        } else if (message.type === 'error') {
          settle(() =>
            reject(
              new ImportError(
                message.code ?? 'WORKER_FAILED',
                message.message ?? 'Échec de l’analyse.',
              ),
            ),
          );
          void worker.terminate();
        }
      },
    );
    worker.on('error', (error) =>
      settle(() =>
        reject(
          new ImportError('WORKER_FAILED', 'Arrêt inattendu du worker d’analyse.', {
            cause: error,
          }),
        ),
      ),
    );
    worker.on('exit', (code) =>
      settle(() =>
        reject(
          new ImportError(
            'WORKER_FAILED',
            `Arrêt inattendu du worker d’analyse (code ${String(code)}).`,
          ),
        ),
      ),
    );
  });
}

export async function prepareImport(options: PrepareOptions): Promise<PreparedImport> {
  const { fs } = options;
  const limits = options.limits ?? DEFAULT_LIMITS;
  const started = performance.now();
  const metrics: Record<string, number> = {};
  const importId = randomUUID();
  const directory = importDirectory(options.runtime, importId);
  let journal: ImportJournal | undefined;
  let lastPercent = -1;
  let queue = Promise.resolve();

  const progress = (state: ImportState): void => {
    const percent = PERCENT[state];
    if (percent !== undefined && percent > lastPercent) {
      lastPercent = percent;
      options.onProgress?.({ state, percent });
    }
  };
  const advance = (state: ImportState): Promise<void> => {
    queue = queue.then(async () => {
      if (!journal || journal.state === state) return;
      journal = await transition(fs, directory, journal, state);
      progress(state);
      await options.onState?.(state);
    });
    return queue;
  };

  try {
    progress('PREPARING');
    const source = await inspectSource(fs, options.source, limits);
    metrics['inspectSourceMs'] = performance.now() - started;

    // Zone de préparation isolée (IMP-137), puis espace disponible (ERR-007).
    try {
      await fs.mkdir(join(directory, 'media'));
    } catch (error) {
      const typed = toImportError(
        error,
        'STAGING_UNAVAILABLE',
        'Espace de préparation inaccessible.',
      );
      throw typed.code === 'NO_SPACE'
        ? typed
        : new ImportError('STAGING_UNAVAILABLE', 'Espace de préparation inaccessible.', {
            cause: error,
          });
    }
    let available: number;
    try {
      available = await fs.availableBytes(directory);
    } catch (error) {
      await fs.rm(directory).catch(() => undefined);
      throw new ImportError('STAGING_UNAVAILABLE', 'Espace de préparation inaccessible.', {
        cause: error,
      });
    }
    if (available < source.size * 4 + 16 * 1024 * 1024) {
      await fs.rm(directory).catch(() => undefined);
      throw new ImportError('NO_SPACE', 'Espace disque insuffisant pour préparer l’importation.');
    }

    journal = {
      importId,
      state: 'PREPARING',
      history: ['PREPARING'],
      source: {
        path: source.path,
        name: source.name,
        size: source.size,
        mtimeMs: source.mtimeMs,
        sha256: '',
      },
      createdAt: new Date().toISOString(),
    };
    await writeJournal(fs, directory, journal);
    await options.onState?.('PREPARING');

    crashIfRequested('read-source', options.crashAt);
    const copy = join(directory, 'source.docx');
    const sourceSha = await copySource(fs, options.source, copy, options.signal);
    const copySha = await sha256Of(fs, copy);
    journal = { ...journal, source: { ...journal.source, sha256: sourceSha } };
    await writeJournal(fs, directory, journal);
    metrics['copyMs'] = performance.now() - started;

    const analyzeStart = performance.now();
    const result = await runWorker(options, copy, limits, (state) => void advance(state));
    await queue;
    metrics['analysisMs'] = performance.now() - analyzeStart;
    if (options.signal?.aborted) throw new ImportError('CANCELLED', 'Importation annulée.');
    await advance('VALIDATING');

    const variants = result.analysis.variants;
    const packageVariants: ImportPackage['variants'] = variants.original
      ? { final: toPackageVariant(variants.final), original: toPackageVariant(variants.original) }
      : { final: toPackageVariant(variants.final) };
    const rsdocValid =
      validateVariant(packageVariants.final) &&
      (packageVariants.original ? validateVariant(packageVariants.original) : true);

    // Modification concurrente de la source (IMP-010).
    const after = await fs.stat(options.source).catch(() => undefined);
    const sourceUnchanged =
      after !== undefined &&
      after.size === source.size &&
      after.mtimeMs === source.mtimeMs &&
      (await sha256Of(fs, options.source).catch(() => '')) === sourceSha;

    crashIfRequested('report', options.crashAt);
    const reportStart = performance.now();
    const media = result.analysis.media.map((item) => ({
      ...item,
      bytes: Buffer.from(item.bytes),
    }));
    for (const item of media) {
      await fs.writeFileAtomic(join(directory, item.file), item.bytes);
    }
    const pkg: ImportPackage = {
      schemaVersion: PACKAGE_SCHEMA_VERSION,
      importId,
      variants: packageVariants,
      media: media.map((item) => ({
        file: item.file,
        sha256: item.sha256,
        size: item.size,
        format: item.format,
      })),
    };
    const packageJson = JSON.stringify(pkg);
    metrics['preparationMs'] = performance.now() - started;
    const reportInput = {
      importId,
      createdAt: new Date().toISOString(),
      source: {
        name: source.name,
        extension: source.extension,
        size: source.size,
        sha256: sourceSha,
        copySha256: copySha,
        mainContentType: result.analysis.mainContentType,
        ...(result.analysis.metadata.application !== undefined
          ? { application: result.analysis.metadata.application }
          : {}),
      },
      copyIdentical: copySha === sourceSha,
      sourceUnchanged,
      rsdocValid,
      mammoth: result.mammoth,
      analysis: result.analysis,
      metrics,
    };
    const report = buildReport(reportInput);
    const reportJson = `${JSON.stringify(report, null, 2)}\n`;
    await fs.writeFileAtomic(join(directory, 'package.json'), packageJson);
    await fs.writeFileAtomic(join(directory, 'report.json'), reportJson);
    metrics['reportMs'] = performance.now() - reportStart;

    journal = { ...journal, packageSha256: sha256(packageJson), reportSha256: sha256(reportJson) };
    await advance('AWAITING_CONFIRMATION');
    await queue;
    crashIfRequested('awaiting', options.crashAt);

    return { importId, directory, report, journal, networkAttempts: result.networkAttempts };
  } catch (error) {
    const typed = toImportError(error, 'IO_ERROR', 'Préparation de l’importation impossible.');
    await queue.catch(() => undefined);
    if (journal) {
      try {
        journal = await transition(
          fs,
          directory,
          journal,
          typed.code === 'CANCELLED' ? 'CANCELLED' : 'FAILED',
        );
      } catch {
        // Le journal reste dans son dernier état : la reprise nettoiera.
      }
      // Nettoyage des données temporaires (IMP-142).
      await fs.rm(directory).catch(() => undefined);
    }
    throw isImportError(typed)
      ? typed
      : new ImportError('IO_ERROR', 'Préparation impossible.', { cause: error });
  }
}

/** Annulation volontaire ou refus après lecture du rapport (TRX-002, TRX-003). */
export async function cancelImport(
  fs: FileSystem,
  runtime: string,
  importId: string,
): Promise<void> {
  const directory = importDirectory(runtime, importId);
  const journal = await readJournal(fs, directory);
  if (journal.state !== 'AWAITING_CONFIRMATION') {
    throw new ImportError(
      'INVALID_STATE',
      'Seule une importation en attente de confirmation peut être annulée.',
    );
  }
  await transition(fs, directory, journal, 'CANCELLED');
  await fs.rm(directory);
}
