/**
 * Cycle de vie d'une importation (§ 14.7) et journal persistant.
 * Les transitions autorisées sont figées ici ; toute autre est refusée.
 */
import { join } from 'node:path';

import { z } from 'zod';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { ImportError } from './errors.ts';

export const IMPORT_STATES = [
  'PREPARING',
  'INSPECTING',
  'EXTRACTING',
  'CONVERTING',
  'VALIDATING',
  'AWAITING_CONFIRMATION',
  'COMMITTING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
  'ROLLBACK',
  'RECOVERY',
] as const;

export type ImportState = (typeof IMPORT_STATES)[number];

const TERMINAL: readonly ImportState[] = ['FAILED', 'CANCELLED'];
const PREPARING_FLOW: readonly ImportState[] = [
  'PREPARING',
  'INSPECTING',
  'EXTRACTING',
  'CONVERTING',
  'VALIDATING',
];

export const TRANSITIONS: Readonly<Record<ImportState, readonly ImportState[]>> = {
  PREPARING: ['INSPECTING', ...TERMINAL],
  INSPECTING: ['EXTRACTING', ...TERMINAL],
  EXTRACTING: ['CONVERTING', ...TERMINAL],
  CONVERTING: ['VALIDATING', ...TERMINAL],
  VALIDATING: ['AWAITING_CONFIRMATION', ...TERMINAL],
  AWAITING_CONFIRMATION: ['COMMITTING', 'CANCELLED', 'RECOVERY'],
  COMMITTING: ['COMPLETED', 'ROLLBACK', 'RECOVERY'],
  ROLLBACK: ['AWAITING_CONFIRMATION', 'FAILED'],
  RECOVERY: ['AWAITING_CONFIRMATION', 'COMPLETED', 'FAILED', 'CANCELLED', 'ROLLBACK'],
  COMPLETED: ['RECOVERY'],
  FAILED: ['RECOVERY'],
  CANCELLED: ['RECOVERY'],
};

export function canTransition(from: ImportState, to: ImportState): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isPreparing(state: ImportState): boolean {
  return PREPARING_FLOW.includes(state);
}

export const journalSchema = z.strictObject({
  importId: z.string().uuid(),
  state: z.enum(IMPORT_STATES),
  history: z.array(z.enum(IMPORT_STATES)),
  source: z.strictObject({
    path: z.string(),
    name: z.string(),
    size: z.number(),
    mtimeMs: z.number(),
    sha256: z.string(),
  }),
  createdAt: z.string(),
  packageSha256: z.string().optional(),
  reportSha256: z.string().optional(),
  activation: z
    .strictObject({
      manuscriptId: z.string().optional(),
      files: z.array(z.string()),
    })
    .optional(),
});

export type ImportJournal = z.infer<typeof journalSchema>;

export const JOURNAL_FILE = 'state.json';

export function importDirectory(runtime: string, importId: string): string {
  return join(runtime, 'imports', importId);
}

export async function writeJournal(
  fs: FileSystem,
  directory: string,
  journal: ImportJournal,
): Promise<void> {
  await fs.writeFileAtomic(join(directory, JOURNAL_FILE), `${JSON.stringify(journal, null, 2)}\n`);
}

export async function readJournal(fs: FileSystem, directory: string): Promise<ImportJournal> {
  let raw: Buffer;
  try {
    raw = await fs.readFile(join(directory, JOURNAL_FILE));
  } catch (error) {
    throw new ImportError('NOT_FOUND', 'Importation inconnue.', { cause: error });
  }
  try {
    return journalSchema.parse(JSON.parse(raw.toString('utf8')));
  } catch (error) {
    throw new ImportError('INVALID_STATE', 'Journal d’importation illisible.', { cause: error });
  }
}

/** Transition contrôlée, persistée de façon atomique. */
export async function transition(
  fs: FileSystem,
  directory: string,
  journal: ImportJournal,
  to: ImportState,
): Promise<ImportJournal> {
  if (!canTransition(journal.state, to)) {
    throw new ImportError('INVALID_STATE', `Transition interdite : ${journal.state} → ${to}.`);
  }
  const next: ImportJournal = { ...journal, state: to, history: [...journal.history, to] };
  await writeJournal(fs, directory, next);
  return next;
}

/** Points d'interruption déterministes (CORPUS-024). */
export const CRASH_POINTS = [
  'read-source',
  'inspect-zip',
  'inspect-xml',
  'extract',
  'mammoth',
  'convert',
  'report',
  'awaiting',
  'commit-before',
  'commit-after',
] as const;

export type CrashPoint = (typeof CRASH_POINTS)[number];

export function crashIfRequested(point: string, crashAt: string | undefined): void {
  if (crashAt === point) {
    process.exit(137);
  }
}
