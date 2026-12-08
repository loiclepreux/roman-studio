/**
 * Service d'exportation PDF (POC-14A).
 *
 * prepareExport : source figée (révision déterminée), profil, destination
 *   contrôlée, analyse de compatibilité, rapport et jeton. Aucune
 *   écriture hors de l'espace d'exécution.
 * confirmExport : revérifie source, ressources, jeton et destination ;
 *   construit le HTML et rend le PDF dans un dossier privé de
 *   l'exportation ; écrit le fichier .partial sur le volume de
 *   destination ; le valide dans un worker ; publie sans écrasement non
 *   autorisé ; vérifie le fichier publié ; nettoie.
 * cancelExport : annulation hors phase critique.
 *
 * Cycle de vie, journal et récupération : modules de POC-01B,
 * indépendants du format (réutilisés tels quels).
 */
import { createHash, randomUUID } from 'node:crypto';
import * as fsp from 'node:fs/promises';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Worker } from 'node:worker_threads';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { canonicalJson } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  crashIfRequested,
  exportDirectory,
  PROFILE_FILE,
  readJournal,
  REPORT_FILE,
  SNAPSHOT_FILE,
  transition,
  update,
  writeJournal,
  type ExportJournal,
  type ExportState,
} from '../../poc-01b-docx-export/src/lifecycle.ts';
import { releaseLock } from '../../poc-01b-docx-export/src/service.ts';
import {
  assetIdOf,
  snapshotFromDatabase,
  validateSource,
  type ValidatedSource,
} from '../../poc-01b-docx-export/src/source.ts';
import {
  analyzeCompatibility,
  reportSchema,
  type Analysis,
  type CompatibilityReport,
} from './analyze.ts';
import {
  DEFAULT_LIMITS,
  profileSchema,
  type ExportLimits,
  type ExportProfile,
  type ProfileInput,
} from './config.ts';
import { generatePdf } from './engine.ts';
import { ExportError, isExportError, toExportError, type ExportErrorCode } from './errors.ts';
import {
  lockNames,
  resolveDestination,
  type Destination,
  type ResolvedDestination,
} from './paths.ts';
import type { ValidateInput, ValidationResult } from './validate.ts';

export type SourceSelection =
  | { database: DatabaseSync; projectId: string; manuscriptId: string; revisionId: string }
  | { document: unknown };

/** Pannes simulées (essais ERR, TRX). */
export type ServiceFault =
  | 'html'
  | 'render-crash'
  | 'pdf-corrupt'
  | 'validator-throw'
  | 'validator-crash'
  | 'validator-reject'
  | 'partial-tamper'
  | 'final-tamper';

export interface CommonOptions {
  fs: FileSystem;
  runtime: string;
  allowedRoots: readonly string[];
  limits?: ExportLimits;
  crashAt?: string;
  /** Dossier des polices (essais) ; paquet @fontsource par défaut. */
  fontDirectory?: string;
}

export interface PrepareExportOptions extends CommonOptions {
  workspace: string;
  source: SourceSelection;
  profile?: ProfileInput;
  destination: Destination;
  signal?: AbortSignal;
}

export interface PreparedExport {
  exportId: string;
  report: CompatibilityReport;
}

export interface ConfirmExportOptions extends CommonOptions {
  workspace: string;
  exportId: string;
  token?: string;
  overwrite?: boolean;
  /** Confirmation explicite des limitations déclarées (CMP-013, CMP-014). */
  acceptLimitations?: boolean;
  database?: DatabaseSync;
  signal?: AbortSignal;
  fault?: ServiceFault;
  onState?: (state: ExportState) => void;
  onProgress?: (step: string, fraction: number) => void;
}

export interface CompletedExport {
  exportId: string;
  path: string;
  sha256: string;
  size: number;
  pages: number;
  replaced: boolean;
  validation: ValidationResult;
  warnings: string[];
  durations: { html: number; render: number; validation: number; total: number };
  blockedRequests: number;
  networkAttempts: number;
}

export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

export function profileDigest(profile: ExportProfile): string {
  return sha256(canonicalJson(profile));
}

/** Limites des modules de source réutilisés (seuls les champs utiles). */
function sourceLimits(limits: ExportLimits): Parameters<typeof validateSource>[1] {
  return {
    maxSourceBytes: limits.maxSourceBytes,
    maxBlocks: limits.maxBlocks,
    maxDepth: limits.maxDepth,
  } as Parameters<typeof validateSource>[1];
}

