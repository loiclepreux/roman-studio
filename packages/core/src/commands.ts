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
import { describeError } from './redact.ts';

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
  /**
   * Cause d'une erreur inattendue, expurgée et tronquée (L04.04b ;
   * REQ-FUN-071.03). Jamais transmise à la fenêtre.
   */
  readonly detail?: string;
}

export interface CommandJournal {
  record(entry: CommandJournalEntry): void;
}

/**
 * Port « unité de travail » (décision 4 du 2026-12-13, L03.03).
 *
 * Tout ce que fait le travail (modification, mémorisation du commandId,
 * événements de l'outbox) est validé ensemble ou annulé ensemble : une
 * exception annule tout (REQ-FUN-010.02).
 */
export interface UnitOfWork {
  run<T>(work: () => Promise<T>): Promise<T>;
}

/** Unité de travail sans stockage transactionnel (adaptateurs en mémoire). */
export const immediateUnitOfWork: UnitOfWork = {
  run: (work) => work(),
};

export interface CommandBusOptions {
  readonly idempotency: IdempotencyStore;
  readonly journal: CommandJournal;
  readonly unitOfWork?: UnitOfWork;
  readonly now?: () => number;
}

type Outcome =
  | { readonly kind: 'executed'; readonly response: Response<unknown> }
  | { readonly kind: 'replayed'; readonly response: Response<unknown> }
  | { readonly kind: 'conflict' };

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

  readonly #unitOfWork: UnitOfWork;

  readonly #now: () => number;

  readonly #inFlight = new Map<
    string,
    { command: string; payloadHash: string; response: Promise<Response<unknown>> }
  >();

  constructor(registry: ModuleRegistry, options: CommandBusOptions) {
    this.#registry = registry;
    this.#idempotency = options.idempotency;
    this.#journal = options.journal;
    this.#unitOfWork = options.unitOfWork ?? immediateUnitOfWork;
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
      detail?: string,
    ): Response<unknown> => {
      this.#journal.record({
        requestId,
        commandId: trace.commandId,
        command,
        outcome: outcome ?? (response.ok ? 'ok' : response.error.code),
        durationMs: Math.max(0, this.#now() - started),
        ...(detail === undefined ? {} : { detail }),
      });
      return response;
    };

    const fail = (error: unknown): Response<unknown> =>
      finish(
        { ok: false, error: toErrorPayload(error, requestId) },
        undefined,
        failureDetail(error),
      );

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

    const execute = () => definition.execute(envelope.data.payload, context);

    // Hors file (lecture longue, sans modification) : ni transaction ni
    // mémoire d'idempotence ; les autres commandes continuent pendant ce temps.
    if (!definition.queued) {
      try {
        return finish({ ok: true, data: await execute() });
      } catch (error) {
        return fail(error);
      }
    }

    if (commandId === undefined) {
      try {
        const data = await this.#unitOfWork.run(execute);
        return finish({ ok: true, data });
      } catch (error) {
        return fail(error);
      }
    }

    const key = commandId;
    const payloadHash = valueHash(envelope.data.payload);
    const conflict = () =>
      new AppError('CONFLICT', 'Identifiant de commande déjà utilisé pour une autre requête.');

    const pending = this.#inFlight.get(key);

    if (pending !== undefined) {
      if (pending.command !== command || pending.payloadHash !== payloadHash) {
        return fail(conflict());
      }

      return finish(await pending.response, 'replayed');
    }

    // Lecture du commandId, exécution et mémorisation dans la même
    // transaction : une panne ne peut pas séparer la modification de sa
    // trace d'idempotence. Seules les réussites sont mémorisées.
    const transaction = this.#unitOfWork.run<Outcome>(async () => {
      const stored = await this.#idempotency.get(key);

      if (stored !== undefined) {
        return stored.command === command && stored.payloadHash === payloadHash
          ? { kind: 'replayed', response: stored.response }
          : { kind: 'conflict' };
      }

      const response: Response<unknown> = { ok: true, data: await execute() };
      await this.#idempotency.put(key, { command, payloadHash, response });
      return { kind: 'executed', response };
    });

    const settled = transaction.then(
      (outcome): Response<unknown> =>
        outcome.kind === 'conflict'
          ? { ok: false, error: toErrorPayload(conflict(), requestId) }
          : outcome.response,
      (error: unknown): Response<unknown> => ({
        ok: false,
        error: toErrorPayload(error, requestId),
      }),
    );

    this.#inFlight.set(key, { command, payloadHash, response: settled });

    try {
      const outcome = await transaction.catch(() => undefined);

      return finish(await settled, outcome?.kind === 'replayed' ? 'replayed' : undefined);
    } finally {
      this.#inFlight.delete(key);
    }
  }
}

/**
 * Cause à journaliser : erreur inattendue, ou cause technique d'une erreur
 * typée (disque plein…). Rien pour un refus ordinaire.
 */
function failureDetail(error: unknown): string | undefined {
  if (error instanceof AppError) {
    return error.cause === undefined ? undefined : describeError(error.cause);
  }

  if (error instanceof Error && error.name === 'RsDocError') {
    return undefined;
  }

  return describeError(error);
}
