/**
 * CAMP-005 — Validation des structures JSON (RS-DOC, bloc v1).
 * 20 cas valides et 20 variantes JSON-INV-001 à 020 (CRIT-050 : 40/40).
 * Traçabilité : AC-043, REQ-FUN-013.01 (validation Zod).
 */
import { describe, expect, test } from 'vitest';

import { isDomainError } from '../src/domain/errors.ts';
import { newId } from '../src/domain/ids.ts';
import {
  canonicalJson,
  canonicalizeBlock,
  createRsBlock,
  deserializeRsBlock,
  type BlockNode,
} from '../src/domain/rsBlock.ts';
import { createDatabase, expectRejected, seedMinimal } from './helpers.ts';

const ID = newId();

function envelope(node: unknown, overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ schema: 'rs-block', version: 1, id: ID, node, ...overrides });
}

const text = (value: string, marks?: unknown[]) =>
  marks ? { type: 'text', text: value, marks } : { type: 'text', text: value };

const VALID: [string, unknown][] = [
  ['paragraphe vide', { type: 'paragraph' }],
  ['paragraphe simple', { type: 'paragraph', content: [text('Il pleuvait.')] }],
  ['accents et typographie', { type: 'paragraph', content: [text('« Ça va ? » — dit-elle…')] }],
  ['gras', { type: 'paragraph', content: [text('fort', [{ type: 'bold' }])] }],
  ['italique', { type: 'paragraph', content: [text('pensée', [{ type: 'italic' }])] }],
  [
    'marques multiples',
    {
      type: 'paragraph',
      content: [text('x', [{ type: 'bold' }, { type: 'italic' }, { type: 'underline' }])],
    },
  ],
  ['barré', { type: 'paragraph', content: [text('x', [{ type: 'strike' }])] }],
  ['exposant', { type: 'paragraph', content: [text('er', [{ type: 'superscript' }])] }],
  [
    'surlignage couleur',
    {
      type: 'paragraph',
      content: [text('x', [{ type: 'highlight', attrs: { color: '#C9A66B' } }])],
    },
  ],
  ['saut de ligne', { type: 'paragraph', content: [text('a'), { type: 'hardBreak' }, text('b')] }],
  [
    'alignement justifié',
    { type: 'paragraph', attrs: { textAlign: 'justify' }, content: [text('x')] },
  ],
  ['retrait', { type: 'paragraph', attrs: { indent: 2 }, content: [text('x')] }],
  ['titre niveau 1', { type: 'heading', attrs: { level: 1 }, content: [text('Prologue')] }],
  [
    'titre niveau 3 centré',
    { type: 'heading', attrs: { level: 3, textAlign: 'center' }, content: [text('I')] },
  ],
  ['citation', { type: 'blockquote', content: [{ type: 'paragraph', content: [text('Cité.')] }] }],
  [
    'liste à puces',
    {
      type: 'bulletList',
      content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [text('un')] }] }],
    },
  ],
  [
    'liste numérotée',
    {
      type: 'orderedList',
      attrs: { start: 3 },
      content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }],
    },
  ],
  ['séparateur de scène', { type: 'sceneBreak' }],
  ['saut de page', { type: 'pageBreak' }],
  ['option garder avec suivant', { type: 'paragraph', attrs: { keepWithNext: true } }],
];

