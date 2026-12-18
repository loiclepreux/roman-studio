/**
 * Publication sûre d'un document exporté (L09.01 ; REQ-FUN-064.04).
 *
 * 1. Un journal note l'opération dans le dossier de travail de l'application.
 * 2. Le document est écrit sous un nom provisoire (`.partial`) dans le
 *    dossier choisi, forcé sur le disque, relu et validé.
 * 3. Sans remplacement : publication par lien physique, qui échoue si un
 *    fichier porte déjà le nom (jamais d'écrasement).
 *    Avec remplacement accordé : l'ancien fichier est mis de côté
 *    (`.previous`), le nouveau prend sa place, puis est relu ; l'ancien
 *    n'est supprimé qu'après cette relecture.
 * 4. Le journal est effacé.
 *
 * Après une coupure, `recoverExports` remet l'ancien fichier en place s'il
 * était de côté et efface les restes : la destination n'est jamais perdue.
 */
import { basename, dirname, join } from 'node:path';

import { z } from 'zod';

import { ExportError, exportMessage, toExportError } from './errors.ts';
import { checkpoint, throwIfCancelled, type ExportControl } from './faults.ts';
import { sha256, type ExportFileSystem, type FileFingerprint } from './fileSystem.ts';

const SPACE_MARGIN = 1024 * 1024;
const JOURNAL_SUFFIX = '.json';

const journalSchema = z.strictObject({
  version: z.literal(1),
  id: z.string().regex(/^[0-9a-f-]{8,36}$/u),
  destination: z.string().min(1),
  partial: z.string().min(1),
  previous: z.string().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/u),
  step: z.enum(['partial', 'replace']),
});

type Journal = z.infer<typeof journalSchema>;

export interface PublishInput {
  readonly id: string;
  readonly destination: string;
  readonly bytes: Buffer;
  /** Remplacement d'un fichier existant, accordé explicitement. */
  readonly replace: boolean;
  /** État de la destination au moment du choix (null : aucun fichier). */
  readonly expectedDestination: FileFingerprint | null;
  /** Dossier des journaux d'exportation (dans le dossier de travail). */
  readonly journalDir: string;
  /** Validateur indépendant : liste d'écarts, vide si conforme. */
  readonly validate: (bytes: Buffer) => Promise<string[]>;
  readonly fs: ExportFileSystem;
  readonly control?: ExportControl | undefined;
}

export interface PublishResult {
  readonly bytes: number;
  readonly sha256: string;
  readonly replaced: boolean;
}

export function partialPath(destination: string, id: string): string {
  return `${destination}.${id.slice(0, 8)}.partial`;
}

export function previousPath(destination: string, id: string): string {
  return `${destination}.${id.slice(0, 8)}.previous`;
}

const sameFingerprint = (left: FileFingerprint | null, right: FileFingerprint | null) =>
  left === null || right === null
    ? left === right
    : left.size === right.size && left.mtimeMs === right.mtimeMs;

async function writeJournal(fs: ExportFileSystem, dir: string, journal: Journal): Promise<void> {
  const path = join(dir, `${journal.id}${JOURNAL_SUFFIX}`);
  const temporary = `${path}.tmp`;
  await fs.remove(temporary);
  await fs.writeNew(temporary, Buffer.from(JSON.stringify(journal), 'utf8'));
  await fs.rename(temporary, path);
  await fs.fsyncDir(dir);
}

const LINK_UNSUPPORTED = new Set(['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EXDEV', 'EINVAL', 'EPERM']);
const LOCK_CODES = new Set(['EBUSY', 'EPERM', 'EACCES']);

const lockedOr = (error: unknown) =>
  LOCK_CODES.has((error as NodeJS.ErrnoException).code ?? '') ? fail('LOCKED', error) : error;

const fail = (code: ConstructorParameters<typeof ExportError>[0], cause?: unknown) =>
  new ExportError(code, exportMessage(code), { cause });

