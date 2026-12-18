import type { DatabaseSync } from 'node:sqlite';

import { createRsBlock } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { SqliteManuscriptStore } from '../../src/writing.ts';

/**
 * Roman fictif à l'historique « vieilli » (L08.02) : des versions datées
 * dans le passé, pour essayer la rétention sans attendre 90 jours.
 */

export const NOW = new Date('2026-12-17T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

/** Date « il y a n jours, à h heures (UTC) ». */
export const ago = (days: number, hour: number) =>
  new Date(Date.UTC(2026, 11, 17, hour) - days * DAY).toISOString();

export const PROJECT = '10000000-0000-4000-8000-000000000001';
export const MANUSCRIPT = '20000000-0000-4000-8000-000000000002';
const CHAPTER = '30000000-0000-4000-8000-000000000003';
const MOVING = '40000000-0000-4000-8000-000000000004';
const STILL = '50000000-0000-4000-8000-000000000005';
const MOVING_BLOCK = '60000000-0000-4000-8000-000000000006';
const STILL_BLOCK = '70000000-0000-4000-8000-000000000007';

/** Deux scènes : l'une change à chaque version, l'autre jamais (plan partagé). */
export function stateWith(text: string): ManuscriptState {
  const paragraph = (value: string) => ({
    type: 'paragraph' as const,
    content: [{ type: 'text' as const, text: value }],
  });
  return {
    chapters: [
      {
        id: CHAPTER,
        title: 'Chapitre fictif',
        scenes: [
          {
            id: MOVING,
            title: 'Scène qui change',
            status: 'draft',
            blocks: [createRsBlock(MOVING_BLOCK, paragraph(text))],
          },
          {
            id: STILL,
            title: 'Scène immobile',
            status: 'draft',
            blocks: [createRsBlock(STILL_BLOCK, paragraph('Le phare reste immobile.'))],
          },
        ],
      },
    ],
  };
}

/**
 * Historique type, séquence par séquence :
 *  1 création (il y a 200 jours) ; 2 import (200 j, 8 h) ;
 *  3, 4, 5 : même jour il y a 200 jours (9 h, 12 h, 15 h) ;
 *  6, 7 : il y a 150 jours ; 8 (instantané), 9 : il y a 100 jours ;
 *  10, 11, 12 : il y a 10 jours (récentes) ; 12 est la version publiée.
 */
export const PLAN: readonly { readonly kind: 'edit' | 'import'; readonly at: string }[] = [
  { kind: 'import', at: ago(200, 8) },
  { kind: 'edit', at: ago(200, 9) },
  { kind: 'edit', at: ago(200, 12) },
  { kind: 'edit', at: ago(200, 15) },
  { kind: 'edit', at: ago(150, 9) },
  { kind: 'edit', at: ago(150, 15) },
  { kind: 'edit', at: ago(100, 9) },
  { kind: 'edit', at: ago(100, 15) },
  { kind: 'edit', at: ago(10, 9) },
  { kind: 'edit', at: ago(10, 12) },
  { kind: 'edit', at: ago(10, 15) },
];

export async function agedNovel(database: DatabaseSync): Promise<SqliteManuscriptStore> {
  const store = new SqliteManuscriptStore(database);
  const transaction = async (work: () => Promise<unknown>) => {
    database.exec('BEGIN');
    await work();
    database.exec('COMMIT');
  };

  await transaction(() =>
    store.createProject({ id: PROJECT, title: 'Roman fictif', now: ago(200, 7) }),
  );
  await transaction(() =>
    store.createManuscript({
      id: MANUSCRIPT,
      projectId: PROJECT,
      title: 'Roman fictif',
      now: ago(200, 7),
    }),
  );

  for (const [index, step] of PLAN.entries()) {
    await transaction(() =>
      store.commit({
        manuscriptId: MANUSCRIPT,
        expectedSequence: index + 1,
        kind: step.kind,
        commandId: undefined,
        message: `Version ${String(index + 2)}`,
        state: stateWith(`Texte de la version ${String(index + 2)}.`),
        now: step.at,
      }),
    );
  }

  await transaction(() =>
    store.createSnapshot({
      snapshotId: '80000000-0000-4000-8000-000000000008',
      manuscriptId: MANUSCRIPT,
      sequence: 8,
      name: 'Instantané ancien',
      origin: 'manual',
      now: ago(100, 10),
    }),
  );
  return store;
}
