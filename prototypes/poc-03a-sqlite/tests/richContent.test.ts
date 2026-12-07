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

import type { RichDocument } from '../src/models/richContent.ts';

function createDocument(): RichDocument {
  return {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: {
          level: 1,
          textAlign: 'center',
        },
        content: [
          {
            type: 'text',
            text: 'Le commencement',
          },
        ],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Éléonore',
            marks: [
              { type: 'bold' },
              { type: 'italic' },
              { type: 'underline' },
              { type: 'strike' },
              {
                type: 'textStyle',
                attrs: {
                  color: '#aa0000',
                  fontFamily: 'Georgia',
                  fontSize: '14pt',
                },
              },
              {
                type: 'highlight',
                attrs: {
                  color: '#ffff00',
                },
              },
            ],
          },
        ],
      },
      {
        type: 'pageBreak',
      },
      {
        type: 'paragraph',
        attrs: {
          textAlign: 'justify',
        },
        content: [
          {
            type: 'text',
            text: 'La suite du récit.',
          },
        ],
      },
    ],
  };
}

const plainText = 'Le commencement\nÉléonore\nLa suite du récit.';

function setup(path = ':memory:') {
  const database = openDatabase(path);

  migrateDatabase(database);

  const manuscripts = new ManuscriptRepository(database);

  const chapters = new ChapterRepository(database);

  const rich = new RichContentRepository(database);

  const manuscript = manuscripts.create({
    title: 'Roman fictif enrichi',
  });

  const chapter = chapters.create({
    manuscriptId: manuscript.id,
    title: 'Chapitre fictif',
  });

  return {
    database,
    chapters,
    rich,
    chapter,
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

test('Enregistrer un document enrichi', () => {
  withDatabase(({ rich, chapter }) => {
    const document = createDocument();

    const saved = rich.save(chapter.id, plainText, document);

    assert.equal(saved.content, plainText);
    assert.deepEqual(saved.richContent, document);
  });
});

test('Retrouver toutes les mises en forme', () => {
  withDatabase(({ rich, chapter }) => {
    const document = createDocument();

    rich.save(chapter.id, plainText, document);

    assert.deepEqual(rich.findByChapterId(chapter.id)?.richContent, document);
  });
});

test('Conserver les sauts de page', () => {
  withDatabase(({ rich, chapter }) => {
    rich.save(chapter.id, plainText, createDocument());

    const saved = rich.findByChapterId(chapter.id);

    assert.ok(saved?.richContent?.content.some((node) => node.type === 'pageBreak'));
  });
});

test('Conserver le texte brut associé', () => {
  withDatabase(({ chapters, rich, chapter }) => {
    rich.save(chapter.id, plainText, createDocument());

    assert.equal(chapters.findById(chapter.id)?.content, plainText);
  });
});

test('Mettre à jour le document enrichi', () => {
  withDatabase(({ rich, chapter }) => {
    rich.save(chapter.id, plainText, createDocument());

    const updated: RichDocument = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Nouveau texte.',
            },
          ],
        },
      ],
    };

    rich.save(chapter.id, 'Nouveau texte.', updated);

    assert.deepEqual(rich.findByChapterId(chapter.id)?.richContent, updated);
  });
});

test('Refuser un document invalide', () => {
  withDatabase(({ rich, chapter }) => {
    assert.throws(
      () => rich.save(chapter.id, 'Test', { type: 'invalid' } as unknown as RichDocument),
      /invalide/,
    );
  });
});

test('Refuser un nœud interne invalide', () => {
  withDatabase(({ rich, chapter }) => {
    const invalid = {
      type: 'doc',
      content: [{ type: 'text', text: 42 }],
    } as unknown as RichDocument;

    assert.throws(() => rich.save(chapter.id, 'Test', invalid), /invalide/);
  });
});

test('Refuser un chapitre inconnu', () => {
  withDatabase(({ rich }) => {
    assert.throws(() => rich.save('inconnu', plainText, createDocument()), /introuvable/);
  });
});

test('Retourner null pour un chapitre inconnu', () => {
  withDatabase(({ rich }) => {
    assert.equal(rich.findByChapterId('inconnu'), null);
  });
});

test('Lire un chapitre sans texte enrichi', () => {
  withDatabase(({ rich, chapter }) => {
    assert.equal(rich.findByChapterId(chapter.id)?.richContent, null);
  });
});

test('Préserver le document après une erreur', () => {
  withDatabase(({ rich, chapter }) => {
    const document = createDocument();

    rich.save(chapter.id, plainText, document);

    assert.throws(() => {
      rich.save(chapter.id, 'Texte incorrect', {} as RichDocument);
    });

    assert.deepEqual(rich.findByChapterId(chapter.id), {
      chapterId: chapter.id,
      content: plainText,
      richContent: document,
    });
  });
});

test('Bloquer une modification incohérente du texte brut', () => {
  withDatabase(({ chapters, rich, chapter }) => {
    rich.save(chapter.id, plainText, createDocument());

    assert.throws(
      () =>
        chapters.update(chapter.id, {
          content: 'Texte incohérent',
        }),
      /RichContentRepository/,
    );

    assert.equal(chapters.findById(chapter.id)?.content, plainText);
  });
});

test('Autoriser le renommage sans perte de mise en forme', () => {
  withDatabase(({ chapters, rich, chapter }) => {
    const document = createDocument();

    rich.save(chapter.id, plainText, document);

    chapters.update(chapter.id, {
      title: 'Nouveau titre',
    });

    assert.deepEqual(rich.findByChapterId(chapter.id)?.richContent, document);
  });
});

test('Annuler une écriture enrichie interrompue', () => {
  withDatabase(({ database, rich, chapter }) => {
    const before = rich.findByChapterId(chapter.id);

    database.exec(`
      CREATE TRIGGER test_rich_failure
      BEFORE UPDATE ON manuscripts
      BEGIN
        SELECT RAISE(ABORT, 'Erreur simulée');
      END;
    `);

    assert.throws(() => rich.save(chapter.id, plainText, createDocument()), /Erreur simulée/);

    assert.deepEqual(rich.findByChapterId(chapter.id), before);
  });
});

test('Conserver la mise en forme après réouverture', () => {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-rich-'));

  const path = join(directory, 'test.sqlite');

  try {
    const context = setup(path);
    const document = createDocument();

    try {
      context.rich.save(context.chapter.id, plainText, document);
    } finally {
      context.database.close();
    }

    const reopened = openDatabase(path);

    try {
      migrateDatabase(reopened);

      const rich = new RichContentRepository(reopened);

      assert.deepEqual(rich.findByChapterId(context.chapter.id), {
        chapterId: context.chapter.id,
        content: plainText,
        richContent: document,
      });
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