/**
 * Publie sans jamais remplacer : lien physique (le nom provisoire reste à
 * effacer), ou renommage après contrôle.
 */
async function publishNew(
  fs: ExportFileSystem,
  partial: string,
  destination: string,
): Promise<'linked' | 'renamed'> {
  try {
    await fs.link(partial, destination);
    return 'linked';
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? '';

    if (code === 'EEXIST') throw fail('DESTINATION_EXISTS', error);
    if (!LINK_UNSUPPORTED.has(code)) throw error;
  }

  // Liens non pris en charge (clé USB FAT, certains dossiers synchronisés).
  if (await fs.exists(destination)) throw fail('DESTINATION_EXISTS');
  await fs.rename(partial, destination);
  return 'renamed';
}

export async function publishExport(input: PublishInput): Promise<PublishResult> {
  const { fs, destination, control } = input;
  const folder = dirname(destination);
  const partial = partialPath(destination, input.id);
  const previous = previousPath(destination, input.id);
  const hash = sha256(input.bytes);
  let partialWritten = false;
  let aside = false;
  let journaled = false;
  let keepJournal = false;

  try {
    throwIfCancelled(control);

    if (!(await fs.exists(folder))) throw fail('DESTINATION_UNAVAILABLE');

    const current = await fs.fingerprint(destination);

    if (current !== null && !input.replace) throw fail('DESTINATION_EXISTS');
    if (!sameFingerprint(current, input.expectedDestination)) throw fail('DESTINATION_CHANGED');

    if ((await fs.availableBytes(folder)) < input.bytes.length + SPACE_MARGIN) {
      throw fail('NO_SPACE');
    }

    const journal: Journal = {
      version: 1,
      id: input.id,
      destination,
      partial,
      previous,
      sha256: hash,
      step: 'partial',
    };

    await fs.mkdir(input.journalDir);
    await writeJournal(fs, input.journalDir, journal);
    journaled = true;

    partialWritten = true;
    await fs.writeNew(partial, input.bytes);
    checkpoint('export:partial', control);

    // Relecture du disque, puis validation indépendante.
    const written = await fs.readFile(partial);

    if (sha256(written) !== hash) throw fail('VALIDATION_FAILED');

    const problems = await input.validate(written);

    if (problems.length > 0) {
      throw new ExportError('VALIDATION_FAILED', exportMessage('VALIDATION_FAILED'), {
        cause: new Error(problems.join(',')),
      });
    }

    checkpoint('export:validate', control);
    throwIfCancelled(control);

    // La destination a pu changer pendant la validation.
    if (!sameFingerprint(await fs.fingerprint(destination), current)) {
      throw fail('DESTINATION_CHANGED');
    }

    if (current === null) {
      const how = await publishNew(fs, partial, destination);
      partialWritten = false;
      checkpoint('export:publish', control);

      if (how === 'linked') {
        // Un reste éventuel sera effacé par la reprise au prochain démarrage.
        await fs.remove(partial).catch(() => {
          keepJournal = true;
        });
      }

      await fs.fsyncDir(folder);

      if (sha256(await fs.readFile(destination)) !== hash) {
        // Fichier créé par cette exportation et mal relu : il est retiré.
        await fs.remove(destination);
        throw fail('VALIDATION_FAILED');
      }
    } else {
      await writeJournal(fs, input.journalDir, { ...journal, step: 'replace' });

      // Copie de côté par lien physique : l'ancien fichier reste visible
      // sous son nom jusqu'au remplacement, qui est un renommage unique.
      try {
        await fs.link(destination, previous);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code ?? '';
        if (!LINK_UNSUPPORTED.has(code)) throw lockedOr(error);
        await fs.rename(destination, previous).catch((renameError: unknown) => {
          throw lockedOr(renameError);
        });
      }

      aside = true;
      checkpoint('export:aside', control);
      await fs.rename(partial, destination).catch((renameError: unknown) => {
        throw lockedOr(renameError);
      });
      partialWritten = false;
      checkpoint('export:publish', control);
      await fs.fsyncDir(folder);

      // Mal relu : l'ancien fichier reprend sa place (bloc catch).
      if (sha256(await fs.readFile(destination)) !== hash) throw fail('VALIDATION_FAILED');

      aside = false;
      await fs.remove(previous).catch(() => {
        keepJournal = true;
      });
      checkpoint('export:cleanup', control);
    }

    if (!keepJournal) {
      await fs.remove(join(input.journalDir, `${input.id}${JOURNAL_SUFFIX}`)).catch(() => {});
    }

    return { bytes: input.bytes.length, sha256: hash, replaced: current !== null };
  } catch (error) {
    // Retour à l'état d'avant : l'ancien fichier reprend sa place.
    try {
      if (aside) {
        // Même fichier (lien) : le renommage ne fait rien, le lien est retiré.
        await fs.rename(previous, destination);
        await fs.remove(previous);
      }

      if (partialWritten) await fs.remove(partial);
      if (journaled) await fs.remove(join(input.journalDir, `${input.id}${JOURNAL_SUFFIX}`));
    } catch {
      // Le journal reste : la reprise au prochain démarrage finira le travail.
    }

    throw toExportError(error);
  }
}

