import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { DEFAULT_STYLE, exportStyleSchema, type ExportStyle } from '@roman-studio/export';

import type { ExportStyleStore } from './exportsModule.ts';

/**
 * Styles d'exportation globaux (L09.03 ; REQ-FUN-056.01) : un petit fichier
 * JSON des réglages de l'application, à côté du journal (pas dans le
 * dossier Roman Studio, donc pas dans les sauvegardes du roman).
 *
 * Fichier absent, illisible ou hors limites : les valeurs par défaut
 * (manuscrit A4). Écriture en deux temps : fichier provisoire, puis
 * renommage ; jamais de fichier à moitié écrit.
 */
export class FileExportStyleStore implements ExportStyleStore {
  constructor(private readonly path: string) {}

  async read(): Promise<ExportStyle> {
    try {
      const parsed = exportStyleSchema.safeParse(JSON.parse(await readFile(this.path, 'utf8')));
      return parsed.success ? parsed.data : DEFAULT_STYLE;
    } catch {
      return DEFAULT_STYLE;
    }
  }

  async write(style: ExportStyle): Promise<void> {
    const valid = exportStyleSchema.parse(style);
    const temporary = `${this.path}.${randomUUID().slice(0, 8)}.tmp`;

    await mkdir(dirname(this.path), { recursive: true });

    try {
      await writeFile(temporary, `${JSON.stringify(valid, null, 2)}\n`, {
        encoding: 'utf8',
        flag: 'wx',
      });

      // Sous Windows, un antivirus peut garder le fichier un instant.
      for (let attempt = 1; ; attempt += 1) {
        try {
          await rename(temporary, this.path);
          return;
        } catch (error) {
          const code = (error as NodeJS.ErrnoException).code;
          if (attempt >= 5 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) {
            throw error;
          }
          await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
        }
      }
    } finally {
      await rm(temporary, { force: true });
    }
  }
}
