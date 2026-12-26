/**
 * POC-07 — Schéma minimal : document > scènes > paragraphes > texte.
 *
 * Chaque scène et chaque paragraphe porte un identifiant stable (`id`),
 * comme les blocs RS-DOC. Les paragraphes ne contiennent que du texte
 * (avec la marque « gras ») : la position ProseMirror à l'intérieur d'un
 * paragraphe coïncide donc avec la position UTF-16 dans son texte.
 */
import { Schema } from '@tiptap/pm/model';

export const schema = new Schema({
  nodes: {
    doc: { content: 'scene+' },
    scene: {
      content: 'paragraph+',
      attrs: { id: { default: '' } },
    },
    paragraph: {
      content: 'text*',
      marks: 'bold',
      attrs: { id: { default: '' } },
    },
    text: {},
  },
  marks: {
    bold: {},
  },
});

export interface SceneSpec {
  id: string;
  paragraphs: { id: string; text: string }[];
}

/** Construit un document à partir d'une description simple. */
export function buildDoc(scenes: SceneSpec[]) {
  return schema.node(
    'doc',
    null,
    scenes.map((scene) =>
      schema.node(
        'scene',
        { id: scene.id },
        scene.paragraphs.map((p) =>
          schema.node('paragraph', { id: p.id }, p.text === '' ? [] : [schema.text(p.text)]),
        ),
      ),
    ),
  );
}

/** Marque « gras ». */
export function bold() {
  const type = schema.marks['bold'];
  if (!type) throw new Error('Marque « gras » absente du schéma');
  return type.create();
}
