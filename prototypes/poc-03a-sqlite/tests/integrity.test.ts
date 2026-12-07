import { test } from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';
import { transaction } from '../src/database/transaction.ts';

import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../src/repositories/chapterRepository.ts';
import { RichContentRepository } from '../src/repositories/richContentRepository.ts';
import { PageLayoutRepository } from '../src/repositories/pageLayoutRepository.ts';

import { IntegrityService } from '../src/services/integrityService.ts';
import { ManuscriptService } from '../src/services/manuscriptService.ts';

import { defaultPageLayout } from '../src/models/pageLayout.ts';

function setup() {
  const database = openDatabase(':memory:');

  migrateDatabase(database);

  const manuscripts = new ManuscriptRepository(database);
  const chapters = new ChapterRepository(database);
  const rich = new RichContentRepository(database);
  const layouts = new PageLayoutRepository(database);

  const integrity = new IntegrityService(database);
  const service = new ManuscriptService(database);

  return {
    database,
    manuscripts,
    chapters,
    rich,
    layouts,
    integrity,
    service,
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

test('Valider une transaction simple', () => {
  withDatabase(({ database, manuscripts }) => {
    transaction(database, () => {
      manuscripts.create({ title: 'Roman fictif' });
    });

    assert.equal(manuscripts.count(), 1);
    assert.equal(database.isTransaction, false);
  });
});

test('Annuler une transaction simple', () => {
  withDatabase(({ database, manuscripts }) => {
    assert.throws(() => {
      transaction(database, () => {
        manuscripts.create({ title: 'Roman fictif' });

        throw new Error('Erreur simulée');
      });
    }, /Erreur simulée/);

    assert.equal(manuscripts.count(), 0);
    assert.equal(database.isTransaction, false);
  });
});

test('Valider des transactions imbriquées', () => {
  withDatabase(({ database, manuscripts, chapters }) => {
    transaction(database, () => {
      const manuscript = manuscripts.create({
        title: 'Roman fictif',
      });

      transaction(database, () => {
        chapters.create({
          manuscriptId: manuscript.id,
          title: 'Chapitre 1',
        });
      });
    });

    assert.equal(manuscripts.count(), 1);
    assert.equal(database.isTransaction, false);
  });
});

test('Annuler les opérations imbriquées', () => {
  withDatabase(({ database, manuscripts, chapters }) => {
    assert.throws(() => {
      transaction(database, () => {
        const manuscript = manuscripts.create({
          title: 'Roman fictif',
        });

        chapters.create({
          manuscriptId: manuscript.id,
          title: 'Chapitre 1',
        });

        throw new Error('Erreur finale');
      });
    }, /Erreur finale/);

    assert.equal(manuscripts.count(), 0);

    const row = database.prepare('SELECT COUNT(*) AS total FROM chapters').get();

    assert.equal(row?.total, 0);
  });
});

test('Isoler une erreur dans un savepoint', () => {
  withDatabase(({ database, manuscripts }) => {
    transaction(database, () => {
      manuscripts.create({ title: 'Premier roman' });

      assert.throws(() => {
        transaction(database, () => {
          manuscripts.create({
            title: 'Roman annulé',
          });

          throw new Error('Erreur interne');
        });
      }, /Erreur interne/);

      manuscripts.create({ title: 'Second roman' });
    });

    const titles = manuscripts
      .findAll()
      .map((manuscript) => manuscript.title)
      .sort();

    assert.deepEqual(titles, ['Premier roman', 'Second roman']);
  });
});

test('Refuser un résultat asynchrone', () => {
  withDatabase(({ database, manuscripts }) => {
    assert.throws(() => {
      transaction(database, () => {
        manuscripts.create({
          title: 'Roman annulé',
        });

        return Promise.resolve();
      });
    }, /synchrone/);

    assert.equal(manuscripts.count(), 0);
  });
});

test('Créer un manuscrit complet atomiquement', () => {
  withDatabase(({ database, manuscripts, chapters, rich, layouts, service, integrity }) => {
    const manuscript = transaction(database, () => {
      const created = manuscripts.create({
        title: 'Roman complet',
      });

      const chapter = chapters.create({
        manuscriptId: created.id,
        title: 'Chapitre 1',
      });

      rich.save(chapter.id, 'Texte fictif.', {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Texte fictif.',
              },
            ],
          },
        ],
      });

      layouts.save(created.id, {
        ...structuredClone(defaultPageLayout),
        paperFormat: 'book',
      });

      return created;
    });

    const opened = service.openRequired(manuscript.id);

    assert.equal(opened.chapters.length, 1);
    assert.equal(opened.layout.paperFormat, 'book');
    assert.equal(integrity.check().valid, true);
  });
});

