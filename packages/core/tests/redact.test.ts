import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { AppError } from '../src/errors.ts';
import { CommandBus } from '../src/commands.ts';
import { MemoryIdempotencyStore, MemoryJournal } from '../src/memory.ts';
import { defineCommand, ModuleRegistry } from '../src/modules.ts';
import { describeError, MASK, redactText, redactValue } from '../src/redact.ts';

/**
 * Journaux expurgés (L04.04b ; REQ-FUN-071.03). Tous les secrets
 * ci-dessous sont fictifs.
 */

const SECRETS: readonly (readonly [string, string])[] = [
  ['clé OpenAI', 'échec : sk-proj-FICTIF0123456789abcdefABCDEF'],
  ['clé Anthropic', 'clé sk-ant-api03-FICTIF0123456789abcdef-xyz'],
  ['clé AWS', 'AKIAFICTIF0123456789 refusée'],
  ['jeton GitHub', 'ghp_FICTIF0123456789abcdefghijABCDEFGHIJ'],
  ['jeton Slack', 'xoxb-1234567890-FICTIF-abcdef'],
  ['clé Google', 'AIzaFICTIF0123456789abcdefghijABCDEFGHI'],
  ['JWT', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmaWN0aWYifQ.FICTIFsignature0123'],
  ['en-tête', 'Authorization: Bearer FICTIF.jeton-0123456789'],
  ['mot de passe étiqueté', 'password=FictifMotDePasse!42'],
  ['JSON étiqueté', '{"api_key": "FICTIF-0123456789"}'],
  ['mot de passe français', 'mot de passe : FictifSecret2026'],
  ['identifiants dans une adresse', 'https://auteur:FictifSecret@exemple.invalid/v1'],
  ['paramètre d’URL', 'https://api.exemple.invalid/v1?model=x&key=FICTIF0123456789'],
  ['clé privée', '-----BEGIN PRIVATE KEY-----\nMIIFICTIF\n-----END PRIVATE KEY-----'],
  ['e-mail', 'envoyé à auteur.fictif@exemple.fr'],
  ['chemin Windows', 'ENOENT: C:\\Users\\auteur\\Documents\\Roman Studio\\roman-studio.db'],
  ['chemin réseau', 'accès refusé à \\\\serveur\\partage\\romans\\tome1.docx'],
  ['chemin Unix', "EACCES: open '/home/auteur/romans/tome1.docx'"],
];

const FRAGMENTS = [
  'FICTIF',
  'FictifMotDePasse',
  'FictifSecret',
  'auteur.fictif',
  'Users\\auteur',
  'partage',
  '/home/auteur',
];

describe('Expurgation des journaux (L04.04b, CA-071.03)', () => {
  it.each(SECRETS)('%s : masqué', (_kind, text) => {
    const redacted = redactText(text);

    expect(redacted).toContain(MASK);
    for (const fragment of FRAGMENTS) {
      expect(redacted).not.toContain(fragment);
    }
  });

  it('les valeurs ordinaires du journal restent lisibles', () => {
    const ordinary = [
      '11111111-1111-4111-8111-000000000001',
      '2026-12-15T10:00:00.000Z',
      'manuscripts:change',
      'privacy:check',
      'token-refused',
      'egress-refused',
      'IO_ERROR',
      'app://roman-studio',
      'https://exemple.invalid',
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      'Espace disque insuffisant : la modification n’a pas été enregistrée.',
    ];

    for (const text of ordinary) {
      expect(redactText(text)).toBe(text);
    }
  });

  it('champ au nom sensible : valeur masquée en entier, même sans format connu', () => {
    expect(
      redactValue({
        kind: 'request-blocked',
        password: 'court',
        apiKey: 'abc',
        nested: [{ token: 'x', ok: 'texte' }],
        durationMs: 3,
      }),
    ).toEqual({
      kind: 'request-blocked',
      password: MASK,
      apiKey: MASK,
      nested: [{ token: MASK, ok: 'texte' }],
      durationMs: 3,
    });
  });

  it('description d’erreur : expurgée et tronquée', () => {
    const description = describeError(
      new Error(`clé sk-proj-FICTIF0123456789abcdef ${'x'.repeat(1_000)}`),
    );

    expect(description.startsWith('Error: clé [secret')).toBe(true);
    expect(description).not.toContain('FICTIF');
    expect(description.length).toBe(500);
  });
});

describe('Erreur inattendue d’une commande (L04.04b, CA-071.03)', () => {
  function bus(journal: MemoryJournal, failure: () => never) {
    const registry = new ModuleRegistry();
    registry.register({
      id: 'essai',
      commands: [
        defineCommand({
          name: 'essai:echouer',
          mutates: false,
          payload: z.strictObject({}),
          handle: () => Promise.resolve(failure()),
        }),
      ],
    });
    return new CommandBus(registry, { idempotency: new MemoryIdempotencyStore(), journal });
  }

  const request = { requestId: '11111111-1111-4111-8111-000000000001', payload: {} };

  it('cause journalisée sans secret ; la fenêtre ne reçoit qu’un message générique', async () => {
    const journal = new MemoryJournal();
    const response = await bus(journal, () => {
      throw new Error(
        'Échec de connexion avec la clé sk-proj-FICTIF0123456789abcdef depuis C:\\Users\\auteur\\AppData',
      );
    }).dispatch('essai:echouer', request);

    expect(response).toMatchObject({
      ok: false,
      error: { code: 'IO_ERROR', message: "L'opération n'a pas pu aboutir." },
    });
    expect(JSON.stringify(response)).not.toContain('FICTIF');

    const [entry] = journal.entries;
    expect(entry?.detail).toContain('Échec de connexion');
    expect(entry?.detail).not.toContain('FICTIF');
    expect(entry?.detail).not.toContain('auteur');
  });

  it('erreur typée avec cause technique : cause journalisée, expurgée ; refus ordinaire : rien', async () => {
    const withCause = new MemoryJournal();
    await bus(withCause, () => {
      throw new AppError('IO_ERROR', 'Espace disque insuffisant.', {
        cause: new Error("ENOSPC: écriture de '/home/auteur/roman.db' impossible"),
      });
    }).dispatch('essai:echouer', request);
    expect(withCause.entries[0]?.detail).toBe(
      `Error: ENOSPC: écriture de '[chemin ${MASK}]' impossible`,
    );

    const ordinary = new MemoryJournal();
    await bus(ordinary, () => {
      throw new AppError('INVALID', 'Refus.');
    }).dispatch('essai:echouer', request);
    expect(ordinary.entries[0]).not.toHaveProperty('detail');
  });
});
