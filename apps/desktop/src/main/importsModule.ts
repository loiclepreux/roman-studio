import { randomUUID } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { basename } from 'node:path';

import { z } from 'zod';

import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';
import type { AssetStore, SourceStore, SqliteImportStore } from '@roman-studio/database';
import { APP_LIMITS, importReportSchema, type ImportReport } from '@roman-studio/import/contract';
import { createRsBlock, type BlockNode } from '@roman-studio/shared';
import {
  ANNEX_SCHEMA,
  ANNEX_SECTIONS,
  ANNEX_VERSION,
  assertValidTree,
  manuscriptStateSchema,
  parseImportAnnex,
  uuidSchema,
  type ManuscriptState,
  type ManuscriptStore,
} from '@roman-studio/writing';

import { FILE_TOKEN_PATTERN, type FileTokenStore } from './fileTokens.ts';

/**
 * Module « imports » (L07.02 ; REQ-FUN-002.01, 031.02) : importer un
 * document Word comme nouveau roman.
 *
 * 1. imports:choose : fenêtre du système, jeton à usage unique, jamais le
 *    chemin dans la fenêtre de l'application.
 * 2. imports:prepare : le fichier est lu (jamais ouvert en écriture),
 *    analysé dans le worker isolé, et sa copie mise en attente. Rien n'est
 *    écrit dans la base : annuler ne laisse aucune trace (CA-031.02).
 * 3. imports:confirm : copie rendue définitive et en lecture seule, images
 *    stockées, puis roman, révision « import », annexe et rapport écrits
 *    dans une seule transaction. Une coupure ne laisse jamais de roman à
 *    moitié importé ; les fichiers orphelins sont retirés au démarrage.
 */

/** Une importation en attente expire au bout de 30 minutes (décision L07.02). */
export const IMPORT_TTL_MS = 30 * 60 * 1000;

const sceneSchema = z.object({
  title: z.string().max(200),
  blocks: z.array(z.object({ id: z.string(), node: z.unknown() })),
});

const manuscriptSchema = z.object({
  chapters: z.array(z.object({ title: z.string().max(200), scenes: z.array(sceneSchema) })),
});

/** Réponse du worker isolé « docx », vérifiée avant usage. */
const workerResponseSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    analysis: z.object({
      report: importReportSchema,
      manuscripts: z.object({ final: manuscriptSchema, original: manuscriptSchema.optional() }),
      images: z.array(
        z.object({
          sha256: z.string().regex(/^[0-9a-f]{64}$/u),
          mediaType: z.enum(['image/png', 'image/jpeg']),
          data: z.string(),
        }),
      ),
      annex: z.record(z.string(), z.unknown()),
    }),
  }),
  z.object({ ok: z.literal(false), code: z.string(), message: z.string().max(500) }),
]);

type Analysis = Extract<z.infer<typeof workerResponseSchema>, { ok: true }>['analysis'];

interface Pending {
  readonly stagingId: string;
  readonly sha256: string;
  readonly name: string;
  readonly size: number;
  readonly analysis: Analysis;
  readonly expiresAt: number;
}

export interface ImportsModuleDependencies {
  readonly tokens: FileTokenStore;
  /** Fenêtre de choix du système, limitée aux documents Word ; undefined si annulée. */
  readonly chooseDocument: () => Promise<string | undefined>;
  /** Analyse dans le worker isolé « docx » (réponse non vérifiée). */
  readonly analyze: (document: Buffer) => Promise<unknown>;
  readonly sources: SourceStore;
  readonly assets: AssetStore;
  readonly manuscripts: ManuscriptStore;
  readonly imports: SqliteImportStore;
  readonly now?: () => Date;
  /** Essais seulement : point d'arrêt pendant la confirmation (coupures simulées). */
  readonly checkpoint?: (point: 'source' | 'images' | 'database') => void;
}

/** Titre du roman : titre du document Word, sinon nom du fichier. */
export function novelTitle(report: ImportReport, fileName: string): string {
  const fromFile = fileName.replace(/\.docx$/iu, '').trim();
  const title = (report.source.title ?? '').trim() || fromFile || 'Document importé';
  return title.replace(/\s+/gu, ' ').slice(0, 200);
}

