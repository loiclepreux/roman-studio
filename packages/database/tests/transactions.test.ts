import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { openDatabase } from '../src/connection.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { count, openNoteApp } from './fixtures/noteApp.ts';
import { request, withTempDirectory } from './helpers.ts';

describe('Transactions (REQ-FUN-010.02) et outbox (REQ-FUN-012.01)', () => {
  it('erreur après la première écriture : transaction entière annulée, aucun événement', async () => {
    await withTempDirectory(async (directory) => {
      const app = openNoteApp(join(directory, 'notes.db'));
      try {
        // La seconde note a un titre vide, refusé par la base après la
        // première insertion et l'écriture d'un événement dans l'outbox.
        const response = await app.bus.dispatch(
          'note:createPair',
          request({ first: 'Première', second: '' }),
        );

        expect(response.ok).toBe(false);
        expect(count(app.database, 'SELECT COUNT(*) FROM notes')).toBe(0);
        expect(count(app.database, 'SELECT COUNT(*) FROM outbox_events')).toBe(0);
        expect(count(app.database, 'SELECT COUNT(*) FROM command_results')).toBe(0);
        expect(app.database.isTransaction).toBe(false);
        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 0 });
      } finally {
        app.close();
      }
    });
  });

  it('une réussite écrit ensemble la note, son événement et la trace de commande', async () => {
    await withTempDirectory(async (directory) => {
      const app = openNoteApp(join(directory, 'notes.db'));
      try {
        const response = await app.bus.dispatch('note:create', request({ title: 'Validée' }));

        expect(response.ok).toBe(true);
        expect(count(app.database, 'SELECT COUNT(*) FROM notes')).toBe(1);
        expect(count(app.database, 'SELECT COUNT(*) FROM command_results')).toBe(1);
        expect(app.dispatcher.pending().map((event) => event.type)).toEqual(['note:created']);
      } finally {
        app.close();
      }
    });
  });

  it("l'idempotence survit à un redémarrage : même commandId, une seule note", async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'notes.db');
      const raw = request({ title: 'Une seule fois' });

      const first = openNoteApp(path);
      const response = await first.bus.dispatch('note:create', raw);
      first.close();

      const second = openNoteApp(path);
      try {
        const replay = await second.bus.dispatch('note:create', raw);

        expect(replay).toEqual(response);
        expect(second.journal.entries.map((entry) => entry.outcome)).toEqual(['replayed']);
        expect(count(second.database, 'SELECT COUNT(*) FROM notes')).toBe(1);
        expect(count(second.database, 'SELECT COUNT(*) FROM outbox_events')).toBe(1);
      } finally {
        second.close();
      }
    });
  });

  it('des commandes simultanées sont exécutées l’une après l’autre, sans perte', async () => {
    await withTempDirectory(async (directory) => {
      const app = openNoteApp(join(directory, 'notes.db'));
      try {
        const responses = await Promise.all(
          Array.from({ length: 20 }, (_, index) =>
            app.bus.dispatch('note:create', request({ title: `Note ${String(index)}` })),
          ),
        );

        expect(responses.every((response) => response.ok)).toBe(true);
        expect(count(app.database, 'SELECT COUNT(*) FROM notes')).toBe(20);
        expect(count(app.database, 'SELECT COUNT(*) FROM outbox_events')).toBe(20);
      } finally {
        app.close();
      }
    });
  });
});

describe('Unité de travail SQLite', () => {
  it('un travail imbriqué rejoint la transaction en cours et est annulé avec elle', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'uow.db'));
      try {
        database.exec('CREATE TABLE t (x INTEGER) STRICT');
        const unitOfWork = new SqliteUnitOfWork(database);

        await expect(
          unitOfWork.run(async () => {
            database.prepare('INSERT INTO t (x) VALUES (1)').run();
            await unitOfWork.run(async () => {
              database.prepare('INSERT INTO t (x) VALUES (2)').run();
            });
            throw new Error('échec après les deux écritures');
          }),
        ).rejects.toThrow('échec après les deux écritures');

        expect(count(database, 'SELECT COUNT(*) FROM t')).toBe(0);
        expect(database.isTransaction).toBe(false);

        await unitOfWork.run(async () => {
          database.prepare('INSERT INTO t (x) VALUES (3)').run();
        });
        expect(count(database, 'SELECT COUNT(*) FROM t')).toBe(1);
      } finally {
        database.close();
      }
    });
  });
});
