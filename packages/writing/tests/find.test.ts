import { describe, expect, it } from 'vitest';

import { createRsBlock, type BlockNode } from '@roman-studio/shared';

import { findInManuscript } from '../src/find.ts';
import type { ManuscriptState } from '../src/tree.ts';

/** Rang des occurrences dans un bloc (L07.04) : sert à sélectionner le bon passage. */

const BLOCK = '33333333-3333-4333-8333-333333333333';
const cell = (text: string) => ({
  type: 'tableCell',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

describe('Rang des occurrences dans un bloc', () => {
  it('tableau : rang compté sur tout le texte visible du bloc ; les notes ne comptent pas', () => {
    const state: ManuscriptState = {
      chapters: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          title: 'Chapitre',
          scenes: [
            {
              id: '22222222-2222-4222-8222-222222222222',
              title: 'Scène',
              status: 'draft',
              blocks: [
                createRsBlock(BLOCK, {
                  type: 'table',
                  content: [
                    {
                      type: 'tableRow',
                      content: [
                        {
                          type: 'tableCell',
                          content: [
                            {
                              type: 'paragraph',
                              content: [
                                { type: 'text', text: 'phare et phare' },
                                {
                                  type: 'note',
                                  attrs: { kind: 'footnote' },
                                  content: [
                                    {
                                      type: 'paragraph',
                                      content: [{ type: 'text', text: 'phare' }],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                        cell('encore un phare'),
                      ],
                    },
                  ],
                } as unknown as BlockNode),
              ],
            },
          ],
        },
      ],
    };

    expect(
      findInManuscript(state, 'phare').occurrences.map((occurrence) => [
        occurrence.kind,
        occurrence.nth,
      ]),
    ).toEqual([
      ['text', 0],
      ['text', 1],
      ['note', 0],
      ['text', 2],
    ]);
    expect(findInManuscript(state, 'phare', { limit: 2 })).toMatchObject({
      total: 4,
      scenes: 1,
      truncated: true,
    });
  });
});
