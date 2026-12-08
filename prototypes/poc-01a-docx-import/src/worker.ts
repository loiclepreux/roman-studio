/**
 * Worker d'analyse (TECH-022) : isole l'inspection et la conversion du
 * fil principal. Il ne lit que la copie validée et n'écrit rien.
 *
 * Garde réseau : toute tentative de connexion est bloquée et comptée
 * (CRIT-197, CRIT-206, CRIT-207).
 */
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { readFile } from 'node:fs/promises';
import { parentPort, workerData } from 'node:worker_threads';

import { blockPlainText } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import { analyzeDocx } from './analyze.ts';
import type { ImportLimits } from './config.ts';
import { ImportError, isImportError } from './errors.ts';
import { compareWithMammoth } from './mammothCheck.ts';

export interface WorkerInput {
  path: string;
  limits: ImportLimits;
  compareMammoth: boolean;
  fault?: 'crash' | 'throw';
}

let networkAttempts = 0;

function block(): never {
  networkAttempts += 1;
  throw new Error('Accès réseau interdit pendant l’importation.');
}

const guarded = block as unknown as typeof http.request;
http.request = guarded;
http.get = guarded;
https.request = guarded as unknown as typeof https.request;
https.get = guarded as unknown as typeof https.get;
net.connect = block as unknown as typeof net.connect;
net.createConnection = block as unknown as typeof net.createConnection;
dns.lookup = block as unknown as typeof dns.lookup;
globalThis.fetch = (() => {
  networkAttempts += 1;
  return Promise.reject(new Error('Accès réseau interdit pendant l’importation.'));
}) as typeof fetch;

const input = workerData as WorkerInput;
const port = parentPort;

async function run(): Promise<void> {
  if (!port) return;
  const analysis = await analyzeDocx(input.path, input.limits, {
    phase: (state) => port.postMessage({ type: 'state', state }),
    checkpoint: (point) => {
      port.postMessage({ type: 'checkpoint', point });
      if (point === 'convert' && input.fault === 'crash') process.exit(3);
      if (point === 'convert' && input.fault === 'throw')
        throw new Error('panne simulée du worker');
    },
  });

  let mammoth = null;
  if (input.compareMammoth) {
    port.postMessage({ type: 'checkpoint', point: 'mammoth' });
    const variant = analysis.variants.final;
    const converted = [
      ...variant.blocks.map((item) =>
        item.node.type === 'sceneBreak' && item.provenance.source === 'flow'
          ? (item.provenance.sourceText ?? '')
          : blockPlainText(item.node),
      ),
      ...variant.annex.toc,
      ...variant.annex.notes.map((note) => note.text),
      ...variant.annex.textboxes.map((box) => box.text),
    ].join('');
    mammoth = await compareWithMammoth(await readFile(input.path), converted);
  }

  port.postMessage({ type: 'result', analysis, mammoth, networkAttempts });
}

run().catch((error: unknown) => {
  port?.postMessage({
    type: 'error',
    code: isImportError(error)
      ? error.code
      : error instanceof ImportError
        ? error.code
        : 'WORKER_FAILED',
    message: isImportError(error) ? error.message : 'Échec de l’analyse.',
  });
});
