/**
 * Activation transactionnelle après confirmation explicite (IMP-140, 143).
 *
 * Ordre (cohérence base / ressources, règle POC-05) :
 * 1. contrôles : état, confirmation, rapport, politique de révisions,
 *    intégrité du paquet préparé, document source inchangé ;
 * 2. journal COMMITTING avec la liste des fichiers prévus ;
 * 3. écriture des ressources (fichiers d'abord) ;
 * 4. transaction SQLite unique : manuscrit + révision initiale +
 *    ressources + trace d'importation ;
 * 5. COMPLETED puis nettoyage de la préparation.
 * Tout échec avant la validation SQLite retire les fichiers écrits et
 * ramène l'importation en attente de confirmation (ROLLBACK).
 */
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { transaction } from '../../poc-03a-sqlite/src/database/transaction.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import type { ImageAnnex } from './analyze.ts';
import { ImportError, toImportError } from './errors.ts';
import {
  crashIfRequested,
  importDirectory,
  readJournal,
  transition,
  writeJournal,
  type ImportJournal,
} from './lifecycle.ts';
import { sha256, validateVariant, type ImportPackage, type PackageVariant } from './prepare.ts';
import { importReportSchema, type ImportReport } from './report.ts';
import { sha256Of } from './source.ts';
import { openImportDatabase } from './workspace.ts';

export type RevisionPolicy = 'accept' | 'reject';

export interface ConfirmOptions {
  fs: FileSystem;
  runtime: string;
  workspace: string;
  importId: string;
  projectId: string;
  /** Confirmation explicite après lecture du rapport (CRIT-164). */
  confirm: boolean;
  title?: string;
  revisionPolicy?: RevisionPolicy;
  crashAt?: string;
  /** Connexion existante (sinon ouverte et fermée ici). */
  database?: DatabaseSync;
}

export interface ActivationResult {
  importId: string;
  manuscriptId: string;
  revisionId: string;
  assets: number;
  cleanupPending: boolean;
}

export async function loadPrepared(
  fs: FileSystem,
  directory: string,
  journal: ImportJournal,
): Promise<{ pkg: ImportPackage; report: ImportReport }> {
  const packageRaw = await fs.readFile(join(directory, 'package.json'));
  const reportRaw = await fs.readFile(join(directory, 'report.json'));
  if (sha256(packageRaw) !== journal.packageSha256 || sha256(reportRaw) !== journal.reportSha256) {
    throw new ImportError('INVALID_RSDOC', 'Paquet préparé altéré : activation refusée.');
  }
  return {
    pkg: JSON.parse(packageRaw.toString('utf8')) as ImportPackage,
    report: importReportSchema.parse(JSON.parse(reportRaw.toString('utf8'))),
  };
}

function titleOf(options: ConfirmOptions, report: ImportReport): string {
  const candidate =
    options.title ?? report.metadata.core['title'] ?? report.source.name.replace(/\.[^.]+$/u, '');
  const clean = candidate.replace(/\s+/gu, ' ').trim().slice(0, 200);
  return clean === '' ? 'Manuscrit importé' : clean;
}

