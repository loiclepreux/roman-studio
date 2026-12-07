import type { DatabaseSync } from 'node:sqlite';

let savepointSequence = 0;

export function transaction<T>(database: DatabaseSync, operation: () => T): T {
  const nested = database.isTransaction;

  const savepoint = `roman_studio_${++savepointSequence}`;

  if (nested) {
    database.exec(`SAVEPOINT ${savepoint}`);
  } else {
    database.exec('BEGIN IMMEDIATE');
  }

  try {
    const result = operation();

    if (
      result !== null &&
      (typeof result === 'object' || typeof result === 'function') &&
      typeof (result as { then?: unknown }).then === 'function'
    ) {
      throw new Error('Une transaction SQLite doit être synchrone.');
    }

    if (nested) {
      database.exec(`RELEASE SAVEPOINT ${savepoint}`);
    } else {
      database.exec('COMMIT');
    }

    return result;
  } catch (error) {
    try {
      // Certaines erreurs (disque plein, I/O) provoquent une annulation
      // automatique de toute la transaction par SQLite : le savepoint
      // n'existe plus et il n'y a rien à annuler.
      if (nested && database.isTransaction) {
        database.exec(`ROLLBACK TO SAVEPOINT ${savepoint}`);

        database.exec(`RELEASE SAVEPOINT ${savepoint}`);
      } else if (database.isTransaction) {
        database.exec('ROLLBACK');
      }
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        'Échec de la transaction et de son annulation.',
        { cause: rollbackError },
      );
    }

    throw error;
  }
}
