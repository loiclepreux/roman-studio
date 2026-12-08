/**
 * CMP-001 à CMP-016 : rapport de compatibilité (niveaux N1 à N4) et
 * confirmation explicite. Les conversions et pertes sont déclarées avant
 * l'exportation ; une perte obligatoire bloque ; la confirmation porte
 * sur un rapport précis (jeton) et l'auteur peut refuser.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { picture, replaceImage, single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { confirmOn, journalOf, outputFiles, prepareOn, station } from './campaign.ts';
import { withBench } from './helpers.ts';
import { analyzeOnly, codesOf, expectConform, VARIANT_TIMEOUT } from './variants.ts';

const levelOf = (
  report: Awaited<ReturnType<typeof analyzeOnly>>,
  code: string,
): string | undefined => report.limitations.find((limitation) => limitation.code === code)?.level;

/** JPEG avec segment EXIF (APP1) fictif. */
function jpegWithExif(): Buffer {
  const jpeg = picture('jpeg', 80, 60, 9);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), Buffer.alloc(32, 0x41)]);
  const segment = Buffer.concat([Buffer.from([0xff, 0xe1, 0, payload.length + 2]), payload]);
  return Buffer.concat([jpeg.subarray(0, 2), segment, jpeg.subarray(2)]);
}

const LEVELS: [string, string, (b: NativeBuilder) => void, string, string][] = [
  [
    'CMP-002',
    'élément compatible N1 (commentaire exclu)',
    (b) => b.comment(b.paragraph('Texte commenté.'), 0, 5, 'Relectrice A', 'Remarque fictive'),
    'COMMENTS_EXCLUDED',
    'N1',
  ],
  [
    'CMP-003',
    'élément convertible N2 (lien en texte simple)',
    (b) => b.link(b.paragraph('Lien vers ailleurs.'), 0, 4, { url: 'https://exemple.invalid/' }),
    'LINKS_AS_TEXT',
    'N2',
  ],
  [
    'CMP-004',
    'élément dégradé N3 (note non exportée)',
    (b) => b.note('footnote', b.paragraph('Texte annoté.'), 5, 'note fictive'),
    'NOTES_NOT_EXPORTED',
    'N3',
  ],
  [
    'CMP-006',
    'conversion de style (citation en retrait)',
    (b) => void b.blockquote(['Citation fictive.']),
    'BLOCKQUOTE_INDENTED',
    'N2',
  ],
  [
    'CMP-007',
    'conversion de dimensions et de position (image en ligne en figure)',
    (b) => {
      const anchor = b.paragraph('Image au milieu du paragraphe.');
      b.image(anchor, 8, 'png', 900, 600, 'Image fictive');
    },
    'IMAGE_AS_FIGURE',
    'N2',
  ],
  [
    'CMP-010',
    'tableau non pris en charge (imbriqué)',
    (b) => void b.table([[{ paragraphs: ['Hôte'], nested: [['A', 'B']] }]]),
    'TABLE_NESTED_FLATTENED',
    'N3',
  ],
  [
    'CMP-011',
    'ressource non exportable (GIF)',
    (b) => b.image(b.paragraph('Ancre.'), 0, 'gif', 20, 20, 'GIF fictif'),
    'RESOURCE_FORMAT_NOT_EXPORTED',
    'N3',
  ],
];

