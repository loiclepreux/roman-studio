/**
 * CONF-001 à CONF-015 : confidentialité (ORA-019). Rien d'autre que le
 * contenu exportable ne quitte l'application : ni annotations, ni
 * notes, ni identifiants internes, ni chemins ou nom d'utilisateur ;
 * rapport et journaux sans texte du manuscrit ; corpus, PDF et preuves
 * exclus de Git ; aucun manuscrit réel accepté par les essais.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join } from 'node:path';

import { PDFDict, PDFName, PDFString } from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import { corpus, picture, single } from '../fixtures/generators/pdf.ts';
import { prepareExport } from '../src/service.ts';
import { confirmOn, prepareOn, station } from './campaign.ts';
import { compact, installNative, produce, withBench } from './helpers.ts';
import { expectConform, mutateAndValidate, VARIANT_TIMEOUT } from './variants.ts';

const SECRET = 'Zéphyrine confidentielle 4417';
const ROOT = join(import.meta.dirname, '..', '..', '..');

/** Tous les fichiers (texte) d'un dossier, récursivement. */
function filesOf(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesOf(path) : [path];
  });
}

describe('Confidentialité', () => {
  it(
    'CONF-001 et CONF-002 : annotation privée et note interne absentes du PDF',
    async () => {
      const result = await expectConform(
        single('CONF-001', (b) => {
          const id = b.paragraph('Texte public du manuscrit.');
          b.comment(id, 0, 5, 'Relectrice A', `Commentaire ${SECRET}`);
          b.note('footnote', id, 5, `Note ${SECRET}`);
        }),
      );
      expect(compact(result.text)).not.toContain(compact(SECRET));
      expect(Buffer.from(result.bytes).includes(Buffer.from('Relectrice'))).toBe(false);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CONF-003 et CONF-004 : métadonnées privées du projet et identifiants internes absents',
    async () => {
      const document = single('CONF-003', (b) =>
        b.image(b.paragraph('Ancre.'), 0, 'png', 30, 20, `Texte alternatif ${SECRET}`),
      );
      const image = document.source.annex?.images[0] as unknown as { name: string; title: string };
      image.name = `Nom ${SECRET}`;
      const result = await expectConform(document);
      const raw = Buffer.from(result.bytes).toString('latin1');
      for (const value of [
        document.source.projectId,
        document.source.manuscriptId,
        document.source.revision.id,
        ...document.source.resources.map((resource) => resource.id),
      ])
        expect(raw.includes(value)).toBe(false);
      expect(compact(result.text)).not.toContain(compact(SECRET));
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CONF-004 et CONF-005 : identifiant ou chemin personnel ajoutés au PDF détectés par le validateur',
    async () => {
      const document = single('CONF-005', (b) => void b.paragraph('Texte.'));
      const validation = await mutateAndValidate(document, (pdf) => {
        const dict = pdf.context.lookup(pdf.context.trailerInfo.Info, PDFDict);
        dict.set(PDFName.of('Title'), PDFString.of(`${document.source.projectId} ${ROOT}`));
      });
      expect(validation.findings.map((finding) => finding.code)).toContain('CONF-LEAK');
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CONF-006, CONF-007 et CONF-011 : rapport et journal sans texte du manuscrit ni nom d’utilisateur',
    async () => {
      await withBench(async (bench) => {
        const item = station(bench);
        const result = await confirmOn(item, await prepareOn(item));
        const user = userInfo().username;
        const sentences = item.document.oracle.main.filter((text) => text.length > 20);
        for (const file of filesOf(item.runtime).filter((path) => !path.endsWith('source.json'))) {
          const content = readFileSync(file, 'utf8');
          for (const sentence of sentences) expect(content.includes(sentence), file).toBe(false);
          if (file.endsWith('report.json')) {
            expect(content.includes(bench.root)).toBe(false);
            if (user.length >= 4) expect(content.includes(user)).toBe(false);
          }
        }
        // Dossier de travail (HTML, PDF brut) supprimé après publication.
        expect(
          filesOf(item.runtime).some((path) => /travail|document\.html|rendu\.pdf/u.test(path)),
        ).toBe(false);
        expect(result.warnings).toEqual([]);
      });
    },
    VARIANT_TIMEOUT,
  );

  it('CONF-008 : messages d’erreur sans secret ni texte', async () => {
    await withBench(async (bench) => {
      const secretDirectory = join(bench.root, SECRET);
      const errors = await Promise.all([
        prepareExport({
          fs: station(bench).fs,
          runtime: join(bench.root, 'rt'),
          workspace: bench.workspace,
          allowedRoots: [bench.workspace],
          source: { document: { title: SECRET } },
          destination: { directory: bench.workspace, name: 'a.pdf' },
        }).catch((error: unknown) => error as Error),
        prepareExport({
          fs: station(bench).fs,
          runtime: join(bench.root, 'rt2'),
          workspace: bench.workspace,
          allowedRoots: [bench.workspace],
          source: { document: corpus('NAT-001').source },
          destination: { directory: secretDirectory, name: 'a.pdf' },
        }).catch((error: unknown) => error as Error),
      ]);
      for (const outcome of errors) {
        expect(outcome).toBeInstanceOf(Error);
        const error = outcome as Error;
        expect(error.message).not.toContain('Zéphyrine');
        expect(error.message).not.toContain(bench.root);
      }
    });
  });

  it(
    'CONF-009 : ressource privée non sélectionnée jamais incorporée',
    async () => {
      await withBench(async (bench) => {
        const document = single('CONF-009', (b) =>
          b.image(b.paragraph('Ancre.'), 0, 'png', 30, 20, 'Publique'),
        );
        const source = installNative(bench, document);
        const privateImage = picture('png', 64, 64, 77);
        writeFileSync(join(bench.workspace, 'assets', 'images', 'privee.png'), privateImage);
        const result = await produce(bench, source);
        expect(result.validation.valid).toBe(true);
        expect(result.validation.counts['images']).toBe(1);
        expect(Buffer.from(result.bytes).includes(privateImage.subarray(40, 80))).toBe(false);
      });
    },
    VARIANT_TIMEOUT,
  );

  it('CONF-010 : donnée provenant d’un autre projet refusée', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const document = JSON.parse(
        JSON.stringify(item.document.source),
      ) as typeof item.document.source;
      const resource = document.resources[0];
      if (resource) resource.projectId = '11111111-2222-4333-8444-555555555555';
      await expect(prepareOn(item, item.fs, {}, { document })).rejects.toMatchObject({
        code: 'SOURCE_INVALID',
      });
    });
  });

  it('CONF-012 à CONF-014 : corpus générés, PDF expérimentaux et preuves exclus de Git', () => {
    const paths = [
      'prototypes/poc-14a-pdf-export/fixtures/generated/NAT-009.json',
      'prototypes/poc-14a-pdf-export/fixtures/generated/sorties/NAT-001.pdf',
      'prototypes/poc-14a-pdf-export/fixtures/evidence/capture-page-1.png',
      'prototypes/poc-14a-pdf-export/fixtures/expected/NAT-001.txt',
      'prototypes/poc-14a-pdf-export/sortie-quelconque.pdf',
    ];
    for (const path of paths)
      expect(
        () => execFileSync('git', ['check-ignore', '-q', path], { cwd: ROOT }),
        path,
      ).not.toThrow();
    const guard = readFileSync(join(ROOT, 'scripts', 'check-sensitive-files.mjs'), 'utf8');
    expect(guard).toContain('\\.pdf$');
    expect(guard).toContain('fixtures\\/(generated|expected|evidence)');
  });

  it('CONF-015 : tentative d’utilisation d’un manuscrit réel refusée par les essais', () => {
    for (const attempt of [
      'C:\\Users\\auteur\\Documents\\roman.docx',
      '/home/auteur/roman.json',
      'NAT-011',
      'nat-001',
    ])
      expect(() => corpus(attempt)).toThrow(/manuscrits fictifs/u);
    expect(corpus('NAT-001').oracle.words).toBe(100);
  });
});
