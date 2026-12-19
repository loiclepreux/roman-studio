import { join } from 'node:path';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import {
  AssetStore,
  migrateDatabase,
  migrations,
  openDatabase,
  SourceStore,
  SqliteIdempotencyStore,
  SqliteImportStore,
  SqliteManuscriptStore,
  SqliteUnitOfWork,
} from '@roman-studio/database';
import { manuscriptsModule } from '@roman-studio/writing';

import {
  exportsModule,
  type ExportEvent,
  type ExportsModuleDependencies,
} from '../../src/main/exportsModule.ts';
import { FileExportStyleStore } from '../../src/main/exportStyles.ts';
import { FileTokenStore } from '../../src/main/fileTokens.ts';
import { importsModule } from '../../src/main/importsModule.ts';
import { analyzeRequest } from '../../src/worker/docx.ts';
import { exportRequest } from '../../src/worker/export.ts';
import { checkRequest } from '../../src/worker/pdfCheck.ts';
import { buildPdfHtml, loadPdfFonts } from '@roman-studio/export/pdf';
import { renderHtml } from '../../../../packages/export/tests/fixtures/renderPdf.ts';

/**
 * Application d'essai de l'exportation Word (L09.01) : base réelle, bus de
 * commandes, modules manuscripts, imports et exports. Génération et
 * relecture passent par le même code que les workers isolés, dans le
 * processus d'essai (le PDF est rendu par Electron lancé à part) ; la
 * fenêtre « Enregistrer sous » est simulée.
 */
export interface ExportsApp {
  readonly invoke: (
    command: string,
    payload: unknown,
    expectedRevision?: number,
  ) => Promise<Record<string, unknown>>;
  readonly data: <T>(command: string, payload: unknown) => Promise<T>;
  /** Prochain fichier « choisi » dans la fenêtre du système (undefined : annulé). */
  readonly choose: (path: string | undefined) => void;
  /** Document Word fictif « choisi » pour l'importation. */
  readonly chooseImport: (path: string) => void;
  readonly assets: AssetStore;
  readonly events: ExportEvent[];
  readonly suggested: string[];
  readonly workspace: string;
  readonly journalDir: string;
  /** Fichier des styles d'exportation (L09.03). */
  readonly styleFile: string;
  readonly close: () => void;
}

const viaJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));
const fonts = loadPdfFonts();

export function openExportsApp(
  directory: string,
  options: Partial<
    Pick<ExportsModuleDependencies, 'generate' | 'analyze' | 'fs' | 'now' | 'pdf'>
  > = {},
): ExportsApp {
  const workspace = join(directory, 'Roman Studio');
  const database = openDatabase(join(workspace, 'roman-studio.db'));
  migrateDatabase(database, migrations);
  const assets = new AssetStore(database, join(workspace, 'ressources'));
  const manuscripts = new SqliteManuscriptStore(database);
  const tokens = new FileTokenStore();
  const events: ExportEvent[] = [];
  const suggested: string[] = [];
  const journalDir = join(directory, 'userData', 'exportation');
  const styleFile = join(directory, 'userData', 'reglages-export.json');
  let chosen: string | undefined;
  let chosenImport: string | undefined;

  const registry = new ModuleRegistry();
  registry.register(manuscriptsModule(manuscripts));
  registry.register(
    importsModule({
      tokens,
      chooseDocument: () => Promise.resolve(chosenImport),
      analyze: (document) => analyzeRequest(viaJson({ document: document.toString('base64') })),
      sources: new SourceStore(join(workspace, 'sources')),
      assets,
      manuscripts,
      imports: new SqliteImportStore(database),
    }),
  );
  registry.register(
    exportsModule({
      manuscripts,
      assets,
      chooseDestination: (name) => {
        suggested.push(name);
        return Promise.resolve(chosen);
      },
      generate: options.generate ?? ((request) => exportRequest(viaJson(request))),
      // PDF : rendu par Electron lancé à part, relecture par le code du worker « pdfcheck ».
      pdf:
        'pdf' in options
          ? options.pdf
          : {
              covers: (codePoint) => fonts.covers(codePoint),
              render: (input) => renderHtml(buildPdfHtml({ ...input, fonts })),
              check: (request) => checkRequest(viaJson(request)),
            },
      analyze:
        options.analyze ??
        ((document) => analyzeRequest(viaJson({ document: document.toString('base64') }))),
      journalDir,
      protectedFolders: [workspace],
      styles: new FileExportStyleStore(styleFile),
      onEvent: (event) => events.push(event),
      ...(options.fs === undefined ? {} : { fs: options.fs }),
      ...(options.now === undefined ? {} : { now: options.now }),
    }),
  );
  const bus = new CommandBus(registry, {
    idempotency: new SqliteIdempotencyStore(database),
    journal: new MemoryJournal(),
    unitOfWork: new SqliteUnitOfWork(database),
  });

  let sequence = 0;
  const invoke = async (command: string, payload: unknown, expectedRevision?: number) => {
    sequence += 1;
    const suffix = (Date.now() * 1000 + sequence).toString(16).slice(-12).padStart(12, '0');
    return (await bus.dispatch(command, {
      requestId: `11111111-1111-4111-8111-${suffix}`,
      commandId: `22222222-2222-4222-8222-${suffix}`,
      payload,
      ...(expectedRevision === undefined ? {} : { expectedRevision }),
    })) as Record<string, unknown>;
  };

  return {
    invoke,
    data: async <T>(command: string, payload: unknown) => {
      const response = await invoke(command, payload);

      if (response['ok'] !== true) {
        throw new Error(`${command} : ${JSON.stringify(response['error'])}`);
      }

      return response['data'] as T;
    },
    choose: (path) => {
      chosen = path;
    },
    chooseImport: (path) => {
      chosenImport = path;
    },
    assets,
    events,
    suggested,
    workspace,
    journalDir,
    styleFile,
    close: () => {
      database.close();
    },
  };
}
