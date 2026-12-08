/**
 * Cycle de vie d'une exportation (§ 14.15) et journal de récupération
 * (§ 14.14). Les transitions autorisées sont figées ici ; toute autre est
 * refusée. La publication est une phase critique : elle ne peut pas être
 * annulée, seulement terminer ou être récupérée.
 */
import { join } from 'node:path';

import { z } from 'zod';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { ExportError } from './errors.ts';

export const EXPORT_STATES = [
  'PREPARING',
  'ANALYZING',
  'AWAITING_CONFIRMATION',
  'CONVERTING',
  'GENERATING',
  'VALIDATING',
  'PUBLISHING',
  'COMPLETED',
  'CANCELLED',
  'FAILED',
  'RECOVERY',
] as const;

export type ExportState = (typeof EXPORT_STATES)[number];

const INTERRUPTIBLE: readonly ExportState[] = ['FAILED', 'CANCELLED', 'RECOVERY'];

export const TRANSITIONS: Readonly<Record<ExportState, readonly ExportState[]>> = {
  PREPARING: ['ANALYZING', 'FAILED', 'CANCELLED'],
  ANALYZING: ['AWAITING_CONFIRMATION', 'FAILED', 'CANCELLED'],
  AWAITING_CONFIRMATION: ['CONVERTING', ...INTERRUPTIBLE],
  CONVERTING: ['GENERATING', ...INTERRUPTIBLE],
  GENERATING: ['VALIDATING', ...INTERRUPTIBLE],
  VALIDATING: ['PUBLISHING', ...INTERRUPTIBLE],
  PUBLISHING: ['COMPLETED', 'FAILED', 'RECOVERY'],
  RECOVERY: ['COMPLETED', 'FAILED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  FAILED: [],
};

export const TERMINAL_STATES: readonly ExportState[] = ['COMPLETED', 'CANCELLED', 'FAILED'];

export function canTransition(from: ExportState, to: ExportState): boolean {
  return TRANSITIONS[from].includes(to);
}

const publicationSchema = z.strictObject({
  /** Étape atteinte : chaque étape est journalisée avant l'opération suivante. */
  step: z.enum(['partial-written', 'previous-moved', 'published', 'cleaned']),
  partial: z.string(),
  destination: z.string(),
  previous: z.string().optional(),
  /** Empreinte du fichier préexistant (restauration). */
  previousSha256: z.string().optional(),
  sha256: z.string().length(64),
  size: z.number().int().nonnegative(),
});

export const journalSchema = z.strictObject({
  exportId: z.string().uuid(),
  state: z.enum(EXPORT_STATES),
  history: z.array(z.enum(EXPORT_STATES)),
  createdAt: z.string(),
  /** Connue après lecture de la source (absente si l'interruption la précède). */
  source: z
    .strictObject({
      projectId: z.string(),
      manuscriptId: z.string(),
      revisionId: z.string(),
      sha256: z.string().length(64),
    })
    .optional(),
  profileSha256: z.string().length(64),
  destination: z.strictObject({
    directory: z.string(),
    name: z.string(),
    existed: z.boolean(),
    sha256: z.string().nullable(),
  }),
  reportSha256: z.string().length(64).optional(),
  confirmation: z.strictObject({ overwrite: z.boolean(), at: z.string() }).optional(),
  cancelRequested: z.boolean().optional(),
  publication: publicationSchema.optional(),
  /** Processus propriétaire de l'opération en cours (la récupération ne l'interrompt pas). */
  owner: z.strictObject({ pid: z.number().int() }).optional(),
  /** Verrou de destination (une exportation à la fois par fichier). */
  lock: z.string().optional(),
  result: z.strictObject({ sha256: z.string().length(64), size: z.number().int() }).optional(),
  warnings: z.array(z.string()).optional(),
  error: z.strictObject({ code: z.string(), details: z.array(z.string()) }).optional(),
});

export type ExportJournal = z.infer<typeof journalSchema>;
export type Publication = z.infer<typeof publicationSchema>;

export const JOURNAL_FILE = 'state.json';
export const SNAPSHOT_FILE = 'source.json';
export const PROFILE_FILE = 'profile.json';
export const REPORT_FILE = 'report.json';

export function exportDirectory(runtime: string, exportId: string): string {
  return join(runtime, 'exports', exportId);
}

export async function writeJournal(
  fs: FileSystem,
  directory: string,
  journal: ExportJournal,
): Promise<void> {
  await fs.writeFileAtomic(join(directory, JOURNAL_FILE), `${JSON.stringify(journal, null, 2)}\n`);
}

export async function readJournal(fs: FileSystem, directory: string): Promise<ExportJournal> {
  let raw: Buffer;
  try {
    raw = await fs.readFile(join(directory, JOURNAL_FILE));
  } catch (error) {
    throw new ExportError('INVALID_STATE', 'Exportation inconnue.', { cause: error });
  }
  try {
    return journalSchema.parse(JSON.parse(raw.toString('utf8')));
  } catch (error) {
    throw new ExportError('INVALID_STATE', 'Journal d’exportation illisible.', { cause: error });
  }
}

/** Transition contrôlée, persistée de façon atomique avant de poursuivre. */
export async function transition(
  fs: FileSystem,
  directory: string,
  journal: ExportJournal,
  to: ExportState,
  patch: Partial<ExportJournal> = {},
): Promise<ExportJournal> {
  if (!canTransition(journal.state, to)) {
    throw new ExportError('INVALID_STATE', `Transition interdite : ${journal.state} → ${to}.`);
  }
  const next: ExportJournal = {
    ...journal,
    ...patch,
    state: to,
    history: [...journal.history, to],
  };
  await writeJournal(fs, directory, next);
  return next;
}

/** Mise à jour sans changement d'état (étapes de publication). */
export async function update(
  fs: FileSystem,
  directory: string,
  journal: ExportJournal,
  patch: Partial<ExportJournal>,
): Promise<ExportJournal> {
  const next: ExportJournal = { ...journal, ...patch };
  await writeJournal(fs, directory, next);
  return next;
}

/** Points d'interruption déterministes (INT-001 à INT-012). */
export const CRASH_POINTS = {
  'INT-001': 'prepare',
  'INT-002': 'read-source',
  'INT-003': 'analyze',
  'INT-004': 'confirm',
  'INT-005': 'convert',
  'INT-006': 'generate',
  'INT-007': 'zip-close',
  'INT-008': 'validate',
  'INT-009': 'publish-before',
  'INT-010': 'publish-during',
  'INT-011': 'publish-after',
  'INT-012': 'recovery',
} as const;

/** Processus encore vivant (signal 0 : test d'existence sans effet). */
export function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function crashIfRequested(point: string, crashAt: string | undefined): void {
  if (crashAt === point) process.exit(137);
}