export interface RecoveryResult {
  /** Anciens fichiers remis en place. */
  readonly restored: number;
  /** Publications achevées dont il restait l'ancien fichier. */
  readonly completed: number;
  /** Fichiers provisoires effacés. */
  readonly cleaned: number;
}

/**
 * Reprise au démarrage : chaque journal restant est une exportation
 * interrompue. La destination retrouve l'état d'avant ou celui d'après,
 * jamais un mélange ; les restes sont effacés.
 */
export async function recoverExports(
  fs: ExportFileSystem,
  journalDir: string,
  control?: ExportControl,
): Promise<RecoveryResult> {
  const result = { restored: 0, completed: 0, cleaned: 0 };

  for (const name of await fs.readdir(journalDir)) {
    const path = join(journalDir, name);

    if (name.endsWith(`${JOURNAL_SUFFIX}.tmp`)) {
      await fs.remove(path);
      continue;
    }

    if (!name.endsWith(JOURNAL_SUFFIX)) continue;

    let journal: Journal;

    try {
      journal = journalSchema.parse(JSON.parse((await fs.readFile(path)).toString('utf8')));
    } catch {
      // Journal illisible : rien n'est touché hors du dossier de travail.
      await fs.remove(path);
      continue;
    }

    // Les chemins doivent être ceux que l'exportation elle-même aurait choisis.
    if (
      journal.partial !== partialPath(journal.destination, journal.id) ||
      journal.previous !== previousPath(journal.destination, journal.id) ||
      basename(name, JOURNAL_SUFFIX) !== journal.id
    ) {
      await fs.remove(path);
      continue;
    }

    if (await fs.exists(journal.previous)) {
      const published =
        (await fs.exists(journal.destination)) &&
        sha256(await fs.readFile(journal.destination)) === journal.sha256;

      if (published) {
        await fs.remove(journal.previous);
        result.completed += 1;
      } else if (!(await fs.exists(journal.destination))) {
        await fs.rename(journal.previous, journal.destination);
        result.restored += 1;
      } else if (
        sha256(await fs.readFile(journal.destination)) ===
        sha256(await fs.readFile(journal.previous))
      ) {
        // Coupure avant le remplacement : l'ancien fichier est encore en place.
        await fs.remove(journal.previous);
        result.restored += 1;
      }
      // Sinon un autre fichier a pris le nom : l'ancien reste à côté, intact.
    }

    checkpoint('recovery:run', control);

    if (await fs.exists(journal.partial)) {
      await fs.remove(journal.partial);
      result.cleaned += 1;
    }

    await fs.remove(path);
  }

  return result;
}
