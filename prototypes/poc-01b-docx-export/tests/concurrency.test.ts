/**
 * CONC-001 à CONC-010 (10 répétitions) : isolation et cohérence, sans
 * écrasement non autorisé ni modification imputable à l'exportateur.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import {
  createWorkspace,
  openWorkspaceDatabase,
} from '../../poc-05-backup/src/workspace/workspace.ts';
import { recoverExports } from '../src/recovery.ts';
import { confirmExport, prepareExport } from '../src/service.ts';
import {
  ORIGINAL,
  REPETITIONS,
  confirmOn,
  journalOf,
  locks,
  outputFiles,
  prepareOn,
  sha,
  station,
  targetBytes,
} from './campaign.ts';
import { withBench, type Bench } from './helpers.ts';

const fs = new NodeFileSystem();

async function repeat(operation: (index: number) => Promise<void>): Promise<void> {
  for (let index = 0; index < REPETITIONS; index += 1) await operation(index);
}

const paragraph = (
  text: string,
): { node: { type: 'paragraph'; content: { type: 'text'; text: string }[] } } => ({
  node: { type: 'paragraph', content: [{ type: 'text', text }] },
});

/** Manuscrit réel dans une base d'espace de travail (POC-03A / POC-05). */
async function manuscript(bench: Bench) {
  (await createWorkspace(fs, join(bench.root, 'espace'))).close();
  const workspace = join(bench.root, 'espace');
  const database = openWorkspaceDatabase(workspace);
  const projectId = new ProjectService(database).createProject('Projet fictif').id;
  const created = new ProjectService(database).createManuscript(projectId, 'Roman fictif', {
    chapters: [
      {
        title: 'Chapitre 1',
        scenes: [
          {
            title: '',
            blocks: [
              paragraph('Texte de la révision exportée.'),
              paragraph('Deuxième paragraphe.'),
            ],
          },
        ],
      },
    ],
  });
  return {
    workspace,
    database,
    projectId,
    manuscriptId: created.manuscript.id,
    revisionId: created.revision.revisionId,
  };
}

