import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import {
  AssetStore,
  migrateDatabase,
  migrations,
  openDatabase,
  SourceStore,
  SqliteImportStore,
  SqliteManuscriptStore,
  type Migration,
} from '@roman-studio/database';
import { createRsBlock } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import type { WorkspaceLayout } from '../../src/workspace.ts';

/**
 * Espace de travail fictif (L08.03) : un roman, deux images (l'une liée,
 * l'autre inutilisée), un document Word importé. Données fictives
 * uniquement, dans un dossier temporaire préfixé « rs-poc ».
 */

export const PROJECT = '10000000-0000-4000-8000-000000000081';
export const MANUSCRIPT = '20000000-0000-4000-8000-000000000082';
const CHAPTER = '30000000-0000-4000-8000-000000000083';
const SCENE = '40000000-0000-4000-8000-000000000084';
const BLOCK = '50000000-0000-4000-8000-000000000085';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function stateWith(text: string): ManuscriptState {
  return {
    chapters: [
      {
        id: CHAPTER,
        title: 'Chapitre fictif',
        scenes: [
          {
            id: SCENE,
            title: 'Scène du phare',
            status: 'draft',
            blocks: [
              createRsBlock(BLOCK, {
                type: 'paragraph',
                content: [{ type: 'text', text }],
              }),
            ],
          },
        ],
      },
    ],
  };
}

export interface FictiveWorkspace {
  readonly root: string;
  readonly layout: WorkspaceLayout;
  readonly destination: string;
  readonly runtime: string;
  readonly database: DatabaseSync;
  readonly store: SqliteManuscriptStore;
  readonly assetStore: AssetStore;
  /** Empreintes des deux images et du document importé. */
  readonly files: { readonly images: readonly string[]; readonly source: string };
  /** Nouvelle version du roman avec ce texte. */
  edit(text: string): Promise<void>;
  /** Texte de la version publiée. */
  text(): Promise<string>;
  dispose(): void;
}

async function inTransaction(database: DatabaseSync, work: () => Promise<unknown>) {
  database.exec('BEGIN');

  try {
    await work();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function textOf(state: ManuscriptState): string {
  const block = state.chapters[0]?.scenes[0]?.blocks[0];
  const node = block?.node as { content?: { text?: string }[] } | undefined;
  return node?.content?.[0]?.text ?? '';
}

export async function fictiveWorkspace(
  options: {
    readonly imageBytes?: number;
    /** Migrations appliquées : un schéma plus ancien que l'actuel (L08.05). */
    readonly migrations?: readonly Migration[];
  } = {},
): Promise<FictiveWorkspace> {
  const root = mkdtempSync(join(tmpdir(), 'rs-poc-l08-backup-'));
  const folder = join(root, 'Roman Studio');
  const layout: WorkspaceLayout = {
    database: join(folder, 'roman-studio.db'),
    assets: join(folder, 'ressources'),
    sources: join(folder, 'sources'),
  };
  mkdirSync(folder, { recursive: true });

  const database = openDatabase(layout.database);
  migrateDatabase(database, options.migrations ?? migrations);
  const store = new SqliteManuscriptStore(database);
  const assetStore = new AssetStore(database, layout.assets);
  const at = '2026-12-01T10:00:00.000Z';

  await inTransaction(database, () =>
    store.createProject({ id: PROJECT, title: 'Roman fictif', now: at }),
  );
  await inTransaction(database, () =>
    store.createManuscript({ id: MANUSCRIPT, projectId: PROJECT, title: 'Roman fictif', now: at }),
  );

  let sequence = 1;
  const edit = async (text: string) => {
    await inTransaction(database, () =>
      store.commit({
        manuscriptId: MANUSCRIPT,
        expectedSequence: sequence,
        kind: 'edit',
        commandId: undefined,
        message: 'Modification',
        state: stateWith(text),
        now: new Date().toISOString(),
      }),
    );
    sequence += 1;
  };

  await edit('Le phare de l’île fictive veille sur la baie.');

  // Deux images : l'une liée au roman, l'autre inutilisée (gardée quand même).
  const size = options.imageBytes ?? 2048;
  const images: string[] = [];

  for (let index = 0; index < 2; index += 1) {
    const imported = await assetStore.importBytes(
      Buffer.concat([PNG, randomBytes(Math.max(16, size - PNG.length))]),
    );
    images.push(imported.sha256);
  }

  await inTransaction(database, async () => {
    assetStore.link(MANUSCRIPT, images[0] ?? '');
  });

  // Document Word importé (contenu fictif : la copie n'est pas relue ici).
  const sources = new SourceStore(layout.sources);
  const document = Buffer.concat([Buffer.from('PK fictif '), randomBytes(512)]);
  const staged = sources.stage(document);
  sources.commit(staged.stagingId, staged.sha256);
  const head = await store.head(MANUSCRIPT);
  await inTransaction(database, async () => {
    new SqliteImportStore(database).record({
      manuscriptId: MANUSCRIPT,
      projectId: PROJECT,
      revisionId: head.revision.revisionId,
      sourceSha256: staged.sha256,
      sourceName: 'roman-fictif.docx',
      sourceSize: document.length,
      trackedChanges: 'none',
      report: { fictif: true },
      importedAt: at,
    });
  });

  return {
    root,
    layout,
    destination: join(folder, 'Sauvegardes'),
    runtime: join(root, 'donnees', 'sauvegarde'),
    database,
    store,
    assetStore,
    files: { images, source: staged.sha256 },
    edit,
    text: async () => textOf((await store.head(MANUSCRIPT)).state),
    dispose: () => {
      if (database.isOpen) {
        database.close();
      }
      rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
