import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, dirname, extname, relative, isAbsolute, resolve } from 'node:path';

import { z } from 'zod';

import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';
import {
  compareExport,
  DEFAULT_STYLE,
  EXPORT_MAX_BYTES,
  exportStyleSchema,
  exportImages,
  exportReport,
  inspectPackage,
  NodeExportFileSystem,
  publishExport,
  sha256,
  toExportError,
  type ExportErrorCode,
  type ExportFormat,
  type ExportFileSystem,
  type ExportReport,
  type ExportStyle,
  type FileFingerprint,
} from '@roman-studio/export';
import {
  uuidSchema,
  type ImportAnnex,
  type ManuscriptState,
  type ManuscriptStore,
} from '@roman-studio/writing';

/**
 * Module « exports » (L09.01, L09.02 ; REQ-FUN-064.01, 064.03, 064.04) :
 * exporter la version enregistrée d'un roman en document Word ou en PDF.
 *
 * 1. exports:prepare : la version enregistrée est lue et le rapport rendu
 *    (gardé, adapté, non exporté, bloquant) pour le format demandé. Rien
 *    n'est écrit.
 * 2. exports:chooseDestination : fenêtre du système ; le chemin reste dans
 *    le processus principal, la fenêtre de l'application ne reçoit que le
 *    nom du fichier et le fait qu'il existe déjà.
 * 3. exports:confirm : document produit (Word : worker isolé « export » ;
 *    PDF : fenêtre Chromium cachée et coupée de tout), écrit sous un nom
 *    provisoire, relu par un validateur indépendant (Word : worker
 *    « docx » ; PDF : worker « pdfcheck », pdf.js), puis publié ; un
 *    fichier existant n'est remplacé qu'avec `replace: true` et reste
 *    intact jusqu'à la vérification.
 * 4. exports:cancel : abandon ; rien n'est publié.
 *
 * Le journal ne reçoit que des nombres et des codes.
 */

/** Une exportation en attente expire au bout de 30 minutes (comme l'importation). */
export const EXPORT_TTL_MS = 30 * 60 * 1000;

/** Analyse du document produit, renvoyée par le worker « docx ». */
const analysisSchema = z.object({
  ok: z.literal(true),
  analysis: z.object({
    report: z.object({
      excluded: z.array(z.object({ kind: z.string() })),
      textChecks: z.array(z.object({ equal: z.boolean() })),
      activationAllowed: z.boolean(),
    }),
    manuscripts: z.object({
      final: z.object({
        chapters: z.array(
          z.object({
            title: z.string(),
            scenes: z.array(
              z.object({
                title: z.string(),
                blocks: z.array(z.object({ node: z.unknown() })),
              }),
            ),
          }),
        ),
      }),
    }),
  }),
});

/** Relecture du PDF, renvoyée par le worker « pdfcheck ». */
const pdfCheckSchema = z.object({
  ok: z.literal(true),
  problems: z.array(z.string()),
  pages: z.number().int().nonnegative(),
});

const generatedSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), document: z.string() }),
  z.object({ ok: z.literal(false), code: z.string() }),
]);

/** Événement du journal : nombres et codes, jamais de chemin ni de texte. */
export type ExportEvent =
  | {
      readonly outcome: 'published';
      readonly format: ExportFormat;
      readonly bytes: number;
      readonly chapters: number;
      readonly images: number;
      readonly replaced: boolean;
      readonly durationMs: number;
    }
  | { readonly outcome: 'failed'; readonly format: ExportFormat; readonly code: ExportErrorCode }
  | {
      readonly outcome: 'recovered';
      readonly restored: number;
      readonly completed: number;
      readonly cleaned: number;
    };

export interface ExportAssets {
  get(sha256: string): { readonly mediaType: 'image/png' | 'image/jpeg' } | undefined;
  filePath(sha256: string): string;
}

export interface PdfImage {
  readonly sha256: string;
  readonly mediaType: 'image/png' | 'image/jpeg';
  readonly bytes: Buffer;
}

export interface PdfExport {
  /** Le caractère a un dessin dans la police incorporée. */
  readonly covers: (codePoint: number) => boolean;
  /** Rendu du PDF (fenêtre Chromium cachée). */
  readonly render: (
    input: {
      readonly title: string;
      readonly state: ManuscriptState;
      readonly images: ReadonlyMap<string, PdfImage>;
      readonly style: ExportStyle;
    },
    signal: AbortSignal,
  ) => Promise<Buffer>;
  /** Relecture dans le worker isolé « pdfcheck » (réponse non vérifiée). */
  readonly check: (request: {
    readonly document: string;
    readonly title: string;
    readonly state: ManuscriptState;
    readonly style: ExportStyle;
  }) => Promise<unknown>;
}

