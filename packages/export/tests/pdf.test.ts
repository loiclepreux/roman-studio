import { degrees, PDFDocument, PDFName, PDFString } from 'pdf-lib';
import type { ManuscriptState } from '@roman-studio/writing';
import { beforeAll, describe, expect, it } from 'vitest';

import { exportReport } from '../src/report.ts';
import { checkPdf, structureProblems } from '../src/pdf/check.ts';
import { expectedPdf } from '../src/pdf/expected.ts';
import { loadPdfFonts } from '../src/pdf/fonts.ts';
import { buildPdfHtml } from '../src/pdf/html.ts';
import { richNovel } from './fixtures/novel.ts';
import { renderHtml } from './fixtures/renderPdf.ts';

/**
 * Export PDF (L09.02 ; CA-064.01, CA-064.03) : le roman fictif complet,
 * rendu par Chromium comme dans l'application, relu par le validateur
 * indépendant (pdf.js). Les PDF altérés sont refusés.
 */

const fonts = loadPdfFonts();
const TITLE = 'Roman fictif';
let state: ManuscriptState;
let html: string;
let pdf: Buffer;

const expectation = (novel = state) => ({
  title: TITLE,
  texts: expectedPdf(novel).texts,
  pageNumbers: true,
});

beforeAll(async () => {
  const novel = richNovel();
  state = novel.state;
  html = buildPdfHtml({ title: TITLE, state, images: novel.images, fonts });
  pdf = await renderHtml(html);
}, 120_000);

const altered = async (change: (document: PDFDocument) => void) => {
  const document = await PDFDocument.load(pdf, { updateMetadata: false });
  change(document);
  return Buffer.from(await document.save());
};

describe('PDF du roman fictif (CA-064.01)', { timeout: 120_000 }, () => {
  it('relu à l’identique : texte, ordre, A4, numéros de page, polices', async () => {
    expect(await checkPdf(pdf, expectation())).toEqual({ problems: [], pages: 4 });
  });

  it('notes de bas de page en fin de chapitre, notes de fin à la fin', () => {
    const texts = expectedPdf(state).texts;
    const notes = texts.indexOf('Notes');
    const second = texts.indexOf('Sans titre');

    expect(notes).toBeGreaterThan(0);
    expect(notes).toBeLessThan(second);
    expect(texts.slice(notes, notes + 3)).toEqual(['Notes', '1.', 'Note de bas de page fictive.']);
    expect(texts.slice(-3)).toEqual(['Notes de fin', 'i.', 'Note de fin fictive.']);
  });

  it('texte hostile écrit tel quel : aucune balise, aucun script', async () => {
    const hostile = JSON.parse(
      JSON.stringify(state).replace(
        'Fin du chapitre.',
        '<script>alert(1)</script> <img src=x onerror=y> \\"guillemets\\" & </p>',
      ),
    ) as ManuscriptState;
    const page = buildPdfHtml({ title: TITLE, state: hostile, images: richNovel().images, fonts });

    expect(page).not.toContain('<script>');
    expect(page).toContain('&lt;script&gt;');
    expect(await checkPdf(await renderHtml(page), expectation(hostile))).toMatchObject({
      problems: [],
    });
  });

  it('roman vide : une page blanche numérotée', async () => {
    const empty = { chapters: [] };
    const page = buildPdfHtml({ title: TITLE, state: empty, images: new Map(), fonts });

    expect(await checkPdf(await renderHtml(page), expectation(empty))).toEqual({
      problems: [],
      pages: 1,
    });
  });
});