/** Arbre du roman : nouveaux identifiants de chapitres et de scènes, blocs validés. */
function treeOf(manuscript: z.infer<typeof manuscriptSchema>): ManuscriptState {
  // Le schéma rend « locked » facultatif ; aucun chapitre importé n'est verrouillé.
  const state = manuscriptStateSchema.parse({
    chapters: manuscript.chapters.map((chapter) => ({
      id: randomUUID(),
      title: chapter.title,
      scenes: chapter.scenes.map((scene) => ({
        id: randomUUID(),
        title: scene.title,
        status: 'draft',
        blocks: scene.blocks.map((block) => createRsBlock(block.id, block.node as BlockNode)),
      })),
    })),
  }) as ManuscriptState;
  assertValidTree(state);
  return state;
}

/** Annexe RS-ANNEX : les rubriques connues seulement, sans le texte des notes (déjà dans le roman). */
function annexOf(analysis: Analysis, name: string, sha256: string) {
  const content: Record<string, unknown> = {};

  for (const section of ANNEX_SECTIONS) {
    const value = analysis.annex[section];

    if (value !== undefined) {
      content[section] =
        section === 'notes' && Array.isArray(value)
          ? value.map((note: Record<string, unknown>) => {
              const { blocks: _blocks, ...rest } = note;
              return rest;
            })
          : value;
    }
  }

  return parseImportAnnex({
    schema: ANNEX_SCHEMA,
    version: ANNEX_VERSION,
    source: { name: name.slice(0, 255), sha256 },
    content,
  });
}

const trackedTotal = (report: ImportReport) =>
  report.trackedChanges.insertions +
  report.trackedChanges.deletions +
  report.trackedChanges.moves +
  report.trackedChanges.formatting;

