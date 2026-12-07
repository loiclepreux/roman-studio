import { test } from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';

import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../src/repositories/chapterRepository.ts';

function setup() {
  const database = openDatabase(':memory:');

  migrateDatabase(database);

  const manuscripts = new ManuscriptRepository(database);
  const chapters = new ChapterRepository(database);

  const manuscript = manuscripts.create({
    title: 'Roman fictif',
  });

  return {
    database,
    manuscripts,
    chapters,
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

test('Créer un chapitre', () => {
  withDatabase(({ chapters, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre 1',
      content: 'Il était une fois...',
    });

    assert.ok(chapter.id);
    assert.equal(chapter.position, 0);
    assert.equal(chapter.title, 'Chapitre 1');
    assert.equal(chapter.content, 'Il était une fois...');
  });
});

test('Retrouver un chapitre', () => {
  withDatabase(({ chapters, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre 1',
    });

    assert.deepEqual(chapters.findById(chapter.id), chapter);
  });
});

test('Retourner null pour un chapitre inconnu', () => {
  withDatabase(({ chapters }) => {
    assert.equal(chapters.findById('inconnu'), null);
  });
});

test('Attribuer automatiquement les positions', () => {
  withDatabase(({ chapters, manuscript }) => {
    for (let index = 0; index < 5; index++) {
      const chapter = chapters.create({
        manuscriptId: manuscript.id,
        title: `Chapitre ${index + 1}`,
      });

      assert.equal(chapter.position, index);
    }

    assert.equal(chapters.count(manuscript.id), 5);
  });
});

test('Modifier le titre et le contenu', () => {
  withDatabase(({ chapters, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Ancien titre',
    });

    const updated = chapters.update(chapter.id, {
      title: 'Nouveau titre',
      content: 'Nouveau contenu.',
    });

    assert.equal(updated.title, 'Nouveau titre');
    assert.equal(updated.content, 'Nouveau contenu.');
    assert.equal(updated.createdAt, chapter.createdAt);
  });
});

test('Modifier uniquement le titre', () => {
  withDatabase(({ chapters, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Ancien titre',
      content: 'Texte conservé.',
    });

    const updated = chapters.update(chapter.id, {
      title: 'Nouveau titre',
    });

    assert.equal(updated.content, 'Texte conservé.');
  });
});

test('Déplacer un chapitre vers le début', () => {
  withDatabase(({ chapters, manuscript }) => {
    const created = ['A', 'B', 'C'].map((title) =>
      chapters.create({
        manuscriptId: manuscript.id,
        title,
      }),
    );

    chapters.move(created[2]!.id, 0);

    const result = chapters.findByManuscript(manuscript.id);

    assert.deepEqual(
      result.map((chapter) => chapter.title),
      ['C', 'A', 'B'],
    );

    assert.deepEqual(
      result.map((chapter) => chapter.position),
      [0, 1, 2],
    );
  });
});

test('Déplacer un chapitre vers la fin', () => {
  withDatabase(({ chapters, manuscript }) => {
    const created = ['A', 'B', 'C'].map((title) =>
      chapters.create({
        manuscriptId: manuscript.id,
        title,
      }),
    );

    chapters.move(created[0]!.id, 2);

    assert.deepEqual(
      chapters.findByManuscript(manuscript.id).map((chapter) => chapter.title),
      ['B', 'C', 'A'],
    );
  });
});

test('Refuser un déplacement hors limites', () => {
  withDatabase(({ chapters, manuscript }) => {
    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'A',
    });

    assert.throws(() => chapters.move(chapter.id, 5), /hors limites/);

    assert.equal(chapters.findById(chapter.id)?.position, 0);
  });
});

test('Supprimer et renuméroter les chapitres', () => {
  withDatabase(({ chapters, manuscript }) => {
    const created = ['A', 'B', 'C'].map((title) =>
      chapters.create({
        manuscriptId: manuscript.id,
        title,
      }),
    );

    assert.equal(chapters.delete(created[1]!.id), true);

    const remaining = chapters.findByManuscript(manuscript.id);

    assert.deepEqual(
      remaining.map((chapter) => chapter.title),
      ['A', 'C'],
    );

    assert.deepEqual(
      remaining.map((chapter) => chapter.position),
      [0, 1],
    );
  });
});

test('Refuser un chapitre sans manuscrit valide', () => {
  withDatabase(({ chapters }) => {
    assert.throws(() => {
      chapters.create({
        manuscriptId: 'inconnu',
        title: 'Chapitre orphelin',
      });
    }, /FOREIGN KEY/i);
  });
});

test('Isoler les chapitres de plusieurs manuscrits', () => {
  withDatabase(({ chapters, manuscripts, manuscript }) => {
    const second = manuscripts.create({
      title: 'Second roman',
    });

    chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre A',
    });

    chapters.create({
      manuscriptId: second.id,
      title: 'Chapitre B',
    });

    assert.equal(chapters.count(manuscript.id), 1);
    assert.equal(chapters.count(second.id), 1);

    assert.equal(chapters.findByManuscript(second.id)[0]?.position, 0);
  });
});

test('Supprimer les chapitres en cascade', () => {
  withDatabase(({ chapters, manuscripts, manuscript }) => {
    chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre A',
    });

    chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre B',
    });

    manuscripts.delete(manuscript.id);

    assert.equal(chapters.count(manuscript.id), 0);
  });
});

test('Conserver les caractères spéciaux', () => {
  withDatabase(({ chapters, manuscript }) => {
    const content = 'Éléonore — « Bonjour ! » 雪\n\nSuite.';

    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Été',
      content,
    });

    assert.equal(chapters.findById(chapter.id)?.content, content);
  });
});

test('Annuler un déplacement interrompu', () => {
  withDatabase(({ database, chapters, manuscript }) => {
    const first = chapters.create({
      manuscriptId: manuscript.id,
      title: 'A',
    });

    chapters.create({
      manuscriptId: manuscript.id,
      title: 'B',
    });

    const before = chapters.findByManuscript(manuscript.id);

    database.exec(`
      CREATE TRIGGER test_move_failure
      BEFORE UPDATE OF position ON chapters
      WHEN NEW.position = 0
      BEGIN
        SELECT RAISE(ABORT, 'Erreur simulée');
      END;
    `);

    assert.throws(() => chapters.move(first.id, 1), /Erreur simulée/);

    assert.deepEqual(chapters.findByManuscript(manuscript.id), before);
  });
});
