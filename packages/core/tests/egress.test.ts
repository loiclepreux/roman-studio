import dns from 'node:dns';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  AppError,
  DEFAULT_PRIVACY_PROFILE,
  EgressGate,
  type EgressCategory,
  type PrivacyProfile,
} from '../src/index.ts';

/** Réglages fictifs en mémoire. */
function policy(profile: PrivacyProfile, granted: string[] = []) {
  const permissions = new Set(granted);
  return {
    profile: () => profile,
    hasPermission: (provider: string, category: EgressCategory) =>
      permissions.has(`${provider}/${category}`),
    revoke: (key: string) => permissions.delete(key),
  };
}

async function refusal(promise: Promise<unknown>): Promise<AppError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );

  if (!(error instanceof AppError)) {
    throw new Error('refus attendu');
  }

  return error;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Porte de sortie unique (L04.04a ; REQ-FUN-071.01, 071.02, 071.04)', () => {
  it('installation neuve : profil « local-strict » (réseau interdit par défaut)', () => {
    expect(DEFAULT_PRIVACY_PROFILE).toBe('local-strict');
  });

  it('local strict : appel externe refusé avant toute résolution d’adresse (scénario du chapitre 71)', async () => {
    const lookup = vi.spyOn(dns, 'lookup');
    const refusals: unknown[] = [];
    // Même avec une autorisation : le local strict l'emporte.
    const gate = new EgressGate(policy('local-strict', ['ia-fictive/ia']), {
      onRefusal: (request, reason) => refusals.push({ ...request, reason }),
    });
    const action = vi.fn(() => fetch('https://ia.exemple.invalid/v1/fictif'));

    const error = await refusal(gate.run({ provider: 'ia-fictive', category: 'ia' }, action));

    expect(error.code).toBe('FORBIDDEN');
    expect(error.message).toContain('local strict');
    expect(action).not.toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();
    expect(refusals).toEqual([{ provider: 'ia-fictive', category: 'ia', reason: 'local-strict' }]);
  });

  it('chaque catégorie est refusée en local strict (IA, cloud, mise à jour, sauvegarde distante)', () => {
    const gate = new EgressGate(policy('local-strict'));

    for (const category of ['ia', 'cloud', 'mise-a-jour', 'sauvegarde-distante'] as const) {
      expect(gate.decide({ provider: 'fournisseur-fictif', category })).toEqual({
        allowed: false,
        reason: 'local-strict',
      });
    }
  });

  it('autre profil : sortie seulement avec une autorisation pour ce fournisseur et cette catégorie', async () => {
    const source = policy('standard', ['ia-fictive/ia']);
    const gate = new EgressGate(source);
    const action = vi.fn(() => Promise.resolve('réponse fictive'));

    expect(await gate.run({ provider: 'ia-fictive', category: 'ia' }, action)).toBe(
      'réponse fictive',
    );
    expect(gate.decide({ provider: 'ia-fictive', category: 'cloud' })).toEqual({
      allowed: false,
      reason: 'no-permission',
    });
    expect(gate.decide({ provider: 'autre-ia', category: 'ia' })).toEqual({
      allowed: false,
      reason: 'no-permission',
    });

    // Autorisation retirée : l'appel suivant est refusé (CA-071.04).
    source.revoke('ia-fictive/ia');
    const error = await refusal(gate.run({ provider: 'ia-fictive', category: 'ia' }, action));
    expect(error.code).toBe('FORBIDDEN');
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('fournisseur au nom invalide : refusé', () => {
    const gate = new EgressGate(policy('standard', ['../x/ia']));

    expect(gate.decide({ provider: '../x', category: 'ia' })).toEqual({
      allowed: false,
      reason: 'invalid-provider',
    });
  });
});