export function importsModule(dependencies: ImportsModuleDependencies): ModuleDefinition {
  const { tokens, sources } = dependencies;
  const now = dependencies.now ?? (() => new Date());
  const pending = new Map<string, Pending>();

  /** Les attentes expirées sont annulées : leur copie est effacée. */
  const expire = () => {
    for (const [importId, entry] of pending) {
      if (entry.expiresAt <= now().getTime()) {
        sources.discard(entry.stagingId);
        pending.delete(importId);
      }
    }
  };

  const take = (importId: string): Pending => {
    expire();
    const entry = pending.get(importId);

    if (entry === undefined) {
      throw new AppError('NOT_FOUND', 'Importation expirée ou inconnue : relancez-la.');
    }

    return entry;
  };

  return {
    id: 'imports',
    commands: [
      defineCommand({
        name: 'imports:choose',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          const path = await dependencies.chooseDocument();

          if (path === undefined) {
            throw new AppError('CANCELLED', 'Choix du document annulé.');
          }

          return {
            token: tokens.issue(path, 'import'),
            name: basename(path),
            expiresInMs: tokens.ttlMs,
          };
        },
      }),
      defineCommand({
        name: 'imports:prepare',
        mutates: false,
        payload: z.strictObject({ token: z.string().regex(FILE_TOKEN_PATTERN) }),
        async handle({ token }) {
          expire();
          const path = tokens.consume(token, 'import');
          let bytes: Buffer;

          try {
            if ((await stat(path)).size > APP_LIMITS.maxDocxBytes) {
              throw new AppError('INVALID', 'Document trop volumineux (64 Mo au plus).');
            }

            // Lecture seule : l'original de l'auteur n'est jamais modifié.
            bytes = await readFile(path, { flag: 'r' });
          } catch (error) {
            if (error instanceof AppError) {
              throw error;
            }

            throw new AppError('IO_ERROR', 'Le document n’a pas pu être lu.', { cause: error });
          }

          const parsed = workerResponseSchema.safeParse(await dependencies.analyze(bytes));

          if (!parsed.success) {
            throw new AppError('IO_ERROR', 'Résultat de l’analyse invalide.');
          }

          if (!parsed.data.ok) {
            throw new AppError('INVALID', parsed.data.message);
          }

          const { stagingId, sha256 } = sources.stage(bytes);
          const importId = randomUUID();
          pending.set(importId, {
            stagingId,
            sha256,
            name: basename(path),
            size: bytes.length,
            analysis: parsed.data.analysis,
            expiresAt: now().getTime() + IMPORT_TTL_MS,
          });

          return {
            importId,
            name: basename(path),
            title: novelTitle(parsed.data.analysis.report, basename(path)),
            report: parsed.data.analysis.report,
            expiresInMs: IMPORT_TTL_MS,
          };
        },
      }),
      defineCommand({
        name: 'imports:cancel',
        mutates: false,
        payload: z.strictObject({ importId: uuidSchema }),
        handle({ importId }) {
          const entry = take(importId);
          sources.discard(entry.stagingId);
          pending.delete(importId);
          return Promise.resolve({ cancelled: true });
        },
      }),
      defineCommand({
        name: 'imports:confirm',
        mutates: true,
        payload: z.strictObject({
          importId: uuidSchema,
          title: z.string().trim().min(1).max(200).optional(),
          trackedChanges: z.enum(['accept', 'reject']).optional(),
        }),
        async handle({ importId, title, trackedChanges }) {
          const entry = take(importId);
          const { report } = entry.analysis;

          if (!report.activationAllowed) {
            throw new AppError(
              'INVALID',
              'Importation refusée : une anomalie bloquante a été trouvée (voir le rapport).',
            );
          }

          const tracked = trackedTotal(report) > 0;

          if (tracked && trackedChanges === undefined) {
            throw new AppError(
              'INVALID',
              'Ce document contient des modifications suivies : choisissez de les accepter ou de les refuser.',
            );
          }

          const manuscript =
            trackedChanges === 'reject'
              ? (entry.analysis.manuscripts.original ?? entry.analysis.manuscripts.final)
              : entry.analysis.manuscripts.final;
          const state = treeOf(manuscript);
          const annex = annexOf(entry.analysis, entry.name, entry.sha256);
          const at = now().toISOString();

          // 1. Fichiers d'abord (hors base) : copie immuable, puis images.
          sources.commit(entry.stagingId, entry.sha256);
          dependencies.checkpoint?.('source');
          const used = new Set(
            JSON.stringify(state)
              .match(/"asset":"[0-9a-f]{64}"/gu)
              ?.map((match) => match.slice(9, 73)),
          );

          for (const image of entry.analysis.images) {
            if (used.has(image.sha256)) {
              const stored = await dependencies.assets.importBytes(
                Buffer.from(image.data, 'base64'),
              );

              if (stored.sha256 !== image.sha256) {
                throw new AppError('CONFLICT', 'Image importée altérée : importation annulée.');
              }
            }
          }

          dependencies.checkpoint?.('images');

          // 2. Base : une seule transaction (unité de travail de la commande).
          const projectId = randomUUID();
          const manuscriptId = randomUUID();
          const name = title ?? novelTitle(report, entry.name);
          await dependencies.manuscripts.createProject({ id: projectId, title: name, now: at });
          await dependencies.manuscripts.createManuscript({
            id: manuscriptId,
            projectId,
            title: name,
            now: at,
            kind: 'roman',
          });
          const { revision } = await dependencies.manuscripts.commit({
            manuscriptId,
            expectedSequence: 1,
            kind: 'import',
            commandId: undefined,
            message: `Importation de « ${entry.name.slice(0, 200)} »`,
            state,
            now: at,
            annex,
          });
          // Instantané automatique de la version importée (L08.01 ; RM-069).
          const label = `Importation de « ${entry.name} »`;
          await dependencies.manuscripts.createSnapshot({
            snapshotId: randomUUID(),
            manuscriptId,
            sequence: revision.sequence,
            name: label.length > 200 ? `${label.slice(0, 199)}…` : label,
            origin: 'auto',
            now: at,
          });

          for (const asset of used) {
            dependencies.assets.link(manuscriptId, asset, at);
          }

          dependencies.imports.record({
            manuscriptId,
            projectId,
            revisionId: revision.revisionId,
            sourceSha256: entry.sha256,
            sourceName: entry.name.slice(0, 255),
            sourceSize: entry.size,
            trackedChanges: !tracked
              ? 'none'
              : trackedChanges === 'reject'
                ? 'rejected'
                : 'accepted',
            report,
            importedAt: at,
          });
          dependencies.checkpoint?.('database');
          pending.delete(importId);

          return { projectId, manuscriptId, title: name };
        },
      }),
      defineCommand({
        name: 'imports:list',
        mutates: false,
        payload: z.strictObject({}),
        handle() {
          return Promise.resolve({ manuscriptIds: dependencies.imports.manuscriptIds() });
        },
      }),
      defineCommand({
        name: 'imports:report',
        mutates: false,
        payload: z.strictObject({ manuscriptId: uuidSchema }),
        handle({ manuscriptId }) {
          const record = dependencies.imports.get(manuscriptId);

          if (record === undefined) {
            throw new AppError('NOT_FOUND', 'Ce roman n’a pas été importé.');
          }

          return Promise.resolve({
            sourceName: record.sourceName,
            sourceSha256: record.sourceSha256,
            trackedChanges: record.trackedChanges,
            importedAt: record.importedAt,
            report: record.report,
          });
        },
      }),
    ],
  };
}
