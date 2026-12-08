/**
 * Service d'exportation DOCX (POC-01B).
 *
 * prepareExport : source figée (révision déterminée), analyse de
 *   compatibilité, rapport et jeton de confirmation. Aucune écriture
 *   hors de l'espace d'exécution.
 * confirmExport : revérifie source, ressources, jeton et destination,
 *   génère et valide dans un worker, publie depuis un fichier .partial
 *   du même dossier. Remplacement uniquement sur autorisation explicite,
 *   avec conservation du fichier préexistant jusqu'à vérification.
 * cancelExport : annulation hors phase critique.
 *
 * Aucun document ne modifie silencieusement un autre : la destination
 * est revérifiée avant la génération et juste avant la publication.
 */
import { createHash, randomUUID } from 'node:crypto';
import * as fsp from 'node:fs/promises';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Worker } from 'node:worker_threads';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { canonicalJson } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  analyzeCompatibility,
  reportSchema,
  type CompatibilityReport,
  type PreparedResource,
} from './analyze.ts';
import {
  DEFAULT_LIMITS,
  profileSchema,
  type ExportLimits,
  type ExportProfile,
  type ProfileInput,
} from './config.ts';
import { ExportError, isExportError, toExportError, type ExportErrorCode } from './errors.ts';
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
} from './lifecycle.ts';
import {
  resolveDestination,
  wordLockNames,
  type Destination,
  type ResolvedDestination,
} from './paths.ts';
import {
  snapshotFromDatabase,
  validateSource,
  type SourceDocument,
  type ValidatedSource,
} from './source.ts';
import type { ValidationResult } from './validate.ts';
import type { ServiceFault, WorkerFault, WorkerInput } from './worker.ts';

export type SourceSelection =
  | { database: DatabaseSync; projectId: string; manuscriptId: string; revisionId: string }
  | { document: unknown };

export interface CommonOptions {
  fs: FileSystem;
  runtime: string;
  /** Espaces de destination autorisés (PATH-016). */
  allowedRoots: readonly string[];
  limits?: ExportLimits;
  crashAt?: string;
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
  /** Jeton lu dans le rapport et présenté à l'auteur. */
  token?: string;
  /** Autorisation explicite de remplacer un fichier existant. */
  overwrite?: boolean;
  /** Base du projet : vérifie que la révision source est intacte. */
  database?: DatabaseSync;
  signal?: AbortSignal;
  fault?: ServiceFault;
  onState?: (state: ExportState) => void;
  onProgress?: (fraction: number) => void;
}

export interface CompletedExport {
  exportId: string;
  path: string;
  sha256: string;
  size: number;
  replaced: boolean;
  validation: ValidationResult;
  warnings: string[];
  networkAttempts: number;
}

export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

export function profileDigest(profile: ExportProfile): string {
  return sha256(canonicalJson(profile));
}

async function fileDigest(fs: FileSystem, path: string): Promise<string | null> {
  try {
    return sha256(await fs.readFile(path));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw toExportError(error, 'IO_ERROR', 'Destination illisible.');
  }
}

async function destinationState(
  fs: FileSystem,
  path: string,
): Promise<{ exists: boolean; sha256: string | null }> {
  const digest = await fileDigest(fs, path);
  return { exists: digest !== null, sha256: digest };
}

async function assertNotLocked(fs: FileSystem, destination: ResolvedDestination): Promise<void> {
  for (const name of wordLockNames(destination.name)) {
    if (await fs.exists(join(destination.directory, name))) {
      throw new ExportError(
        'LOCKED',
        'Le document de destination est ouvert dans Word : fermez-le puis réessayez.',
      );
    }
  }
}

