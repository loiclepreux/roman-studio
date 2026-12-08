/**
 * CONC-001 à CONC-010 (10 répétitions, numérotation POC-14A) : isolation
 * et cohérence, sans écrasement non autorisé ni modification imputable
 * à l'exportateur.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import {
  createWorkspace,
  openWorkspaceDatabase,
} from '../../poc-05-backup/src/workspace/workspace.ts';
import { confirmExport, prepareExport, type PreparedExport } from '../src/service.ts';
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
  type Station,
} from './campaign.ts';
import { compact, pdfText, withBench, type Bench } from './helpers.ts';

const fs = new NodeFileSystem();
const LONG = 600_000;

async function repeat(operation: (index: number) => Promise<void>): Promise<void> {
  for (let index = 0; index < REPETITIONS; index += 1) await operation(index);
}

function sibling(item: Station, name: string): Station {
  return { ...item, name, target: join(item.output, name) };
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

function imageOf(item: Station): string {
  const file = item.document.files.find((entry) => entry.path.startsWith('assets/images/'));
  if (!file) throw new Error('illustration absente du banc');
  return join(item.bench.workspace, file.path);
}

describe('Concurrence', () => {
  it(
    'CONC-001 : deux exportations vers des destinations distinctes',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const a = station(bench, { name: 'a.pdf' });
          const b = sibling(a, 'b.pdf');
          const [pa, pb] = [await prepareOn(a), await prepareOn(b)];
          const [ra, rb] = await Promise.all([confirmOn(a, pa), confirmOn(b, pb)]);
          expect(sha(readFileSync(a.target))).toBe(ra.sha256);
          expect(sha(readFileSync(b.target))).toBe(rb.sha256);
          expect(outputFiles(a)).toEqual(['a.pdf', 'b.pdf']);
          expect(locks(a)).toEqual([]);
        }),
      );
    },
    LONG,
  );

  it(
    'CONC-002 : deux exportations vers une même destination',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench);
          const [first, second] = [await prepareOn(item), await prepareOn(item)];
          const results = await Promise.allSettled([
            confirmOn(item, first),
            confirmOn(item, second),
          ]);
          const fulfilled = results.filter((result) => result.status === 'fulfilled');
          expect(fulfilled.length).toBe(1);
          const rejected = results.find((result) => result.status === 'rejected');
          expect(['LOCKED', 'DESTINATION_CHANGED']).toContain(
            (rejected?.reason as { code?: string } | undefined)?.code,
          );
          expect(sha(readFileSync(item.target))).toBe(fulfilled[0]?.value.sha256);
          expect(outputFiles(item)).toEqual([item.name]);
          expect(locks(item)).toEqual([]);
        }),
      );
    },
    LONG,
  );

  it(
    'CONC-003 : trois exportations simultanées',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const a = station(bench, { name: 'copie-1.pdf' });
          const items = [a, sibling(a, 'copie-2.pdf'), sibling(a, 'copie-3.pdf')];
          const prepared: PreparedExport[] = [];
          for (const item of items) prepared.push(await prepareOn(item));
          const results = await Promise.all(
            items.map((item, index) => confirmOn(item, prepared[index] as PreparedExport)),
          );
          const texts = await Promise.all(results.map((result) => pdfText(result.path)));
          expect(texts[1]).toBe(texts[0]);
          expect(texts[2]).toBe(texts[0]);
          for (const result of results) expect(result.validation.valid).toBe(true);
          expect(outputFiles(a)).toEqual(['copie-1.pdf', 'copie-2.pdf', 'copie-3.pdf']);
        }),
      );
    },
    LONG,
  );

  it(
    'CONC-004 : modification du manuscrit pendant l’exportation',
    async () => {
      await repeat((index) =>
        withBench(async (bench) => {
          const project = await manuscript(bench);
          try {
            const output = join(bench.root, 'sorties');
            await fs.mkdir(output);
            const runtime = join(bench.root, 'runtime');
            const prepared = await prepareExport({
              fs,
              runtime,
              workspace: project.workspace,
              allowedRoots: [output],
              source: {
                database: project.database,
                projectId: project.projectId,
                manuscriptId: project.manuscriptId,
                revisionId: project.revisionId,
              },
              destination: { directory: output, name: 'roman.pdf' },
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
            // Une répétition sur deux : modification avant la confirmation.
            if (index % 2 === 1) edit();
            const result = await confirmExport({
              fs,
              runtime,
              workspace: project.workspace,
              allowedRoots: [output],
              exportId: prepared.exportId,
              token: prepared.report.confirmationToken,
              database: project.database,
              onState: (state) => (index % 2 === 0 && state === 'GENERATING' ? edit() : undefined),
            });
            const text = compact(await pdfText(result.path));
            expect(text).toContain(compact('Texte de la révision exportée.'));
            expect(text).not.toContain(compact('Texte modifié'));
            expect(
              new RevisionService(project.database).listRevisions(project.manuscriptId).length,
            ).toBe(2);
          } finally {
            project.database.close();
          }
        }),
      );
    },
    LONG,
  );

  it(
    'CONC-005 : modification d’une ressource pendant l’exportation',
    async () => {
      await repeat((index) =>
        withBench(async (bench) => {
          const item = station(bench);
          const prepared = await prepareOn(item);
          const image = imageOf(item);
          const altered = Buffer.concat([readFileSync(image), Buffer.from('altération')]);
          if (index % 2 === 1) {
            // Avant la confirmation : ressource différente de l'analyse, refus.
            writeFileSync(image, altered);
            await expect(confirmOn(item, prepared)).rejects.toMatchObject({
              code: 'SOURCE_CHANGED',
            });
            expect(outputFiles(item)).toEqual([]);
          } else {
            // Pendant la génération : la ressource vérifiée et chargée est exportée.
            const result = await confirmOn(item, prepared, {
              onState: (state) =>
                state === 'GENERATING' ? writeFileSync(image, altered) : undefined,
            });
            expect(result.validation.valid).toBe(true);
            expect(result.validation.counts['images']).toBe(1);
          }
          // L'exportateur ne modifie jamais la ressource.
          expect(readFileSync(image)).toEqual(altered);
          expect(locks(item)).toEqual([]);
        }),
      );
    },
    LONG,
  );

  for (const [rule, label, existing, act, expected] of [
    ['CONC-006', 'suppression externe', true, (item: Station) => fs.unlink(item.target), null],
    [
      'CONC-007',
      'création externe',
      false,
      (item: Station) => writeFileSync(item.target, ORIGINAL),
      ORIGINAL,
    ],
    [
      'CONC-008',
      'modification externe',
      true,
      (item: Station) => writeFileSync(item.target, Buffer.from('version d’un autre logiciel')),
      Buffer.from('version d’un autre logiciel'),
    ],
  ] as const) {
    it(
      `${rule} : ${label} de la destination`,
      async () => {
        await repeat(() =>
          withBench(async (bench) => {
            const item = station(bench, { existing });
            const prepared = await prepareOn(item);
            let done: unknown = null;
            await expect(
              confirmOn(item, prepared, {
                overwrite: existing,
                onState: (state) => {
                  if (state === 'VALIDATING' && done === null) done = act(item);
                },
              }),
            ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
            await done;
            expect(targetBytes(item)).toEqual(expected);
            expect(outputFiles(item)).toEqual(expected === null ? [] : [item.name]);
            expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
            expect(locks(item)).toEqual([]);
          }),
        );
      },
      LONG,
    );
  }

  it(
    'CONC-009 : annulation d’une exportation parmi plusieurs',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const a = station(bench, { name: 'a.pdf' });
          const items = [a, sibling(a, 'b.pdf'), sibling(a, 'c.pdf')];
          const prepared: PreparedExport[] = [];
          for (const item of items) prepared.push(await prepareOn(item));
          const controller = new AbortController();
          const results = await Promise.allSettled(
            items.map((item, index) =>
              confirmOn(
                item,
                prepared[index] as PreparedExport,
                index === 1
                  ? {
                      signal: controller.signal,
                      onState: (state) => (state === 'GENERATING' ? controller.abort() : undefined),
                    }
                  : {},
              ),
            ),
          );
          expect(results.map((result) => result.status)).toEqual([
            'fulfilled',
            'rejected',
            'fulfilled',
          ]);
          expect(((results[1] as PromiseRejectedResult).reason as { code: string }).code).toBe(
            'CANCELLED',
          );
          expect(outputFiles(a)).toEqual(['a.pdf', 'c.pdf']);
          expect((await journalOf(a, (prepared[1] as PreparedExport).exportId)).state).toBe(
            'CANCELLED',
          );
          expect(locks(a)).toEqual([]);
        }),
      );
    },
    LONG,
  );

  it(
    'CONC-010 : échec d’une exportation parmi plusieurs',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const a = station(bench, { name: 'a.pdf' });
          const items = [a, sibling(a, 'b.pdf'), sibling(a, 'c.pdf')];
          const prepared: PreparedExport[] = [];
          for (const item of items) prepared.push(await prepareOn(item));
          const results = await Promise.allSettled(
            items.map((item, index) =>
              confirmOn(
                item,
                prepared[index] as PreparedExport,
                index === 1 ? { fault: 'render-crash' } : {},
              ),
            ),
          );
          expect(results.map((result) => result.status)).toEqual([
            'fulfilled',
            'rejected',
            'fulfilled',
          ]);
          expect(((results[1] as PromiseRejectedResult).reason as { code: string }).code).toBe(
            'RENDER_FAILED',
          );
          expect(outputFiles(a)).toEqual(['a.pdf', 'c.pdf']);
          expect(existsSync(join(a.output, 'b.pdf'))).toBe(false);
          expect(locks(a)).toEqual([]);
        }),
      );
    },
    LONG,
  );
});
