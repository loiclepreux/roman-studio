import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isAppError } from '@roman-studio/core';

import {
  isolatedArguments,
  isolatedEnvironment,
  runIsolated,
  unpackedPath,
} from '../src/main/isolatedWorker.ts';
import { inspectText } from '../src/worker/inspect.ts';

const APP_DIRECTORY = fileURLToPath(new URL('..', import.meta.url));
const electron = createRequire(join(APP_DIRECTORY, 'package.json'))('electron') as string;
const FAKE_KEY = 'cle-api-fictive-ne-doit-pas-sortir';

/**
 * Variables que libuv recopie toujours sous Windows dans un processus
 * lancé (src/win/process.c, required_vars) : informations système, aucun
 * secret. Aucune autre variable ne doit atteindre le worker.
 */
const ALLOWED_ENVIRONMENT =
  process.platform === 'win32'
    ? [
        'ELECTRON_RUN_AS_NODE',
        'HOMEDRIVE',
        'HOMEPATH',
        'LOGONSERVER',
        'PATH',
        'SYSTEMDRIVE',
        'SystemRoot',
        'TEMP',
        'USERDOMAIN',
        'USERNAME',
        'USERPROFILE',
        'WINDIR',
      ]
    : ['ELECTRON_RUN_AS_NODE'];

/**
 * Sonde lancée exactement comme un worker isolé : elle tente ce qu'un
 * worker ne doit pas pouvoir faire et rend compte de chaque résultat.
 * Écrite dans le dossier temporaire au lancement des tests.
 */
const PROBE_SOURCE = `'use strict';
const childProcess = require('node:child_process');
const fs = require('node:fs');
const workerThreads = require('node:worker_threads');

function attempt(action) {
  try {
    action();
    return 'autorisé';
  } catch (error) {
    return error.code ?? 'erreur';
  }
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  input += chunk;
});
process.stdin.on('end', () => {
  const request = JSON.parse(input);

  if (request.mode === 'hang') {
    setInterval(() => undefined, 1000);
    return;
  }

  if (request.mode === 'fail') {
    process.exit(3);
  }

  process.stdout.write(
    JSON.stringify({
      permissionModel: typeof process.permission,
      apiKey: typeof process.env.ROMAN_STUDIO_API_KEY,
      environment: Object.keys(process.env).sort(),
      readSecret: attempt(() => fs.readFileSync(request.secret)),
      listDirectory: attempt(() => fs.readdirSync(request.directory)),
      writeFile: attempt(() => fs.writeFileSync(request.target, 'x')),
      spawnProcess: attempt(() => childProcess.execFileSync(process.execPath, ['--version'])),
      startThread: attempt(() => new workerThreads.Worker('0', { eval: true })),
    }),
  );
});
`;

let directory: string;
let probe: string;

beforeAll(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l03-worker-'));
  writeFileSync(join(directory, 'secret.txt'), 'contenu fictif protégé');
  probe = join(directory, 'probe.cjs');
  writeFileSync(probe, PROBE_SOURCE);
  process.env['ROMAN_STUDIO_API_KEY'] = FAKE_KEY;
});