describe('Compatibilité', () => {
  it(
    'CMP-001 : document intégralement compatible',
    async () => {
      const result = await expectConform(
        single('CMP-001', (b) => void b.paragraph(b.text.words(40))),
      );
      expect(result.analysis.report.limitations.filter((item) => item.severity !== 'info')).toEqual(
        [],
      );
      expect(result.analysis.report.exportAllowed).toBe(true);
    },
    VARIANT_TIMEOUT,
  );

  for (const [rule, label, fill, code, level] of LEVELS) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(
          single(rule, (b) => {
            fill(b);
            b.paragraph('Fin.');
          }),
        );
        expect(codesOf(result)).toContain(code);
        expect(levelOf(result.analysis.report, code)).toBe(level);
        expect(result.analysis.report.exportAllowed).toBe(true);
      },
      VARIANT_TIMEOUT,
    );
  }

  it('CMP-005 : élément interdit N4 (bloquant)', async () => {
    const report = await analyzeOnly(
      single('CMP-005', (b) => void b.paragraph('Contrôle\u0007interdit.')),
    );
    expect(levelOf(report, 'TEXT_FORBIDDEN_CHARACTER')).toBe('N4');
    expect(report.exportAllowed).toBe(false);
  });

  it(
    'CMP-008 : conversion graphique autorisée (métadonnées EXIF retirées, pixels inchangés)',
    async () => {
      const document = single('CMP-008', (b) =>
        b.image(b.paragraph('Ancre.'), 0, 'jpeg', 80, 60, 'Photo fictive'),
      );
      replaceImage(document, 0, jpegWithExif());
      const result = await expectConform(document);
      expect(codesOf(result)).toContain('IMAGE_METADATA_REMOVED');
      expect(result.analysis.report.resources[0]?.status).toBe('adapted');
      expect(Buffer.from(result.bytes).includes(Buffer.from('Exif\0\0', 'latin1'))).toBe(false);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CMP-009 : style non pris en charge déclaré (couleur illisible)',
    async () => {
      const result = await expectConform(
        single('CMP-009', (b) => void b.paragraph('Texte.')),
        { textColor: '#FAFAFA' },
      );
      expect(codesOf(result)).toContain('STYLE_INCOMPATIBLE');
    },
    VARIANT_TIMEOUT,
  );

  it('CMP-012 : perte obligatoire détectée (glyphe sans substitution) : exportation refusée par le service', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const prepared = await prepareOn(
        item,
        item.fs,
        { allowFallbackFonts: false },
        { document: single('CMP-012', (b) => void b.paragraph('Clé 𝄞.')).source },
      );
      expect(prepared.report.exportAllowed).toBe(false);
      await expect(confirmOn(item, prepared)).rejects.toMatchObject({ code: 'EXPORT_BLOCKED' });
      expect(outputFiles(item)).toEqual([]);
    });
  });

  it(
    'CMP-013 : limitation acceptable confirmée',
    async () => {
      await withBench(async (bench) => {
        const item = station(bench);
        const prepared = await prepareOn(item);
        expect(prepared.report.limitations.some((item) => item.severity === 'major')).toBe(true);
        const result = await confirmOn(item, prepared, { acceptLimitations: true });
        expect(result.validation.valid).toBe(true);
        expect(outputFiles(item)).toEqual([item.name]);
      });
    },
    VARIANT_TIMEOUT,
  );

  it('CMP-014 : limitation acceptable refusée (annulation, rien écrit)', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const prepared = await prepareOn(item);
      await expect(confirmOn(item, prepared, { acceptLimitations: false })).rejects.toMatchObject({
        code: 'CANCELLED',
        details: ['CMP-014'],
      });
      expect((await journalOf(item, prepared.exportId)).state).toBe('CANCELLED');
      expect(outputFiles(item)).toEqual([]);
    });
  });

  it('CMP-015 : confirmation absente', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const prepared = await prepareOn(item);
      await expect(confirmOn(item, prepared, { token: '' })).rejects.toMatchObject({
        code: 'NOT_CONFIRMED',
      });
      expect(outputFiles(item)).toEqual([]);
    });
  });

  it('CMP-016 : rapport de compatibilité invalide (altéré ou d’un autre export)', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const first = await prepareOn(item);
      const second = await prepareOn(item);
      await expect(
        confirmOn(item, first, { token: second.report.confirmationToken }),
      ).rejects.toMatchObject({ code: 'CONFIRMATION_INVALID' });
      const path = join(item.runtime, 'exports', second.exportId, 'report.json');
      writeFileSync(
        path,
        readFileSync(path, 'utf8').replace('"exportAllowed": true', '"exportAllowed": false'),
      );
      await expect(confirmOn(item, second)).rejects.toMatchObject({ code: 'CONFIRMATION_INVALID' });
      expect(outputFiles(item)).toEqual([]);
    });
  });
});
