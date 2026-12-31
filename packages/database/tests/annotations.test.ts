import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import type { StoredAnchor } from '@roman-studio/writing';

import { SqliteAnnotationStore } from '../src/annotations.ts';
import { openDatabase } from '../src/connection.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { insertChild, seedManuscript, type SeededManuscript } from './fixtures/manuscriptRows.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Stockage des notes privées et des commentaires ancrés (L12.02 ;
 * REQ-FUN-032.01 à 032.04, 028.04). Données fictives.
 */

const AUTHOR = 'Auteur';
const T1 = '2026-12-28T09:00:00.000Z';
const T2 = '2026-12-28T09:05:00.000Z';
const T3 = '2026-12-28T09:10:00.000Z';
const TEXT = 'Le matin, Élodie ouvrit la porte. Le ciel était bleu.';

const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex');

function anchor(seeded: SeededManuscript, quote: string, extra: Partial<StoredAnchor> = {}) {
  const from = TEXT.indexOf(quote);
  return {
    blockId: seeded.blockId,
    revisionId: seeded.revisionId,
    from,
    to: from + quote.length,
    quote,
    prefix: TEXT.slice(Math.max(0, from - 32), from),
    suffix: TEXT.slice(from + quote.length, from + quote.length + 32),
    quoteHash: sha256(quote),
    state: 'attached' as const,
    ...extra,
  };
}

async function withStore(
  work: (context: {
    database: DatabaseSync;
    store: SqliteAnnotationStore;
    seeded: SeededManuscript;
  }) => void | Promise<void>,
): Promise<void> {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));
    try {
      migrateDatabase(database, migrations);
      const seeded = seedManuscript(database, TEXT);
      await work({ database, store: new SqliteAnnotationStore(database), seeded });
    } finally {
      database.close();
    }
  });
}

const count = (database: DatabaseSync, table: string) =>
  Number(database.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get()?.['total']);

describe('Notes privées (REQ-FUN-032.01)', () => {
  it('création attachée à une scène, avec auteur, date et historique', async () => {
    await withStore(({ store, seeded }) => {
      const note = store.createNote({
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Revoir la météo.',
        author: AUTHOR,
        now: T1,
      });

      expect(note).toMatchObject({
        kind: 'note',
        projectId: seeded.projectId,
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Revoir la météo.',
        author: AUTHOR,
        createdAt: T1,
        updatedAt: T1,
      });
      expect(store.list(seeded.manuscriptId)).toEqual([note]);
      expect(store.events(note.id)).toEqual([
        expect.objectContaining({
          action: 'created',
          detail: { sceneId: seeded.sceneId },
          author: AUTHOR,
          at: T1,
        }),
      ]);
    });
  });

  it('rattachée à une autre scène (point F), mouvement inscrit', async () => {
    await withStore(({ database, store, seeded }) => {
      const other = insertChild(database, 'scenes', seeded.projectId, seeded.manuscriptId);
      const note = store.createNote({
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Idée',
        author: AUTHOR,
        now: T1,
      });

      expect(store.moveNote(note.id, other, AUTHOR, T2)).toMatchObject({
        sceneId: other,
        updatedAt: T2,
      });
      expect(store.events(note.id).map((event) => [event.action, event.detail])).toEqual([
        ['created', { sceneId: seeded.sceneId }],
        ['moved', { from: seeded.sceneId, to: other }],
      ]);
    });
  });
});

