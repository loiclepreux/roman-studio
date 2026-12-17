import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

import { z } from 'zod';

import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';
import type { AssetStore } from '@roman-studio/database';
import { uuidSchema } from '@roman-studio/writing';

import { FILE_TOKEN_PATTERN, type FileTokenStore } from './fileTokens.ts';

/**
 * Module « assets » (L04.03b ; REQ-FUN-015, REQ-FUN-013.03).
 *
 * - L'auteur choisit une image dans la fenêtre du système ; la fenêtre de
 *   l'application ne reçoit qu'un jeton à usage unique, jamais le chemin.
 * - Les liens image-manuscrit sont indépendants.
 * - assets:read (L06.05) rend une image à afficher, en data: URL, et
 *   seulement si elle est rattachée au manuscrit demandé : jamais de
 *   chemin, jamais une image d'un autre roman.
 * - Rien n'est effacé automatiquement : assets:orphans liste les images
 *   inutilisées ; assets:collect n'efface que celles que l'auteur a
 *   confirmées (confirm: true), et seulement si elles sont encore
 *   inutilisées.
 */

export interface AssetsModuleDependencies {
  readonly store: AssetStore;
  readonly tokens: FileTokenStore;
  /** Ouvre la fenêtre de choix d'image du système ; undefined si annulé. */
  readonly chooseImage: () => Promise<string | undefined>;
}

const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/u);

export function assetsModule(dependencies: AssetsModuleDependencies): ModuleDefinition {
  const { store, tokens } = dependencies;

  return {
    id: 'assets',
    commands: [
      defineCommand({
        name: 'assets:choose',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          const path = await dependencies.chooseImage();

          if (path === undefined) {
            throw new AppError('CANCELLED', "Choix d'image annulé.");
          }

          return {
            token: tokens.issue(path, 'import'),
            name: basename(path),
            expiresInMs: tokens.ttlMs,
          };
        },
      }),
      defineCommand({
        name: 'assets:import',
        mutates: true,
        payload: z.strictObject({ token: z.string().regex(FILE_TOKEN_PATTERN) }),
        async handle({ token }) {
          return store.importFile(tokens.consume(token, 'import'));
        },
      }),
      defineCommand({
        name: 'assets:link',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema, sha256: sha256Schema }),
        handle({ manuscriptId, sha256 }) {
          return Promise.resolve({ linked: store.link(manuscriptId, sha256) });
        },
      }),
      defineCommand({
        name: 'assets:unlink',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema, sha256: sha256Schema }),
        handle({ manuscriptId, sha256 }) {
          return Promise.resolve({ unlinked: store.unlink(manuscriptId, sha256) });
        },
      }),
      defineCommand({
        name: 'assets:list',
        mutates: false,
        payload: z.strictObject({ manuscriptId: uuidSchema }),
        handle({ manuscriptId }) {
          return Promise.resolve({ assets: store.links(manuscriptId) });
        },
      }),
      defineCommand({
        name: 'assets:read',
        mutates: false,
        payload: z.strictObject({ manuscriptId: uuidSchema, sha256: sha256Schema }),
        handle({ manuscriptId, sha256 }) {
          const asset = store.links(manuscriptId).find((linked) => linked.sha256 === sha256);

          if (asset === undefined) {
            throw new AppError('NOT_FOUND', 'Image introuvable pour ce roman.');
          }

          const bytes = readFileSync(store.filePath(sha256));
          return Promise.resolve({
            sha256,
            mediaType: asset.mediaType,
            dataUrl: `data:${asset.mediaType};base64,${bytes.toString('base64')}`,
          });
        },
      }),
      defineCommand({
        name: 'assets:orphans',
        mutates: false,
        payload: z.strictObject({}),
        handle() {
          return Promise.resolve({ assets: store.orphans() });
        },
      }),
      defineCommand({
        name: 'assets:collect',
        mutates: true,
        payload: z.strictObject({
          sha256: z.array(sha256Schema).min(1).max(1000),
          // Confirmation explicite de l'auteur : sans elle, la commande est refusée.
          confirm: z.literal(true),
        }),
        handle({ sha256 }) {
          return Promise.resolve({ removed: store.collect(sha256) });
        },
      }),
    ],
  };
}
