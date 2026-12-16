import type { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';

import { defineCommand, type ModuleDefinition } from '@roman-studio/core';
import { currentSchemaVersion } from '@roman-studio/database';

/**
 * Module « system » (décision 3 du 2026-12-14) : état de l'application,
 * sans donnée de l'utilisateur. system:modules donne la liste des modules
 * présents, pour signaler les ateliers indisponibles (L05.02 ;
 * REQ-FUN-001.03).
 */
export function systemModule(
  database: DatabaseSync,
  info: {
    readonly version: string;
    readonly blockedRequests: () => number;
    readonly modules: () => readonly string[];
  },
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
      defineCommand({
        name: 'system:modules',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          return { modules: [...info.modules()].sort() };
        },
      }),
    ],
  };
}
