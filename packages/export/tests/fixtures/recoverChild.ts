/** Processus enfant : reprise au démarrage, tuée au point « recovery:run ». */
import { NodeExportFileSystem } from '../../src/fileSystem.ts';
import { recoverExports } from '../../src/publish.ts';

await recoverExports(new NodeExportFileSystem(), process.argv[2] ?? '', {
  crashAt: 'recovery:run',
});