/** Illustrations effectivement exportées : ressource préparée et position connue. */
export function exportedImageCount(
  source: ValidatedSource,
  analysis: Pick<Analysis, 'images'>,
): number {
  return (source.annex?.images ?? []).filter((image) => {
    const id = assetIdOf(image);
    return (
      id !== undefined &&
      analysis.images.has(id) &&
      image.position !== undefined &&
      source.nodes.has(image.position.blockId)
    );
  }).length;
}

async function fileDigest(fs: FileSystem, path: string): Promise<string | null> {
  try {
    return sha256(await fs.readFile(path));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw toExportError(error, 'IO_ERROR', 'Destination illisible.');
  }
}

function readSource(
  selection: SourceSelection,
  limits: ExportLimits,
): { raw: unknown; validated: ValidatedSource } {
  if ('database' in selection) {
    const raw = snapshotFromDatabase(selection.database, selection);
    return {
      raw,
      validated: validateSource(JSON.parse(JSON.stringify(raw)), sourceLimits(limits)),
    };
  }
  return {
    raw: selection.document,
    validated: validateSource(selection.document, sourceLimits(limits)),
  };
}

// ─── Préparation ─────────────────────────────────────────────────────────

export async function prepareExport(options: PrepareExportOptions): Promise<PreparedExport> {
  const { fs } = options;
  const limits = options.limits ?? DEFAULT_LIMITS;
  const parsed = profileSchema.safeParse(options.profile ?? {});
  if (!parsed.success)
    throw new ExportError('PROFILE_INVALID', 'Profil d’exportation invalide.', {
      details: parsed.error.issues.map((issue) => issue.path.join('.')),
    });
  const profile = parsed.data;
  const destination = await resolveDestination(fs, options.destination, options.allowedRoots);
  const exportId = randomUUID();
  const directory = exportDirectory(options.runtime, exportId);
  await fs.mkdir(directory);
  const existing = await fileDigest(fs, destination.path);
  let journal: ExportJournal = {
    exportId,
    state: 'PREPARING',
    history: ['PREPARING'],
    createdAt: new Date().toISOString(),
    profileSha256: profileDigest(profile),
    owner: { pid: process.pid },
    destination: {
      directory: destination.directory,
      name: destination.name,
      existed: existing !== null,
      sha256: existing,
    },
  };
  await writeJournal(fs, directory, journal);
  crashIfRequested('prepare', options.crashAt);
  try {
    if (options.signal?.aborted) throw new ExportError('CANCELLED', 'Exportation annulée.');
    const { raw, validated } = readSource(options.source, limits);
    crashIfRequested('read-source', options.crashAt);
    await fs.writeFileAtomic(join(directory, SNAPSHOT_FILE), JSON.stringify(raw));
    await fs.writeFileAtomic(join(directory, PROFILE_FILE), JSON.stringify(profile));
    journal = await transition(fs, directory, journal, 'ANALYZING', {
      source: {
        projectId: validated.document.projectId,
        manuscriptId: validated.document.manuscriptId,
        revisionId: validated.document.revision.id,
        sha256: validated.sha256,
      },
    });
    const analysis = await analyzeCompatibility({
      exportId,
      source: validated,
      profile,
      profileSha256: journal.profileSha256,
      workspace: options.workspace,
      limits,
      destination: { name: destination.name, exists: existing !== null, sha256: existing },
      destinationKey: sha256(destination.path),
      readResource: (path) => fs.readFile(path),
      ...(options.fontDirectory ? { fontDirectory: options.fontDirectory } : {}),
    });
    crashIfRequested('analyze', options.crashAt);
    if (options.signal?.aborted) throw new ExportError('CANCELLED', 'Exportation annulée.');
    const reportText = JSON.stringify(analysis.report, null, 2);
    await fs.writeFileAtomic(join(directory, REPORT_FILE), reportText);
    await transition(fs, directory, journal, 'AWAITING_CONFIRMATION', {
      reportSha256: sha256(reportText),
    });
    return { exportId, report: analysis.report };
  } catch (error) {
    const failure = isExportError(error)
      ? error
      : toExportError(error, 'SOURCE_INVALID', 'Préparation impossible.');
    await transition(
      fs,
      directory,
      journal,
      failure.code === 'CANCELLED' ? 'CANCELLED' : 'FAILED',
      { error: { code: failure.code, details: [...failure.details] } },
    ).catch(() => undefined);
    throw failure;
  }
}

