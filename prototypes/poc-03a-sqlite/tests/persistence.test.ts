import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';
import { transaction } from '../src/database/transaction.ts';

import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../src/repositories/chapterRepository.ts';
import { RichContentRepository } from '../src/repositories/richContentRepository.ts';
import { PageLayoutRepository } from '../src/repositories/pageLayoutRepository.ts';

import { ManuscriptService } from '../src/services/manuscriptService.ts';
import { ManuscriptAutoSaveService } from '../src/services/manuscriptAutoSaveService.ts';
import { IntegrityService } from '../src/services/integrityService.ts';

import { defaultPageLayout } from '../src/models/pageLayout.ts';

import type { RichDocument } from '../src/models/richContent.ts';

function createDocument(text: string): RichDocument {
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text,
            marks: [{ type: 'italic' }],
          },
        ],
      },
    ],
  };
}

function connect(path: string) {
  const database = openDatabase(path);

  try {
    migrateDatabase(database);

    return {
      database,
      manuscripts: new ManuscriptRepository(database),
      chapters: new ChapterRepository(database),
      rich: new RichContentRepository(database),
      layouts: new PageLayoutRepository(database),
      service: new ManuscriptService(database),
      integrity: new IntegrityService(database),
    };
  } catch (error) {
    database.close();
    throw error;
  }
}

function withFile(operation: (path: string) => void): void {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-persistence-'));

  try {
    operation(join(directory, 'test.sqlite'));
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
}

function generateText(wordCount: number): string {
  const words = [
    'roman',
    'fictif',
    'chapitre',
    'histoire',
    'personnage',
    'aventure',
    'mémoire',
    'écriture',
    'paysage',
    'imaginaire',
  ];

  return Array.from({ length: wordCount }, (_, index) => words[index % words.length]).join(' ');
}

function createLargeManuscript(path: string, chapterCount: number, wordsPerChapter: number) {
  const context = connect(path);

  try {
    const manuscript = transaction(context.database, () => {
      const created = context.manuscripts.create({
        title: 'Roman fictif volumineux',
      });

      for (let index = 0; index < chapterCount; index++) {
        const chapter = context.chapters.create({
          manuscriptId: created.id,
          title: `Chapitre ${index + 1}`,
        });

        const text = generateText(wordsPerChapter);

        context.rich.save(chapter.id, text, createDocument(text));
      }

      context.layouts.save(created.id, {
        ...structuredClone(defaultPageLayout),
        paperFormat: 'book',
        mirrorMargins: true,
        firstPageNumber: 10,
      });

      return created;
    });

    return context.service.openRequired(manuscript.id);
  } finally {
    context.database.close();
  }
}

function testLargeManuscript(chapterCount: number, wordsPerChapter: number): void {
  withFile((path) => {
    const start = performance.now();

    const expected = createLargeManuscript(path, chapterCount, wordsPerChapter);

    const writtenAt = performance.now();

    const reopened = connect(path);

    try {
      const restored = reopened.service.openRequired(expected.id);

      const readAt = performance.now();

      assert.deepEqual(restored, expected);

      assert.equal(restored.chapters.length, chapterCount);

      const wordCount = restored.chapters.reduce(
        (total, chapter) => total + chapter.content.split(/\s+/u).length,
        0,
      );

      assert.equal(wordCount, chapterCount * wordsPerChapter);

      assert.equal(reopened.integrity.check().valid, true);

      console.log(
        `[PERFORMANCE] ${wordCount} mots, ` +
          `${chapterCount} chapitres — ` +
          `préparation et écriture : ` +
          `${(writtenAt - start).toFixed(2)} ms ; ` +
          `réouverture : ` +
          `${(readAt - writtenAt).toFixed(2)} ms`,
      );
    } finally {
      reopened.database.close();
    }
  });
}

test('Conserver un roman de 100 000 mots', () => {
  testLargeManuscript(50, 2000);
});

test('Conserver un roman de 500 000 mots', () => {
  testLargeManuscript(100, 5000);
});

test('Conserver un manuscrit de 200 chapitres', () => {
  testLargeManuscript(200, 500);
});

test('Conserver les données après 20 réouvertures', () => {
  withFile((path) => {
    const expected = createLargeManuscript(path, 5, 1000);

    for (let index = 0; index < 20; index++) {
      const context = connect(path);

      try {
        assert.deepEqual(context.service.openRequired(expected.id), expected);

        assert.equal(context.integrity.check().valid, true);
      } finally {
        context.database.close();
      }
    }
  });
});

test('Conserver 1 000 modifications successives', () => {
  withFile((path) => {
    const expected = createLargeManuscript(path, 1, 100);

    const chapterId = expected.chapters[0]!.id;

    const context = connect(path);

    const autoSave = new ManuscriptAutoSaveService(context.database);

    try {
      for (let index = 1; index <= 1000; index++) {
        const text = `Modification numéro ${index}`;

        autoSave.saveChapterContent(chapterId, text, createDocument(text));

        if (index % 10 === 0) {
          assert.equal(autoSave.flush(), true);
        }
      }

      assert.equal(autoSave.close(), true);

      assert.equal(context.integrity.check().valid, true);
    } finally {
      autoSave.close();
      context.database.close();
    }

    const reopened = connect(path);

    try {
      const restored = reopened.service.openRequired(expected.id);

      assert.equal(restored.chapters[0]?.content, 'Modification numéro 1000');

      assert.deepEqual(
        restored.chapters[0]?.richContent,
        createDocument('Modification numéro 1000'),
      );
    } finally {
      reopened.database.close();
    }
  });
});

test('Lire les données depuis deux connexions', () => {
  withFile((path) => {
    const expected = createLargeManuscript(path, 2, 100);

    const first = connect(path);

    try {
      const second = connect(path);

      try {
        first.manuscripts.update(expected.id, {
          title: 'Titre actualisé',
        });

        assert.equal(second.service.openRequired(expected.id).title, 'Titre actualisé');
      } finally {
        second.database.close();
      }
    } finally {
      first.database.close();
    }
  });
});

test('Isoler une lecture pendant une écriture', () => {
  withFile((path) => {
    const expected = createLargeManuscript(path, 1, 100);

    const first = connect(path);

    try {
      const second = connect(path);

      try {
        transaction(first.database, () => {
          first.manuscripts.update(expected.id, {
            title: 'Titre non encore validé',
          });

          assert.equal(second.service.openRequired(expected.id).title, expected.title);
        });

        assert.equal(second.service.openRequired(expected.id).title, 'Titre non encore validé');
      } finally {
        second.database.close();
      }
    } finally {
      first.database.close();
    }
  });
});

test('Conserver une sauvegarde pendant un verrouillage', () => {
  withFile((path) => {
    const expected = createLargeManuscript(path, 1, 100);

    const first = connect(path);

    try {
      const second = connect(path);

      const autoSave = new ManuscriptAutoSaveService(second.database);

      try {
        second.database.exec('PRAGMA busy_timeout = 50');

        transaction(first.database, () => {
          autoSave.saveManuscriptTitle(expected.id, 'Titre après verrouillage');

          assert.equal(autoSave.flush(), false);

          assert.equal(autoSave.getState().status, 'error');

          assert.equal(autoSave.getState().pendingCount, 1);
        });

        assert.equal(autoSave.retry(), true);

        assert.equal(second.service.openRequired(expected.id).title, 'Titre après verrouillage');
      } finally {
        autoSave.close();
        second.database.close();
      }
    } finally {
      first.database.close();
    }
  });
});

async function interruptProcess(
  path: string,
  manuscriptId: string,
  mode: 'before-commit' | 'after-commit',
): Promise<void> {
  const fixture = fileURLToPath(new URL('./fixtures/interruptedWrite.ts', import.meta.url));

  const child = spawn(
    process.execPath,
    ['--experimental-strip-types', fixture, path, manuscriptId, mode],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    },
  );

  await new Promise<void>((resolve, reject) => {
    let ready = false;
    let output = '';
    let errors = '';
    let failure: Error | null = null;

    const timer = setTimeout(() => {
      failure = new Error('Le processus de test ne répond pas.');

      child.kill('SIGKILL');
    }, 10000);

    child.stdout.on('data', (chunk) => {
      output += String(chunk);

      if (!ready && output.includes('READY\n')) {
        ready = true;
        child.kill('SIGKILL');
      }
    });

    child.stderr.on('data', (chunk) => {
      errors += String(chunk);
    });

    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.once('close', (code, signal) => {
      clearTimeout(timer);

      if (failure) {
        reject(failure);
        return;
      }

      if (!ready || (code === 0 && signal === null)) {
        reject(new Error(`Interruption non confirmée : ${errors}`));

        return;
      }

      resolve();
    });
  });
}

