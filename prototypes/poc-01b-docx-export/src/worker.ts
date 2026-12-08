/**
 * Worker d'exportation (§ 14.16) : génération ou validation hors du fil
 * principal. Entrées validées, progression, points de contrôle, erreurs
 * explicites. Le worker n'écrit aucun fichier : il renvoie l'archive
 * produite (génération) ou le résultat de validation (relecture du
 * fichier temporaire).
 *
 * Garde réseau : toute tentative de connexion est bloquée et comptée.
 */
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { parentPort } from 'node:worker_threads';

import type { PreparedResource } from './analyze.ts';
import type { CompatibilityReport } from './analyze.ts';
import type { ExportLimits, ExportProfile } from './config.ts';
import { generateDocx } from './engine.ts';
import { isExportError } from './errors.ts';
import type { ValidatedSource } from './source.ts';
import { validateDocx } from './validate.ts';

export type WorkerFault =
  | 'engine-throw'
  | 'engine-crash'
  | 'engine-divergent'
  | 'validator-throw'
  | 'validator-crash'
  | 'network';

/** Pannes simulées du service (essais TRX et ERR). */
export type ServiceFault = WorkerFault | 'partial-tamper';

export type WorkerInput =
  | {
      mode: 'generate';
      source: ValidatedSource;
      profile: ExportProfile;
      resources: Map<string, PreparedResource>;
      fault?: WorkerFault;
    }
  | {
      mode: 'validate';
      path: string;
      source: ValidatedSource;
      profile: ExportProfile;
      report: CompatibilityReport;
      resources: Map<string, PreparedResource>;
      limits: ExportLimits;
      confidential: string[];
      fault?: WorkerFault;
    };

let networkAttempts = 0;

function block(): never {
  networkAttempts += 1;
  throw new Error('Accès réseau interdit pendant l’exportation.');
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
  return Promise.reject(new Error('Accès réseau interdit pendant l’exportation.'));
}) as typeof fetch;

const port = parentPort;

/** Le clonage structuré transforme les Buffer en Uint8Array : on les rétablit. */
function restore(resources: Map<string, PreparedResource>): Map<string, PreparedResource> {
  return new Map(
    [...resources].map(([id, resource]) => [
      id,
      { ...resource, bytes: Buffer.from(resource.bytes) },
    ]),
  );
}

/** Moteur défaillant simulé (TRX-008) : un caractère du premier paragraphe change. */
function divergent(source: ValidatedSource): ValidatedSource {
  const nodes = new Map(source.nodes);
  for (const id of source.order) {
    const node = nodes.get(id);
    const first = node?.type === 'paragraph' ? node.content?.[0] : undefined;
    if (node?.type === 'paragraph' && first?.type === 'text') {
      nodes.set(id, {
        ...node,
        content: [{ ...first, text: `${first.text}¤` }, ...(node.content ?? []).slice(1)],
      });
      break;
    }
  }
  return { ...source, nodes };
}

async function run(input: WorkerInput): Promise<void> {
  if (!port) return;
  const before = networkAttempts;
  const checkpoint = (point: string): void => port.postMessage({ type: 'checkpoint', point });
  if (input.fault === 'network') {
    try {
      await fetch('https://exemple.invalid/');
    } catch {
      // tentative bloquée et comptée
    }
  }
  if (input.mode === 'generate') {
    checkpoint('convert');
    if (input.fault === 'engine-crash') process.exit(3);
    if (input.fault === 'engine-throw') throw new Error('panne simulée du moteur');
    let reported = false;
    const buffer = await generateDocx(
      {
        source: input.fault === 'engine-divergent' ? divergent(input.source) : input.source,
        profile: input.profile,
        resources: restore(input.resources),
      },
      {
        progress: (fraction) => {
          port.postMessage({ type: 'progress', fraction });
          if (!reported && fraction >= 0.5) {
            reported = true;
            checkpoint('generate');
          }
        },
      },
    );
    if (!reported) checkpoint('generate');
    checkpoint('zip-close');
    const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength).slice();
    port.postMessage({ type: 'result', bytes, networkAttempts: networkAttempts - before }, [
      bytes.buffer,
    ]);
    return;
  }
  checkpoint('validate');
  if (input.fault === 'validator-crash') process.exit(4);
  if (input.fault === 'validator-throw') throw new Error('panne simulée du validateur');
  const validation = await validateDocx({
    path: input.path,
    source: input.source,
    profile: input.profile,
    report: input.report,
    resources: restore(input.resources),
    limits: input.limits,
    confidential: input.confidential,
  });
  port.postMessage({ type: 'result', validation, networkAttempts: networkAttempts - before });
}

// Session : une exportation = un worker, qui enchaîne génération puis
// validation sur demande (un seul chargement des modules).
port?.on('message', (input: WorkerInput) => {
  run(input).catch((error: unknown) => {
    port.postMessage({
      type: 'error',
      code: isExportError(error)
        ? error.code
        : input.mode === 'generate'
          ? 'GENERATION_FAILED'
          : 'VALIDATION_FAILED',
      message: isExportError(error)
        ? error.message
        : input.mode === 'generate'
          ? 'Échec de la génération.'
          : 'Échec de la validation.',
    });
  });
});