afterAll(() => {
  delete process.env['ROMAN_STUDIO_API_KEY'];
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe('Lancement isolé (REQ-FUN-007.04)', () => {
  it('modèle de permissions : seule la lecture du script est accordée', () => {
    expect(isolatedArguments('/app/worker.js')).toEqual([
      '--permission',
      '--allow-fs-read=/app/worker.js',
      '/app/worker.js',
    ]);
  });

  it('application installée : le worker est lancé hors de app.asar', () => {
    expect(unpackedPath('/opt/rs/resources/app.asar/out/main/inspect.js')).toBe(
      '/opt/rs/resources/app.asar.unpacked/out/main/inspect.js',
    );
    expect(unpackedPath('C:\\Roman Studio\\resources\\app.asar\\out\\main\\inspect.js')).toBe(
      'C:\\Roman Studio\\resources\\app.asar.unpacked\\out\\main\\inspect.js',
    );
    expect(unpackedPath('/depot/apps/desktop/out/main/inspect.js')).toBe(
      '/depot/apps/desktop/out/main/inspect.js',
    );
    expect(unpackedPath('/x/app.asarx/inspect.js')).toBe('/x/app.asarx/inspect.js');
  });

  it('environnement minimal, jamais hérité', () => {
    expect(isolatedEnvironment('linux')).toEqual({ ELECTRON_RUN_AS_NODE: '1' });
    expect(Object.keys(isolatedEnvironment('win32')).sort()).toEqual([
      'ELECTRON_RUN_AS_NODE',
      'SystemRoot',
    ]);
    expect(JSON.stringify(isolatedEnvironment())).not.toContain(FAKE_KEY);
  });
});

// Démarrer Electron peut être lent sous Windows quand la machine est chargée.
describe('Worker réel sous Electron en mode Node (CA-007.04)', { timeout: 30_000 }, () => {
  it('ni clé d’API, ni disque, ni processus, ni thread', async () => {
    const { environment, ...attempts } = (await runIsolated(
      probe,
      {
        secret: join(directory, 'secret.txt'),
        directory,
        target: join(directory, 'ecrit.txt'),
      },
      { executable: electron },
    )) as { environment: string[] } & Record<string, unknown>;

    expect(environment.filter((name) => !ALLOWED_ENVIRONMENT.includes(name))).toEqual([]);
    expect(attempts).toEqual({
      permissionModel: 'object',
      apiKey: 'undefined',
      readSecret: 'ERR_ACCESS_DENIED',
      listDirectory: 'ERR_ACCESS_DENIED',
      writeFile: 'ERR_ACCESS_DENIED',
      spawnProcess: 'ERR_ACCESS_DENIED',
      startThread: 'ERR_ACCESS_DENIED',
    });
    expect(existsSync(join(directory, 'ecrit.txt'))).toBe(false);
  });

  it('worker bloqué : arrêté au délai, erreur IO_ERROR', async () => {
    const error: unknown = await runIsolated(
      probe,
      { mode: 'hang' },
      { executable: electron, timeoutMs: 1000 },
    ).catch((caught: unknown) => caught);

    expect(isAppError(error, 'IO_ERROR')).toBe(true);
  });

  it('worker en échec : erreur IO_ERROR, sans détail', async () => {
    const error: unknown = await runIsolated(
      probe,
      { mode: 'fail' },
      { executable: electron },
    ).catch((caught: unknown) => caught);

    expect(isAppError(error, 'IO_ERROR')).toBe(true);
    expect((error as Error).message).toBe('Le traitement isolé a échoué.');
  });
});

describe('Code du worker « inspect »', () => {
  it('compte les caractères Unicode et les mots', () => {
    expect(inspectText('')).toEqual({ characters: 0, words: 0 });
    expect(inspectText('  Il était\tune fois\n« là ».  ')).toEqual({ characters: 29, words: 7 });
    expect(inspectText('Œuvre 🙂')).toEqual({ characters: 7, words: 2 });
  });

  it('n’importe aucun module : ni disque, ni réseau, ni processus', () => {
    // Les workers « docx » (L07.01), « export » (L09.01) et « pdfcheck »
    // (L09.02) importent l'analyse Word, la génération Word et la relecture
    // PDF : leurs fichiers construits sont contrôlés dans
    // tests/docxWorker.test.ts, tests/exportWorker.test.ts et
    // tests/pdfCheckWorker.test.ts.
    const workers = new URL('../src/worker/', import.meta.url);

    for (const name of readdirSync(workers).filter(
      (file) => !['docx.ts', 'export.ts', 'pdfCheck.ts'].includes(file),
    )) {
      const source = readFileSync(new URL(name, workers), 'utf8');

      expect(source, name).not.toMatch(/^\s*import\s/mu);
      expect(source, name).not.toMatch(/\brequire\s*\(|\bimport\s*\(/u);
    }
  });
});
