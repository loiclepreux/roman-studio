import { Extension } from '@tiptap/core';

/**
 * Attributs RS-DOC v1 des paragraphes et titres sans équivalent Tiptap :
 * niveau de retrait sémantique (0 à 10) et « solidaire du suivant ».
 * Ajoutés pour que l'éditeur accepte sans perte les blocs importés
 * (POC-01A, CRIT-144) ; distincts de la mise en page directe en mm.
 */
export const RsBlockAttributes = Extension.create({
  name: 'rsBlockAttributes',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          indent: {
            default: null,
            parseHTML: (element) => {
              const value = Number.parseInt(element.getAttribute('data-indent') ?? '', 10);
              return Number.isInteger(value) && value > 0 && value <= 10 ? value : null;
            },
            renderHTML: (attributes) =>
              typeof attributes['indent'] === 'number' && attributes['indent'] > 0
                ? {
                    'data-indent': String(attributes['indent']),
                    style: `margin-left: ${String(attributes['indent'] * 2)}em`,
                  }
                : {},
          },
          keepWithNext: {
            default: null,
            parseHTML: (element) => (element.hasAttribute('data-keep-with-next') ? true : null),
            renderHTML: (attributes) =>
              attributes['keepWithNext'] === true ? { 'data-keep-with-next': '' } : {},
          },
        },
      },
    ];
  },
});
