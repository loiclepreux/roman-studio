/**
 * Processus enfant des essais de coupure : publie un document fictif et
 * s'arrête brutalement au point demandé (ou est tué par le parent).
 */
import { publishExport } from '../../src/publish.ts';
import type { ExportPoint } from '../../src/faults.ts';
import { NodeExportFileSystem } from '../../src/fileSystem.ts';

interface Description {
  readonly destination: string;
  readonly journal: string;
  readonly replace: boolean;
  readonly expected: { size: number; mtimeMs: number } | null;
  readonly size: number;
  readonly crashAt?: ExportPoint;
  readonly validateDelayMs?: number;
}

const description = JSON.parse(process.argv[2] ?? '{}') as Description;

await publishExport({
  id: '0123abcd-0000-4000-8000-000000000002',
  destination: description.destination,
  bytes: Buffer.alloc(description.size, 0x4e),
  replace: description.replace,
  expectedDestination: description.expected,
  journalDir: description.journal,
  validate: async () => {
    await new Promise((resolve) => setTimeout(resolve, description.validateDelayMs ?? 0));
    return [];
  },
  fs: new NodeExportFileSystem(),
  control: { crashAt: description.crashAt },
});