export interface ExportsModuleDependencies {
  readonly manuscripts: ManuscriptStore;
  readonly assets: ExportAssets;
  /** Fenêtre « Enregistrer sous » ; undefined si l'auteur annule. */
  readonly chooseDestination: (
    suggestedName: string,
    format: ExportFormat,
  ) => Promise<string | undefined>;
  /** Génération dans le worker isolé « export » (réponse non vérifiée). */
  readonly generate: (request: unknown) => Promise<unknown>;
  /** Export PDF (L09.02) ; absent : seul le Word est proposé. */
  readonly pdf?: PdfExport | undefined;
  /** Relecture dans le worker isolé « docx » (réponse non vérifiée). */
  readonly analyze: (document: Buffer) => Promise<unknown>;
  /** Dossier des journaux d'exportation (reprise au démarrage). */
  readonly journalDir: string;
  /** Dossiers où l'on n'exporte jamais (espace de travail de l'application). */
  readonly protectedFolders: readonly string[];
  readonly fs?: ExportFileSystem;
  readonly now?: () => Date;
  readonly onEvent?: (event: ExportEvent) => void;
  /** Styles d'exportation globaux (L09.03), rangés dans les réglages de l'application. */
  readonly styles: ExportStyleStore;
}

/** Réglages des styles d'exportation (fichier de l'application). */
export interface ExportStyleStore {
  read(): Promise<ExportStyle>;
  write(style: ExportStyle): Promise<void>;
}

interface Pending {
  readonly format: ExportFormat;
  readonly manuscriptId: string;
  readonly sequence: number;
  readonly title: string;
  readonly state: ManuscriptState;
  /** Styles retenus à la préparation : rapport, génération et vérification. */
  readonly style: ExportStyle;
  readonly report: ExportReport;
  readonly expiresAt: number;
  destination?: { readonly path: string; readonly fingerprint: FileFingerprint | null };
  running?: AbortController | undefined;
}

const APP_CODES: Record<ExportErrorCode, ConstructorParameters<typeof AppError>[0]> = {
  INVALID: 'INVALID',
  BLOCKED: 'FORBIDDEN',
  SOURCE_CHANGED: 'CONFLICT',
  DESTINATION_EXISTS: 'CONFLICT',
  DESTINATION_CHANGED: 'CONFLICT',
  DESTINATION_UNAVAILABLE: 'IO_ERROR',
  PERMISSION: 'IO_ERROR',
  NO_SPACE: 'IO_ERROR',
  LOCKED: 'LOCKED',
  VALIDATION_FAILED: 'IO_ERROR',
  CANCELLED: 'CANCELLED',
  IO_ERROR: 'IO_ERROR',
};