const INVALID: [string, string, string?][] = [
  ['JSON-INV-001', 'Syntaxe JSON incorrecte', '{"schema": "rs-block", '],
  ['JSON-INV-002', 'Document tronqué', envelope({ type: 'paragraph' }).slice(0, -10)],
  ['JSON-INV-003', 'Racine incompatible', JSON.stringify([{ schema: 'rs-block' }])],
  [
    'JSON-INV-004',
    'Version documentaire absente',
    JSON.stringify({ schema: 'rs-block', id: ID, node: { type: 'paragraph' } }),
  ],
  [
    'JSON-INV-005',
    'Version documentaire non supportée',
    envelope({ type: 'paragraph' }, { version: 2 }),
  ],
  ['JSON-INV-006', 'Propriété obligatoire absente', envelope(undefined)],
  [
    'JSON-INV-007',
    'Type de propriété incorrect',
    envelope({ type: 'paragraph', content: 'texte' }),
  ],
  [
    'JSON-INV-008',
    'Identifiant absent',
    JSON.stringify({ schema: 'rs-block', version: 1, node: { type: 'paragraph' } }),
  ],
  ['JSON-INV-009', 'Identifiant invalide', envelope({ type: 'paragraph' }, { id: 'bloc-1' })],
  ['JSON-INV-010', 'Type de nœud inconnu', envelope({ type: 'image', attrs: { src: 'x' } })],
  [
    'JSON-INV-011',
    'Type de marque inconnu',
    envelope({ type: 'paragraph', content: [text('x', [{ type: 'link' }])] }),
  ],
  [
    'JSON-INV-012',
    'Valeur numérique hors limites',
    envelope({ type: 'heading', attrs: { level: 7 }, content: [text('x')] }),
  ],
  [
    'JSON-INV-013',
    'Valeur booléenne incompatible',
    envelope({ type: 'paragraph', attrs: { keepWithNext: 'oui' } }),
  ],
  [
    'JSON-INV-014',
    'Attribut obligatoire absent',
    envelope({ type: 'heading', content: [text('Titre')] }),
  ],
  [
    'JSON-INV-015',
    'Attribut de type incorrect',
    envelope({ type: 'paragraph', attrs: { textAlign: 3 } }),
  ],
  [
    'JSON-INV-016',
    'Structure imbriquée incompatible',
    envelope({ type: 'blockquote', content: [{ type: 'heading', attrs: { level: 1 } }] }),
  ],
  [
    'JSON-INV-017',
    'Contenu textuel de type incorrect',
    envelope({ type: 'paragraph', content: [{ type: 'text', text: 42 }] }),
  ],
  [
    'JSON-INV-018',
    'Référence documentaire invalide',
    envelope({ type: 'paragraph' }, { id: newId() }),
  ],
  [
    'JSON-INV-019',
    'Propriété interdite par le schéma',
    envelope({ type: 'paragraph', style: 'font-size: 40px' }),
  ],
  [
    'JSON-INV-020',
    'Violation d’une règle métier (titre vide)',
    envelope({ type: 'heading', attrs: { level: 2 }, content: [text('   ')] }),
  ],
];

describe('Cas valides', () => {
  test.each(VALID)('%s', (_label, node) => {
    const block = deserializeRsBlock(envelope(node), ID);
    const canonical = canonicalizeBlock(block);

    expect(canonical.hash).toMatch(/^[0-9a-f]{64}$/u);
    // Aller-retour stable.
    expect(canonicalJson(deserializeRsBlock(canonical.json, ID))).toBe(canonical.json);
  });
});

describe('Variantes invalides', () => {
  test.each(INVALID)('%s — %s', (_code, _label, serialized) => {
    let caught: unknown;

    try {
      deserializeRsBlock(serialized ?? '', ID);
    } catch (error) {
      caught = error;
    }

    expect(isDomainError(caught, 'INVALID')).toBe(true);
  });

  test('CRIT-050 — 40/40 résultats attendus', () => {
    expect(VALID).toHaveLength(20);
    expect(INVALID).toHaveLength(20);
  });
});

describe('Validation à l’écriture', () => {
  test('Un bloc invalide est refusé par le service sans écriture', () => {
    const database = createDatabase();
    const { revisions, manuscript, revision, ids } = seedMinimal(database);

    const error = expectRejected(database, () =>
      revisions.applyChanges(manuscript.id, { expectedRevisionId: revision.revisionId }, [
        {
          op: 'setBlock',
          blockId: ids.blocks[0],
          node: { type: 'paragraph', style: 'x' } as unknown as BlockNode,
        },
      ]),
    );

    expect(isDomainError(error, 'INVALID')).toBe(true);
    database.close();
  });

  test('La base refuse un JSON hors format même sans passer par le service', () => {
    const database = createDatabase();
    const { manuscript, project, ids } = seedMinimal(database);

    expectRejected(
      database,
      () =>
        database
          .prepare(
            `INSERT INTO block_versions
             (id, project_id, manuscript_id, block_id, content_json, content_text, content_hash, created_at)
             VALUES (?, ?, ?, ?, ?, '', ?, ?)`,
          )
          .run(
            newId(),
            project.id,
            manuscript.id,
            ids.blocks[0],
            '{"schema":"autre"}',
            'a'.repeat(64),
            new Date().toISOString(),
          ),
      /CHECK constraint failed/u,
    );

    database.close();
  });

  test('L’empreinte est indépendante de l’ordre des clés', () => {
    const one = canonicalizeBlock(
      createRsBlock(ID, {
        type: 'heading',
        attrs: { level: 2, textAlign: 'left' },
        content: [text('x')],
      } as BlockNode),
    );
    const two = canonicalizeBlock(
      deserializeRsBlock(
        `{"node":{"content":[{"text":"x","type":"text"}],"attrs":{"textAlign":"left","level":2},"type":"heading"},"id":"${ID}","version":1,"schema":"rs-block"}`,
        ID,
      ),
    );

    expect(one.hash).toBe(two.hash);
  });
});
