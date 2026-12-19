/**
 * Règles du projet vérifiées en permanence (L10.01).
 *
 * REQ-FUN-009.02 — un import interdit fait échouer le contrôle des
 * frontières ; REQ-FUN-009.04 — un fichier sensible suivi par Git est
 * refusé.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { afterEach, describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

async function restricted(file: string, source: string): Promise<string[]> {
  const eslint = new ESLint({ cwd: root });
  const [result] = await eslint.lintText(source, { filePath: join(root, file) });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === 'no-restricted-imports')
    .map((message) => message.message);
}

describe('Frontières entre paquets (REQ-FUN-009.02)', () => {
  it('le noyau qui importe Electron : contrôle en échec', { timeout: 60_000 }, async () => {
    const messages = await restricted(
      'packages/core/src/rs-poc-frontiere.ts',
      "import { app } from 'electron';\nexport const name = app.getName();\n",
    );
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('Electron');
  });

  it('l’écriture qui importe la base : contrôle en échec', { timeout: 60_000 }, async () => {
    const messages = await restricted(
      'packages/writing/src/rs-poc-frontiere.ts',
      "import { DatabaseSync } from 'node:sqlite';\nexport const Db = DatabaseSync;\n",
    );
    expect(messages).toHaveLength(1);
  });

  it('témoin : un import autorisé passe', { timeout: 60_000 }, async () => {
    const messages = await restricted(
      'packages/core/src/rs-poc-frontiere.ts',
      "import { createHash } from 'node:crypto';\nexport const hash = createHash;\n",
    );
    expect(messages).toEqual([]);
  });
});

describe('Fichiers sensibles suivis par Git (REQ-FUN-009.04)', () => {
  const script = join(root, 'scripts', 'check-sensitive-files.mjs');
  let repo = '';

  afterEach(() => {
    if (repo) rmSync(repo, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    repo = '';
  });

  function repository(files: Record<string, string>): string {
    repo = mkdtempSync(join(tmpdir(), 'rs-poc-sensible-'));
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: repo });
    git('init', '-q');
    for (const [name, content] of Object.entries(files)) {
      mkdirSync(dirname(join(repo, name)), { recursive: true });
      writeFileSync(join(repo, name), content);
    }
    // Ajout forcé : simule un fichier sensible suivi malgré .gitignore.
    git('add', '-f', '.');
    return repo;
  }

  function check(cwd: string) {
    return spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  }

  it('manuscrit Word suivi : refusé, code 1', { timeout: 30_000 }, () => {
    const result = check(repository({ 'chapitres/roman-fictif.docx': 'x', 'notes.txt': 'texte' }));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('chapitres/roman-fictif.docx');
    expect(result.stderr).not.toContain('notes.txt');
  });

  it('dossier des manuscrits suivi : refusé, quel que soit le fichier', { timeout: 30_000 }, () => {
    const result = check(repository({ 'manuscripts/plan.txt': 'texte' }));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('manuscripts/plan.txt');
  });

  it('base, sauvegarde et secret suivis : chacun refusé', { timeout: 30_000 }, () => {
    const result = check(
      repository({ 'data/roman.sqlite': 'x', 'a.rsbackup': 'x', '.env': 'CLE=1' }),
    );
    expect(result.status).toBe(1);
    for (const name of ['data/roman.sqlite', 'a.rsbackup', '.env']) {
      expect(result.stderr).toContain(name);
    }
  });

  it('témoin : dépôt sans fichier sensible accepté', { timeout: 30_000 }, () => {
    const result = check(repository({ 'notes.txt': 'texte', '.env.example': 'CLE=' }));
    expect(result.status).toBe(0);
  });
});