describe('Concurrence', () => {
  it('CONC-001 : deux exportations vers une même destination', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const [first, second] = [await prepareOn(item), await prepareOn(item)];
        const results = await Promise.allSettled([confirmOn(item, first), confirmOn(item, second)]);
        const fulfilled = results.filter((result) => result.status === 'fulfilled');
        expect(fulfilled.length).toBe(1);
        const rejected = results.find((result) => result.status === 'rejected');
        expect(['LOCKED', 'DESTINATION_CHANGED']).toContain(
          (rejected?.reason as { code?: string } | undefined)?.code,
        );
        const winner = fulfilled[0]?.value;
        expect(sha(readFileSync(item.target))).toBe(winner?.sha256);
        expect(outputFiles(item)).toEqual([item.name]);
        expect(locks(item)).toEqual([]);
      }),
    );
  });

  it('CONC-002 : deux exportations vers des destinations distinctes', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const a = station(bench, { name: 'a.docx' });
        const b = { ...a, name: 'b.docx', target: join(a.output, 'b.docx') };
        const [pa, pb] = [await prepareOn(a), await prepareOn(b)];
        const [ra, rb] = await Promise.all([confirmOn(a, pa), confirmOn(b, pb)]);
        expect(sha(readFileSync(a.target))).toBe(ra.sha256);
        expect(sha(readFileSync(b.target))).toBe(rb.sha256);
        expect(outputFiles(a)).toEqual(['a.docx', 'b.docx']);
      }),
    );
  });

  for (const [rule, when] of [
    ['CONC-003', 'pendant'],
    ['CONC-004', 'avant'],
  ] as const) {
    it(`${rule} : nouvelle révision du manuscrit ${when} l’exportation`, async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const project = await manuscript(bench);
          try {
            const output = join(bench.root, 'sorties');
            await fs.mkdir(output);
            const prepared = await prepareExport({
              fs,
              runtime: join(bench.root, 'runtime'),
              workspace: project.workspace,
              allowedRoots: [output],
              source: {
                database: project.database,
                projectId: project.projectId,
                manuscriptId: project.manuscriptId,
                revisionId: project.revisionId,
              },
              destination: { directory: output, name: 'roman.docx' },
            });
            const edit = (): void => {
              new RevisionService(project.database).commit(
                project.manuscriptId,
                { expectedRevisionId: project.revisionId, kind: 'edit' },
                {
                  chapters: [
                    {
                      title: 'Chapitre 1',
                      scenes: [
                        { title: '', blocks: [paragraph('Texte modifié après l’analyse.')] },
                      ],
                    },
                  ],
                },
              );
            };
            if (when === 'avant') edit();
            const result = await confirmExport({
              fs,
              runtime: join(bench.root, 'runtime'),
              workspace: project.workspace,
              allowedRoots: [output],
              exportId: prepared.exportId,
              token: prepared.report.confirmationToken,
              database: project.database,
              onState: (state) =>
                when === 'pendant' && state === 'GENERATING' ? edit() : undefined,
            });
            const main = streamsOf(
              (await analyzeDocx(result.path, IMPORT_LIMITS)).variants.final,
            ).main;
            expect(main).toContain('Texte de la révision exportée.');
            expect(main.join('\n')).not.toContain('Texte modifié');
            expect(
              new RevisionService(project.database).listRevisions(project.manuscriptId).length,
            ).toBe(2);
          } finally {
            project.database.close();
          }
        }),
      );
    });
  }

  it('CONC-005 : modification externe de la destination', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench, { existing: true });
        const prepared = await prepareOn(item);
        const external = Buffer.from('version enregistrée par un autre logiciel');
        await expect(
          confirmOn(item, prepared, {
            overwrite: true,
            onState: (state) =>
              state === 'VALIDATING' ? writeFileSync(item.target, external) : undefined,
          }),
        ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
        expect(targetBytes(item)).toEqual(external);
        expect(outputFiles(item)).toEqual([item.name]);
      }),
    );
  });

  it('CONC-006 : verrouillage externe de la destination', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench, { existing: true });
        const prepared = await prepareOn(item);
        await expect(
          confirmOn(item, prepared, {
            overwrite: true,
            onState: (state) =>
              state === 'GENERATING'
                ? writeFileSync(join(item.output, `~$${item.name}`), 'verrou')
                : undefined,
          }),
        ).rejects.toMatchObject({ code: 'LOCKED' });
        expect(targetBytes(item)).toEqual(ORIGINAL);
        expect(outputFiles(item)).toEqual([item.name, `~$${item.name}`].sort());
        expect(locks(item)).toEqual([]);
      }),
    );
  });

  it('CONC-007 : annulation concurrente (refusée pendant la publication)', async () => {
    await repeat((index) =>
      withBench(async (bench) => {
        const existing = index % 2 === 1;
        const item = station(bench, { existing });
        const cancelled = await prepareOn(item);
        const controller = new AbortController();
        await expect(
          confirmOn(item, cancelled, {
            overwrite: existing,
            signal: controller.signal,
            onState: (state) => (state === 'GENERATING' ? controller.abort() : undefined),
          }),
        ).rejects.toMatchObject({ code: 'CANCELLED' });
        expect((await journalOf(item, cancelled.exportId)).state).toBe('CANCELLED');
        expect(existing ? targetBytes(item) : null).toEqual(existing ? ORIGINAL : null);
        expect(outputFiles(item)).toEqual(existing ? [item.name] : []);
        // Annulation demandée pendant la publication : sans effet, état final cohérent.
        const late = await prepareOn(item);
        const lateController = new AbortController();
        const result = await confirmOn(item, late, {
          overwrite: existing,
          signal: lateController.signal,
          onState: (state) => (state === 'PUBLISHING' ? lateController.abort() : undefined),
        });
        expect((await journalOf(item, late.exportId)).state).toBe('COMPLETED');
        expect(sha(readFileSync(item.target))).toBe(result.sha256);
      }),
    );
  });

  it('CONC-008 : récupération concurrente d’une exportation en cours', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const prepared = await prepareOn(item);
        let recovered: unknown[] = ['non exécutée'];
        const result = await confirmOn(item, prepared, {
          onState: (state) => {
            if (state === 'VALIDATING')
              void recoverExports(fs, item.runtime).then((actions) => (recovered = actions));
          },
        });
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(recovered).toEqual([]);
        expect(sha(readFileSync(item.target))).toBe(result.sha256);
        expect((await journalOf(item, prepared.exportId)).state).toBe('COMPLETED');
      }),
    );
  });

  it('CONC-009 : exportations de projets distincts', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const a = station(bench, { name: 'projet-a.docx', seed: 71 });
        const b = { ...station(bench, { name: 'projet-b.docx', seed: 72 }) };
        const [pa, pb] = [await prepareOn(a), await prepareOn(b)];
        const [ra, rb] = await Promise.all([confirmOn(a, pa), confirmOn(b, pb)]);
        expect(ra.sha256).not.toBe(rb.sha256);
        const ta = streamsOf((await analyzeDocx(ra.path, IMPORT_LIMITS)).variants.final).main;
        const tb = streamsOf((await analyzeDocx(rb.path, IMPORT_LIMITS)).variants.final).main;
        expect(ta).toEqual(a.document.oracle.main);
        expect(tb).toEqual(b.document.oracle.main);
      }),
    );
  });

  it('CONC-010 : exportations simultanées d’une même révision', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const a = station(bench, { name: 'copie-1.docx' });
        const b = { ...a, name: 'copie-2.docx', target: join(a.output, 'copie-2.docx') };
        const c = { ...a, name: 'copie-3.docx', target: join(a.output, 'copie-3.docx') };
        const prepared = [await prepareOn(a), await prepareOn(b), await prepareOn(c)];
        const results = await Promise.all([
          confirmOn(a, prepared[0] as never),
          confirmOn(b, prepared[1] as never),
          confirmOn(c, prepared[2] as never),
        ]);
        const streams = await Promise.all(
          results.map(async (result) =>
            streamsOf((await analyzeDocx(result.path, IMPORT_LIMITS)).variants.final),
          ),
        );
        expect(streams[1]).toEqual(streams[0]);
        expect(streams[2]).toEqual(streams[0]);
        expect(outputFiles(a)).toEqual(['copie-1.docx', 'copie-2.docx', 'copie-3.docx']);
      }),
    );
  });
});
