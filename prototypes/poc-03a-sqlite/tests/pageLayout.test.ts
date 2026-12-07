import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';

import { defaultPageLayout, type PageLayout } from '../src/models/pageLayout.ts';

import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';
import { PageLayoutRepository } from '../src/repositories/pageLayoutRepository.ts';

function createLayout(changes: Partial<PageLayout> = {}): PageLayout {
  return {
    ...structuredClone(defaultPageLayout),
    ...changes,
  };
}

function setup(path = ':memory:') {
  const database = openDatabase(path);

  migrateDatabase(database);

  const manuscripts = new ManuscriptRepository(database);

  const layouts = new PageLayoutRepository(database);

  const manuscript = manuscripts.create({
    title: 'Roman fictif',
  });

  return {
    database,
    manuscripts,
    layouts,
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

test('Récupérer les paramètres par défaut', () => {
  withDatabase(({ layouts, manuscript }) => {
    assert.deepEqual(layouts.getOrDefault(manuscript.id), defaultPageLayout);
  });
});

test('Enregistrer une mise en page', () => {
  withDatabase(({ layouts, manuscript }) => {
    const layout = createLayout();

    assert.deepEqual(layouts.save(manuscript.id, layout), layout);
  });
});

test('Conserver le format du papier', () => {
  withDatabase(({ layouts, manuscript }) => {
    layouts.save(manuscript.id, createLayout({ paperFormat: 'book' }));

    assert.equal(layouts.findByManuscript(manuscript.id)?.paperFormat, 'book');
  });
});

test('Conserver les marges classiques', () => {
  withDatabase(({ layouts, manuscript }) => {
    layouts.save(manuscript.id, createLayout({ margin: 30 }));

    assert.equal(layouts.getOrDefault(manuscript.id).margin, 30);
  });
});

test('Conserver les marges miroir', () => {
  withDatabase(({ layouts, manuscript }) => {
    const layout = createLayout({
      mirrorMargins: true,
      innerMargin: 30,
      outerMargin: 15,
      topMargin: 25,
      bottomMargin: 20,
    });

    layouts.save(manuscript.id, layout);

    assert.deepEqual(layouts.getOrDefault(manuscript.id), layout);
  });
});

test('Conserver les en-têtes', () => {
  withDatabase(({ layouts, manuscript }) => {
    const layout = createLayout({
      header: {
        ...defaultPageLayout.header,
        enabled: true,
        mode: 'custom',
        text: 'Mon en-tête',
        alignment: 'right',
        fontFamily: 'Arial',
        fontSize: 12,
        separator: true,
        hideFirstPage: false,
      },
    });

    layouts.save(manuscript.id, layout);

    assert.deepEqual(layouts.getOrDefault(manuscript.id).header, layout.header);
  });
});

test('Conserver les pieds de page', () => {
  withDatabase(({ layouts, manuscript }) => {
    const layout = createLayout({
      footer: {
        ...defaultPageLayout.footer,
        mode: 'custom-number',
        text: 'Roman fictif',
        fontSize: 14,
        separator: true,
      },
    });

    layouts.save(manuscript.id, layout);

    assert.deepEqual(layouts.getOrDefault(manuscript.id).footer, layout.footer);
  });
});

test('Conserver la numérotation', () => {
  withDatabase(({ layouts, manuscript }) => {
    const layout = createLayout({
      continuousNumbering: false,
      firstPageNumber: 15,
    });

    layouts.save(manuscript.id, layout);

    const saved = layouts.getOrDefault(manuscript.id);

    assert.equal(saved.continuousNumbering, false);
    assert.equal(saved.firstPageNumber, 15);
  });
});

test('Conserver les préférences d’affichage', () => {
  withDatabase(({ layouts, manuscript }) => {
    const layout = createLayout({
      zoom: 125,
      showRuler: false,
      focusMode: true,
      protectWidowsAndOrphans: false,
    });

    layouts.save(manuscript.id, layout);

    assert.deepEqual(layouts.getOrDefault(manuscript.id), layout);
  });
});

test('Actualiser une configuration existante', () => {
  withDatabase(({ database, layouts, manuscript }) => {
    layouts.save(manuscript.id, createLayout());

    layouts.save(manuscript.id, createLayout({ paperFormat: 'a5' }));

    const row = database
      .prepare(
        `
      SELECT COUNT(*) AS total
      FROM page_layouts
    `,
      )
      .get();

    assert.equal(row?.total, 1);

    assert.equal(layouts.getOrDefault(manuscript.id).paperFormat, 'a5');
  });
});

test('Réinitialiser la mise en page', () => {
  withDatabase(({ layouts, manuscript }) => {
    layouts.save(manuscript.id, createLayout({ paperFormat: 'book', zoom: 150 }));

    assert.deepEqual(layouts.reset(manuscript.id), defaultPageLayout);

    assert.deepEqual(layouts.findByManuscript(manuscript.id), defaultPageLayout);
  });
});

test('Isoler les configurations de plusieurs romans', () => {
  withDatabase(({ layouts, manuscripts, manuscript }) => {
    const second = manuscripts.create({
      title: 'Second roman',
    });

    layouts.save(manuscript.id, createLayout({ paperFormat: 'a4' }));

    layouts.save(second.id, createLayout({ paperFormat: 'a5' }));

    assert.equal(layouts.getOrDefault(manuscript.id).paperFormat, 'a4');

    assert.equal(layouts.getOrDefault(second.id).paperFormat, 'a5');
  });
});

test('Refuser un format de papier inconnu', () => {
  withDatabase(({ layouts, manuscript }) => {
    const invalid = {
      ...createLayout(),
      paperFormat: 'unknown',
    } as unknown as PageLayout;

    assert.throws(() => layouts.save(manuscript.id, invalid), /Format de papier/);
  });
});

test('Refuser des marges incompatibles', () => {
  withDatabase(({ layouts, manuscript }) => {
    assert.throws(
      () => layouts.save(manuscript.id, createLayout({ margin: 150 })),
      /Marges classiques/,
    );

    assert.throws(
      () =>
        layouts.save(
          manuscript.id,
          createLayout({
            mirrorMargins: true,
            innerMargin: 150,
            outerMargin: 150,
          }),
        ),
      /Marges miroir/,
    );
  });
});

test('Refuser une numérotation invalide', () => {
  withDatabase(({ layouts, manuscript }) => {
    assert.throws(() => layouts.save(manuscript.id, createLayout({ firstPageNumber: 0 })));

    assert.throws(() => layouts.save(manuscript.id, createLayout({ firstPageNumber: 1.5 })));
  });
});

test('Refuser une configuration incomplète', () => {
  withDatabase(({ layouts, manuscript }) => {
    assert.throws(() => layouts.save(manuscript.id, { paperFormat: 'a4' } as PageLayout));
  });
});

test('Refuser un manuscrit inconnu', () => {
  withDatabase(({ layouts }) => {
    assert.throws(() => layouts.save('inconnu', createLayout()), /introuvable/);

    assert.throws(() => layouts.getOrDefault('inconnu'), /introuvable/);
  });
});

test('Supprimer une configuration personnalisée', () => {
  withDatabase(({ layouts, manuscript }) => {
    layouts.save(manuscript.id, createLayout({ paperFormat: 'book' }));

    assert.equal(layouts.delete(manuscript.id), true);
    assert.equal(layouts.delete(manuscript.id), false);

    assert.equal(layouts.findByManuscript(manuscript.id), null);

    assert.deepEqual(layouts.getOrDefault(manuscript.id), defaultPageLayout);
  });
});

test('Annuler une écriture de mise en page interrompue', () => {
  withDatabase(({ database, layouts, manuscript }) => {
    const original = createLayout();

    layouts.save(manuscript.id, original);

    database.exec(`
      CREATE TRIGGER test_layout_failure
      BEFORE UPDATE ON manuscripts
      BEGIN
        SELECT RAISE(ABORT, 'Erreur simulée');
      END;
    `);

    assert.throws(
      () => layouts.save(manuscript.id, createLayout({ paperFormat: 'a5' })),
      /Erreur simulée/,
    );

    assert.deepEqual(layouts.findByManuscript(manuscript.id), original);
  });
});

test('Conserver la mise en page après réouverture', () => {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-layout-'));

  const path = join(directory, 'test.sqlite');

  try {
    const context = setup(path);

    const layout = createLayout({
      paperFormat: 'book',
      mirrorMargins: true,
      innerMargin: 30,
      outerMargin: 15,
      zoom: 125,
      firstPageNumber: 10,
      header: {
        ...defaultPageLayout.header,
        enabled: true,
        mode: 'combined',
      },
      footer: {
        ...defaultPageLayout.footer,
        mode: 'custom-number',
        text: 'Roman fictif',
      },
    });

    try {
      context.layouts.save(context.manuscript.id, layout);
    } finally {
      context.database.close();
    }

    const reopened = openDatabase(path);

    try {
      migrateDatabase(reopened);

      const layouts = new PageLayoutRepository(reopened);

      assert.deepEqual(layouts.findByManuscript(context.manuscript.id), layout);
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