/** Nom proposé : le titre sans les caractères refusés par Windows. */
export function suggestedFileName(title: string, format: ExportFormat = 'docx'): string {
  const cleaned = title
    // eslint-disable-next-line no-control-regex -- caractères de contrôle refusés par Windows
    .replace(/[<>:"/\\|?*\u0000-\u001F]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .replace(/[. ]+$/u, '')
    .trim()
    .slice(0, 120);
  return `${cleaned === '' ? 'Roman' : cleaned}.${format}`;
}

const inside = (folder: string, path: string) => {
  const rel = relative(resolve(folder), resolve(path));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

export function exportsModule(dependencies: ExportsModuleDependencies): ModuleDefinition {
  const { manuscripts } = dependencies;
  const fs = dependencies.fs ?? new NodeExportFileSystem();
  const now = dependencies.now ?? (() => new Date());
  const pending = new Map<string, Pending>();
  const emit = (event: ExportEvent) => dependencies.onEvent?.(event);

  const expire = () => {
    for (const [exportId, entry] of pending) {
      if (entry.expiresAt <= now().getTime() && entry.running === undefined) {
        pending.delete(exportId);
      }
    }
  };

  const take = (exportId: string): Pending => {
    expire();
    const entry = pending.get(exportId);

    if (entry === undefined) {
      throw new AppError('NOT_FOUND', 'Exportation expirée ou inconnue : relancez-la.');
    }

    return entry;
  };

  /** Annexe de la dernière importation Word du roman, s'il y en a une. */
  const lastAnnex = async (manuscriptId: string): Promise<ImportAnnex | undefined> => {
    const imports = (await manuscripts.history(manuscriptId)).filter(
      (revision) => revision.kind === 'import',
    );
    const last = imports.reduce<number | undefined>(
      (latest, revision) =>
        latest === undefined || revision.sequence > latest ? revision.sequence : latest,
      undefined,
    );
    return last === undefined ? undefined : manuscripts.annex(manuscriptId, last);
  };

  /** Images lues depuis les ressources, empreinte vérifiée. */
  const loadImages = async (state: ManuscriptState) =>
    Promise.all(
      exportImages(state).map(async (asset) => {
        const info = dependencies.assets.get(asset);
        let bytes: Buffer;

        try {
          if (info === undefined) throw new Error('ressource absente');
          bytes = await readFile(dependencies.assets.filePath(asset));
        } catch (error) {
          throw toExportError(error, 'SOURCE_CHANGED');
        }

        if (info === undefined || sha256(bytes) !== asset) {
          throw toExportError(new Error('ressource modifiée'), 'SOURCE_CHANGED');
        }

        return { sha256: asset, mediaType: info.mediaType, bytes };
      }),
    );

  /** Validateur indépendant du PDF : relecture par pdf.js dans le worker « pdfcheck ». */
  const validatePdf = (pdf: PdfExport, entry: Pending) => async (document: Buffer) => {
    const parsed = pdfCheckSchema.safeParse(
      await pdf.check({
        document: document.toString('base64'),
        title: entry.title,
        state: entry.state,
        style: entry.style,
      }),
    );
    return parsed.success ? parsed.data.problems : ['READER_REFUSED'];
  };

  /** Validateur indépendant du Word : relecture par le worker « docx ». */
  const validate = (state: ManuscriptState, style: ExportStyle) => async (document: Buffer) => {
    const envelope = await inspectPackage(document);
    const parsed = analysisSchema.safeParse(await dependencies.analyze(document));

    if (!parsed.success) return [...envelope, 'READER_REFUSED'];

    return [
      ...envelope,
      ...compareExport(
        state,
        {
          report: parsed.data.analysis.report,
          manuscript: parsed.data.analysis.manuscripts.final,
        },
        style,
      ),
    ];
  };

  const fail = (format: ExportFormat, error: unknown): never => {
    const failure = toExportError(error);
    emit({ outcome: 'failed', format, code: failure.code });
    throw new AppError(APP_CODES[failure.code], failure.message);
  };

  type LoadedImage = Awaited<ReturnType<typeof loadImages>>[number];

  /** Word : génération dans le worker isolé « export ». */
  const generateDocx = async (entry: Pending, images: readonly LoadedImage[]) => {
    const generated = generatedSchema.safeParse(
      await dependencies.generate({
        title: entry.title,
        state: entry.state,
        style: entry.style,
        images: images.map((image) => ({
          sha256: image.sha256,
          mediaType: image.mediaType,
          data: image.bytes.toString('base64'),
        })),
      }),
    );

    if (!generated.success) throw toExportError(new Error('réponse invalide'));
    if (!generated.data.ok) {
      const code = generated.data.code === 'BLOCKED' ? 'BLOCKED' : 'IO_ERROR';
      throw toExportError(new Error(generated.data.code), code);
    }

    return Buffer.from(generated.data.document, 'base64');
  };

  /** PDF : rendu par la fenêtre Chromium cachée. */
  const renderPdf = async (
    entry: Pending,
    images: readonly LoadedImage[],
    signal: AbortSignal,
  ): Promise<Buffer> => {
    const pdf = dependencies.pdf;

    if (pdf === undefined) throw toExportError(new Error('PDF indisponible'), 'INVALID');

    try {
      return await pdf.render(
        {
          title: entry.title,
          state: entry.state,
          images: new Map(images.map((image) => [image.sha256, image])),
          style: entry.style,
        },
        signal,
      );
    } catch (error) {
      if (signal.aborted) throw toExportError(error, 'CANCELLED');
      const code = (error as { code?: unknown } | undefined)?.code;
      throw toExportError(
        error,
        code === 'BLOCKED' || code === 'SOURCE_CHANGED' ? code : 'IO_ERROR',
      );
    }
  };

  return {
    id: 'exports',
    commands: [
      defineCommand({
        name: 'exports:prepare',
        mutates: false,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          format: z.enum(['docx', 'pdf']).default('docx'),
        }),
        async handle({ manuscriptId, format }) {
          expire();
          const pdf = dependencies.pdf;

          if (format === 'pdf' && pdf === undefined) {
            throw new AppError('INVALID', 'Export PDF indisponible.');
          }

          const style = await dependencies.styles.read();
          const snapshot = await manuscripts.head(manuscriptId);
          const report = exportReport(snapshot.state, await lastAnnex(manuscriptId), {
            format,
            ...(format === 'pdf' && pdf !== undefined ? { covers: pdf.covers } : {}),
          });
          const exportId = randomUUID();

          pending.set(exportId, {
            format,
            manuscriptId,
            sequence: snapshot.revision.sequence,
            title: snapshot.title,
            state: snapshot.state,
            style,
            report,
            expiresAt: now().getTime() + EXPORT_TTL_MS,
          });

          return { exportId, title: snapshot.title, report, expiresInMs: EXPORT_TTL_MS };
        },
      }),
      defineCommand({
        name: 'exports:chooseDestination',
        mutates: false,
        payload: z.strictObject({ exportId: uuidSchema }),
        async handle({ exportId }) {
          const entry = take(exportId);
          const chosen = await dependencies.chooseDestination(
            suggestedFileName(entry.title, entry.format),
            entry.format,
          );

          if (chosen === undefined) {
            throw new AppError('CANCELLED', 'Choix du fichier annulé.');
          }

          const extension = `.${entry.format}`;
          const path =
            extname(chosen).toLowerCase() === extension ? chosen : `${chosen}${extension}`;

          if (dependencies.protectedFolders.some((folder) => inside(folder, path))) {
            throw new AppError(
              'INVALID',
              'Choisissez un dossier hors de l’espace de travail de Roman Studio.',
            );
          }

          let fingerprint: FileFingerprint | null;

          try {
            if (!(await fs.exists(dirname(path))))
              throw toExportError(new Error(), 'DESTINATION_UNAVAILABLE');
            fingerprint = await fs.fingerprint(path);
          } catch (error) {
            const failure = toExportError(error);
            throw new AppError(APP_CODES[failure.code], failure.message);
          }

          entry.destination = { path, fingerprint };
          return { name: basename(path), exists: fingerprint !== null };
        },
      }),
      defineCommand({
        name: 'exports:confirm',
        mutates: false,
        // Hors file : l'enregistrement du texte et « Annuler » restent possibles pendant l'export.
        queued: false,
        payload: z.strictObject({ exportId: uuidSchema, replace: z.boolean() }),
        async handle({ exportId, replace }) {
          const entry = take(exportId);
          const started = now().getTime();

          if (entry.running !== undefined) {
            throw new AppError('CONFLICT', 'Exportation déjà en cours.');
          }

          if (!entry.report.exportable) {
            return fail(entry.format, toExportError(new Error(), 'BLOCKED'));
          }

          const destination = entry.destination;

          if (destination === undefined) {
            throw new AppError('INVALID', 'Choisissez d’abord le fichier de destination.');
          }

          const controller = new AbortController();
          entry.running = controller;

          try {
            // La version exportée est celle du rapport : un roman modifié entre-temps est refusé.
            if ((await manuscripts.head(entry.manuscriptId)).revision.sequence !== entry.sequence) {
              throw toExportError(new Error('version changée'), 'SOURCE_CHANGED');
            }

            const images = await loadImages(entry.state);
            const bytes =
              entry.format === 'pdf'
                ? await renderPdf(entry, images, controller.signal)
                : await generateDocx(entry, images);

            if (bytes.length === 0 || bytes.length > EXPORT_MAX_BYTES) {
              throw toExportError(new Error('taille'), 'VALIDATION_FAILED');
            }

            const result = await publishExport({
              id: exportId,
              destination: destination.path,
              bytes,
              replace,
              expectedDestination: destination.fingerprint,
              journalDir: dependencies.journalDir,
              validate:
                entry.format === 'pdf' && dependencies.pdf !== undefined
                  ? validatePdf(dependencies.pdf, entry)
                  : validate(entry.state, entry.style),
              fs,
              control: { signal: controller.signal },
            });

            pending.delete(exportId);
            emit({
              outcome: 'published',
              format: entry.format,
              bytes: result.bytes,
              chapters: entry.report.counts.chapters,
              images: images.length,
              replaced: result.replaced,
              durationMs: now().getTime() - started,
            });

            return {
              name: basename(destination.path),
              bytes: result.bytes,
              replaced: result.replaced,
            };
          } catch (error) {
            return fail(entry.format, error);
          } finally {
            entry.running = undefined;
          }
        },
      }),
      defineCommand({
        name: 'exports:cancel',
        mutates: false,
        payload: z.strictObject({ exportId: uuidSchema }),
        handle({ exportId }) {
          const entry = pending.get(exportId);

          // Une exportation en cours s'arrête au prochain point sûr ; rien n'est publié.
          entry?.running?.abort();
          pending.delete(exportId);
          return Promise.resolve({ cancelled: entry !== undefined });
        },
      }),
      defineCommand({
        name: 'exports:style',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          return { style: await dependencies.styles.read(), defaults: DEFAULT_STYLE };
        },
      }),
      defineCommand({
        name: 'exports:setStyle',
        mutates: false,
        payload: z.strictObject({ style: exportStyleSchema }),
        async handle({ style }) {
          try {
            await dependencies.styles.write(style);
          } catch {
            throw new AppError(
              'IO_ERROR',
              'Les réglages d’exportation n’ont pas pu être enregistrés.',
            );
          }

          return { style };
        },
      }),
    ],
  };
}
