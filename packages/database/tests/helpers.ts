import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Dossier temporaire supprimé après usage, même en cas d'échec.
 *
 * Préfixe « rs-poc » obligatoire : le contrôle de confidentialité de
 * POC-01A (CONF-008/009, prototype réceptionné et figé) signale tout autre
 * dossier temporaire créé pendant son exécution par une campagne parallèle.
 */
export async function withTempDirectory<T>(work: (directory: string) => Promise<T>): Promise<T> {
  const directory = mkdtempSync(join(tmpdir(), 'rs-poc-l03-database-'));

  try {
    return await work(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

let sequence = 0;

/** Enveloppe de requête valide, avec un commandId fourni ou nouveau. */
export function request(payload: unknown, commandId?: string) {
  sequence += 1;
  const suffix = sequence.toString(16).padStart(12, '0');
  return {
    requestId: `11111111-1111-4111-8111-${suffix}`,
    commandId: commandId ?? `22222222-2222-4222-8222-${suffix}`,
    payload,
  };
}
