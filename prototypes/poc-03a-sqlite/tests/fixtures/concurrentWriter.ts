/**
 * Processus écrivain concurrent (CAMP-007).
 *
 * Usage : node --experimental-strip-types concurrentWriter.ts <base> <manuscrit> <bloc> <n> <nom>
 *
 * Publie <n> révisions modifiant son propre bloc. En cas de CONFLICT
 * (un autre processus a publié entre-temps), relit la révision courante et
 * recommence : aucune écriture ne doit être perdue ni écrasée.
 */
import { openDatabase } from '../../src/database/connection.ts';
import { isDomainError } from '../../src/domain/errors.ts';
import { RevisionService } from '../../src/services/revisionService.ts';

const [path, manuscriptId, blockId, countText, name] = process.argv.slice(2);
const count = Number(countText);

if (!path || !manuscriptId || !blockId || !name || !Number.isInteger(count)) {
  throw new Error('Arguments invalides.');
}

const database = openDatabase(path);
const revisions = new RevisionService(database);
const pause = new Int32Array(new SharedArrayBuffer(4));

let conflicts = 0;
let locked = 0;

for (let index = 1; index <= count; index += 1) {
  for (;;) {
    try {
      revisions.applyChanges(
        manuscriptId,
        { expectedRevisionId: revisions.headRevisionId(manuscriptId) },
        [
          {
            op: 'setBlock',
            blockId,
            node: {
              type: 'paragraph',
              content: [{ type: 'text', text: `${name} ${String(index)}` }],
            },
          },
        ],
      );
      break;
    } catch (error) {
      if (isDomainError(error, 'CONFLICT')) {
        conflicts += 1;
        continue;
      }

      if (isDomainError(error, 'LOCKED')) {
        locked += 1;
        Atomics.wait(pause, 0, 0, 5);
        continue;
      }

      throw error;
    }
  }
}

database.close();
process.stdout.write(`${JSON.stringify({ name, count, conflicts, locked })}\n`);
