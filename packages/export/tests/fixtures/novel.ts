import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';

import { createRsBlock, type BlockNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import type { ExportImage } from '../../src/build.ts';

/**
 * Roman fictif couvrant tous les éléments du format RS-DOC (L09.01) :
 * marques, retours forcés, tabulations, titres internes, citation, listes,
 * séparateurs, saut de page, tableau avec fusions, image avec légende,
 * notes de bas de page et de fin. Données fictives uniquement.
 */

let counter = 0;
const id = () => {
  counter += 1;
  return `00000000-0000-4000-8000-${counter.toString(16).padStart(12, '0')}`;
};

/** PNG valide (couleur unie), aux dimensions demandées. */
export function png(width: number, height: number, shade = 120): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (bytes: Buffer) => {
    let c = 0xffffffff;
    for (const byte of bytes) c = (crcTable[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, shade)]);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const text = (value: string, marks?: { type: string }[]) =>
  marks === undefined ? { type: 'text', text: value } : { type: 'text', text: value, marks };
const para = (...content: unknown[]) => ({ type: 'paragraph', content });
const block = (node: unknown) => createRsBlock(id(), node as BlockNode);

export const PICTURE = png(64, 32);
export const PICTURE_SHA = createHash('sha256').update(PICTURE).digest('hex');

export function richNovel(): { state: ManuscriptState; images: Map<string, ExportImage> } {
  counter = 0;
  const state = {
    chapters: [
      {
        id: id(),
        title: 'Le phare de l’île',
        scenes: [
          {
            id: id(),
            title: 'Arrivée',
            status: 'draft',
            blocks: [
              block(
                para(
                  text('La lanterne '),
                  text('tournait', [{ type: 'bold' }]),
                  text(' lentement, '),
                  text('sans bruit', [{ type: 'italic' }, { type: 'underline' }]),
                  text('.'),
                ),
              ),
              block({
                type: 'paragraph',
                attrs: { textAlign: 'justify', indent: 1 },
                content: [
                  text('Première ligne'),
                  { type: 'hardBreak' },
                  text('Deuxième\tligne, H'),
                  text('2', [{ type: 'subscript' }]),
                  text('O et m'),
                  text('2', [{ type: 'superscript' }]),
                  text(' ; '),
                  text('barré', [{ type: 'strike' }]),
                  text(' et '),
                  {
                    type: 'text',
                    text: 'surligné',
                    marks: [{ type: 'highlight', attrs: { color: '#FFF59D' } }],
                  },
                  text('.'),
                ],
              }),
              block({
                type: 'paragraph',
                content: [
                  text('Une phrase annotée'),
                  {
                    type: 'note',
                    attrs: { kind: 'footnote' },
                    content: [para(text('Note de bas de page fictive.'))],
                  },
                  text(' puis une autre'),
                  {
                    type: 'note',
                    attrs: { kind: 'endnote' },
                    content: [para(text('Note de fin fictive.'))],
                  },
                  text('.'),
                ],
              }),
              block({
                type: 'heading',
                attrs: { level: 1 },
                content: [text('Titre interne')],
              }),
              block({
                type: 'blockquote',
                content: [
                  para(text('Citation fictive, premier alinéa.')),
                  para(text('Second alinéa.')),
                ],
              }),
            ],
          },
          {
            id: id(),
            title: '',
            status: 'draft',
            blocks: [
              block({
                type: 'bulletList',
                content: [
                  { type: 'listItem', content: [para(text('Corde'))] },
                  { type: 'listItem', content: [para(text('Lampe'))] },
                ],
              }),
              block({
                type: 'orderedList',
                attrs: { start: 3 },
                content: [
                  { type: 'listItem', content: [para(text('Monter'))] },
                  { type: 'listItem', content: [para(text('Allumer'))] },
                ],
              }),
              block({ type: 'sceneBreak' }),
              block(para(text('Après le séparateur.'))),
            ],
          },
        ],
      },
      {
        id: id(),
        title: '',
        scenes: [
          {
            id: id(),
            title: 'La carte',
            status: 'revision',
            blocks: [
              block({ type: 'pageBreak' }),
              block({
                type: 'table',
                attrs: { headerRow: true },
                content: [
                  {
                    type: 'tableRow',
                    content: [
                      { type: 'tableCell', content: [para(text('Lieu'))] },
                      { type: 'tableCell', content: [para(text('Distance'))] },
                    ],
                  },
                  {
                    type: 'tableRow',
                    content: [
                      {
                        type: 'tableCell',
                        attrs: { rowspan: 2 },
                        content: [para(text('Phare'))],
                      },
                      { type: 'tableCell', content: [para(text('2 milles'))] },
                    ],
                  },
                  {
                    type: 'tableRow',
                    content: [{ type: 'tableCell', content: [para(text('3 milles'))] }],
                  },
                ],
              }),
              block({
                type: 'image',
                attrs: { asset: PICTURE_SHA, alt: 'Carte fictive', caption: 'La baie fictive' },
              }),
              block(para()),
              block(para(text('Fin du chapitre.'))),
            ],
          },
        ],
      },
    ],
  } as unknown as ManuscriptState;

  return {
    state,
    images: new Map([
      [PICTURE_SHA, { sha256: PICTURE_SHA, mediaType: 'image/png', bytes: PICTURE }],
    ]),
  };
}
