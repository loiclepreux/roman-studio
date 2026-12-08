/**
 * CRIT-144 — compatibilité avec l'éditeur (POC-02) : les blocs importés
 * sont chargés dans le schéma ProseMirror réel de l'éditeur, validés,
 * puis reconvertis en RS-DOC sans perte ni changement d'identifiant.
 */
import { getSchema } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { describe, expect, test } from 'vitest';

import { createEditorExtensions } from '../../poc-02-editor/src/renderer/pagination/editorSchema.ts';
import {
  fromRsBlocks,
  toRsBlocks,
  type RsBlockEntry,
} from '../../poc-02-editor/src/renderer/document/rsDoc.ts';
import { REFERENCE_DOCUMENTS } from '../fixtures/generators/corpus.ts';
import { buildDocx } from '../fixtures/generators/docxSpec.ts';
import { analyzeDocx } from '../src/analyze.ts';
import { DEFAULT_LIMITS } from '../src/config.ts';
import { withSandbox, writeDocument } from './helpers.ts';

describe('CRIT-144 — compatibilité avec l’éditeur POC-02', () => {
  test.each(Object.keys(REFERENCE_DOCUMENTS))(
    '%s : chargement dans le schéma de l’éditeur et aller-retour',
    async (id) => {
      await withSandbox(async (sandbox) => {
        const spec = REFERENCE_DOCUMENTS[id]?.();
        if (!spec) throw new Error(id);
        const analysis = await analyzeDocx(
          writeDocument(sandbox, `${id}.docx`, buildDocx(spec)),
          DEFAULT_LIMITS,
        );
        const blocks = analysis.variants.final.blocks.map((block) => ({
          id: block.id,
          node: block.node,
        })) as unknown as RsBlockEntry[];
        const json = fromRsBlocks(blocks);
        const schema = getSchema(createEditorExtensions());
        const document = Node.fromJSON(schema, json);
        document.check();
        const back = toRsBlocks(document.toJSON() as Parameters<typeof toRsBlocks>[0]);
        expect(back.losses).toEqual([]);
        expect(back.blocks.map((block) => block.id)).toEqual(blocks.map((block) => block.id));
        expect(JSON.stringify(back.blocks.map((block) => block.node))).toBe(
          JSON.stringify(blocks.map((block) => block.node)),
        );
      });
    },
    60_000,
  );
});