// ─── Validation dans un worker ───────────────────────────────────────────

function runValidation(
  input: ValidateInput & { fault?: 'throw' | 'crash' },
  signal: AbortSignal | undefined,
): Promise<{ validation: ValidationResult; networkAttempts: number }> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./validationWorker.ts', import.meta.url), {
      workerData: input,
    });
    let settled = false;
    const settle = (action: () => void): void => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', abort);
      action();
      void worker.terminate();
    };
    const abort = (): void =>
      settle(() => reject(new ExportError('CANCELLED', 'Exportation annulée.')));
    if (signal?.aborted) {
      abort();
      return;
    }
    signal?.addEventListener('abort', abort, { once: true });
    worker.on(
      'message',
      (message: {
        type: string;
        code?: ExportErrorCode;
        message?: string;
        validation?: ValidationResult;
        networkAttempts?: number;
      }) => {
        if (message.type === 'result' && message.validation)
          settle(() =>
            resolve({
              validation: message.validation as ValidationResult,
              networkAttempts: message.networkAttempts ?? 0,
            }),
          );
        else
          settle(() =>
            reject(
              new ExportError(
                message.code ?? 'VALIDATION_FAILED',
                message.message ?? 'Échec du validateur indépendant.',
              ),
            ),
          );
      },
    );
    worker.on('error', (error) =>
      settle(() =>
        reject(
          new ExportError('WORKER_FAILED', 'Arrêt inattendu du validateur.', { cause: error }),
        ),
      ),
    );
    worker.on('exit', (code) =>
      settle(() =>
        reject(
          new ExportError('WORKER_FAILED', `Arrêt inattendu du validateur (code ${String(code)}).`),
        ),
      ),
    );
  });
}

// ─── Confirmation, génération, validation, publication ──────────────────

async function readPrepared(
  fs: FileSystem,
  directory: string,
  journal: ExportJournal,
  limits: ExportLimits,
): Promise<{ report: CompatibilityReport; source: ValidatedSource; profile: ExportProfile }> {
  const reportText = (await fs.readFile(join(directory, REPORT_FILE))).toString('utf8');
  if (sha256(reportText) !== journal.reportSha256)
    throw new ExportError(
      'CONFIRMATION_INVALID',
      'Rapport de compatibilité modifié depuis la préparation.',
      { details: ['CMP-016'] },
    );
  let report: CompatibilityReport;
  try {
    report = reportSchema.parse(JSON.parse(reportText));
  } catch (error) {
    throw new ExportError('CONFIRMATION_INVALID', 'Rapport de compatibilité invalide.', {
      cause: error,
      details: ['CMP-016'],
    });
  }
  const profile = profileSchema.parse(
    JSON.parse((await fs.readFile(join(directory, PROFILE_FILE))).toString('utf8')),
  );
  if (profileDigest(profile) !== journal.profileSha256)
    throw new ExportError('CONFIRMATION_INVALID', 'Profil modifié depuis la préparation.');
  const source = validateSource(
    JSON.parse((await fs.readFile(join(directory, SNAPSHOT_FILE))).toString('utf8')),
    sourceLimits(limits),
  );
  if (source.sha256 !== journal.source?.sha256)
    throw new ExportError('SOURCE_CHANGED', 'Source figée altérée depuis la préparation.');
  return { report, source, profile };
}

async function checkDestination(
  fs: FileSystem,
  journal: ExportJournal,
  allowedRoots: readonly string[],
  overwrite: boolean,
): Promise<ResolvedDestination> {
  const destination = await resolveDestination(
    fs,
    { directory: journal.destination.directory, name: journal.destination.name },
    allowedRoots,
  );
  for (const name of lockNames(destination.name)) {
    if (await fs.exists(join(destination.directory, name)))
      throw new ExportError('LOCKED', 'La destination est ouverte dans un autre logiciel.', {
        details: ['ERR-009'],
      });
  }
  const now = await fileDigest(fs, destination.path);
  if (!journal.destination.existed && now !== null)
    throw new ExportError('DESTINATION_CHANGED', 'Un fichier est apparu à la destination.', {
      details: ['TRX-009'],
    });
  if (journal.destination.existed && now === null)
    throw new ExportError('DESTINATION_CHANGED', 'Le fichier de destination a disparu.', {
      details: ['TRX-008'],
    });
  if (journal.destination.existed && now !== journal.destination.sha256)
    throw new ExportError('DESTINATION_CHANGED', 'Le fichier de destination a été modifié.', {
      details: ['TRX-008'],
    });
  if (journal.destination.existed && !overwrite)
    throw new ExportError(
      'DESTINATION_EXISTS',
      'Le fichier existe : son remplacement doit être autorisé explicitement.',
      { details: ['TRX-001'] },
    );
  return destination;
}

