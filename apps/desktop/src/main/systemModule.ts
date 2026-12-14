import type { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';

import { defineCommand, type ModuleDefinition } from '@roman-studio/core';
import { currentSchemaVersion } from '@roman-studio/database';

/**
 * Module « system » (décision 3 du 2026-12-14) : une seule commande de
 * démonstration, sans donnée de l'utilisateur.
 */
export function systemModule(
  database: DatabaseSync,
  info: { readonly version: string; readonly blockedRequests: () => number },
): ModuleDefinition {
  return {
    id: 'system',
    commands: [
      defineCommand({
        name: 'system:status',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          return {
            application: 'Roman Studio',
            version: info.version,
            schemaVersion: currentSchemaVersion(database),
            offline: true,
            blockedRequests: info.blockedRequests(),
          };
        },
      }),
    ],
  };
}
