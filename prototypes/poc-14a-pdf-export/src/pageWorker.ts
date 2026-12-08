/** Fil de lecture d'une plage de pages (voir pages.ts). */
import { parentPort, workerData } from 'node:worker_threads';

import { inspectRange } from './pages.ts';

const input = workerData as { bytes: Uint8Array; first: number; last: number; visual: boolean };
parentPort?.postMessage(await inspectRange(input.bytes, input.first, input.last, input.visual));
