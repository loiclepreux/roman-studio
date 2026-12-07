import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';

import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../src/repositories/chapterRepository.ts';
import { RichContentRepository } from '../src/repositories/richContentRepository.ts';
import { PageLayoutRepository } from '../src/repositories/pageLayoutRepository.ts';

import { ManuscriptService } from '../src/services/manuscriptService.ts';

import { defaultPageLayout, type PageLayout } from '../src/models/pageLayout.ts';

import type { RichDocument } from '../src/models/richContent.ts';

function createRichDocument(text: string): RichDocument {
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text,
            marks: [{ type: 'bold' }, { type: 'italic' }],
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
  const rich = new RichContentRepository(database);
  const layouts = new PageLayoutRepository(database);
  const service = new ManuscriptService(database);

  const manuscript = manuscripts.create({
    title: 'Roman fictif',
  });

  return {
    database,
    manuscripts,
    chapters,
    rich,
    layouts,
    service,
    manuscript,
  };
}

function withDatabase(operation: (context: ReturnType<typeof setup>) => void): void {
  const context = setup();

  try {
    operation(context);
  } finally {
    context.database.close();
  }
}

test('Lister les manuscrits disponibles', () => {
  withDatabase(({ manuscripts, service }) => {
    manuscripts.create({ title: 'Second roman' });

    assert.equal(service.list().length, 2);
  });
});

test('Ouvrir un manuscrit existant', () => {
  withDatabase(({ service, manuscript }) => {
    const document = service.open(manuscript.id);

    assert.ok(document);
    assert.equal(document.id, manuscript.id);
    assert.equal(document.title, manuscript.title);
  });
});

test('Retourner null pour un manuscrit inconnu', () => {
  withDatabase(({ service }) => {
    assert.equal(service.open('inconnu'), null);
  });
});

test('Refuser une ouverture obligatoire inconnue', () => {
  withDatabase(({ service }) => {
    assert.throws(() => service.openRequired('inconnu'), /introuvable/);
  });
});

test('Ouvrir un manuscrit sans chapitre', () => {
  withDatabase(({ service, manuscript }) => {
    const document = service.openRequired(manuscript.id);

    assert.deepEqual(document.chapters, []);
  });
});

test('Récupérer les chapitres dans le bon ordre', () => {
  withDatabase(({ chapters, service, manuscript }) => {
    const created = ['A', 'B', 'C'].map((title) =>
      chapters.create({
        manuscriptId: manuscript.id,
        title,
      }),
    );

    chapters.move(created[2]!.id, 0);

    const document = service.openRequired(manuscript.id);

    assert.deepEqual(
      document.chapters.map((chapter) => chapter.title),
      ['C', 'A', 'B'],
    );
  });
});

test('Récupérer le texte brut et enrichi', () => {
  withDatabase(({ chapters, rich, service, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre enrichi',
    });

    const content = 'Texte fictif enrichi.';
    const document = createRichDocument(content);

    rich.save(chapter.id, content, document);

    const opened = service.openRequired(manuscript.id);

    assert.equal(opened.chapters[0]?.content, content);

    assert.deepEqual(opened.chapters[0]?.richContent, document);
  });
});

test('Récupérer la mise en page personnalisée', () => {
  withDatabase(({ layouts, service, manuscript }) => {
    const layout: PageLayout = {
      ...structuredClone(defaultPageLayout),
      paperFormat: 'book',
      mirrorMargins: true,
      firstPageNumber: 15,
    };

    layouts.save(manuscript.id, layout);

    assert.deepEqual(service.openRequired(manuscript.id).layout, layout);
  });
});

test('Utiliser la mise en page par défaut', () => {
  withDatabase(({ service, manuscript }) => {
    assert.deepEqual(service.openRequired(manuscript.id).layout, defaultPageLayout);
  });
});

test('Ne pas mélanger plusieurs manuscrits', () => {
  withDatabase(({ manuscripts, chapters, service, manuscript }) => {
    const second = manuscripts.create({
      title: 'Autre roman',
    });

    chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre A',
    });

    chapters.create({
      manuscriptId: second.id,
      title: 'Chapitre B',
    });

    const document = service.openRequired(manuscript.id);

    assert.equal(document.chapters.length, 1);
    assert.equal(document.chapters[0]?.title, 'Chapitre A');
  });
});

test('Refuser un ordre de chapitres incohérent', () => {
  withDatabase(({ database, chapters, service, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre A',
    });

    database
      .prepare(
        `
      UPDATE chapters
      SET position = 5
      WHERE id = ?
    `,
      )
      .run(chapter.id);

    assert.throws(() => service.openRequired(manuscript.id), /incohérent/);

    database
      .prepare(
        `
      UPDATE chapters
      SET position = 0
      WHERE id = ?
    `,
      )
      .run(chapter.id);

    assert.equal(service.openRequired(manuscript.id).chapters.length, 1);
  });
});

test('Réouvrir un manuscrit complet depuis le disque', () => {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-complete-'));

  const path = join(directory, 'test.sqlite');

  try {
    const context = setup(path);

    const expected = (() => {
      try {
        for (let index = 0; index < 5; index++) {
          const chapter = context.chapters.create({
            manuscriptId: context.manuscript.id,
            title: `Chapitre ${index + 1}`,
          });

          const text = `Contenu fictif ${index + 1}.`;

          context.rich.save(chapter.id, text, createRichDocument(text));
        }

        context.layouts.save(context.manuscript.id, {
          ...structuredClone(defaultPageLayout),
          paperFormat: 'book',
          mirrorMargins: true,
          zoom: 125,
          firstPageNumber: 10,
          header: {
            ...defaultPageLayout.header,
            enabled: true,
            mode: 'combined',
          },
        });

        return context.service.openRequired(context.manuscript.id);
      } finally {
        context.database.close();
      }
    })();

    const reopened = openDatabase(path);

    try {
      migrateDatabase(reopened);

      const service = new ManuscriptService(reopened);

      const restored = service.openRequired(expected.id);

      assert.deepEqual(restored, expected);
      assert.equal(restored.chapters.length, 5);
      assert.equal(restored.layout.paperFormat, 'book');
      assert.equal(restored.layout.mirrorMargins, true);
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