export async function confirmImport(options: ConfirmOptions): Promise<ActivationResult> {
  const { fs } = options;
  const directory = importDirectory(options.runtime, options.importId);
  let journal = await readJournal(fs, directory);

  if (journal.state !== 'AWAITING_CONFIRMATION') {
    throw new ImportError('INVALID_STATE', 'L’importation n’est pas en attente de confirmation.');
  }
  if (options.confirm !== true) {
    throw new ImportError('NOT_CONFIRMED', 'Activation refusée : confirmation explicite absente.');
  }

  const { pkg, report } = await loadPrepared(fs, directory, journal);
  if (!report.activationAllowed) {
    throw new ImportError(
      'ACTIVATION_BLOCKED',
      `Activation interdite : ${report.blockingReasons.join(', ')}.`,
    );
  }
  if (report.trackedChanges.policyRequired && options.revisionPolicy === undefined) {
    throw new ImportError(
      'ACTIVATION_BLOCKED',
      'Modifications suivies : choisir explicitement de les accepter ou de les refuser.',
    );
  }
  const variant: PackageVariant | undefined =
    options.revisionPolicy === 'reject' && report.trackedChanges.policyRequired
      ? pkg.variants.original
      : pkg.variants.final;
  if (!variant || !validateVariant(variant)) {
    throw new ImportError('INVALID_RSDOC', 'Document RS-DOC invalide : activation refusée.');
  }

  const sourceNow = await sha256Of(fs, journal.source.path).catch(() => '');
  if (sourceNow !== journal.source.sha256) {
    throw new ImportError('SOURCE_CHANGED', 'Le document source a changé depuis la préparation.');
  }

  // Ressources à activer : une par fichier préparé effectivement référencé.
  const images = variant.annex.images.filter(
    (image): image is ImageAnnex & { file: string } => image.file !== undefined,
  );
  const files = [...new Set(images.map((image) => image.file))];
  const planned = files.map((file) => {
    const media = pkg.media.find((item) => item.file === file);
    if (!media) throw new ImportError('INVALID_RSDOC', 'Ressource préparée absente du paquet.');
    const assetId = randomUUID();
    const extension = file.split('.').pop() ?? 'bin';
    return { file, media, assetId, path: `assets/images/${assetId}.${extension}` };
  });

  journal = await transition(fs, directory, journal, 'COMMITTING');
  journal = { ...journal, activation: { files: planned.map((item) => item.path) } };
  await writeJournal(fs, directory, journal);

  const written: string[] = [];
  const database = options.database ?? openImportDatabase(options.workspace);
  try {
    for (const item of planned) {
      const bytes = await fs.readFile(join(directory, item.file));
      if (sha256(bytes) !== item.media.sha256) {
        throw new ImportError('INVALID_RSDOC', 'Ressource préparée altérée.');
      }
      await fs.writeFileAtomic(join(options.workspace, item.path), bytes);
      written.push(item.path);
    }

    const assetOf = new Map(planned.map((item) => [item.file, item.assetId]));
    const annex = {
      ...variant.annex,
      images: variant.annex.images.map((image) =>
        image.file ? { ...image, assetId: assetOf.get(image.file) } : image,
      ),
    };
    const policy = report.trackedChanges.policyRequired
      ? (options.revisionPolicy ?? 'accept')
      : 'none';
    const now = new Date().toISOString();

    const created = transaction(database, () => {
      const projects = new ProjectService(database);
      const { manuscript, revision } = projects.createManuscript(
        options.projectId,
        titleOf(options, report),
        variant.manuscript,
      );
      const insertAsset = database.prepare(
        'INSERT INTO assets (id, project_id, kind, path, size, sha256, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      );
      for (const item of planned)
        insertAsset.run(
          item.assetId,
          options.projectId,
          'images',
          item.path,
          item.media.size,
          item.media.sha256,
          now,
        );
      database
        .prepare(
          'INSERT INTO imports (id, project_id, manuscript_id, revision_id, source_name, source_sha256, revision_policy, report, annex, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          options.importId,
          options.projectId,
          manuscript.id,
          revision.revisionId,
          journal.source.name.slice(0, 255),
          journal.source.sha256,
          policy,
          JSON.stringify(report),
          JSON.stringify(annex),
          now,
        );
      const link = database.prepare(
        'INSERT INTO import_assets (import_id, asset_id) VALUES (?, ?)',
      );
      for (const item of planned) link.run(options.importId, item.assetId);
      crashIfRequested('commit-before', options.crashAt);
      return { manuscriptId: manuscript.id, revisionId: revision.revisionId };
    });
    crashIfRequested('commit-after', options.crashAt);

    journal = { ...journal, activation: { files: written, manuscriptId: created.manuscriptId } };
    journal = await transition(fs, directory, journal, 'COMPLETED');
    let cleanupPending = false;
    try {
      await fs.rm(directory);
    } catch {
      cleanupPending = true;
    }
    return { importId: options.importId, ...created, assets: planned.length, cleanupPending };
  } catch (error) {
    // Retour arrière : la transaction SQLite est déjà annulée ; retrait des fichiers.
    for (const path of written) await fs.rm(join(options.workspace, path)).catch(() => undefined);
    try {
      journal = await transition(fs, directory, journal, 'ROLLBACK');
      journal = { ...journal, activation: { files: [] } };
      await transition(fs, directory, journal, 'AWAITING_CONFIRMATION');
    } catch {
      // La reprise traitera l'état COMMITTING.
    }
    const typed = toImportError(
      error,
      'TRANSACTION_FAILED',
      'Activation impossible : aucun manuscrit créé.',
    );
    throw typed.code === 'IO_ERROR' ||
      typed.code === 'NO_SPACE' ||
      typed.code === 'PERMISSION' ||
      typed.code === 'INVALID_RSDOC' ||
      typed.code === 'NOT_FOUND'
      ? typed
      : new ImportError('TRANSACTION_FAILED', 'Activation impossible : aucun manuscrit créé.', {
          cause: error,
        });
  } finally {
    if (!options.database) database.close();
  }
}