describe('Commentaires ancrés (REQ-FUN-032.02, 028.04)', () => {
  it('création : ancre du chapitre 32 conservée, statut Ouvert', async () => {
    await withStore(({ store, seeded }) => {
      const a = anchor(seeded, 'ouvrit la porte');
      const comment = store.createComment({
        manuscriptId: seeded.manuscriptId,
        anchor: a,
        body: 'Trop rapide ?',
        author: AUTHOR,
        now: T1,
      });

      expect(comment).toMatchObject({ kind: 'comment', status: 'open', anchor: a });
      expect(comment.anchor).toMatchObject({ from: 17, to: 32, prefix: 'Le matin, Élodie ' });
      expect(store.events(comment.id)).toEqual([
        expect.objectContaining({
          action: 'created',
          detail: {
            state: 'attached',
            blockId: seeded.blockId,
            revisionId: seeded.revisionId,
            from: 17,
            to: 32,
            quote: 'ouvrit la porte',
          },
        }),
      ]);
    });
  });

  it('positions mises à jour après enregistrement : décalage sans historique, changement d’état inscrit', async () => {
    await withStore(({ store, seeded }) => {
      const a = anchor(seeded, 'ouvrit la porte');
      const comment = store.createComment({
        manuscriptId: seeded.manuscriptId,
        anchor: a,
        body: 'Note',
        author: AUTHOR,
        now: T1,
      });
      const revision = randomUUID();

      store.updateAnchors(
        seeded.manuscriptId,
        [{ id: comment.id, anchor: { ...a, revisionId: revision, from: 30, to: 45 } }],
        T2,
      );
      expect(store.get(comment.id)).toMatchObject({
        anchor: { from: 30, to: 45, revisionId: revision, state: 'attached' },
        updatedAt: T1,
      });
      expect(store.events(comment.id)).toHaveLength(1);

      store.updateAnchors(
        seeded.manuscriptId,
        [
          {
            id: comment.id,
            anchor: { ...a, revisionId: revision, from: 30, to: 45, state: 'orphaned' },
          },
        ],
        T3,
      );
      expect(
        store.events(comment.id).map((event) => [event.action, event.detail['state']]),
      ).toEqual([
        ['created', 'attached'],
        ['anchor', 'orphaned'],
      ]);
    });
  });

  it('mise à jour d’un autre ouvrage refusée, sans rien appliquer', async () => {
    await withStore(({ database, store, seeded }) => {
      const other = seedManuscript(database, TEXT);
      const a = anchor(seeded, 'ouvrit la porte');
      const mine = store.createComment({
        manuscriptId: seeded.manuscriptId,
        anchor: a,
        body: 'A',
        author: AUTHOR,
        now: T1,
      });
      const theirs = store.createComment({
        manuscriptId: other.manuscriptId,
        anchor: anchor(other, 'porte'),
        body: 'B',
        author: AUTHOR,
        now: T1,
      });

      expect(() =>
        store.updateAnchors(
          seeded.manuscriptId,
          [
            { id: mine.id, anchor: { ...a, from: 18, to: 33 } },
            { id: theirs.id, anchor: { ...anchor(other, 'porte'), state: 'stale' } },
          ],
          T2,
        ),
      ).toThrow(/autre ouvrage/u);
      expect(store.get(mine.id)).toMatchObject({ anchor: { from: 17 } });
      expect(store.get(theirs.id)).toMatchObject({ anchor: { state: 'attached' } });
    });
  });

  it('ancre incohérente refusée (citation et positions)', async () => {
    await withStore(({ store, seeded }) => {
      expect(() =>
        store.createComment({
          manuscriptId: seeded.manuscriptId,
          anchor: { ...anchor(seeded, 'porte'), to: 40 },
          body: '',
          author: AUTHOR,
          now: T1,
        }),
      ).toThrow(/Ancre incohérente/u);
    });
  });
});

describe('Statuts (REQ-FUN-032.03)', () => {
  it('résoudre puis rouvrir : statut et historique corrects', async () => {
    await withStore(({ store, seeded }) => {
      const comment = store.createComment({
        manuscriptId: seeded.manuscriptId,
        anchor: anchor(seeded, 'ouvrit la porte'),
        body: 'À revoir',
        author: AUTHOR,
        now: T1,
      });

      expect(store.setStatus(comment.id, 'resolved', AUTHOR, T2).status).toBe('resolved');
      expect(() => store.setStatus(comment.id, 'resolved', AUTHOR, T2)).toThrow(/déjà résolu/u);
      expect(store.setStatus(comment.id, 'open', AUTHOR, T3)).toMatchObject({
        status: 'open',
        updatedAt: T3,
      });
      expect(store.events(comment.id).map((event) => [event.action, event.at])).toEqual([
        ['created', T1],
        ['resolved', T2],
        ['reopened', T3],
      ]);
    });
  });

  it('une note privée n’a pas de statut', async () => {
    await withStore(({ store, seeded }) => {
      const note = store.createNote({
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Idée',
        author: AUTHOR,
        now: T1,
      });
      expect(() => store.setStatus(note.id, 'resolved', AUTHOR, T2)).toThrow(/commentaires/u);
    });
  });
});

describe('Réattachement manuel (REQ-FUN-032.04)', () => {
  it('orphelin, puis rattaché à un nouveau passage ; nouveau texte gardé', async () => {
    await withStore(({ store, seeded }) => {
      const a = anchor(seeded, 'ouvrit la porte');
      const comment = store.createComment({
        manuscriptId: seeded.manuscriptId,
        anchor: a,
        body: 'Passage',
        author: AUTHOR,
        now: T1,
      });
      store.updateAnchors(
        seeded.manuscriptId,
        [{ id: comment.id, anchor: { ...a, state: 'orphaned' } }],
        T2,
      );

      const sky = anchor(seeded, 'Le ciel était bleu');
      expect(store.reattach(comment.id, sky, 'reattached', AUTHOR, T3).anchor).toEqual(sky);
      expect(() =>
        store.reattach(comment.id, { ...sky, state: 'stale' }, 'quote_accepted', AUTHOR, T3),
      ).toThrow(/attachée/u);
      store.reattach(comment.id, anchor(seeded, 'bleu'), 'quote_accepted', AUTHOR, T3);
      expect(store.events(comment.id).map((event) => event.action)).toEqual([
        'created',
        'anchor',
        'reattached',
        'quote_accepted',
      ]);
    });
  });
});

