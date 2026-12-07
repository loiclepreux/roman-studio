/**
 * Sauvegarde automatique (REQ-FUN-027.03, 027.04, 019.03).
 * L'autosave repose sur les révisions (décision D03) : jamais d'état
 * « enregistré » sans révision confirmée, jamais d'écrasement silencieux.
 */
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { openDatabase } from '../src/database/connection.ts';
import { AutoSaveService } from '../src/services/autoSaveService.ts';
import { ManuscriptAutoSaveService } from '../src/services/manuscriptAutoSaveService.ts';
import { RevisionService } from '../src/services/revisionService.ts';
import { count, createDatabase, paragraph, seedMinimal, withTempDirectory } from './helpers.ts';

describe('Moteur de sauvegarde générique', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('Regroupe les modifications et enregistre après le délai', () => {
    const writes: [string, number][] = [];
    const service = new AutoSaveService<number>((key, value) => writes.push([key, value]), {
      delayMs: 1000,
      maxDelayMs: 5000,
    });

    service.queue('a', 1);
    service.queue('a', 2);
    service.queue('b', 3);
    expect(service.getState().status).toBe('pending');

    vi.advanceTimersByTime(999);
    expect(writes).toEqual([]);

    vi.advanceTimersByTime(1);
    expect(writes).toEqual([
      ['a', 2],
      ['b', 3],
    ]);
    expect(service.getState().status).toBe('saved');
  });

  test('Ne repousse pas indéfiniment la sauvegarde', () => {
    const writes: number[] = [];
    const service = new AutoSaveService<number>((_key, value) => writes.push(value), {
      delayMs: 1000,
      maxDelayMs: 3000,
    });

    for (let i = 0; i < 10; i += 1) {
      service.queue('a', i);
      vi.advanceTimersByTime(500);
    }

    expect(writes.length).toBeGreaterThan(0);
  });

  test('Conserve les modifications en erreur et permet de réessayer', () => {
    let fail = true;
    const writes: number[] = [];
    const service = new AutoSaveService<number>((_key, value) => {
      if (fail) {
        throw new Error('disque indisponible');
      }
      writes.push(value);
    });

    service.queue('a', 1);
    expect(service.flush()).toBe(false);
    expect(service.getState()).toMatchObject({ status: 'error', pendingCount: 1 });
    expect(service.close()).toBe(false);

    fail = false;
    expect(service.retry()).toBe(true);
    expect(writes).toEqual([1]);
    expect(service.close()).toBe(true);
    expect(() => service.queue('a', 2)).toThrow(/fermé/u);
  });

  test('Enregistre une copie indépendante des données', () => {
    const writes: { text: string }[] = [];
    const service = new AutoSaveService<{ text: string }>((_key, value) => writes.push(value));
    const value = { text: 'avant' };

    service.queue('a', value);
    value.text = 'après';
    service.flush();

    expect(writes).toEqual([{ text: 'avant' }]);
  });
});

describe('Sauvegarde automatique d’un manuscrit', () => {
  test('Un lot de saisies produit une seule révision', () => {
    const database = createDatabase();
    const seed = seedMinimal(database);
    const autosave = new ManuscriptAutoSaveService(database, seed.manuscript.id);

    for (const text of ['L', 'Le', 'Le c', 'Le chat']) {
      autosave.queue({ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph(text) });
    }

    expect(autosave.flush()).toBe(true);
    expect(count(database, 'revisions')).toBe(2);
    expect(autosave.getState().revisionId).toBe(seed.revisions.headRevisionId(seed.manuscript.id));
    expect(
      seed.revisions.readHead(seed.manuscript.id).chapters[0]?.scenes[0]?.blocks[0]?.text,
    ).toBe('Le chat');

    autosave.close();
    database.close();
  });

  test('CA-027.04 — conflit : état erreur, aucun écrasement, modifications conservées', () => {
    const database = createDatabase();
    const seed = seedMinimal(database);
    const autosave = new ManuscriptAutoSaveService(database, seed.manuscript.id);

    // Une autre fenêtre modifie le manuscrit.
    seed.revisions.applyChanges(
      seed.manuscript.id,
      { expectedRevisionId: seed.revision.revisionId },
      [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('Autre fenêtre') }],
    );

    autosave.queue({ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('Locale') });

    expect(autosave.flush()).toBe(false);
    expect(autosave.getState()).toMatchObject({ status: 'error', pendingCount: 1 });
    expect(autosave.getState().error).toMatch(/révision attendue/u);
    expect(
      seed.revisions.readHead(seed.manuscript.id).chapters[0]?.scenes[0]?.blocks[0]?.text,
    ).toBe('Autre fenêtre');

    database.close();
  });

  test('CA-027.03 — la révision confirmée est retrouvée après redémarrage', () => {
    withTempDirectory((directory) => {
      const path = join(directory, 'autosave.sqlite');
      const database = createDatabase(path);
      const seed = seedMinimal(database);
      const autosave = new ManuscriptAutoSaveService(database, seed.manuscript.id);

      autosave.queue(
        { op: 'insertBlock', sceneId: seed.ids.scene, node: paragraph('Ajouté hors ligne.') },
        { op: 'renameChapter', chapterId: seed.ids.chapter, title: 'Ouverture' },
      );
      expect(autosave.close()).toBe(true);
      database.close();

      const reopened = openDatabase(path);
      const head = new RevisionService(reopened).readHead(seed.manuscript.id);

      expect(head.sequence).toBe(2);
      expect(head.chapters[0]?.title).toBe('Ouverture');
      expect(head.chapters[0]?.scenes[0]?.blocks.at(-1)?.text).toBe('Ajouté hors ligne.');
      reopened.close();
    });
  });
});