test('Annuler la création complète en cas d’erreur', () => {
  withDatabase(({ database, manuscripts, chapters, layouts }) => {
    assert.throws(() => {
      transaction(database, () => {
        const manuscript = manuscripts.create({
          title: 'Roman annulé',
        });

        chapters.create({
          manuscriptId: manuscript.id,
          title: 'Chapitre 1',
        });

        layouts.save(manuscript.id, {
          ...structuredClone(defaultPageLayout),
          margin: -10,
        });
      });
    });

    assert.equal(manuscripts.count(), 0);

    for (const table of ['chapters', 'page_layouts']) {
      const row = database.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get();

      assert.equal(row?.total, 0);
    }
  });
});

test('Valider une base saine', () => {
  withDatabase(({ integrity }) => {
    const report = integrity.assertValid();

    assert.equal(report.valid, true);
    assert.deepEqual(report.issues, []);
  });
});

test('Détecter les clés étrangères désactivées', () => {
  withDatabase(({ database, integrity }) => {
    database.exec('PRAGMA foreign_keys = OFF');

    const report = integrity.check();

    assert.equal(report.valid, false);

    assert.ok(report.issues.some((issue) => issue.code === 'FOREIGN_KEYS_DISABLED'));
  });
});

test('Détecter un chapitre orphelin', () => {
  withDatabase(({ database, manuscripts, chapters, integrity }) => {
    const manuscript = manuscripts.create({
      title: 'Roman fictif',
    });

    chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre orphelin',
    });

    database.exec('PRAGMA foreign_keys = OFF');

    database.prepare('DELETE FROM manuscripts WHERE id = ?').run(manuscript.id);

    database.exec('PRAGMA foreign_keys = ON');

    const report = integrity.check();

    assert.equal(report.valid, false);

    assert.ok(report.issues.some((issue) => issue.code === 'FOREIGN_KEY'));
  });
});

test('Détecter un ordre de chapitres incorrect', () => {
  withDatabase(({ database, manuscripts, chapters, integrity }) => {
    const manuscript = manuscripts.create({
      title: 'Roman fictif',
    });

    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre 1',
    });

    database
      .prepare(
        `
      UPDATE chapters
      SET position = 8
      WHERE id = ?
    `,
      )
      .run(chapter.id);

    const report = integrity.check();

    assert.ok(
      report.issues.some(
        (issue) => issue.code === 'CHAPTER_ORDER' && issue.entityId === chapter.id,
      ),
    );
  });
});

test('Détecter un document enrichi invalide', () => {
  withDatabase(({ database, manuscripts, chapters, integrity }) => {
    const manuscript = manuscripts.create({
      title: 'Roman fictif',
    });

    const chapter = chapters.create({
      manuscriptId: manuscript.id,
      title: 'Chapitre 1',
    });

    database
      .prepare(
        `
      UPDATE chapters
      SET rich_content = ?
      WHERE id = ?
    `,
      )
      .run(JSON.stringify({ type: 'invalid' }), chapter.id);

    assert.ok(integrity.check().issues.some((issue) => issue.code === 'RICH_CONTENT'));
  });
});

test('Détecter une mise en page invalide', () => {
  withDatabase(({ database, manuscripts, layouts, integrity }) => {
    const manuscript = manuscripts.create({
      title: 'Roman fictif',
    });

    layouts.save(manuscript.id, structuredClone(defaultPageLayout));

    database
      .prepare(
        `
      UPDATE page_layouts
      SET settings_json = ?
      WHERE manuscript_id = ?
    `,
      )
      .run(JSON.stringify({ paperFormat: 'invalid' }), manuscript.id);

    assert.ok(integrity.check().issues.some((issue) => issue.code === 'PAGE_LAYOUT'));
  });
});

test('Détecter un historique de migrations incorrect', () => {
  withDatabase(({ database, integrity }) => {
    database
      .prepare(
        `
      INSERT INTO schema_migrations (
        version,
        applied_at
      ) VALUES (?, ?)
    `,
      )
      .run(999, new Date().toISOString());

    assert.ok(integrity.check().issues.some((issue) => issue.code === 'MIGRATION_HISTORY'));
  });
});

test('Refuser une base présentant des anomalies', () => {
  withDatabase(({ database, integrity }) => {
    database.exec('PRAGMA foreign_keys = OFF');

    assert.throws(() => integrity.assertValid(), /Intégrité invalide/);
  });
});

test('Contrôler une base sans modifier ses données', () => {
  withDatabase(({ manuscripts, integrity }) => {
    manuscripts.create({
      title: 'Roman à préserver',
    });

    const before = manuscripts.findAll();

    integrity.check();
    integrity.check();

    assert.deepEqual(manuscripts.findAll(), before);
  });
});

test('Contrôler l’intégrité dans une transaction', () => {
  withDatabase(({ database, manuscripts, integrity }) => {
    transaction(database, () => {
      manuscripts.create({
        title: 'Roman fictif',
      });

      assert.equal(integrity.check().valid, true);

      assert.equal(database.isTransaction, true);
    });

    assert.equal(database.isTransaction, false);
    assert.equal(manuscripts.count(), 1);
  });
});
