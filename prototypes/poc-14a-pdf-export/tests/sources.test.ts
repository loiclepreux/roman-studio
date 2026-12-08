/**
 * RSD-001 à RSD-020 (numérotation POC-14A) : toute source invalide est
 * rejetée par le service avant analyse, donc avant toute génération et
 * toute publication ; la révision source n'est jamais modifiée.
 * Contrôles de la source : module de POC-01B, indépendant du format.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { exportDirectory, readJournal } from '../../poc-01b-docx-export/src/lifecycle.ts';
import {
  loadSourceFile,
  manifestDigest,
  type SourceDocument,
} from '../../poc-01b-docx-export/src/source.ts';
import { canonicalJson, sha256 } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import {
  createWorkspace,
  openWorkspaceDatabase,
} from '../../poc-05-backup/src/workspace/workspace.ts';
import { nat005, nat006 } from '../fixtures/generators/pdf.ts';
import { DEFAULT_LIMITS } from '../src/config.ts';
import { confirmExport, prepareExport, type SourceSelection } from '../src/service.ts';
import { compact, pdfText, withBench, type Bench } from './helpers.ts';

type Mutable = Record<string, unknown> & SourceDocument;
const fs = new NodeFileSystem();
const OTHER = '11111111-2222-4333-8444-555555555555';

const base = (make: () => { source: SourceDocument } = nat005): Mutable =>
  JSON.parse(JSON.stringify(make().source)) as Mutable;

/** Recalcule empreintes de blocs et manifeste après une mutation ciblée. */
function reseal(document: Mutable): Mutable {
  for (const entry of document.blocks) entry.hash = sha256(canonicalJson(entry.block));
  document.manifest = {
    blockCount: document.blocks.length,
    sha256: manifestDigest(document.blocks),
  };
  return document;
}

/** Préparation refusée : aucun fichier de sortie, journal FAILED. */
async function rejected(
  bench: Bench,
  source: SourceSelection,
  codes = ['SOURCE_INVALID', 'SOURCE_NOT_FOUND'],
): Promise<void> {
  const output = join(bench.root, 'sorties');
  await fs.mkdir(output);
  const runtime = join(bench.root, 'runtime');
  const failure = await prepareExport({
    fs,
    runtime,
    workspace: bench.workspace,
    allowedRoots: [output],
    source,
    destination: { directory: output, name: 'roman.pdf' },
  }).then(
    () => null,
    (error: unknown) => error as { code?: string },
  );
  expect(codes).toContain(failure?.code);
  expect(readdirSync(output)).toEqual([]);
  for (const id of readdirSync(join(runtime, 'exports')))
    expect((await readJournal(fs, exportDirectory(runtime, id))).state).toBe('FAILED');
}

const paragraph = (text: string) => ({
  node: { type: 'paragraph' as const, content: [{ type: 'text' as const, text }] },
});

async function workspaceWith(bench: Bench) {
  const workspace = join(bench.root, 'espace');
  (await createWorkspace(fs, workspace)).close();
  const database = openWorkspaceDatabase(workspace);
  const projects = new ProjectService(database);
  const make = (title: string) => {
    const projectId = projects.createProject(`Projet ${title}`).id;
    const created = projects.createManuscript(projectId, title, {
      chapters: [
        { title: 'Chapitre 1', scenes: [{ title: '', blocks: [paragraph(`Texte de ${title}.`)] }] },
      ],
    });
    return {
      projectId,
      manuscriptId: created.manuscript.id,
      revisionId: created.revision.revisionId,
    };
  };
  return { workspace, database, a: make('Alpha'), b: make('Bêta') };
}

const DOCUMENT_CASES: [string, string, (document: Mutable) => unknown][] = [
  [
    'RSD-006',
    'identifiant de bloc invalide',
    (document) => {
      const block = document.blocks[1];
      if (block) block.id = 'bloc-1';
      return reseal(document);
    },
  ],
  [
    'RSD-007',
    'identifiant de bloc dupliqué',
    (document) => {
      const first = document.blocks[0];
      if (first) document.blocks.push({ ...first });
      return reseal(document);
    },
  ],
  [
    'RSD-008',
    'référence de bloc manquante',
    (document) => {
      document.chapters[0]?.scenes[0]?.blockIds.push(OTHER);
      return document;
    },
  ],
  [
    'RSD-009',
    'empreinte de bloc incorrecte',
    (document) => {
      const block = document.blocks[2] as
        { block: { node: { content: { text: string }[] } } } | undefined;
      const inline = block?.block.node.content[0];
      if (inline) inline.text = `${inline.text} altéré`;
      return document;
    },
  ],
  ['RSD-010', 'version RS-DOC non prise en charge', (document) => ({ ...document, version: 2 })],
  [
    'RSD-012',
    'champ obligatoire absent',
    (document) => {
      const copy: Record<string, unknown> = { ...document };
      delete copy['title'];
      return copy;
    },
  ],
  ['RSD-013', 'type de champ incorrect', (document) => ({ ...document, title: 42 })],
  [
    'RSD-014',
    'type de bloc inconnu',
    (document) => {
      const block = document.blocks[2] as { block: { node: { type: string } } } | undefined;
      if (block) block.block.node.type = 'video';
      return reseal(document);
    },
  ],
  [
    'RSD-015',
    'ordre de blocs incohérent',
    (document) => {
      const [a, b] = document.blocks;
      if (a && b) document.blocks.splice(0, 2, b, a);
      return reseal(document);
    },
  ],
  [
    'RSD-016',
    'référence de ressource invalide (chemin hors espace)',
    (document) => {
      const resource = document.resources[0];
      if (resource) resource.path = '../../hors-espace.png';
      return document;
    },
  ],
  [
    'RSD-017',
    'ressource d’un autre projet',
    (document) => {
      const resource = document.resources[0];
      if (resource) resource.projectId = OTHER;
      return document;
    },
  ],
];

