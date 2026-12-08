/**
 * Banc des campagnes transactionnelles (TRX, INT, ERR, CONC) : petit
 * document natif avec une illustration, dossier de sortie autorisé,
 * état du dossier de sortie et du journal.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { NodeFileSystem, type FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import {
  NativeBuilder,
  type NativeDocument,
} from '../../poc-01b-docx-export/fixtures/generators/native.ts';
import {
  exportDirectory,
  readJournal,
  type ExportJournal,
} from '../../poc-01b-docx-export/src/lifecycle.ts';
import {
  confirmExport,
  prepareExport,
  type ConfirmExportOptions,
  type PreparedExport,
  type SourceSelection,
} from '../src/service.ts';
import type { ProfileInput } from '../src/config.ts';
import { installNative, type Bench } from './helpers.ts';

export const REPETITIONS = Number(process.env['POC14A_REPETITIONS'] ?? 10);
export const ORIGINAL = Buffer.from('document préexistant fictif — ne doit jamais être perdu');

export function small(seed = 61): NativeDocument {
  const builder = new NativeBuilder(seed, 'Petit roman fictif');
  builder.chapter('Chapitre premier');
  const id = builder.paragraph(builder.text.words(40));
  builder.image(id, 0, 'png', 16, 12, 'vignette fictive');
  builder.paragraph(builder.text.words(30));
  builder.note('footnote', id, 3, 'note fictive');
  return builder.build('SMALL');
}

export interface Station {
  bench: Bench;
  document: NativeDocument;
  runtime: string;
  output: string;
  name: string;
  target: string;
  fs: FileSystem;
}

export function station(
  bench: Bench,
  options: { existing?: boolean; name?: string; seed?: number; fs?: FileSystem } = {},
): Station {
  const document = small(options.seed);
  installNative(bench, document);
  const output = join(bench.root, 'sorties');
  mkdirSync(output, { recursive: true });
  const name = options.name ?? 'roman.pdf';
  const target = join(output, name);
  if (options.existing) writeFileSync(target, ORIGINAL);
  return {
    bench,
    document,
    runtime: join(bench.root, 'runtime'),
    output,
    name,
    target,
    fs: options.fs ?? new NodeFileSystem(),
  };
}

export function prepareOn(
  item: Station,
  fs: FileSystem = item.fs,
  profile: ProfileInput = {},
  source: SourceSelection = { document: item.document.source },
): Promise<PreparedExport> {
  return prepareExport({
    fs,
    runtime: item.runtime,
    workspace: item.bench.workspace,
    allowedRoots: [item.output],
    source,
    profile,
    destination: { directory: item.output, name: item.name },
  });
}

export function confirmOn(
  item: Station,
  prepared: PreparedExport,
  extra: Partial<ConfirmExportOptions> = {},
): ReturnType<typeof confirmExport> {
  return confirmExport({
    fs: item.fs,
    runtime: item.runtime,
    workspace: item.bench.workspace,
    allowedRoots: [item.output],
    exportId: prepared.exportId,
    token: prepared.report.confirmationToken,
    ...extra,
  });
}

export function journalOf(item: Station, exportId: string): Promise<ExportJournal> {
  return readJournal(item.fs, exportDirectory(item.runtime, exportId));
}

export function sha(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Contenu du dossier de sortie : aucun fichier temporaire résiduel. */
export function outputFiles(item: Station): string[] {
  return readdirSync(item.output).sort();
}

export function targetBytes(item: Station): Buffer | null {
  return existsSync(item.target) ? readFileSync(item.target) : null;
}

export function locks(item: Station): string[] {
  const directory = join(item.runtime, 'locks');
  return existsSync(directory) ? readdirSync(directory) : [];
}
