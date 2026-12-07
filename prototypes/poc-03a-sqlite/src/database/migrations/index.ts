import { createHash } from 'node:crypto';

import { s1Structure } from './s1-structure.ts';
import { s2Constraints } from './s2-constraints.ts';
import { s3Revisions } from './s3-revisions.ts';
import { s4Search } from './s4-search.ts';

export interface Migration {
  readonly version: number;
  readonly name: string;
  readonly sql: string;
}

export function migrationChecksum(migration: Migration): string {
  return createHash('sha256')
    .update(`${String(migration.version)}\n${migration.name}\n${migration.sql}`)
    .digest('hex');
}

export const migrations: readonly Migration[] = [
  { version: 1, name: 's1-structure', sql: s1Structure },
  { version: 2, name: 's2-constraints', sql: s2Constraints },
  { version: 3, name: 's3-revisions', sql: s3Revisions },
  { version: 4, name: 's4-search', sql: s4Search },
];
