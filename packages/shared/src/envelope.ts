import { z } from 'zod';

/**
 * Enveloppe commune des échanges entre la fenêtre et le noyau
 * (cahier des charges V5.0, annexe A13).
 *
 * Requête : {requestId, commandId?, projectId?, expectedRevision?, approvalId?, payload}.
 * Réponse discriminée : {ok: true, data} ou {ok: false, error: {code, message, requestId, retryable}}.
 *
 * Ce module ne dépend ni de Node.js ni de l'interface (décision du
 * 2026-12-13, L03.02).
 */

export const ERROR_CODES = [
  'INVALID',
  'FORBIDDEN',
  'LOCKED',
  'NOT_FOUND',
  'CONFLICT',
  'IO_ERROR',
  'CANCELLED',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** Codes pour lesquels une nouvelle tentative peut réussir. */
export const RETRYABLE_CODES: ReadonlySet<ErrorCode> = new Set(['CONFLICT', 'IO_ERROR', 'LOCKED']);

/** Limite initiale d'un message, hors flux de fichiers (A13 : 1 Mio, à mesurer). */
export const MESSAGE_MAX_BYTES = 1024 * 1024;

/** Longueur maximale d'un message d'erreur renvoyé à la fenêtre. */
export const ERROR_MESSAGE_MAX_LENGTH = 500;

/** Identifiant utilisé dans une réponse quand la requête n'en fournit pas de valide. */
export const NIL_UUID = '00000000-0000-0000-0000-000000000000';

export const uuidSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);

export const requestEnvelopeSchema = z.strictObject({
  requestId: uuidSchema,
  commandId: uuidSchema.optional(),
  projectId: uuidSchema.optional(),
  expectedRevision: z.number().int().min(0).optional(),
  approvalId: uuidSchema.optional(),
  payload: z.unknown(),
});

export type RequestEnvelope = z.infer<typeof requestEnvelopeSchema>;

export const errorPayloadSchema = z.strictObject({
  code: z.enum(ERROR_CODES),
  message: z.string().max(ERROR_MESSAGE_MAX_LENGTH),
  requestId: uuidSchema,
  retryable: z.boolean(),
});

export type ErrorPayload = z.infer<typeof errorPayloadSchema>;

export type Response<T> = { ok: true; data: T } | { ok: false; error: ErrorPayload };

/** Schéma d'une réponse dont les données suivent le schéma fourni. */
export function responseSchema<T extends z.ZodType>(data: T) {
  return z.discriminatedUnion('ok', [
    z.strictObject({ ok: z.literal(true), data }),
    z.strictObject({ ok: z.literal(false), error: errorPayloadSchema }),
  ]);
}