describe('Modification, suppression, intégrité', () => {
  it('texte modifié : historique ; texte identique : rien', async () => {
    await withStore(({ store, seeded }) => {
      const note = store.createNote({
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Un',
        author: AUTHOR,
        now: T1,
      });
      store.editBody(note.id, 'Un', AUTHOR, T2);
      expect(store.editBody(note.id, 'Deux', AUTHOR, T3)).toMatchObject({
        body: 'Deux',
        updatedAt: T3,
      });
      expect(store.events(note.id).map((event) => event.action)).toEqual(['created', 'edited']);
      expect(() => store.editBody(note.id, 'x'.repeat(10_001), AUTHOR, T3)).toThrow(/10/u);
    });
  });

  it('suppression définitive avec l’historique ; les autres annotations restent', async () => {
    await withStore(({ database, store, seeded }) => {
      const input = {
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        author: AUTHOR,
        now: T1,
      };
      const gone = store.createNote({ ...input, body: 'A' });
      const kept = store.createNote({ ...input, body: 'B' });

      store.delete(gone.id);
      expect(store.list(seeded.manuscriptId).map((note) => note.id)).toEqual([kept.id]);
      expect(count(database, 'annotation_events')).toBe(1);
      expect(() => store.get(gone.id)).toThrow(/introuvable/u);
    });
  });

  it('la base refuse : scène ou bloc d’un autre ouvrage, forme invalide, historique modifié', async () => {
    await withStore(({ database, store, seeded }) => {
      const other = seedManuscript(database, TEXT);

      expect(() =>
        store.createNote({
          manuscriptId: seeded.manuscriptId,
          sceneId: other.sceneId,
          body: 'Ailleurs',
          author: AUTHOR,
          now: T1,
        }),
      ).toThrow();
      expect(() =>
        store.createComment({
          manuscriptId: seeded.manuscriptId,
          anchor: anchor(other, 'porte'),
          body: 'Ailleurs',
          author: AUTHOR,
          now: T1,
        }),
      ).toThrow();
      expect(count(database, 'annotations')).toBe(0);
      expect(count(database, 'annotation_events')).toBe(0);

      const insert = (kind: string, sceneId: string | null, status: string | null) => () =>
        database
          .prepare(
            `INSERT INTO annotations (id, project_id, manuscript_id, kind, body, author, created_at,
               updated_at, scene_id, status) VALUES (?, ?, ?, ?, 'x', 'Auteur', ?, ?, ?, ?)`,
          )
          .run(randomUUID(), seeded.projectId, seeded.manuscriptId, kind, T1, T1, sceneId, status);
      expect(insert('note', null, null)).toThrow(/CHECK/u);
      expect(insert('note', seeded.sceneId, 'open')).toThrow(/CHECK/u);
      expect(insert('comment', null, 'open')).toThrow(/CHECK/u);
      expect(insert('marqueur', seeded.sceneId, null)).toThrow(/CHECK/u);

      const note = store.createNote({
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Idée',
        author: AUTHOR,
        now: T1,
      });
      expect(() => database.prepare("UPDATE annotation_events SET author = 'Autre'").run()).toThrow(
        /RS_IMMUTABLE/u,
      );
      expect(() =>
        database.prepare("UPDATE annotations SET author = 'Autre' WHERE id = ?").run(note.id),
      ).toThrow(/RS_IMMUTABLE_PARENT/u);
    });
  });

  it('suppression définitive du roman : annotations effacées avec lui', async () => {
    await withStore(async ({ database, store, seeded }) => {
      const kept = seedManuscript(database, TEXT);
      store.createNote({
        manuscriptId: seeded.manuscriptId,
        sceneId: seeded.sceneId,
        body: 'Partira',
        author: AUTHOR,
        now: T1,
      });
      store.createComment({
        manuscriptId: seeded.manuscriptId,
        anchor: anchor(seeded, 'porte'),
        body: 'Partira',
        author: AUTHOR,
        now: T1,
      });
      const stays = store.createNote({
        manuscriptId: kept.manuscriptId,
        sceneId: kept.sceneId,
        body: 'Reste',
        author: AUTHOR,
        now: T1,
      });
      const manuscripts = new SqliteManuscriptStore(database);

      await manuscripts.setTrashed(seeded.manuscriptId, true, T2);
      expect(store.list(seeded.manuscriptId)).toHaveLength(2);
      await manuscripts.purge(seeded.manuscriptId, T3);

      expect(store.list(seeded.manuscriptId)).toEqual([]);
      expect(store.list(kept.manuscriptId).map((note) => note.id)).toEqual([stays.id]);
      expect(count(database, 'annotation_events')).toBe(1);
    });
  });
});