async function testInterruption(mode: 'before-commit' | 'after-commit'): Promise<void> {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-interruption-'));

  const path = join(directory, 'test.sqlite');

  try {
    const expected = createLargeManuscript(path, 2, 100);

    await interruptProcess(path, expected.id, mode);

    const reopened = connect(path);

    try {
      const restored = reopened.service.openRequired(expected.id);

      assert.equal(restored.title, mode === 'after-commit' ? 'Titre modifié' : expected.title);

      assert.deepEqual(restored.chapters, expected.chapters);

      assert.deepEqual(restored.layout, expected.layout);

      assert.equal(reopened.integrity.check().valid, true);
    } finally {
      reopened.database.close();
    }
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
}

test('Résister à un arrêt brutal avant COMMIT', async () => {
  await testInterruption('before-commit');
});

test('Résister à un arrêt brutal après COMMIT', async () => {
  await testInterruption('after-commit');
});

test('Supprimer un roman sans données orphelines', () => {
  withFile((path) => {
    const expected = createLargeManuscript(path, 20, 100);

    const context = connect(path);

    try {
      assert.equal(context.manuscripts.delete(expected.id), true);

      assert.equal(context.chapters.count(expected.id), 0);

      assert.equal(context.layouts.findByManuscript(expected.id), null);

      assert.equal(context.integrity.check().valid, true);
    } finally {
      context.database.close();
    }

    const reopened = connect(path);

    try {
      assert.equal(reopened.service.open(expected.id), null);

      assert.equal(reopened.integrity.check().valid, true);
    } finally {
      reopened.database.close();
    }
  });
});
