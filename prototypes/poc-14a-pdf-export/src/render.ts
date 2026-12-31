/**
 * Lancement du moteur de rendu Electron (TECH-007 à 010) dans un
 * processus distinct, avec délai maximal et annulation.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { ExportError } from './errors.ts';

export interface RenderReport {
  bytes: number;
  /** Schémas des requêtes bloquées (réseau, fichiers, etc.). */
  blocked: string[];
  navigations: number;
  windows: number;
  durationMs: number;
}

export interface RenderOptions {
  html: string;
  output: string;
  jobFile: string;
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
  /** Panne simulée (ERR-005) : processus arrêté avant rendu. */
  fault?: 'crash' | undefined;
}

const MAIN = fileURLToPath(new URL('./renderer/main.cjs', import.meta.url));

export function electronBinary(): string {
  const require = createRequire(import.meta.url);
  const path = require('electron') as unknown;
  if (typeof path !== 'string')
    throw new ExportError('RENDER_FAILED', 'Binaire Electron introuvable.');
  return path;
}

function switches(): string[] {
  const args = ['--disable-gpu', '--no-first-run', '--disable-extensions'];
  if (process.platform === 'linux') {
    // Linux : le bac à sable de Chromium refuse l'administrateur. Rendu
    // toujours sans affichage : aucune fenêtre n'est montrée, et un écran
    // virtuel chargé refusait parfois la connexion (constat L10-C8 :
    // « Missing X server or $DISPLAY » sur l'intégration continue).
    if (process.getuid?.() === 0) args.push('--no-sandbox');
    args.push('--ozone-platform=headless');
  }
  return args;
}

/**
 * Diagnostic des échecs intermittents de Chromium sur l'intégration
 * continue Linux (constat L10-C8). Uniquement si
 * ROMAN_STUDIO_RENDER_DIAGNOSTIC=1 : code de sortie, signal, durée et
 * dernières lignes techniques du moteur, écrits sur la sortie d'erreur
 * de l'essai. Données fictives uniquement ; sans effet sinon.
 */
function diagnose(
  code: number | null,
  signal: NodeJS.Signals | null,
  durationMs: number,
  stderr: string,
): void {
  if (process.env['ROMAN_STUDIO_RENDER_DIAGNOSTIC'] !== '1') return;
  const lines = stderr.split('\n').filter((candidate) => candidate.trim() !== '');
  process.stderr.write(
    [
      `[diagnostic rendu] code=${String(code)} signal=${String(signal)} durée=${durationMs.toFixed(0)} ms ` +
        `lignes=${String(lines.length)}`,
      ...lines.slice(-40).map((candidate) => `[diagnostic rendu] ${candidate}`),
      '',
    ].join('\n'),
  );
}

export async function renderPdf(options: RenderOptions): Promise<RenderReport> {
  const { writeFile } = await import('node:fs/promises');
  await writeFile(options.jobFile, JSON.stringify({ html: options.html, output: options.output }));
  const env = { ...process.env };
  delete env['NODE_OPTIONS'];
  delete env['ELECTRON_RUN_AS_NODE'];
  const start = performance.now();
  return new Promise<RenderReport>((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new ExportError('CANCELLED', 'Exportation annulée.'));
      return;
    }
    const child = spawn(
      electronBinary(),
      [...switches(), MAIN, ...(options.fault === 'crash' ? ['--crash'] : []), options.jobFile],
      { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
    );
    if (options.fault === 'crash') child.kill('SIGKILL');
    let stdout = '';
    let stderr = '';
    let settled = false;
    const settle = (action: () => void): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', abort);
      action();
    };
    const abort = (): void => {
      child.kill('SIGKILL');
      settle(() => reject(new ExportError('CANCELLED', 'Exportation annulée.')));
    };
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      settle(() => reject(new ExportError('RENDER_FAILED', 'Délai de rendu dépassé.')));
    }, options.timeoutMs ?? 300_000);
    options.signal?.addEventListener('abort', abort, { once: true });
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    child.on('error', (error) =>
      settle(() =>
        reject(new ExportError('RENDER_FAILED', 'Moteur de rendu indisponible.', { cause: error })),
      ),
    );
    child.on('exit', (code, signal) => {
      settle(() => {
        const line = stdout.split('\n').find((candidate) => candidate.startsWith('{"ok"'));
        if (code !== 0 || !line) {
          const detail = stderr.split('\n').find((candidate) => candidate.startsWith('{"code"'));
          diagnose(code, signal, performance.now() - start, stderr);
          reject(
            new ExportError('RENDER_FAILED', 'Échec du moteur de rendu Chromium.', {
              details: [detail ? 'RENDER_ERROR' : `EXIT_${String(code)}`],
            }),
          );
          return;
        }
        const report = JSON.parse(line) as Omit<RenderReport, 'durationMs'>;
        resolve({ ...report, durationMs: performance.now() - start });
      });
    });
  });
}
