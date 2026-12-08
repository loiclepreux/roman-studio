/**
 * CORPUS-023 — 10 scénarios transactionnels × 10 (CRIT-161 à 172).
 * Chaque échec doit laisser la base et les ressources strictement
 * inchangées et la préparation de nouveau en attente de confirmation.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { FaultyFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { corpusImages, corpusMinimal } from '../fixtures/generators/corpus.ts';
import { isImportError } from '../src/errors.ts';
import { readJournal } from '../src/lifecycle.ts';
import { cancelImport } from '../src/prepare.ts';
import { sha256 as packageSha } from '../src/prepare.ts';
import {
  REPETITIONS,
  confirm,
  databaseState,
  listTree,
  prepare,
  withSandbox,
  writeDocument,
  type Sandbox,
} from './helpers.ts';
import * as nodeFs from 'node:fs';

const results: Record<string, number> = {};
const done = (id: string): void => {
  results[id] = (results[id] ?? 0) + 1;
};

async function failsCleanly(
  sandbox: Sandbox,
  importId: string,
  action: () => Promise<unknown>,
  code: string,
): Promise<void> {
  const before = databaseState(sandbox.database);
  const assetsBefore = listTree(nodeFs, join(sandbox.workspace, 'assets'));
  const error = await action().then(
    () => null,
    (failure: unknown) => failure,
  );
  expect(isImportError(error) ? error.code : error).toBe(code);
  expect(databaseState(sandbox.database)).toBe(before); // CRIT-162, 171
  expect(listTree(nodeFs, join(sandbox.workspace, 'assets'))).toEqual(assetsBefore); // CRIT-169
  expect((await readJournal(sandbox.fs, join(sandbox.runtime, 'imports', importId))).state).toBe(
    'AWAITING_CONFIRMATION',
  );
}

describe(`CORPUS-023 — transactions (10 × ${String(REPETITIONS)})`, () => {
  test('TRX-001 confirmation normale', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusImages(71));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        const result = await confirm(sandbox, prepared.importId);
        const head = new RevisionService(sandbox.database).readHead(result.manuscriptId);
        expect(head.sequence).toBe(1); // CRIT-168 : révision initiale
        expect(result.assets).toBe(30);
        expect(
          Number(
            sandbox.database
              .prepare('SELECT COUNT(*) AS n FROM import_assets WHERE import_id = ?')
              .get(prepared.importId)?.['n'],
          ),
        ).toBe(30);
        expect(existsSync(prepared.directory)).toBe(false); // CRIT-166
        done('TRX-001');
      }
    });
  });

  test('TRX-002 annulation volontaire', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusMinimal(72));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const before = databaseState(sandbox.database);
        const prepared = await prepare(sandbox, source);
        await cancelImport(sandbox.fs, sandbox.runtime, prepared.importId);
        expect(existsSync(prepared.directory)).toBe(false);
        expect(databaseState(sandbox.database)).toBe(before); // CRIT-165
        done('TRX-002');
      }
    });
  });

  test('TRX-003 refus après lecture du rapport', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusMinimal(73));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        expect(prepared.report.activationAllowed).toBe(true); // rapport disponible avant confirmation (CRIT-160)
        await failsCleanly(
          sandbox,
          prepared.importId,
          () => confirm(sandbox, prepared.importId, { confirm: false }),
          'NOT_CONFIRMED',
        ); // CRIT-164
        await cancelImport(sandbox.fs, sandbox.runtime, prepared.importId);
        done('TRX-003');
      }
    });
  });

  test('TRX-004 RS-DOC invalide', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusMinimal(74));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        // Paquet altéré avec empreinte recalculée : seule la validation RS-DOC peut le refuser.
        const path = join(prepared.directory, 'package.json');
        const pkg = JSON.parse(readFileSync(path, 'utf8')) as {
          variants: {
            final: { manuscript: { chapters: { scenes: { blocks: { node: unknown }[] }[] }[] } };
          };
        };
        const block = pkg.variants.final.manuscript.chapters[0]?.scenes[0]?.blocks[0];
        if (block) block.node = { type: 'heading', attrs: { level: 9 } };
        const json = JSON.stringify(pkg);
        writeFileSync(path, json);
        const journalPath = join(prepared.directory, 'state.json');
        const journal = JSON.parse(readFileSync(journalPath, 'utf8')) as Record<string, unknown>;
        writeFileSync(journalPath, JSON.stringify({ ...journal, packageSha256: packageSha(json) }));
        await failsCleanly(
          sandbox,
          prepared.importId,
          () => confirm(sandbox, prepared.importId),
          'INVALID_RSDOC',
        ); // CRIT-146
        done('TRX-004');
      }
    });
  });

  test('TRX-005 échec de création du manuscrit', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusImages(75));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        new ProjectService(sandbox.database).trashProject(sandbox.projectId);
        await failsCleanly(
          sandbox,
          prepared.importId,
          () => confirm(sandbox, prepared.importId),
          'TRANSACTION_FAILED',
        );
        new ProjectService(sandbox.database).restoreProject(sandbox.projectId);
        done('TRX-005');
      }
    });
  });

  test('TRX-006 échec de création de la révision initiale', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusImages(76));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        sandbox.database.exec(
          "CREATE TEMP TRIGGER panne_revision BEFORE INSERT ON revisions BEGIN SELECT RAISE(ABORT, 'panne simulée'); END;",
        );
        await failsCleanly(
          sandbox,
          prepared.importId,
          () => confirm(sandbox, prepared.importId),
          'TRANSACTION_FAILED',
        );
        sandbox.database.exec('DROP TRIGGER panne_revision');
        done('TRX-006');
      }
    });
  });

  test('TRX-007 échec d’enregistrement des ressources', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusImages(77));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        // Trois ressources écrites, puis panne d'écriture : retrait obligatoire des trois.
        let writes = 0;
        const faulty = new FaultyFileSystem();
        const write = faulty.writeFileAtomic.bind(faulty);
        faulty.writeFileAtomic = async (path, data) => {
          if (/assets[\\/]images[\\/]/u.test(path) && (writes += 1) > 3)
            throw Object.assign(new Error('EIO simulée'), { code: 'EIO' });
          return write(path, data);
        };
        await failsCleanly(
          sandbox,
          prepared.importId,
          () => confirm({ ...sandbox, fs: faulty }, prepared.importId),
          'IO_ERROR',
        );
        done('TRX-007');
      }
    });
  });

  test('TRX-008 échec SQLite', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusImages(78));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        sandbox.database.exec(
          "CREATE TEMP TRIGGER panne_import BEFORE INSERT ON import_assets WHEN (SELECT COUNT(*) FROM import_assets WHERE import_id = NEW.import_id) >= 10 BEGIN SELECT RAISE(ABORT, 'SQLITE panne simulée'); END;",
        );
        await failsCleanly(
          sandbox,
          prepared.importId,
          () => confirm(sandbox, prepared.importId),
          'TRANSACTION_FAILED',
        );
        sandbox.database.exec('DROP TRIGGER panne_import');
        done('TRX-008');
      }
    });
  });

  test('TRX-009 projet contenant des manuscrits existants', async () => {
    await withSandbox(async (sandbox) => {
      const projects = new ProjectService(sandbox.database);
      const existing = projects.createManuscript(sandbox.projectId, 'Manuscrit existant', {
        chapters: [
          {
            title: 'Un',
            scenes: [
              {
                title: '',
                blocks: [
                  {
                    node: {
                      type: 'paragraph',
                      content: [{ type: 'text', text: 'Texte existant.' }],
                    },
                  },
                ],
              },
            ],
          },
        ],
      });
      const revisions = new RevisionService(sandbox.database);
      const reference = JSON.stringify(revisions.readHead(existing.manuscript.id));
      const source = writeDocument(sandbox, 'roman.docx', corpusMinimal(79));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        await confirm(sandbox, prepared.importId);
        expect(JSON.stringify(revisions.readHead(existing.manuscript.id))).toBe(reference); // CRIT-171
        done('TRX-009');
      }
      expect(projects.listManuscripts(sandbox.projectId)).toHaveLength(REPETITIONS + 1);
    });
  });

  test('TRX-010 importation répétée', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', corpusImages(80));
      const texts = new Set<string>();
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await prepare(sandbox, source);
        const result = await confirm(sandbox, prepared.importId);
        const head = new RevisionService(sandbox.database).readHead(result.manuscriptId);
        texts.add(
          JSON.stringify(
            head.chapters.map((chapter) =>
              chapter.scenes.map((scene) => scene.blocks.map((block) => block.text)),
            ),
          ),
        );
        // Une seconde confirmation de la même préparation est impossible.
        await expect(confirm(sandbox, prepared.importId)).rejects.toMatchObject({
          code: 'NOT_FOUND',
        });
        done('TRX-010');
      }
      expect(texts.size).toBe(1);
      expect(
        Number(sandbox.database.prepare('SELECT COUNT(*) AS n FROM imports').get()?.['n']),
      ).toBe(REPETITIONS);
    });
  });

  test(`CRIT-172 — 10 scénarios × ${String(REPETITIONS)} conformes`, () => {
    expect(Object.keys(results)).toHaveLength(10);
    expect(Object.values(results).every((value) => value === REPETITIONS)).toBe(true);
  });
});
