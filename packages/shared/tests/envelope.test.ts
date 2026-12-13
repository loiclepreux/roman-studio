import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import * as shared from '../src/index.ts';
import {
  ERROR_CODES,
  errorPayloadSchema,
  NIL_UUID,
  requestEnvelopeSchema,
  responseSchema,
  RETRYABLE_CODES,
} from '../src/envelope.ts';

const REQUEST_ID = '11111111-1111-4111-8111-111111111111';

describe('Enveloppe A13 — requête', () => {
  it('accepte une requête complète', () => {
    const value = {
      requestId: REQUEST_ID,
      commandId: '22222222-2222-4222-8222-222222222222',
      projectId: '33333333-3333-4333-8333-333333333333',
      expectedRevision: 0,
      approvalId: '44444444-4444-4444-8444-444444444444',
      payload: { title: 'Note fictive' },
    };
    expect(requestEnvelopeSchema.parse(value)).toEqual(value);
  });

  it.each([
    ['sans requestId', { payload: {} }],
    ['requestId invalide', { requestId: 'abc', payload: {} }],
    ['commandId invalide', { requestId: REQUEST_ID, commandId: 'x', payload: {} }],
    ['révision négative', { requestId: REQUEST_ID, expectedRevision: -1, payload: {} }],
    ['révision non entière', { requestId: REQUEST_ID, expectedRevision: 1.5, payload: {} }],
    ['propriété inconnue', { requestId: REQUEST_ID, payload: {}, path: 'C:\\x' }],
  ])('refuse : %s', (_label, value) => {
    expect(requestEnvelopeSchema.safeParse(value).success).toBe(false);
  });
});

describe('Enveloppe A13 — réponse', () => {
  const schema = responseSchema(z.strictObject({ id: z.string() }));

  it('accepte une réponse positive et une réponse en erreur', () => {
    expect(schema.safeParse({ ok: true, data: { id: 'a' } }).success).toBe(true);
    expect(
      schema.safeParse({
        ok: false,
        error: { code: 'INVALID', message: 'Refus.', requestId: NIL_UUID, retryable: false },
      }).success,
    ).toBe(true);
  });

  it('refuse un code inconnu, une trace ou un message trop long', () => {
    const base = { code: 'INVALID', message: 'Refus.', requestId: REQUEST_ID, retryable: false };
    expect(errorPayloadSchema.safeParse({ ...base, code: 'INTERNAL' }).success).toBe(false);
    expect(errorPayloadSchema.safeParse({ ...base, stack: 'Error: …' }).success).toBe(false);
    expect(errorPayloadSchema.safeParse({ ...base, message: 'x'.repeat(501) }).success).toBe(false);
  });

  it("liste les 7 codes communs de l'A13, dont 3 réessayables", () => {
    expect(ERROR_CODES).toEqual([
      'INVALID',
      'FORBIDDEN',
      'LOCKED',
      'NOT_FOUND',
      'CONFLICT',
      'IO_ERROR',
      'CANCELLED',
    ]);
    expect([...RETRYABLE_CODES].sort()).toEqual(['CONFLICT', 'IO_ERROR', 'LOCKED']);
  });

  it("expose l'enveloppe et RS-DOC par le point d'entrée du paquet", () => {
    expect(typeof shared.requestEnvelopeSchema.parse).toBe('function');
    expect(typeof shared.parseRsBlock).toBe('function');
  });
});

describe('Indépendance de tout le paquet vis-à-vis de Node.js (REQ-FUN-007.03)', () => {
  const directory = new URL('../src/', import.meta.url);
  const files = readdirSync(directory).filter((name) => name.endsWith('.ts'));

  it.each(files)('%s : aucun module Node.js, ni Buffer, ni require', (name) => {
    const source = readFileSync(new URL(name, directory), 'utf8');

    expect(source).not.toMatch(/from ['"]node:/u);
    expect(source).not.toMatch(/\bBuffer\b/u);
    expect(source).not.toMatch(/\brequire\(/u);
  });
});
