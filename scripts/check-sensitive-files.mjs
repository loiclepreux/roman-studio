/**
 * REQ-FUN-009.04 — Exclusion des secrets et manuscrits (P0).
 *
 * Refuse tout fichier sensible suivi par Git : manuscrits Word, bases
 * SQLite, sauvegardes, secrets, preuves et corpus générés des prototypes.
 * Exécuté par `pnpm run check` et par l'intégration continue.
 */
import { execFileSync } from 'node:child_process';

const FORBIDDEN = [
  { pattern: /\.docx?$/iu, reason: 'document Word (manuscrit potentiel)' },
  { pattern: /\.(odt|rtf|pages)$/iu, reason: 'document de traitement de texte' },
  { pattern: /\.pdf$/iu, reason: 'PDF (manuscrit exporté potentiel, POC-14A CONF-013)' },
  { pattern: /\.(db|sqlite3?|db-wal|db-shm|sqlite-wal|sqlite-shm)$/iu, reason: 'base de données' },
  { pattern: /\.(rsbackup|rsproj|bak)$/iu, reason: 'sauvegarde ou projet' },
  { pattern: /(^|\/)\.env(\.(?!example$)[^/]*)?$/u, reason: 'variables d’environnement' },
  { pattern: /\.(pem|key|p12|pfx|kdbx)$/iu, reason: 'clé ou coffre de secrets' },
  {
    pattern: /(^|\/)(manuscripts|backups|secrets|credentials|user-data|private)\//u,
    reason: 'dossier protégé',
  },
  {
    pattern: /(^|\/)fixtures\/(generated|expected|evidence)\//u,
    reason: 'corpus ou preuve expérimentale',
  },
];

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);

const violations = files.flatMap((file) =>
  FORBIDDEN.filter(({ pattern }) => pattern.test(file)).map(({ reason }) => ({ file, reason })),
);

if (violations.length > 0) {
  console.error('Fichiers sensibles suivis par Git :');
  for (const { file, reason } of violations) {
    console.error(`  - ${file} (${reason})`);
  }
  process.exit(1);
}

console.log(`Aucun fichier sensible suivi (${String(files.length)} fichiers contrôlés).`);
