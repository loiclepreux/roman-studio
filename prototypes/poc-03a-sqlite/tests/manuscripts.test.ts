import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';
import { ManuscriptRepository } from '../src/repositories/manuscriptRepository.ts';

function setup() {
  const database = openDatabase(':memory:');
  migrateDatabase(database);

  return {
    database,
    repository: new ManuscriptRepository(database),
  };
}

test('Créer un manuscrit', () => {
  const { database, repository } = setup();

  try {
    const manuscript = repository.create({
      title: 'Mon roman fictif',
    });

    assert.ok(manuscript.id);
    assert.equal(manuscript.title, 'Mon roman fictif');
    assert.ok(manuscript.createdAt);
    assert.ok(manuscript.updatedAt);
  } finally {
    database.close();
  }
});

test('Retrouver un manuscrit par identifiant', () => {
  const { database, repository } = setup();

  try {
    const manuscript = repository.create({
      title: 'Les terres oubliées',
    });

    assert.deepEqual(repository.findById(manuscript.id), manuscript);
  } finally {
    database.close();
  }
});

test('Retourner null pour un manuscrit inconnu', () => {
  const { database, repository } = setup();

  try {
    assert.equal(repository.findById('inconnu'), null);
  } finally {
    database.close();
  }
});

test('Lister plusieurs manuscrits', () => {
  const { database, repository } = setup();

  try {
    repository.create({ title: 'Roman A' });
    repository.create({ title: 'Roman B' });
    repository.create({ title: 'Roman C' });

    assert.equal(repository.findAll().length, 3);
  } finally {
    database.close();
  }
});

test('Modifier le titre d’un manuscrit', () => {
  const { database, repository } = setup();

  try {
    const manuscript = repository.create({
      title: 'Ancien titre',
    });

    const updated = repository.update(manuscript.id, { title: 'Nouveau titre' });

    assert.equal(updated.title, 'Nouveau titre');
    assert.equal(updated.id, manuscript.id);
    assert.equal(updated.createdAt, manuscript.createdAt);

    assert.deepEqual(repository.findById(manuscript.id), updated);
  } finally {
    database.close();
  }
});

test('Refuser la modification d’un manuscrit inconnu', () => {
  const { database, repository } = setup();

  try {
    assert.throws(() => repository.update('inconnu', { title: 'Nouveau titre' }), /introuvable/);
  } finally {
    database.close();
  }
});

test('Supprimer un manuscrit', () => {
  const { database, repository } = setup();

  try {
    const manuscript = repository.create({
      title: 'Roman à supprimer',
    });

    assert.equal(repository.delete(manuscript.id), true);

    assert.equal(repository.findById(manuscript.id), null);

    assert.equal(repository.delete(manuscript.id), false);
  } finally {
    database.close();
  }
});

test('Compter les manuscrits', () => {
  const { database, repository } = setup();

  try {
    assert.equal(repository.count(), 0);

    repository.create({ title: 'Roman A' });
    repository.create({ title: 'Roman B' });

    assert.equal(repository.count(), 2);
  } finally {
    database.close();
  }
});

test('Refuser un titre vide', () => {
  const { database, repository } = setup();

  try {
    assert.throws(() => repository.create({ title: '   ' }), /vide/);
  } finally {
    database.close();
  }
});

test('Refuser un titre trop long', () => {
  const { database, repository } = setup();

  try {
    assert.throws(
      () =>
        repository.create({
          title: 'A'.repeat(256),
        }),
      /255/,
    );
  } finally {
    database.close();
  }
});

test('Conserver les accents et les caractères spéciaux', () => {
  const { database, repository } = setup();

  try {
    const title = "L'été d'Éléonore — 雪";

    const manuscript = repository.create({ title });

    assert.equal(repository.findById(manuscript.id)?.title, title);
  } finally {
    database.close();
  }
});

test('Retrouver un manuscrit après réouverture de SQLite', () => {
  const directory = mkdtempSync(join(tmpdir(), 'roman-studio-test-'));

  const path = join(directory, 'test.sqlite');

  try {
    const manuscript = (() => {
      const database = openDatabase(path);

      try {
        migrateDatabase(database);

        return new ManuscriptRepository(database).create({
          title: 'Roman persistant fictif',
        });
      } finally {
        database.close();
      }
    })();

    const reopened = openDatabase(path);

    try {
      migrateDatabase(reopened);

      const repository = new ManuscriptRepository(reopened);

      assert.deepEqual(repository.findById(manuscript.id), manuscript);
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
