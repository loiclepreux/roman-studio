/**
 * Worker de validation (TECH-037) : le validateur indépendant s'exécute
 * hors du fil principal (réactivité, EXP-PDF-170). Garde réseau : toute
 * tentative de connexion est bloquée et comptée.
 */
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { parentPort, workerData } from 'node:worker_threads';

import { isExportError } from './errors.ts';
import { validatePdf, type ValidateInput } from './validate.ts';

let networkAttempts = 0;
function block(): never {
  networkAttempts += 1;
  throw new Error('Accès réseau interdit pendant la validation.');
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
  return Promise.reject(new Error('Accès réseau interdit pendant la validation.'));
}) as typeof fetch;

const input = workerData as ValidateInput & { fault?: 'throw' | 'crash' };

try {
  if (input.fault === 'crash') process.exit(4);
  if (input.fault === 'throw') throw new Error('panne simulée du validateur');
  const validation = await validatePdf(input);
  parentPort?.postMessage({ type: 'result', validation, networkAttempts });
} catch (error) {
  parentPort?.postMessage({
    type: 'error',
    code: isExportError(error) ? error.code : 'VALIDATION_FAILED',
    message: 'Échec du validateur indépendant.',
  });
}
