/**
 * Démonstration POC-03A sur données fictives.
 *
 * Usage : pnpm --filter @roman-studio/poc-03a-sqlite dev
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openDatabase } from './database/connection.ts';
import { migrateDatabase } from './database/migrate.ts';
import { IntegrityService } from './services/integrityService.ts';
import { ProjectService } from './services/projectService.ts';
import { SearchService } from './services/searchService.ts';

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

const directory = mkdtempSync(join(tmpdir(), 'roman-studio-poc-03a-'));
const database = openDatabase(join(directory, 'demo.sqlite'));

try {
  print(`Migrations appliquées : ${migrateDatabase(database).join(', ')}`);

  const projects = new ProjectService(database);
  const project = projects.createProject('Projet de démonstration', { isDemo: true });

  const { manuscript, revision } = projects.createManuscript(project.id, 'Roman fictif', {
    chapters: [
      {
        title: 'Le commencement',
        scenes: [
          {
            title: 'Arrivée',
            blocks: [
              { node: { type: 'paragraph', content: [{ type: 'text', text: 'Élodie arriva.' }] } },
            ],
          },
        ],
      },
    ],
  });

  print(`Manuscrit ${manuscript.id} — révision ${String(revision.sequence)}`);

  const hits = new SearchService(database).search(project.id, 'elodie');
  print(`Recherche « elodie » : ${String(hits.length)} résultat(s)`);

  const report = new IntegrityService(database).check();
  print(`Intégrité : ${report.ok ? 'OK' : JSON.stringify(report.issues)}`);
} finally {
  database.close();
  rmSync(directory, { recursive: true, force: true });
}
