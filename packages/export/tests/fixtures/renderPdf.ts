/**
 * Rendu d'un document HTML en PDF pour les essais (L09.02) : Electron
 * lancé à part, avec le même réglage que la fenêtre cachée de
 * l'application. Dossier temporaire « rs-poc », effacé après usage.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const electron = createRequire(import.meta.url)('electron') as unknown as string;
const SCRIPT = fileURLToPath(new URL('./render.cjs', import.meta.url));

export async function renderHtml(html: string): Promise<Buffer> {
  const folder = mkdtempSync(join(tmpdir(), 'rs-poc-l09-pdf-'));

  try {
    writeFileSync(join(folder, 'document.html'), html);
    const rootOnLinux = process.platform === 'linux' && process.getuid?.() === 0;
    const environment = { ...process.env };
    delete environment['ELECTRON_RUN_AS_NODE'];
    delete environment['NODE_OPTIONS'];

    const code = await new Promise<number | null>((resolve, reject) => {
      const child = spawn(electron, [...(rootOnLinux ? ['--no-sandbox'] : []), SCRIPT, folder], {
        stdio: 'ignore',
        env: environment,
        windowsHide: true,
      });
      child.on('error', reject);
      child.on('exit', resolve);
    });

    if (code !== 0) throw new Error(`rendu PDF en échec (${String(code)})`);
    return readFileSync(join(folder, 'document.pdf'));
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
