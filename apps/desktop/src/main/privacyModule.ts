import { z } from 'zod';

import {
  defineCommand,
  EGRESS_CATEGORIES,
  PRIVACY_PROFILES,
  PROVIDER_PATTERN,
  type EgressGate,
  type ModuleDefinition,
} from '@roman-studio/core';
import type { SqlitePrivacyStore } from '@roman-studio/database';

/**
 * Module « privacy » (L04.04a ; REQ-FUN-071.01, 071.02, 071.04).
 *
 * - Changer de profil et accorder une autorisation exigent une
 *   confirmation explicite (confirm: true).
 * - Retirer une autorisation est toujours possible, sans confirmation :
 *   l'appel suivant est refusé.
 * - privacy:check donne la décision de la porte de sortie, sans rien
 *   émettre (pour l'affichage).
 */

export interface PrivacyModuleDependencies {
  readonly store: SqlitePrivacyStore;
  readonly gate: EgressGate;
}

const providerSchema = z.string().regex(PROVIDER_PATTERN);
const categorySchema = z.enum(EGRESS_CATEGORIES);

export function privacyModule({ store, gate }: PrivacyModuleDependencies): ModuleDefinition {
  return {
    id: 'privacy',
    commands: [
      defineCommand({
        name: 'privacy:get',
        mutates: false,
        payload: z.strictObject({}),
        handle() {
          return Promise.resolve({ profile: store.profile(), permissions: store.permissions() });
        },
      }),
      defineCommand({
        name: 'privacy:setProfile',
        mutates: true,
        payload: z.strictObject({ profile: z.enum(PRIVACY_PROFILES), confirm: z.literal(true) }),
        handle({ profile }) {
          store.setProfile(profile);
          return Promise.resolve({ profile: store.profile() });
        },
      }),
      defineCommand({
        name: 'privacy:grant',
        mutates: true,
        payload: z.strictObject({
          provider: providerSchema,
          category: categorySchema,
          confirm: z.literal(true),
        }),
        handle({ provider, category }) {
          return Promise.resolve({ granted: store.grant(provider, category) });
        },
      }),
      defineCommand({
        name: 'privacy:revoke',
        mutates: true,
        payload: z.strictObject({ provider: providerSchema, category: categorySchema }),
        handle({ provider, category }) {
          return Promise.resolve({ revoked: store.revoke(provider, category) });
        },
      }),
      defineCommand({
        name: 'privacy:check',
        mutates: false,
        payload: z.strictObject({ provider: providerSchema, category: categorySchema }),
        handle(request) {
          return Promise.resolve(gate.decide(request));
        },
      }),
    ],
  };
}
