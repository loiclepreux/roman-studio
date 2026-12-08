/**
 * CORPUS-001..010 : import POC-01A → export POC-01B → réimport.
 * Les flux réimportés doivent être identiques aux flux activés
 * (texte, marques, cellules) et l'annexe conservée (notes,
 * commentaires, images, liens). Profil neutre : aucun ajout.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { REFERENCE_DOCUMENTS } from '../../poc-01a-docx-import/fixtures/generators/corpus.ts';
import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';
import {
  activated,
  confirm,
  prepare,
  withSandbox,
  writeDocument,
} from '../../poc-01a-docx-import/tests/helpers.ts';
import { analyzeCompatibility } from '../src/analyze.ts';
import { DEFAULT_LIMITS, profileSchema } from '../src/config.ts';
import { generateDocx } from '../src/engine.ts';
import { snapshotFromDatabase, validateSource } from '../src/source.ts';
import { validateDocx } from '../src/validate.ts';

describe('Réexport des corpus de référence POC-01A', () => {
  for (const [name, make] of Object.entries(REFERENCE_DOCUMENTS)) {
    it(`${name} : aller-retour sans écart`, async () => {
      await withSandbox(async (sandbox) => {
        const path = writeDocument(sandbox, `${name}.docx`, make());
        const prepared = await prepare(sandbox, path);
        const result = await confirm(sandbox, prepared.importId);
        const expected = activated(sandbox.database, result.manuscriptId);
        const snapshot = snapshotFromDatabase(sandbox.database, {
          projectId: sandbox.projectId,
          manuscriptId: result.manuscriptId,
          revisionId: result.revisionId,
        });
        const source = validateSource(JSON.parse(JSON.stringify(snapshot)), DEFAULT_LIMITS);
        const profile = profileSchema.parse({
          chapterHeadings: false,
          sceneSeparator: null,
          footerPageNumbers: false,
        });
        const analysis = await analyzeCompatibility({
          exportId: crypto.randomUUID(),
          source,
          profile,
          profileSha256: '0'.repeat(64),
          workspace: sandbox.workspace,
          limits: DEFAULT_LIMITS,
          destination: { name: 'sortie.docx', exists: false, sha256: null },
        });
        expect(analysis.report.blockingReasons).toEqual([]);
        const output = join(sandbox.root, 'sortie.docx');
        writeFileSync(
          output,
          await generateDocx({ source, profile, resources: analysis.resources }),
        );

        const validation = await validateDocx({
          path: output,
          source,
          profile,
          report: analysis.report,
          resources: analysis.resources,
          limits: DEFAULT_LIMITS,
          confidential: [sandbox.root],
        });
        expect(validation.findings).toEqual([]);
        expect(validation.valid).toBe(true);

        const reimport = (await analyzeDocx(output, IMPORT_LIMITS)).variants.final;
        const got = streamsOf(reimport);
        expect(got.main).toEqual(expected.streams.main);
        expect(got.marks).toEqual(expected.streams.marks);
        expect(got.cells).toEqual(expected.streams.cells);
        const annex = expected.variant.annex;
        expect(reimport.annex.notes.map((note) => [note.kind, note.text])).toEqual(
          annex.notes.map((note) => [note.kind, note.text]),
        );
        expect(reimport.annex.comments.map((comment) => comment.text)).toEqual(
          annex.comments.map((comment) => comment.text),
        );
        // Empreintes exactes vérifiées par le validateur (métadonnées d'image retirées).
        expect(reimport.annex.images.length).toBe(annex.images.length);
        expect((reimport.annex.links ?? []).map((link) => link.text)).toEqual(
          (annex.links ?? []).map((link) => link.text),
        );
      });
    });
  }
});