describe('Structures RS-DOC', () => {
  for (const [rule, label, mutate] of DOCUMENT_CASES) {
    it(`${rule} : ${label}`, async () => {
      await withBench(async (bench) => {
        const outcome = mutate(base());
        if (rule === 'RSD-016') {
          // Ressource hors de l'espace de travail : jamais lue, omise et déclarée.
          const output = join(bench.root, 'sorties');
          await fs.mkdir(output);
          const prepared = await prepareExport({
            fs,
            runtime: join(bench.root, 'runtime'),
            workspace: bench.workspace,
            allowedRoots: [output],
            source: { document: outcome },
            destination: { directory: output, name: 'roman.pdf' },
          });
          expect(prepared.report.limitations.map((item) => item.code)).toContain(
            'RESOURCE_OUTSIDE_WORKSPACE',
          );
          return;
        }
        await rejected(bench, { document: outcome }, ['SOURCE_INVALID']);
      });
    });
  }

  it('RSD-011 : document JSON invalide', async () => {
    await withBench(async (bench) => {
      const path = join(bench.root, 'casse.json');
      writeFileSync(path, '{"schema": "rs-doc-source",');
      await expect(loadSourceFile(path, DEFAULT_LIMITS as never)).rejects.toMatchObject({
        code: 'SOURCE_INVALID',
      });
      await rejected(bench, { document: '{"schema": "rs-doc-source",' }, ['SOURCE_INVALID']);
    });
  });

  it('RSD-018 : structure cyclique (tableaux parents l’un de l’autre)', async () => {
    await withBench(async (bench) => {
      const document = base(nat006);
      const tables = (
        document.annex as unknown as {
          tables: { parent?: { table: number; row: number; cell: number } }[];
        }
      ).tables;
      if (tables[0] && tables[1]) {
        tables[0].parent = { table: 1, row: 0, cell: 0 };
        tables[1].parent = { table: 0, row: 0, cell: 0 };
      }
      await rejected(bench, { document }, ['SOURCE_INVALID']);
    });
  });

  it('RSD-001 à RSD-005 : projet, manuscrit ou révision inexistants ou d’un autre projet', async () => {
    await withBench(async (bench) => {
      const { database, a, b } = await workspaceWith(bench);
      try {
        const cases: SourceSelection[] = [
          { database, ...a, projectId: OTHER },
          { database, ...a, manuscriptId: OTHER },
          { database, ...a, revisionId: OTHER },
          { database, ...a, revisionId: b.revisionId },
          { database, ...a, manuscriptId: b.manuscriptId, revisionId: b.revisionId },
        ];
        for (const [index, selection] of cases.entries()) {
          const sub = {
            root: join(bench.root, `cas-${String(index)}`),
            workspace: bench.workspace,
          };
          await fs.mkdir(sub.root);
          await rejected(sub, selection);
        }
      } finally {
        database.close();
      }
    });
  });

  it('RSD-019 : révision incohérente pendant la lecture (révision d’un autre manuscrit, nouvelle révision)', async () => {
    await withBench(async (bench) => {
      await rejected(
        bench,
        { document: { ...base(), revision: { ...base().revision, manuscriptId: OTHER } } },
        ['SOURCE_INVALID'],
      );
    });
  }, 60_000);

  it('RSD-020 : la révision exportée reste immuable (aucune écriture, modification directe refusée)', async () => {
    await withBench(async (bench) => {
      const { workspace, database, a } = await workspaceWith(bench);
      try {
        const before = JSON.stringify(new RevisionService(database).read(a.revisionId));
        const output = join(bench.root, 'sorties');
        await fs.mkdir(output);
        const runtime = join(bench.root, 'runtime');
        const prepared = await prepareExport({
          fs,
          runtime,
          workspace,
          allowedRoots: [output],
          source: { database, ...a },
          destination: { directory: output, name: 'roman.pdf' },
        });
        const result = await confirmExport({
          fs,
          runtime,
          workspace,
          allowedRoots: [output],
          exportId: prepared.exportId,
          token: prepared.report.confirmationToken,
          database,
        });
        expect(compact(await pdfText(result.path))).toContain(compact('Texte de Alpha.'));
        expect(JSON.stringify(new RevisionService(database).read(a.revisionId))).toBe(before);
        expect(() =>
          database
            .prepare('UPDATE revisions SET sequence = sequence + 1 WHERE id = ?')
            .run(a.revisionId),
        ).toThrow();
      } finally {
        database.close();
      }
    });
  }, 60_000);
});
