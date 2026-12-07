import { test } from 'node:test';
import assert from 'node:assert/strict';

import { setTimeout as wait } from 'node:timers/promises';

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';

import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../src/repositories/chapterRepository.ts';

import { ManuscriptService } from '../src/services/manuscriptService.ts';
import { AutoSaveService } from '../src/services/autoSaveService.ts';
import { ManuscriptAutoSaveService } from '../src/services/manuscriptAutoSaveService.ts';

import { defaultPageLayout } from '../src/models/pageLayout.ts';

import type { RichDocument } from '../src/models/richContent.ts';

function document(text: string): RichDocument {
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text,
            marks: [{ type: 'bold' }],
          },
        ],
      },
    ],
  };
}

function setup(path = ':memory:') {
  const database = openDatabase(path);

  migrateDatabase(database);

  const manuscripts = new ManuscriptRepository(database);
  const chapters = new ChapterRepository(database);

  const manuscript = manuscripts.create({
    title: 'Roman fictif',
  });

  const chapter = chapters.create({
    manuscriptId: manuscript.id,
    title: 'Chapitre fictif',
  });

  const autoSave = new ManuscriptAutoSaveService(database, {
    delayMs: 10000,
    maxDelayMs: 20000,
  });

  const service = new ManuscriptService(database);

  return {
    database,
    manuscripts,
    chapters,
    manuscript,
    chapter,
    autoSave,
    service,
  };
}

function withDatabase(operation: (context: ReturnType<typeof setup>) => void): void {
  const context = setup();

  try {
    operation(context);
  } finally {
    try {
      assert.equal(context.autoSave.close(), true);
    } finally {
      context.database.close();
    }
  }
}

test('Initialiser le moteur de sauvegarde', () => {
  const service = new AutoSaveService<string>(() => {});

  assert.deepEqual(service.getState(), {
    status: 'idle',
    pendingCount: 0,
    lastSavedAt: null,
    error: null,
  });

  service.close();
});

test('Placer une modification en attente', () => {
  const service = new AutoSaveService<string>(() => {});

  service.queue('chapter-1', 'Texte');

  assert.equal(service.getState().status, 'pending');
  assert.equal(service.getState().pendingCount, 1);

  service.close();
});

test('Enregistrer immédiatement avec flush', () => {
  const saved: string[] = [];

  const service = new AutoSaveService<string>((_key, value) => saved.push(value));

  service.queue('chapter-1', 'Texte');

  assert.equal(service.flush(), true);
  assert.deepEqual(saved, ['Texte']);
  assert.equal(service.getState().status, 'saved');

  service.close();
});

test('Regrouper les modifications successives', () => {
  const saved: string[] = [];

  const service = new AutoSaveService<string>((_key, value) => saved.push(value));

  service.queue('chapter-1', 'A');
  service.queue('chapter-1', 'AB');
  service.queue('chapter-1', 'ABC');

  assert.equal(service.getState().pendingCount, 1);

  service.flush();

  assert.deepEqual(saved, ['ABC']);

  service.close();
});

test('Conserver plusieurs modifications indépendantes', () => {
  const saved = new Map<string, string>();

  const service = new AutoSaveService<string>((key, value) => saved.set(key, value));

  service.queue('chapter-1', 'Premier');
  service.queue('chapter-2', 'Second');

  service.flush();

  assert.equal(saved.get('chapter-1'), 'Premier');
  assert.equal(saved.get('chapter-2'), 'Second');

  service.close();
});

test('Déclencher automatiquement la sauvegarde', async () => {
  const saved: string[] = [];

  const service = new AutoSaveService<string>((_key, value) => saved.push(value), {
    delayMs: 20,
    maxDelayMs: 100,
  });

  try {
    service.queue('chapter-1', 'Automatique');

    await wait(150);

    assert.deepEqual(saved, ['Automatique']);
    assert.equal(service.getState().status, 'saved');
  } finally {
    service.close();
  }
});

test('Ne pas repousser indéfiniment la sauvegarde', async () => {
  const saved: string[] = [];

  const service = new AutoSaveService<string>((_key, value) => saved.push(value), {
    delayMs: 1000,
    maxDelayMs: 1000,
  });

  try {
    for (let index = 0; index < 12; index++) {
      service.queue('chapter-1', String(index));
      await wait(100);
    }

    assert.ok(saved.length >= 1);

    service.flush();

    assert.equal(saved.at(-1), '11');
  } finally {
    service.close();
  }
});

test('Conserver une copie indépendante des données', () => {
  const saved: { text: string }[] = [];

  const service = new AutoSaveService<{ text: string }>((_key, value) => saved.push(value));

  const value = { text: 'Original' };

  service.queue('chapter-1', value);

  value.text = 'Modifié extérieurement';

  service.flush();

  assert.deepEqual(saved, [{ text: 'Original' }]);

  service.close();
});

test('Conserver les modifications après une erreur', () => {
  let fail = true;

  const service = new AutoSaveService<string>(() => {
    if (fail) {
      throw new Error('Erreur simulée');
    }
  });

  service.queue('chapter-1', 'Texte');

  assert.equal(service.flush(), false);
  assert.equal(service.getState().status, 'error');
  assert.equal(service.getState().pendingCount, 1);
  assert.equal(service.getState().error, 'Erreur simulée');

  fail = false;

  service.close();
});