describe('Validateur indépendant : PDF refusés', { timeout: 120_000 }, () => {
  it('texte différent du roman', async () => {
    const other = JSON.parse(JSON.stringify(state).replace('lentement', 'vite')) as ManuscriptState;
    const result = await checkPdf(pdf, expectation(other));

    expect(result.problems).toEqual([expect.stringMatching(/^TEXT_MISMATCH:\d+$/u)]);
  });

  it('page retirée', async () => {
    const result = await checkPdf(
      await altered((document) => {
        document.removePage(1);
      }),
      expectation(),
    );

    expect(result.problems).toContainEqual(expect.stringMatching(/^TEXT_MISMATCH/u));
    expect(result.problems).toContain('PAGE_NUMBERS');
  });

  it('JavaScript ajouté', async () => {
    const result = await checkPdf(
      await altered((document) => {
        document.addJavaScript('essai', 'app.alert("fictif")');
      }),
      expectation(),
    );

    expect(result.problems).toContain('ACTIVE_CONTENT');
  });

  it('action automatique, pièce jointe, lien', async () => {
    const action = await altered((document) => {
      document.catalog.set(
        PDFName.of('OpenAction'),
        document.context.obj({ S: 'URI', URI: PDFString.of('https://exemple.invalid') }),
      );
    });
    const attachment = await altered((document) => {
      void document.attach(Buffer.from('fictif'), 'piece.txt', { mimeType: 'text/plain' });
    });
    const link = await altered((document) => {
      const page = document.getPage(0);
      const annotation = document.context.register(
        document.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [0, 0, 10, 10],
          A: { S: 'URI', URI: PDFString.of('https://exemple.invalid') },
        }),
      );
      page.node.set(PDFName.of('Annots'), document.context.obj([annotation]));
    });

    expect((await checkPdf(action, expectation())).problems).toContain('ACTIVE_CONTENT');
    expect((await checkPdf(attachment, expectation())).problems).toContain('ATTACHMENT');
    expect((await checkPdf(link, expectation())).problems).toContain('ANNOTATION');
  });

  it('auteur ajouté, titre changé', async () => {
    const author = await altered((document) => {
      document.setAuthor('Personne fictive');
    });
    const title = await altered((document) => {
      document.setTitle('Autre titre');
    });

    expect((await checkPdf(author, expectation())).problems).toEqual(['PRIVATE_METADATA']);
    expect((await checkPdf(title, expectation())).problems).toEqual(['TITLE_MISMATCH']);
  });

  it('format de page autre que A4', async () => {
    const result = await checkPdf(
      await altered((document) => {
        document.getPage(0).setSize(420, 595);
      }),
      expectation(),
    );

    expect(result.problems).toContain('PAGE_FORMAT');
  });

  it('page tournée', async () => {
    const result = await checkPdf(
      await altered((document) => {
        document.getPage(0).setRotation(degrees(90));
      }),
      expectation(),
    );

    expect(result.problems).toContain('PAGE_FORMAT');
  });

  it('seconde lecture de la structure (pdf-lib), indépendante de pdf.js', async () => {
    const script = await altered((document) => {
      document.addJavaScript('essai', 'app.alert("fictif")');
    });
    const attachment = await altered((document) => {
      void document.attach(Buffer.from('fictif'), 'piece.txt', { mimeType: 'text/plain' });
    });
    const link = await altered((document) => {
      const annotation = document.context.register(
        document.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 10, 10] }),
      );
      document.getPage(0).node.set(PDFName.of('Annots'), document.context.obj([annotation]));
    });
    const launch = await altered((document) => {
      document.context.register(
        document.context.obj({ S: 'Launch', F: PDFString.of('fictif.exe') }),
      );
    });

    // Arbres de noms seuls (sans action ni fichier visibles ailleurs).
    const names = (key: string) =>
      altered((document) => {
        document.catalog.set(
          PDFName.of('Names'),
          document.context.obj({ [key]: document.context.obj({ Names: [] }) }),
        );
      });

    expect(await structureProblems(pdf)).toEqual([]);
    expect(await structureProblems(await names('JavaScript'))).toEqual(['ACTIVE_CONTENT']);
    expect(await structureProblems(await names('EmbeddedFiles'))).toEqual(['ATTACHMENT']);
    expect(await structureProblems(script)).toEqual(['ACTIVE_CONTENT']);
    expect(await structureProblems(attachment)).toContain('ATTACHMENT');
    expect(await structureProblems(link)).toEqual(['ANNOTATION']);
    expect(await structureProblems(launch)).toEqual(['ACTIVE_CONTENT']);

    const filespec = await altered((document) => {
      document.context.register(
        document.context.obj({ Type: 'Filespec', F: PDFString.of('fictif.txt') }),
      );
    });
    expect(await structureProblems(filespec)).toEqual(['ATTACHMENT']);
    expect(await structureProblems(Buffer.from('pas un pdf'))).toEqual(['PDF_UNREADABLE']);
  });

  it('police de secours du système à la place de Noto Serif', async () => {
    const page = html.replace('</style>', 'h2{font-family:serif !important}</style>');
    const result = await checkPdf(await renderHtml(page), expectation());

    expect(result.problems).toContain('FONT_SUBSTITUTED');
  });

  it('fichier qui n’est pas un PDF', async () => {
    expect(await checkPdf(Buffer.from('pas un pdf'), expectation())).toEqual({
      problems: ['PDF_UNREADABLE'],
      pages: 0,
    });
  });
});

describe('Rapport PDF (CA-064.03)', () => {
  it('caractère sans dessin dans Noto Serif : bloquant, chapitre indiqué, sans le texte', () => {
    const emoji = JSON.parse(
      JSON.stringify(state).replace('Fin du chapitre.', 'Fin 🗼 secrète.'),
    ) as ManuscriptState;
    const report = exportReport(emoji, undefined, { format: 'pdf', covers: fonts.covers });

    expect(report.exportable).toBe(false);
    expect(report.blocking).toEqual([
      expect.objectContaining({ code: 'GLYPH_MISSING', count: 1, chapters: [2] }),
    ]);
    expect(JSON.stringify(report)).not.toContain('secrète');

    // Le Word, lui, sait écrire ce caractère.
    expect(exportReport(emoji).exportable).toBe(true);
  });

  it('notes de bas de page annoncées comme adaptées ; surlignage gardé tel quel', () => {
    const report = exportReport(state, undefined, { format: 'pdf', covers: fonts.covers });
    const codes = report.adapted.map((entry) => entry.code);

    expect(report).toMatchObject({ format: 'pdf', exportable: true });
    expect(codes).toContain('FOOTNOTES_CHAPTER_END');
    expect(codes).not.toContain('HIGHLIGHT');
  });

  it('police : texte français, accents, guillemets et tirets couverts', () => {
    for (const character of 'àâçéèêëîïôûùüÿœæÀÉÈŒ«»“”‘’–—…€ ') {
      expect(fonts.covers(character.codePointAt(0) ?? 0), character).toBe(true);
    }
    expect(fonts.covers(0x1f5fc)).toBe(false);
    expect(fonts.covers(0x4e2d)).toBe(false);
  });
});
