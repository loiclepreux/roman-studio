import { createHash, randomUUID } from 'node:crypto';
import {
  chmodSync,
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { AppError } from '@roman-studio/core';

/**
 * Importations Word (L07.02 ; REQ-FUN-002.01, 031.02).
 *
 * - SourceStore : copies immuables des documents importés, dans
 *   Documents\Roman Studio\sources, nommées par leur empreinte SHA-256 et
 *   mises en lecture seule. Avant confirmation, la copie attend dans
 *   sources\.attente ; annuler l'efface. Au démarrage, l'attente est vidée
 *   et une copie que plus aucune importation ne cite (importation coupée
 *   avant sa fin, roman supprimé définitivement) est retirée : l'original
 *   de l'auteur, lui, n'est jamais touché.
 * - SqliteImportStore : la ligne qui relie un roman à sa copie et à son
 *   rapport, écrite dans la transaction de la confirmation.
 */

export const SOURCES_FOLDER = 'sources';
const WAITING_FOLDER = '.attente';
const SHA256 = /^[0-9a-f]{64}$/u;
const STAGING_ID = /^[0-9a-f-]{36}$/u;

export type TrackedChangesChoice = 'none' | 'accepted' | 'rejected';

export interface ImportRecord {
  readonly manuscriptId: string;
  readonly projectId: string;
  readonly revisionId: string;
  readonly sourceSha256: string;
  readonly sourceName: string;
  readonly sourceSize: number;
  readonly trackedChanges: TrackedChangesChoice;
  readonly report: unknown;
  readonly importedAt: string;
}

function sha256Of(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** Écrit un fichier et le force sur le disque avant de rendre la main. */
function writeDurably(path: string, bytes: Uint8Array): void {
  const descriptor = openSync(path, 'wx');

  try {
    let offset = 0;

    while (offset < bytes.length) {
      offset += writeSync(descriptor, bytes, offset);
    }

    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

export class SourceStore {
  readonly #root: string;

  constructor(root: string) {
    this.#root = root;
  }

  /** Emplacement de la copie d'une source (jamais transmis à la fenêtre). */
  filePath(sha256: string): string {
    if (!SHA256.test(sha256)) {
      throw new AppError('INVALID', 'Empreinte de document invalide.');
    }

    return join(this.#root, `${sha256}.docx`);
  }

  #waitingPath(stagingId: string): string {
    if (!STAGING_ID.test(stagingId)) {
      throw new AppError('INVALID', 'Importation en attente invalide.');
    }

    return join(this.#root, WAITING_FOLDER, `${stagingId}.docx`);
  }

  /** Met une copie du document en attente ; rien n'est écrit dans la base. */
  stage(bytes: Uint8Array): { readonly stagingId: string; readonly sha256: string } {
    const stagingId = randomUUID();
    mkdirSync(join(this.#root, WAITING_FOLDER), { recursive: true });
    writeDurably(this.#waitingPath(stagingId), bytes);
    return { stagingId, sha256: sha256Of(bytes) };
  }

  /** Annule une attente : la copie est effacée. */
  discard(stagingId: string): void {
    rmSync(this.#waitingPath(stagingId), { force: true });
  }

  /**
   * Rend définitive la copie en attente, en lecture seule. Le contenu
   * relu fait foi : s'il ne correspond plus à l'empreinte attendue, rien
   * n'est gardé.
   */
  commit(stagingId: string, expectedSha256: string): string {
    const waiting = this.#waitingPath(stagingId);
    const target = this.filePath(expectedSha256);

    if (!existsSync(waiting)) {
      throw new AppError('NOT_FOUND', 'Copie du document introuvable : relancez l’importation.');
    }

    if (sha256Of(readFileSync(waiting)) !== expectedSha256) {
      rmSync(waiting, { force: true });
      throw new AppError('CONFLICT', 'La copie du document a changé : relancez l’importation.');
    }

    if (existsSync(target)) {
      // Même document déjà importé : sa copie existante suffit.
      rmSync(waiting, { force: true });
    } else {
      renameSync(waiting, target);
    }

    chmodSync(target, 0o444);
    return target;
  }

  /** Empreinte actuelle d'une copie (contrôle d'intégrité, REQ-FUN-002.01). */
  currentSha256(sha256: string): string | undefined {
    const path = this.filePath(sha256);
    return existsSync(path) ? sha256Of(readFileSync(path)) : undefined;
  }

  /**
   * Au démarrage : vide l'attente et retire les copies qu'aucune
   * importation ne cite. Renvoie le nombre de fichiers retirés.
   */
  cleanup(referenced: ReadonlySet<string>): number {
    let removed = 0;
    const waiting = join(this.#root, WAITING_FOLDER);

    if (existsSync(waiting)) {
      removed += readdirSync(waiting).length;
      rmSync(waiting, { recursive: true, force: true });
    }

    if (!existsSync(this.#root)) {
      return removed;
    }

    for (const name of readdirSync(this.#root)) {
      const match = /^([0-9a-f]{64})\.docx$/u.exec(name);

      if (match?.[1] !== undefined && !referenced.has(match[1])) {
        const path = join(this.#root, name);
        chmodSync(path, 0o644);
        rmSync(path, { force: true });
        removed += 1;
      }
    }

    return removed;
  }
}

export class SqliteImportStore {
  readonly #database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  /** À appeler dans la transaction de la confirmation. */
  record(record: ImportRecord): void {
    this.#database
      .prepare(
        `INSERT INTO imports (manuscript_id, project_id, revision_id, source_sha256, source_name,
           source_size, tracked_changes, report_json, imported_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        record.manuscriptId,
        record.projectId,
        record.revisionId,
        record.sourceSha256,
        record.sourceName,
        record.sourceSize,
        record.trackedChanges,
        JSON.stringify(record.report),
        record.importedAt,
      );
  }

  /** Importation d'un roman ; undefined s'il n'a pas été importé. */
  get(manuscriptId: string): ImportRecord | undefined {
    const row = this.#database
      .prepare('SELECT * FROM imports WHERE manuscript_id = ?')
      .get(manuscriptId);

    if (row === undefined) {
      return undefined;
    }

    return {
      manuscriptId: String(row['manuscript_id']),
      projectId: String(row['project_id']),
      revisionId: String(row['revision_id']),
      sourceSha256: String(row['source_sha256']),
      sourceName: String(row['source_name']),
      sourceSize: Number(row['source_size']),
      trackedChanges: String(row['tracked_changes']) as TrackedChangesChoice,
      report: JSON.parse(String(row['report_json'])) as unknown,
      importedAt: String(row['imported_at']),
    };
  }

  /** Romans importés (lien « Rapport d'importation » de la Bibliothèque, L07.03). */
  manuscriptIds(): string[] {
    return this.#database
      .prepare('SELECT manuscript_id AS id FROM imports ORDER BY imported_at, manuscript_id')
      .all()
      .map((row) => String(row['id']));
  }

  /** Empreintes des copies encore citées (nettoyage au démarrage). */
  referencedSources(): Set<string> {
    return new Set(
      this.#database
        .prepare('SELECT DISTINCT source_sha256 AS sha256 FROM imports')
        .all()
        .map((row) => String(row['sha256'])),
    );
  }
}
