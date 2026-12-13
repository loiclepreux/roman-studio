import {
  MESSAGE_MAX_BYTES,
  NIL_UUID,
  requestEnvelopeSchema,
  utf8ByteLength,
  type ErrorCode,
  type Response,
} from '@roman-studio/shared';

import { AppError, toErrorPayload } from './errors.ts';
import { valueHash } from './hash.ts';
import type { ModuleRegistry } from './modules.ts';

/** Résultat mémorisé d'une commande déjà exécutée (idempotence). */
export interface StoredCommandResult {
  readonly command: string;
  readonly payloadHash: string;
  readonly response: Response<unknown>;
}

/**
 * Port de mémorisation des commandId traités (décision du 2026-12-13).
 * L'adaptateur SQLite (L03.03) l'écrit dans la même transaction que la
 * modification.
 */
export interface IdempotencyStore {
  get(commandId: string): Promise<StoredCommandResult | undefined>;
  put(commandId: string, result: StoredCommandResult): Promise<void>;
}

/** Entrée de journal : jamais de contenu (RM-010). */
export interface CommandJournalEntry {
  readonly requestId: string;
  readonly commandId: string | undefined;
  readonly command: string;
  readonly outcome: 'ok' | 'replayed' | ErrorCode;
  readonly durationMs: number;
}

export interface CommandJournal {
  record(entry: CommandJournalEntry): void;
}

export interface CommandBusOptions {
  readonly idempotency: IdempotencyStore;
  readonly journal: CommandJournal;
  readonly now?: () => number;
}

function requestIdOf(raw: unknown): string {
  if (raw !== null && typeof raw === 'object' && 'requestId' in raw) {
    const parsed = requestEnvelopeSchema.shape.requestId.safeParse(raw.requestId);
    return parsed.success ? parsed.data : NIL_UUID;
  }

  return NIL_UUID;
}

function measure(raw: unknown): number {
  try {
    return utf8ByteLength(JSON.stringify(raw) ?? '');
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

/**
 * Exécution des commandes (REQ-FUN-010.01, RM-010).
 *
 * Ordre des contrôles : taille, enveloppe, commande connue, commandId pour
 * les commandes qui modifient, idempotence, contenu, gestionnaire. Aucun
 * gestionnaire n'est appelé tant qu'un contrôle échoue : une commande
 * invalide ne modifie rien. Un même commandId n'est exécuté qu'une fois ;
 * sa réponse est rejouée à l'identique.
 */
export class CommandBus {
  readonly #registry: ModuleRegistry;

  readonly #idempotency: IdempotencyStore;

  readonly #journal: CommandJournal;

  readonly #now: () => number;

  readonly #inFlight = new Map<
    string,
    { command: string; payloadHash: string; response: Promise<Response<unknown>> }
  >();

  constructor(registry: ModuleRegistry, options: CommandBusOptions) {
    this.#registry = registry;
    this.#idempotency = options.idempotency;
    this.#journal = options.journal;
    this.#now = options.now ?? (() => performance.now());
  }

  async dispatch(command: string, raw: unknown): Promise<Response<unknown>> {
    const started = this.#now();
    const requestId = requestIdOf(raw);
    // Renseigné après validation de l'enveloppe ; lu par le journal.
    const trace: { commandId: string | undefined } = { commandId: undefined };

    const finish = (
      response: Response<unknown>,
      outcome?: CommandJournalEntry['outcome'],
    ): Response<unknown> => {
      this.#journal.record({
        requestId,
        commandId: trace.commandId,
        command,
        outcome: outcome ?? (response.ok ? 'ok' : response.error.code),
        durationMs: Math.max(0, this.#now() - started),
      });
      return response;
    };

    const fail = (error: unknown): Response<unknown> =>
      finish({ ok: false, error: toErrorPayload(error, requestId) });

    if (measure(raw) > MESSAGE_MAX_BYTES) {
      return fail(new AppError('INVALID', 'Message trop volumineux.'));
    }

    const envelope = requestEnvelopeSchema.safeParse(raw);

    if (!envelope.success) {
      return fail(new AppError('INVALID', 'Enveloppe de requête invalide.'));
    }

    const definition = this.#registry.command(command);

    if (definition === undefined) {
      return fail(new AppError('INVALID', 'Commande inconnue.'));
    }

    const commandId = envelope.data.commandId;
    trace.commandId = commandId;

    if (definition.mutates && commandId === undefined) {
      return fail(new AppError('INVALID', 'Identifiant de commande obligatoire.'));
    }

    const context = {
      requestId: envelope.data.requestId,
      commandId,
      projectId: envelope.data.projectId,
      expectedRevision: envelope.data.expectedRevision,
    };

    const run = async (): Promise<Response<unknown>> => {
      try {
        return { ok: true, data: await definition.execute(envelope.data.payload, context) };
      } catch (error) {
        return { ok: false, error: toErrorPayload(error, requestId) };
      }
    };

    if (commandId === undefined) {
      return finish(await run());
    }

    const key = commandId;
    const payloadHash = valueHash(envelope.data.payload);

    try {
      const stored = await this.#idempotency.get(key);

      if (stored !== undefined) {
        if (stored.command !== command || stored.payloadHash !== payloadHash) {
          return fail(
            new AppError(
              'CONFLICT',
              'Identifiant de commande déjà utilisé pour une autre requête.',
            ),
          );
        }

        return finish(stored.response, 'replayed');
      }

      const pending = this.#inFlight.get(key);

      if (pending !== undefined) {
        if (pending.command !== command || pending.payloadHash !== payloadHash) {
          return fail(
            new AppError(
              'CONFLICT',
              'Identifiant de commande déjà utilisé pour une autre requête.',
            ),
          );
        }

        return finish(await pending.response, 'replayed');
      }

      const execution = (async () => {
        const response = await run();

        // Seules les réussites sont mémorisées : un échec peut être retenté.
        if (response.ok) {
          await this.#idempotency.put(key, { command, payloadHash, response });
        }

        return response;
      })();

      this.#inFlight.set(key, { command, payloadHash, response: execution });

      try {
        return finish(await execution);
      } finally {
        this.#inFlight.delete(key);
      }
    } catch (error) {
      return fail(error);
    }
  }
}
