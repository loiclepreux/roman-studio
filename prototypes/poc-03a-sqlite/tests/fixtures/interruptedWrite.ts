/**
 * Processus enfant interrompu brutalement par les tests (CRIT-014, CRIT-015).
 *
 * Usage : node --experimental-strip-types interruptedWrite.ts <base> <manuscrit> <mode>
 *   before-commit : la révision est écrite dans une transaction jamais validée.
 *   after-commit  : la révision est validée avant l'arrêt brutal.
 */
import { openDatabase } from '../../src/database/connection.ts';
import { RevisionService } from '../../src/services/revisionService.ts';

const [path, manuscriptId, mode] = process.argv.slice(2);

if (!path || !manuscriptId || (mode !== 'before-commit' && mode !== 'after-commit')) {
  throw new Error('Arguments invalides.');
}

const database = openDatabase(path);
const revisions = new RevisionService(database);
const head = revisions.readHead(manuscriptId);
const firstBlock = head.chapters[0]?.scenes[0]?.blocks[0];

if (!firstBlock) {
  throw new Error('Corpus inattendu.');
}

if (mode === 'before-commit') {
  database.exec('BEGIN IMMEDIATE');
}

revisions.applyChanges(manuscriptId, { expectedRevisionId: head.revisionId }, [
  {
    op: 'setBlock',
    blockId: firstBlock.id,
    node: { type: 'paragraph', content: [{ type: 'text', text: 'Écrit par le processus.' }] },
  },
]);

process.stdout.write('READY\n', () => {
  setInterval(() => undefined, 1000);
});
