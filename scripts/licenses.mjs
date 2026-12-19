/**
 * REQ-FUN-008.02 — Inventaire des licences (L10.01).
 *
 * Inventorie les dépendances livrées dans l'application : dépendances de
 * production de `@roman-studio/desktop` et de ses paquets locaux, plus
 * Electron, livré comme environnement d'exécution. Pour chacune : nom,
 * version et licence.
 *
 *   node scripts/licenses.mjs          écrit docs/project/licences.md
 *   node scripts/licenses.mjs --check  refuse un inventaire périmé ou une
 *                                      licence hors de la liste autorisée
 *
 * Aucune connexion : pnpm lit les paquets déjà installés.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'docs', 'project', 'licences.md');

/** Licences permissives acceptées pour une application personnelle fermée. */
export const ALLOWED = new Set([
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MIT',
  'OFL-1.1',
  'PSF-2.0',
  '(MIT AND Zlib)',
  // jszip : double licence, la licence MIT est retenue.
  '(MIT OR GPL-3.0-or-later)',
]);

/** Dépendances de développement livrées malgré tout avec l'application. */
const RUNTIME = ['electron'];

/** Variante binaire propre à un système (champ « os » ou « cpu ») : exclue. */
function isPlatformSpecific(path) {
  try {
    const manifest = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
    return Array.isArray(manifest.os) || Array.isArray(manifest.cpu);
  } catch {
    return false;
  }
}

function collect() {
  const output = execFileSync(
    'pnpm',
    ['licenses', 'list', '--prod', '--json', '--filter', '@roman-studio/desktop...'],
    {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  const entries = [];
  for (const [license, packages] of Object.entries(JSON.parse(output))) {
    for (const item of packages) {
      if (item.paths.some(isPlatformSpecific)) continue;
      for (const version of item.versions) {
        entries.push({ name: item.name, version, license });
      }
    }
  }
  const desktop = join(root, 'apps', 'desktop');
  for (const name of RUNTIME) {
    const manifest = JSON.parse(
      readFileSync(join(desktop, 'node_modules', name, 'package.json'), 'utf8'),
    );
    entries.push({ name, version: manifest.version, license: manifest.license });
  }
  return entries.sort(
    (a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version, 'en'),
  );
}

/** Tableau aligné comme le ferait Prettier, pour que `format:check` passe. */
function table(entries) {
  const rows = [
    ['Nom', 'Version', 'Licence'],
    ...entries.map((e) => [e.name, e.version, e.license]),
  ];
  const widths = [0, 1, 2].map((i) => Math.max(3, ...rows.map((row) => row[i].length)));
  const line = (cells) => `| ${cells.map((cell, i) => cell.padEnd(widths[i])).join(' | ')} |`;
  return [line(rows[0]), line(widths.map((w) => '-'.repeat(w))), ...rows.slice(1).map(line)];
}

export function render(entries) {
  const lines = [
    '# Inventaire des licences — Roman Studio',
    '',
    'Fichier généré par `node scripts/licenses.mjs` ; ne pas le modifier à',
    'la main. `pnpm run check` refuse un inventaire périmé ou une licence',
    'hors de la liste autorisée (REQ-FUN-008.02).',
    '',
    'Périmètre : dépendances livrées dans l’application (dépendances de',
    'production de `@roman-studio/desktop` et de ses paquets locaux), plus',
    'Electron, environnement d’exécution livré avec elle. Les variantes',
    'binaires propres à un système (Windows, Linux) sont exclues, pour que',
    'l’inventaire soit le même partout ; leur licence est celle du paquet',
    'qui les utilise.',
    '',
    `Nombre de dépendances : ${String(entries.length)}.`,
    '',
    ...table(entries),
    '',
  ];
  return lines.join('\n');
}

export function refused(entries) {
  return entries.filter(({ license }) => !ALLOWED.has(license));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const entries = collect();
  const bad = refused(entries);
  if (bad.length > 0) {
    console.error('Licences hors de la liste autorisée :');
    for (const { name, version, license } of bad)
      console.error(`  - ${name} ${version} : ${license}`);
    process.exit(1);
  }
  const text = render(entries);
  if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(target, 'utf8').replace(/\r\n/gu, '\n');
    } catch {
      // absent : périmé
    }
    if (current !== text) {
      console.error('Inventaire des licences périmé : lancez « node scripts/licenses.mjs ».');
      process.exit(1);
    }
    console.log(`Inventaire des licences à jour (${String(entries.length)} dépendances).`);
  } else {
    writeFileSync(target, text);
    console.log(`Inventaire écrit : ${String(entries.length)} dépendances.`);
  }
}
