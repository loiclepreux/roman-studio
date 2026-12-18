import { createHash } from 'node:crypto';

import type { FileSystem } from './fileSystem.ts';

/** SHA-256 d'un fichier, lu en flux. */
export async function sha256File(fs: FileSystem, path: string): Promise<string> {
  const hash = createHash('sha256');

  for await (const chunk of fs.createReadStream(path)) {
    hash.update(chunk as Buffer);
  }

  return hash.digest('hex');
}