test('Réessayer après une erreur', () => {
  let fail = true;
  const saved: string[] = [];

  const service = new AutoSaveService<string>((_key, value) => {
    if (fail) {
      throw new Error('Erreur simulée');
    }

    saved.push(value);
  });

  service.queue('chapter-1', 'Texte conservé');

  assert.equal(service.flush(), false);

  fail = false;

  assert.equal(service.retry(), true);
  assert.equal(service.getState().status, 'saved');
  assert.equal(service.getState().pendingCount, 0);
  assert.deepEqual(saved, ['Texte conservé']);

  service.close();
});

test('Ne pas réécrire les opérations déjà réussies', () => {
  let fail = true;
  const saved: string[] = [];

  const service = new AutoSaveService<string>((key, value) => {
    if (key === 'second' && fail) {
      throw new Error('Erreur simulée');
    }

    saved.push(value);
  });

  service.queue('first', 'Premier');
  service.queue('second', 'Second');

  assert.equal(service.flush(), false);
  assert.equal(service.getState().pendingCount, 1);

  fail = false;

  service.retry();

  assert.deepEqual(saved, ['Premier', 'Second']);

  service.close();
});

test('Enregistrer les modifications avant fermeture', () => {
  const saved: string[] = [];

  const service = new AutoSaveService<string>((_key, value) => saved.push(value));

  service.queue('chapter-1', 'Dernière modification');

  assert.equal(service.close(), true);
  assert.deepEqual(saved, ['Dernière modification']);
});

test('Refuser la fermeture si la sauvegarde échoue', () => {
  let fail = true;

  const service = new AutoSaveService<string>(() => {
    if (fail) {
      throw new Error('Erreur simulée');
    }
  });

  service.queue('chapter-1', 'Texte');

  assert.equal(service.close(), false);
  assert.equal(service.getState().pendingCount, 1);

  fail = false;

  assert.equal(service.close(), true);
});

test('Refuser une modification après fermeture', () => {
  const service = new AutoSaveService<string>(() => {});

  service.close();

  assert.throws(() => service.queue('chapter-1', 'Texte'), /fermé/);
});

test('Sauvegarder automatiquement le texte enrichi', () => {
  withDatabase(({ autoSave, service, manuscript, chapter }) => {
    const text = 'Nouveau texte enrichi.';

    autoSave.saveChapterContent(chapter.id, text, document(text));

    assert.equal(autoSave.flush(), true);

    const opened = service.openRequired(manuscript.id);

    assert.equal(opened.chapters[0]?.content, text);

    assert.deepEqual(opened.chapters[0]?.richContent, document(text));
  });
});

test('Sauvegarder le titre du chapitre', () => {
  withDatabase(({ autoSave, service, manuscript, chapter }) => {
    autoSave.saveChapterTitle(chapter.id, 'Nouveau chapitre');

    autoSave.flush();

    assert.equal(service.openRequired(manuscript.id).chapters[0]?.title, 'Nouveau chapitre');
  });
});

test('Sauvegarder le titre du manuscrit', () => {
  withDatabase(({ autoSave, service, manuscript }) => {
    autoSave.saveManuscriptTitle(manuscript.id, 'Nouveau roman');

    autoSave.flush();

    assert.equal(service.openRequired(manuscript.id).title, 'Nouveau roman');
  });
});

test('Sauvegarder les paramètres de mise en page', () => {
  withDatabase(({ autoSave, service, manuscript }) => {
    const layout = structuredClone(defaultPageLayout);

    layout.paperFormat = 'book';
    layout.mirrorMargins = true;

    autoSave.savePageLayout(manuscript.id, layout);

    autoSave.flush();

    assert.deepEqual(service.openRequired(manuscript.id).layout, layout);
  });
});

test('Réessayer après une erreur SQLite', () => {
  withDatabase(({ database, autoSave, service, manuscript, chapter }) => {
    database.exec(`
      CREATE TRIGGER test_autosave_failure
      BEFORE UPDATE ON chapters
      BEGIN
        SELECT RAISE(ABORT, 'Erreur simulée');
      END;
    `);

    const text = 'Texte à conserver';

    autoSave.saveChapterContent(chapter.id, text, document(text));

    assert.equal(autoSave.flush(), false);
    assert.equal(autoSave.getState().pendingCount, 1);

    database.exec('DROP TRIGGER test_autosave_failure');

    assert.equal(autoSave.retry(), true);

    assert.equal(service.openRequired(manuscript.id).chapters[0]?.content, text);
  });
});

test('Retrouver une sauvegarde après réouverture', () => {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-autosave-'));

  const path = join(directory, 'test.sqlite');

  try {
    const context = setup(path);

    const text = 'Dernier texte sauvegardé.';

    try {
      context.autoSave.saveChapterContent(context.chapter.id, text, document(text));

      assert.equal(context.autoSave.close(), true);
    } finally {
      context.database.close();
    }

    const reopened = openDatabase(path);

    try {
      migrateDatabase(reopened);

      const service = new ManuscriptService(reopened);

      const restored = service.openRequired(context.manuscript.id);

      assert.equal(restored.chapters[0]?.content, text);

      assert.deepEqual(restored.chapters[0]?.richContent, document(text));
    } finally {
      reopened.close();
    }
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
});