async function writeDurable(fs: FileSystem, path: string, bytes: Uint8Array): Promise<void> {
  fs.check('write', path);
  const handle = await fsp.open(path, 'wx');
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}

async function removeQuietly(
  fs: FileSystem,
  path: string | undefined,
  warnings: string[],
): Promise<void> {
  if (!path) return;
  try {
    if (await fs.exists(path)) await fs.unlink(path);
  } catch (error) {
    warnings.push(
      `Nettoyage incomplet (${(error as NodeJS.ErrnoException).code ?? 'erreur'}) : fichier temporaire conservé pour la récupération.`,
    );
  }
}

async function acquireLock(
  fs: FileSystem,
  runtime: string,
  destinationPath: string,
  exportId: string,
): Promise<string> {
  const path = join(runtime, 'locks', `${sha256(destinationPath.toLowerCase())}.lock`);
  await fs.mkdir(join(runtime, 'locks'));
  fs.check('write', path);
  try {
    await fsp.writeFile(path, exportId, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw new ExportError(
        'LOCKED',
        'Une autre exportation vers cette destination est en cours.',
        { details: ['CONC-002'] },
      );
    throw toExportError(error, 'IO_ERROR', 'Verrou de destination impossible.');
  }
  return path;
}

export function workDirectory(runtime: string, exportId: string): string {
  return join(exportDirectory(runtime, exportId), 'travail');
}

export async function confirmExport(options: ConfirmExportOptions): Promise<CompletedExport> {
  const started = performance.now();
  const { fs } = options;
  const limits = options.limits ?? DEFAULT_LIMITS;
  const directory = exportDirectory(options.runtime, options.exportId);
  let journal = await readJournal(fs, directory);
  if (journal.state === 'CANCELLED') throw new ExportError('CANCELLED', 'Exportation annulée.');
  if (journal.state !== 'AWAITING_CONFIRMATION')
    throw new ExportError('INVALID_STATE', `Exportation dans l’état ${journal.state}.`);
  if (options.token === undefined || options.token === '')
    throw new ExportError(
      'NOT_CONFIRMED',
      'Confirmation explicite requise après lecture du rapport.',
      { details: ['CMP-015'] },
    );
  const prepared = await readPrepared(fs, directory, journal, limits).catch((error: unknown) => {
    throw toExportError(error, 'SOURCE_INVALID', 'Éléments préparés illisibles.');
  });
  if (options.token !== prepared.report.confirmationToken)
    throw new ExportError(
      'CONFIRMATION_INVALID',
      'Jeton de confirmation invalide pour ce rapport.',
      { details: ['CMP-016'] },
    );
  if (!prepared.report.exportAllowed)
    throw new ExportError(
      'EXPORT_BLOCKED',
      'Exportation bloquée par le rapport de compatibilité.',
      { details: prepared.report.blockingReasons },
    );
  const declared = prepared.report.limitations.filter(
    (limitation) => limitation.severity === 'major' || limitation.severity === 'minor',
  );
  if (declared.length > 0 && options.acceptLimitations === false) {
    await transition(fs, directory, journal, 'CANCELLED', {
      error: { code: 'CANCELLED', details: ['CMP-014'] },
    });
    throw new ExportError('CANCELLED', 'Limitations refusées par l’auteur : exportation annulée.', {
      details: ['CMP-014'],
    });
  }
  crashIfRequested('confirm', options.crashAt);

  const overwrite = options.overwrite === true;
  const destination = await checkDestination(fs, journal, options.allowedRoots, overwrite).catch(
    async (error: unknown) => {
      if (
        isExportError(error) &&
        (error.code === 'DESTINATION_CHANGED' || error.code === 'DESTINATION_FORBIDDEN')
      )
        await transition(fs, directory, journal, 'FAILED', {
          error: { code: error.code, details: [...error.details] },
        });
      throw error;
    },
  );
  const lock = await acquireLock(fs, options.runtime, destination.path, options.exportId);
  const warnings: string[] = [];
  const work = workDirectory(options.runtime, options.exportId);
  let networkAttempts = 0;
  const advance = async (to: ExportState, patch: Partial<ExportJournal> = {}): Promise<void> => {
    journal = await transition(fs, directory, journal, to, patch);
    options.onState?.(to);
  };
  try {
    await advance('CONVERTING', {
      confirmation: { overwrite, at: new Date().toISOString() },
      lock,
      owner: { pid: process.pid },
    });
    if (options.database && journal.source) {
      let current: ValidatedSource;
      try {
        current = validateSource(
          JSON.parse(JSON.stringify(snapshotFromDatabase(options.database, journal.source))),
          sourceLimits(limits),
        );
      } catch (error) {
        throw new ExportError('SOURCE_CHANGED', 'La révision source n’est plus disponible.', {
          cause: error,
          details: ['RSD-019'],
        });
      }
      if (current.sha256 !== journal.source.sha256)
        throw new ExportError('SOURCE_CHANGED', 'La révision source a changé depuis l’analyse.', {
          details: ['RSD-019'],
        });
    }
    const analysis = await analyzeCompatibility({
      exportId: options.exportId,
      source: prepared.source,
      profile: prepared.profile,
      profileSha256: journal.profileSha256,
      workspace: options.workspace,
      limits,
      destination: {
        name: journal.destination.name,
        exists: journal.destination.existed,
        sha256: journal.destination.sha256,
      },
      destinationKey: sha256(destination.path),
      readResource: (path) => fs.readFile(path),
      ...(options.fontDirectory ? { fontDirectory: options.fontDirectory } : {}),
    });
    if (analysis.report.confirmationToken !== prepared.report.confirmationToken)
      throw new ExportError(
        'SOURCE_CHANGED',
        'Les ressources ou les limitations ont changé depuis l’analyse.',
        { details: ['CONC-005'] },
      );
    if (options.signal?.aborted)
      throw new ExportError('CANCELLED', 'Exportation annulée.', { details: ['TRX-005'] });

    await fs.mkdir(work);
    crashIfRequested('html', options.crashAt);
    await advance('GENERATING');
    const renderStart = performance.now();
    let htmlMs = 0;
    const generated = await generatePdf({
      source: prepared.source,
      profile: prepared.profile,
      images: analysis.images,
      fonts: analysis.fonts,
      limits,
      workDirectory: work,
      signal: options.signal,
      fault:
        options.fault === 'html' ||
        options.fault === 'render-crash' ||
        options.fault === 'pdf-corrupt'
          ? options.fault
          : undefined,
      onPhase: (phase) => {
        if (phase === 'render') {
          htmlMs = performance.now() - renderStart;
          crashIfRequested('generate', options.crashAt);
        }
        options.onProgress?.(phase, phase === 'html' ? 0.1 : phase === 'render' ? 0.2 : 0.6);
      },
    });
    const renderMs = performance.now() - renderStart - htmlMs;
    const blockedRequests =
      generated.render.blocked.length + generated.render.navigations + generated.render.windows;
    const available = await fs.availableBytes(destination.directory);
    if (available < generated.bytes.length * 2)
      throw new ExportError('NO_SPACE', 'Espace disque insuffisant pour publier le document.');

    const partial = join(destination.directory, `${destination.name}.${options.exportId}.partial`);
    const digest = sha256(generated.bytes);
    journal = await update(fs, directory, journal, {
      publication: {
        step: 'partial-written',
        partial,
        destination: destination.path,
        sha256: digest,
        size: generated.bytes.length,
      },
    });
    await writeDurable(fs, partial, generated.bytes);
    crashIfRequested('partial-write', options.crashAt);

    await advance('VALIDATING');
    options.onProgress?.('validation', 0.7);
    const validationStart = performance.now();
    const { validation, networkAttempts: attempts } = await runValidation(
      {
        path: partial,
        source: prepared.source,
        profile: prepared.profile,
        report: prepared.report,
        exportedImages: exportedImageCount(prepared.source, analysis),
        limits,
        confidential: [options.runtime, options.workspace, destination.directory],
        ...(options.fault === 'validator-throw'
          ? { fault: 'throw' as const }
          : options.fault === 'validator-crash'
            ? { fault: 'crash' as const }
            : {}),
      },
      options.signal,
    );
    networkAttempts += attempts;
    const validationMs = performance.now() - validationStart;
    crashIfRequested('validate', options.crashAt);
    if (options.fault === 'validator-reject') validation.valid = false;
    if (!validation.valid)
      throw new ExportError('VALIDATION_FAILED', 'Le PDF produit ne correspond pas à la source.', {
        details:
          validation.findings.length > 0
            ? validation.findings.map((finding) => finding.code)
            : ['TRX-007'],
      });
    if (options.fault === 'partial-tamper') await fsp.appendFile(partial, 'altération');
    if (validation.sha256 !== digest || (await fileDigest(fs, partial)) !== digest)
      throw new ExportError('VALIDATION_FAILED', 'Empreinte du fichier temporaire incorrecte.', {
        details: ['TRX-011'],
      });
    await fs.writeFileAtomic(
      join(directory, 'validation.json'),
      JSON.stringify(validation, null, 2),
    );
    crashIfRequested('publish-before', options.crashAt);
    if (options.signal?.aborted)
      throw new ExportError('CANCELLED', 'Exportation annulée.', { details: ['TRX-006'] });

    // Phase critique : plus d'annulation possible.
    await advance('PUBLISHING');
    await checkDestination(fs, journal, options.allowedRoots, overwrite);
    const publication = journal.publication;
    if (!publication) throw new ExportError('INVALID_STATE', 'Publication non préparée.');
    let replaced = false;
    if (!journal.destination.existed) {
      fs.check('rename', destination.path);
      try {
        await fsp.link(partial, destination.path);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === 'EEXIST')
          throw new ExportError(
            'DESTINATION_CHANGED',
            'Un fichier est apparu à la destination pendant la publication.',
            { details: ['TRX-009'] },
          );
        if (code === 'EPERM' || code === 'ENOTSUP' || code === 'EXDEV' || code === 'ENOSYS') {
          if (await fs.exists(destination.path))
            throw new ExportError(
              'DESTINATION_CHANGED',
              'Un fichier est apparu à la destination.',
              { details: ['TRX-009'] },
            );
          await fs.rename(partial, destination.path);
        } else throw toExportError(error, 'IO_ERROR', 'Publication impossible.');
      }
      crashIfRequested('publish-during', options.crashAt);
      journal = await update(fs, directory, journal, {
        publication: { ...publication, step: 'published' },
      });
    } else {
      const previous = join(
        destination.directory,
        `${destination.name}.${options.exportId}.previous`,
      );
      journal = await update(fs, directory, journal, {
        publication: {
          ...publication,
          step: 'previous-moved',
          previous,
          ...(journal.destination.sha256 ? { previousSha256: journal.destination.sha256 } : {}),
        },
      });
      try {
        await fs.rename(destination.path, previous);
      } catch (error) {
        const errno = (error as NodeJS.ErrnoException).code;
        const failure = toExportError(
          error,
          'IO_ERROR',
          'Remplacement impossible ; fichier inchangé.',
        );
        throw errno === 'EBUSY' || (errno === 'EPERM' && process.platform === 'win32')
          ? new ExportError(
              'LOCKED',
              'La destination est verrouillée ; elle n’a pas été modifiée.',
              { cause: error, details: ['ERR-009'] },
            )
          : failure;
      }
      crashIfRequested('publish-during', options.crashAt);
      try {
        await fs.rename(partial, destination.path);
      } catch (error) {
        await fs.rename(previous, destination.path);
        throw toExportError(
          error,
          'IO_ERROR',
          'Remplacement impossible ; le fichier d’origine a été rétabli.',
        );
      }
      journal = await update(fs, directory, journal, {
        publication: {
          ...publication,
          step: 'published',
          previous,
          ...(journal.destination.sha256 ? { previousSha256: journal.destination.sha256 } : {}),
        },
      });
      replaced = true;
    }
    await fs.fsyncDir(destination.directory).catch(() => undefined);
    crashIfRequested('publish-after', options.crashAt);
    // Vérification finale du fichier publié (EXP-PDF-137).
    if (options.fault === 'final-tamper') await fsp.appendFile(destination.path, 'altération');
    crashIfRequested('verify', options.crashAt);
    if ((await fileDigest(fs, destination.path)) !== digest)
      throw new ExportError(
        'VALIDATION_FAILED',
        'Le fichier publié ne correspond pas au fichier validé.',
        { details: ['TRX-011'] },
      );

    crashIfRequested('cleanup', options.crashAt);
    await removeQuietly(fs, partial, warnings);
    await removeQuietly(fs, journal.publication?.previous, warnings);
    await fsp
      .rm(work, { recursive: true, force: true })
      .catch(() => warnings.push('Dossier de travail conservé pour la récupération.'));
    journal = await update(fs, directory, journal, {
      publication: { ...(journal.publication ?? publication), step: 'cleaned' },
    });
    await advance('COMPLETED', {
      result: { sha256: digest, size: generated.bytes.length },
      ...(warnings.length > 0 ? { warnings } : {}),
    });
    await releaseLock(fs, lock, options.exportId);
    options.onProgress?.('terminé', 1);
    return {
      exportId: options.exportId,
      path: destination.path,
      sha256: digest,
      size: generated.bytes.length,
      pages: validation.pages,
      replaced,
      validation,
      warnings,
      durations: {
        html: htmlMs,
        render: renderMs,
        validation: validationMs,
        total: performance.now() - started,
      },
      blockedRequests,
      networkAttempts,
    };
  } catch (error) {
    const failure = isExportError(error)
      ? error
      : toExportError(error, 'GENERATION_FAILED', 'Exportation impossible.');
    await abandon(fs, directory, journal, failure, warnings);
    await fsp.rm(work, { recursive: true, force: true }).catch(() => undefined);
    await releaseLock(fs, lock, options.exportId);
    throw failure;
  }
}