function readSource(
  selection: SourceSelection,
  limits: ExportLimits,
): { raw: SourceDocument | unknown; validated: ValidatedSource } {
  if ('database' in selection) {
    const raw = snapshotFromDatabase(selection.database, selection);
    return { raw, validated: validateSource(JSON.parse(JSON.stringify(raw)), limits) };
  }
  return { raw: selection.document, validated: validateSource(selection.document, limits) };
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
  const state = await destinationState(fs, destination.path);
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
      existed: state.exists,
      sha256: state.sha256,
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
      destination: { name: destination.name, exists: state.exists, sha256: state.sha256 },
      destinationKey: sha256(destination.path),
      readResource: (path) => fs.readFile(path),
    });
    crashIfRequested('analyze', options.crashAt);
    if (options.signal?.aborted) throw new ExportError('CANCELLED', 'Exportation annulée.');
    const reportText = JSON.stringify(analysis.report, null, 2);
    await fs.writeFileAtomic(join(directory, REPORT_FILE), reportText);
    journal = await transition(fs, directory, journal, 'AWAITING_CONFIRMATION', {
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

// ─── Worker ──────────────────────────────────────────────────────────────

interface WorkerOutcome {
  bytes?: Uint8Array;
  validation?: ValidationResult;
  networkAttempts: number;
}

type WorkerMessage = {
  type: string;
  point?: string;
  fraction?: number;
  code?: ExportErrorCode;
  message?: string;
} & Partial<WorkerOutcome>;

/**
 * Session de worker : un seul worker par exportation, qui exécute la
 * génération puis la validation (un seul chargement des modules).
 * Toute erreur, sortie inattendue ou annulation termine la session.
 */
class WorkerSession {
  private readonly worker: Worker;
  private pending: {
    resolve: (outcome: WorkerOutcome) => void;
    reject: (error: ExportError) => void;
  } | null = null;
  private failure: ExportError | null = null;
  private readonly crashAt: string | undefined;
  private onProgress: ((fraction: number) => void) | undefined;

  constructor(crashAt: string | undefined) {
    this.crashAt = crashAt;
    this.worker = new Worker(new URL('./worker.ts', import.meta.url));
    this.worker.on('message', (message: WorkerMessage) => this.receive(message));
    this.worker.on('error', (error) =>
      this.fail(
        new ExportError('WORKER_FAILED', 'Arrêt inattendu du worker d’exportation.', {
          cause: error,
        }),
      ),
    );
    this.worker.on('exit', (code) =>
      this.fail(
        new ExportError(
          'WORKER_FAILED',
          `Arrêt inattendu du worker d’exportation (code ${String(code)}).`,
        ),
      ),
    );
  }

  private receive(message: WorkerMessage): void {
    if (message.type === 'checkpoint' && message.point)
      crashIfRequested(message.point, this.crashAt);
    else if (message.type === 'progress' && message.fraction !== undefined)
      this.onProgress?.(message.fraction);
    else if (message.type === 'result') {
      const pending = this.pending;
      this.pending = null;
      pending?.resolve({
        ...(message.bytes ? { bytes: message.bytes } : {}),
        ...(message.validation ? { validation: message.validation } : {}),
        networkAttempts: message.networkAttempts ?? 0,
      });
    } else if (message.type === 'error') {
      this.fail(
        new ExportError(message.code ?? 'WORKER_FAILED', message.message ?? 'Échec du worker.'),
      );
    }
  }

  private fail(error: ExportError): void {
    this.failure ??= error;
    const pending = this.pending;
    this.pending = null;
    pending?.reject(this.failure);
    void this.worker.terminate();
  }

  run(
    input: WorkerInput,
    options: {
      signal?: AbortSignal | undefined;
      onProgress?: ((fraction: number) => void) | undefined;
    } = {},
  ): Promise<WorkerOutcome> {
    if (this.failure) return Promise.reject(this.failure);
    this.onProgress = options.onProgress;
    return new Promise<WorkerOutcome>((resolve, reject) => {
      const abort = (): void => this.fail(new ExportError('CANCELLED', 'Exportation annulée.'));
      const cleanup = (): void => options.signal?.removeEventListener('abort', abort);
      this.pending = {
        resolve: (outcome) => {
          cleanup();
          resolve(outcome);
        },
        reject: (error) => {
          cleanup();
          reject(error);
        },
      };
      if (options.signal?.aborted) {
        abort();
        return;
      }
      options.signal?.addEventListener('abort', abort, { once: true });
      this.worker.postMessage(input);
    });
  }

  close(): void {
    this.failure ??= new ExportError('CANCELLED', 'Session terminée.');
    void this.worker.terminate();
  }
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
    );
  const report = reportSchema.parse(JSON.parse(reportText));
  const profile = profileSchema.parse(
    JSON.parse((await fs.readFile(join(directory, PROFILE_FILE))).toString('utf8')),
  );
  if (profileDigest(profile) !== journal.profileSha256)
    throw new ExportError('CONFIRMATION_INVALID', 'Profil modifié depuis la préparation.');
  const source = validateSource(
    JSON.parse((await fs.readFile(join(directory, SNAPSHOT_FILE))).toString('utf8')),
    limits,
  );
  if (source.sha256 !== journal.source?.sha256)
    throw new ExportError('SOURCE_CHANGED', 'Source figée altérée depuis la préparation.');
  return { report, source, profile };
}

/** Vérification de la destination par rapport à l'état présenté à l'auteur. */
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
  await assertNotLocked(fs, destination);
  const now = await destinationState(fs, destination.path);
  if (!journal.destination.existed && now.exists)
    throw new ExportError(
      'DESTINATION_CHANGED',
      'Un fichier est apparu à la destination depuis l’analyse.',
      { details: ['TRX-006'] },
    );
  if (journal.destination.existed && !now.exists)
    throw new ExportError(
      'DESTINATION_CHANGED',
      'Le fichier de destination a disparu depuis l’analyse.',
      { details: ['TRX-007'] },
    );
  if (journal.destination.existed && now.sha256 !== journal.destination.sha256)
    throw new ExportError(
      'DESTINATION_CHANGED',
      'Le fichier de destination a été modifié depuis l’analyse.',
      { details: ['TRX-007'] },
    );
  if (journal.destination.existed && !overwrite)
    throw new ExportError(
      'DESTINATION_EXISTS',
      'Le fichier existe : son remplacement doit être autorisé explicitement.',
      { details: ['TRX-003'] },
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

function lockPath(runtime: string, destinationPath: string): string {
  return join(runtime, 'locks', `${sha256(destinationPath.toLowerCase())}.lock`);
}

async function acquireLock(
  fs: FileSystem,
  runtime: string,
  destinationPath: string,
  exportId: string,
): Promise<string> {
  const path = lockPath(runtime, destinationPath);
  await fs.mkdir(join(runtime, 'locks'));
  fs.check('write', path);
  try {
    await fsp.writeFile(path, exportId, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new ExportError(
        'LOCKED',
        'Une autre exportation vers cette destination est en cours.',
        { details: ['CONC-001'] },
      );
    }
    throw toExportError(error, 'IO_ERROR', 'Verrou de destination impossible.');
  }
  return path;
}

export async function releaseLock(
  fs: FileSystem,
  path: string | undefined,
  exportId: string,
): Promise<void> {
  if (!path) return;
  try {
    const owner = (await fs.readFile(path)).toString('utf8');
    if (owner === exportId) await fs.unlink(path);
  } catch {
    // verrou déjà libéré
  }
}

export async function confirmExport(options: ConfirmExportOptions): Promise<CompletedExport> {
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
      { details: ['TRX-004'] },
    );

  const prepared = await readPrepared(fs, directory, journal, limits).catch((error: unknown) => {
    throw toExportError(error, 'SOURCE_INVALID', 'Éléments préparés illisibles.');
  });
  if (options.token !== prepared.report.confirmationToken)
    throw new ExportError(
      'CONFIRMATION_INVALID',
      'Jeton de confirmation invalide pour ce rapport.',
      { details: ['TRX-005'] },
    );
  if (!prepared.report.exportAllowed)
    throw new ExportError(
      'EXPORT_BLOCKED',
      'Exportation bloquée par le rapport de compatibilité.',
      { details: prepared.report.blockingReasons },
    );
  crashIfRequested('confirm', options.crashAt);

  // Destination : états refusables sans échec définitif (l'auteur peut corriger).
  const overwrite = options.overwrite === true;
  const destination = await checkDestination(fs, journal, options.allowedRoots, overwrite).catch(
    async (error: unknown) => {
      if (
        isExportError(error) &&
        (error.code === 'DESTINATION_CHANGED' || error.code === 'DESTINATION_FORBIDDEN')
      ) {
        await transition(fs, directory, journal, 'FAILED', {
          error: { code: error.code, details: [...error.details] },
        });
      }
      throw error;
    },
  );
  const lock = await acquireLock(fs, options.runtime, destination.path, options.exportId);
  const warnings: string[] = [];
  let partial: string | undefined;
  let networkAttempts = 0;
  let session: WorkerSession | undefined;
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

    // Révision source : toujours présente et identique (CONC-003, CONC-004).
    if (options.database && journal.source) {
      let current: ValidatedSource;
      try {
        current = validateSource(
          JSON.parse(JSON.stringify(snapshotFromDatabase(options.database, journal.source))),
          limits,
        );
      } catch (error) {
        throw new ExportError('SOURCE_CHANGED', 'La révision source n’est plus disponible.', {
          cause: error,
        });
      }
      if (current.sha256 !== journal.source.sha256)
        throw new ExportError('SOURCE_CHANGED', 'La révision source a changé depuis l’analyse.');
    }
    // Ressources : nouvelle analyse, le jeton doit être identique.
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
    });
    if (analysis.report.confirmationToken !== prepared.report.confirmationToken) {
      throw new ExportError(
        'SOURCE_CHANGED',
        'Les ressources ou les limitations ont changé depuis l’analyse.',
      );
    }
    const resources: Map<string, PreparedResource> = analysis.resources;

    await advance('GENERATING');
    const workerFault: WorkerFault | undefined =
      options.fault === 'partial-tamper' ? undefined : options.fault;
    session = new WorkerSession(options.crashAt);
    const generated = await session.run(
      {
        mode: 'generate',
        source: prepared.source,
        profile: prepared.profile,
        resources,
        ...(workerFault ? { fault: workerFault } : {}),
      },
      { signal: options.signal, onProgress: options.onProgress },
    );
    networkAttempts += generated.networkAttempts;
    const bytes = generated.bytes;
    if (!bytes) throw new ExportError('GENERATION_FAILED', 'Aucune archive produite.');
    if (bytes.length > limits.maxDocxBytes)
      throw new ExportError('LIMIT_EXCEEDED', 'Document produit trop volumineux.', {
        details: ['LIM-DOCX'],
      });
    const available = await fs.availableBytes(destination.directory);
    if (available < bytes.length * 2)
      throw new ExportError('NO_SPACE', 'Espace disque insuffisant pour publier le document.');

    partial = join(destination.directory, `${destination.name}.${options.exportId}.partial`);
    const digest = sha256(Buffer.from(bytes));
    journal = await update(fs, directory, journal, {
      publication: {
        step: 'partial-written',
        partial,
        destination: destination.path,
        sha256: digest,
        size: bytes.length,
      },
    });
    await writeDurable(fs, partial, bytes);

    await advance('VALIDATING');
    const validated = await session.run(
      {
        mode: 'validate',
        path: partial,
        source: prepared.source,
        profile: prepared.profile,
        report: prepared.report,
        resources,
        limits,
        confidential: [options.runtime, options.workspace, destination.directory],
        ...(workerFault ? { fault: workerFault } : {}),
      },
      { signal: options.signal },
    );
    session.close();
    networkAttempts += validated.networkAttempts;
    const validation = validated.validation;
    if (!validation) throw new ExportError('VALIDATION_FAILED', 'Validation indisponible.');
    if (!validation.valid)
      throw new ExportError(
        'VALIDATION_FAILED',
        'Le document produit ne correspond pas à la source.',
        { details: validation.findings.map((finding) => finding.code) },
      );
    if (options.fault === 'partial-tamper') await fsp.appendFile(partial, 'altération');
    if (validation.sha256 !== digest || (await fileDigest(fs, partial)) !== digest) {
      throw new ExportError('VALIDATION_FAILED', 'Empreinte du fichier temporaire incorrecte.', {
        details: ['TRX-009'],
      });
    }
    await fs.writeFileAtomic(
      join(directory, 'validation.json'),
      JSON.stringify(validation, null, 2),
    );
    crashIfRequested('publish-before', options.crashAt);
    if (options.signal?.aborted) throw new ExportError('CANCELLED', 'Exportation annulée.');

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
            { details: ['TRX-006'] },
          );
        if (code === 'EPERM' || code === 'ENOTSUP' || code === 'EXDEV' || code === 'ENOSYS') {
          // Système sans liens physiques : renommage après revérification.
          if (await fs.exists(destination.path))
            throw new ExportError(
              'DESTINATION_CHANGED',
              'Un fichier est apparu à la destination.',
              { details: ['TRX-006'] },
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
        // Windows signale un document ouvert dans Word par EBUSY ou EPERM.
        const errno = (error as NodeJS.ErrnoException).code;
        const failure = toExportError(
          error,
          'IO_ERROR',
          'Remplacement impossible ; fichier inchangé.',
        );
        throw errno === 'EBUSY' || (errno === 'EPERM' && process.platform === 'win32')
          ? new ExportError(
              'LOCKED',
              'Le fichier de destination est verrouillé ; il n’a pas été modifié.',
              { cause: error, details: ['ERR-008'] },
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
    if ((await fileDigest(fs, destination.path)) !== digest)
      throw new ExportError(
        'VALIDATION_FAILED',
        'Le fichier publié ne correspond pas au fichier validé.',
      );
    crashIfRequested('publish-after', options.crashAt);

    await removeQuietly(fs, partial, warnings);
    await removeQuietly(fs, journal.publication?.previous, warnings);
    journal = await update(fs, directory, journal, {
      publication: { ...(journal.publication ?? publication), step: 'cleaned' },
    });
    await advance('COMPLETED', {
      result: { sha256: digest, size: bytes.length },
      ...(warnings.length > 0 ? { warnings } : {}),
    });
    await releaseLock(fs, lock, options.exportId);
    return {
      exportId: options.exportId,
      path: destination.path,
      sha256: digest,
      size: bytes.length,
      replaced,
      validation,
      warnings,
      networkAttempts,
    };
  } catch (error) {
    session?.close();
    const failure = isExportError(error)
      ? error
      : toExportError(error, 'GENERATION_FAILED', 'Exportation impossible.');
    await abandon(fs, directory, journal, failure, warnings);
    await releaseLock(fs, lock, options.exportId);
    throw failure;
  }
}

/** Échec ou annulation : aucun fichier invalide publié, fichier préexistant rétabli. */
async function abandon(
  fs: FileSystem,
  directory: string,
  journal: ExportJournal,
  failure: ExportError,
  warnings: string[],
): Promise<void> {
  const publication = journal.publication;
  const patch = {
    error: { code: failure.code, details: [...failure.details] },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
  // Publication effective et vérifiable (empreinte validée à la destination) :
  // elle n'est jamais défaite ; la récupération achèvera le journal.
  if (journal.state === 'PUBLISHING' && publication) {
    const current = await fileDigest(fs, publication.destination).catch(() => null);
    if (current === publication.sha256) {
      await transition(fs, directory, journal, 'RECOVERY', patch).catch(() => undefined);
      return;
    }
  }
  if (publication?.previous && (await fs.exists(publication.previous).catch(() => false))) {
    const current = await fileDigest(fs, publication.destination).catch(() => null);
    if (current === null) {
      await fs
        .rename(publication.previous, publication.destination)
        .catch(() => warnings.push('Rétablissement différé : récupération nécessaire.'));
    }
  }
  if (publication && publication.step !== 'published' && publication.step !== 'cleaned') {
    await removeQuietly(fs, publication.partial, warnings);
  }
  const cleanupFailed = warnings.length > 0;
  const target: ExportState =
    failure.code === 'CANCELLED' && journal.state !== 'PUBLISHING'
      ? 'CANCELLED'
      : cleanupFailed && journal.state !== 'AWAITING_CONFIRMATION'
        ? 'RECOVERY'
        : 'FAILED';
  if (warnings.length > 0) patch.warnings = warnings;
  if (journal.state === 'AWAITING_CONFIRMATION' && target === 'RECOVERY') return;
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
  ) {
    throw new ExportError(
      'INVALID_STATE',
      `Annulation impossible dans l’état ${journal.state} : utiliser le signal d’annulation.`,
    );
  }
  await transition(fs, directory, journal, 'CANCELLED');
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
