import { analyzeDocument } from '@roman-studio/import';
import type { ManuscriptState } from '@roman-studio/writing';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../src/build.ts';
import { compareExport, inspectPackage } from '../src/validate.ts';
import { richNovel } from './fixtures/novel.ts';
import { altered } from './fixtures/zip.ts';

/**
 * Le validateur indépendant refuse tout document qui ne rend pas le roman
 * exactement, ou qui contient un contenu actif, une relation externe ou
 * des données privées. Ses écarts ne contiennent jamais le texte.
 */

let bytes: Buffer;
let state: ManuscriptState;

const check = async (document: Buffer, expected = state) => {
  const analysis = await analyzeDocument(document);
  return compareExport(expected, {
    report: analysis.report,
    manuscript: analysis.manuscripts.final,
  });
};

const replaceIn =
  (name: string, from: string | RegExp, to: string) => (entries: Map<string, Buffer>) => {
    const part = entries.get(name)?.toString('utf8') ?? '';
    const changed = part.replace(from, to);
    expect(changed).not.toBe(part);
    entries.set(name, Buffer.from(changed, 'utf8'));
  };

beforeAll(async () => {
  const novel = richNovel();
  state = novel.state;
  bytes = await buildDocx({ title: 'Roman fictif', state, images: novel.images });
});

describe('Validateur indépendant', () => {
  it('accepte le document produit', async () => {
    expect(await check(bytes)).toEqual([]);
    expect(await inspectPackage(bytes)).toEqual([]);
  });

  it('refuse un mot changé, sans citer le texte', async () => {
    const problems = await check(
      await altered(bytes, replaceIn('word/document.xml', 'lentement', 'vite')),
    );

    expect(problems).toEqual([expect.stringMatching(/^TEXT_MISMATCH:\d+$/u)]);
  });

  it('refuse un paragraphe perdu', async () => {
    const problems = await check(
      await altered(bytes, replaceIn('word/document.xml', 'Fin du chapitre.', '')),
    );

    expect(problems).toContainEqual(expect.stringMatching(/^TEXT_MISMATCH/u));
  });

  it('refuse une note perdue', async () => {
    const problems = await check(
      await altered(
        bytes,
        replaceIn(
          'word/document.xml',
          /<w:r><w:rPr><w:rStyle w:val="EndnoteReference"\/><\/w:rPr><w:endnoteReference w:id="1"\/><\/w:r>/u,
          '',
        ),
      ),
    );

    expect(problems).toContain('NOTES_MISMATCH');
  });

  it('refuse une image remplacée', async () => {
    const problems = await check(
      await altered(bytes, (entries) => {
        const name = [...entries.keys()].find((key) => key.startsWith('word/media/')) ?? '';
        const image = Buffer.from(entries.get(name) ?? Buffer.alloc(0));
        expect(image.length).toBeGreaterThan(13);
        image.writeUInt8(image.readUInt8(image.length - 13) ^ 1, image.length - 13);
        entries.set(name, image);
      }),
    );

    expect(problems.length).toBeGreaterThan(0);
  });

  it('refuse un roman différent de celui demandé', async () => {
    const other = JSON.parse(
      JSON.stringify(state).replace('Le phare de l’île', 'Autre titre'),
    ) as ManuscriptState;

    expect(await check(bytes, other)).toEqual([expect.stringMatching(/^TEXT_MISMATCH/u)]);
  });

  it('refuse une relation externe', async () => {
    const document = await altered(
      bytes,
      replaceIn(
        'word/_rels/document.xml.rels',
        '</Relationships>',
        '<Relationship Id="rIdX" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://exemple.invalid" TargetMode="External"/></Relationships>',
      ),
    );

    expect(await inspectPackage(document)).toContain('EXTERNAL_RELATIONSHIP');
  });

  it('refuse une macro ou un objet intégré', async () => {
    const macro = await altered(bytes, (entries) => {
      entries.set('word/vbaProject.bin', Buffer.from('fictif'));
    });
    const ole = await altered(bytes, (entries) => {
      entries.set('word/embeddings/oleObject1.bin', Buffer.from('fictif'));
    });

    expect(await inspectPackage(macro)).toContain('ACTIVE_CONTENT');
    expect(await inspectPackage(ole)).toContain('ACTIVE_CONTENT');
  });

  it('refuse un auteur ou une propriété personnalisée', async () => {
    const author = await altered(
      bytes,
      replaceIn(
        'docProps/core.xml',
        '</cp:coreProperties>',
        '<dc:creator>Personne fictive</dc:creator></cp:coreProperties>',
      ),
    );
    const custom = await altered(
      bytes,
      replaceIn(
        'docProps/custom.xml',
        /<\/Properties>|\/>$/u,
        '><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="Projet"><vt:lpwstr>x</vt:lpwstr></property></Properties>',
      ),
    );

    expect(await inspectPackage(author)).toEqual(['PRIVATE_METADATA']);
    expect(await inspectPackage(custom)).toContain('PRIVATE_METADATA');
  });

  it('refuse un fichier qui n’est pas un document Word', async () => {
    expect(await inspectPackage(Buffer.from('pas une archive'))).toEqual(['PACKAGE_UNREADABLE']);
    expect(
      await inspectPackage(await altered(bytes, (entries) => entries.delete('word/document.xml'))),
    ).toContain('PACKAGE_INCOMPLETE');
  });
});