/** Échec ou annulation : aucun PDF invalide publié, fichier préexistant rétabli. */
async function abandon(
  fs: FileSystem,
  directory: string,
  journal: ExportJournal,
  failure: ExportError,
  warnings: string[],
): Promise<void> {
  const publication = journal.publication;
  const patch: Partial<ExportJournal> = {
    error: { code: failure.code, details: [...failure.details] },
  };
  if (journal.state === 'PUBLISHING' && publication) {
    const current = await fileDigest(fs, publication.destination).catch(() => null);
    if (current === publication.sha256) {
      await transition(fs, directory, journal, 'RECOVERY', patch).catch(() => undefined);
      return;
    }
    // Fichier publié puis altéré (vérification finale) : retiré, jamais laissé en place.
    if (
      current !== null &&
      current !== publication.previousSha256 &&
      !journal.destination.existed &&
      failure.details.includes('TRX-011')
    )
      await removeQuietly(fs, publication.destination, warnings);
  }
  if (publication?.previous && (await fs.exists(publication.previous).catch(() => false))) {
    const current = await fileDigest(fs, publication.destination).catch(() => null);
    if (current === null || failure.details.includes('TRX-011'))
      await fs
        .rename(publication.previous, publication.destination)
        .catch(() => warnings.push('Rétablissement différé : récupération nécessaire.'));
  }
  if (publication && publication.step !== 'published' && publication.step !== 'cleaned')
    await removeQuietly(fs, publication.partial, warnings);
  if (publication?.step === 'published') await removeQuietly(fs, publication.partial, warnings);
  const target: ExportState =
    failure.code === 'CANCELLED' && journal.state !== 'PUBLISHING'
      ? 'CANCELLED'
      : warnings.length > 0
        ? 'RECOVERY'
        : 'FAILED';
  if (warnings.length > 0) patch.warnings = warnings;
  await transition(fs, directory, journal, target, patch).catch(() => undefined);
}

export async function cancelExport(
  fs: FileSystem,
  runtime: string,
  exportId: string,
): Promise<void> {
  const directory = exportDirectory(runtime, exportId);
  const journal = await readJournal(fs, directory);
  if (journal.state === 'CANCELLED') return;
  if (
    journal.state !== 'AWAITING_CONFIRMATION' &&
    journal.state !== 'PREPARING' &&
    journal.state !== 'ANALYZING'
  )
    throw new ExportError(
      'INVALID_STATE',
      `Annulation impossible dans l’état ${journal.state} : utiliser le signal d’annulation.`,
    );
  await transition(fs, directory, journal, 'CANCELLED', {
    error: { code: 'CANCELLED', details: ['TRX-005'] },
  });
}

export async function readReport(
  fs: FileSystem,
  runtime: string,
  exportId: string,
): Promise<CompatibilityReport> {
  return reportSchema.parse(
    JSON.parse(
      (await fs.readFile(join(exportDirectory(runtime, exportId), REPORT_FILE))).toString('utf8'),
    ),
  );
}
