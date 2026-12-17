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

import { assetsModule } from '../../src/main/assetsModule.ts';
import { FileTokenStore } from '../../src/main/fileTokens.ts';
import { importsModule, type ImportsModuleDependencies } from '../../src/main/importsModule.ts';
import { analyzeRequest } from '../../src/worker/docx.ts';

/**
 * Application d'essai de l'importation Word (L07.02) : base réelle,
 * bus de commandes, modules manuscripts, assets et imports. L'analyse
 * passe par le même code que le worker isolé, dans le processus d'essai.
 */
export interface ImportsApp {
  readonly invoke: (
    command: string,
    payload: unknown,
    expectedRevision?: number,
  ) => Promise<Record<string, unknown>>;
  readonly data: <T>(command: string, payload: unknown) => Promise<T>;
  readonly choose: (path: string | undefined) => void;
  readonly sources: SourceStore;
  readonly imports: SqliteImportStore;
  readonly assets: AssetStore;
  readonly count: (sql: string) => number;
  readonly close: () => void;
}

export function openImportsApp(
  directory: string,
  options: Pick<ImportsModuleDependencies, 'checkpoint' | 'now'> & {
    analyze?: (document: Buffer) => Promise<unknown>;
  } = {},
): ImportsApp {
  const database = openDatabase(join(directory, 'roman-studio.db'));
  migrateDatabase(database, migrations);
  const sources = new SourceStore(join(directory, 'sources'));
  const imports = new SqliteImportStore(database);
  const assets = new AssetStore(database, join(directory, 'ressources'));
  const tokens = new FileTokenStore();
  const manuscripts = new SqliteManuscriptStore(database);
  let chosen: string | undefined;

  const registry = new ModuleRegistry();
  registry.register(manuscriptsModule(manuscripts));
  registry.register(
    assetsModule({ store: assets, tokens, chooseImage: () => Promise.resolve(undefined) }),
  );
  registry.register(
    importsModule({
      tokens,
      chooseDocument: () => Promise.resolve(chosen),
      analyze:
        options.analyze ??
        ((document) =>
          analyzeRequest(JSON.parse(JSON.stringify({ document: document.toString('base64') })))),
      sources,
      assets,
      manuscripts,
      imports,
      ...(options.checkpoint === undefined ? {} : { checkpoint: options.checkpoint }),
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
    sources,
    imports,
    assets,
    count: (sql) => Number(Object.values(database.prepare(sql).get() ?? {})[0] ?? 0),
    close: () => {
      database.close();
    },
  };
}
