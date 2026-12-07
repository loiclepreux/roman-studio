// @vitest-environment happy-dom
/**
 * POC-02 — Collage de contenus externes (CRIT-009, 042, 045, 046, 047).
 *
 * Le schéma de l'éditeur ne connaît ni script, ni image, ni cadre, ni
 * gestionnaire d'événements : tout contenu de ce type est écarté au
 * collage. La CSP de l'application (`img-src 'self' data:`, pas de
 * `connect-src` externe) bloque en plus toute requête réseau résiduelle.
 */
import nodeConsole from 'node:console';

import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { toRsBlocks } from '../src/renderer/document/rsDoc';
import { createEditorExtensions } from '../src/renderer/pagination/editorSchema';

// happy-dom n'implémente pas l'alias historique `CSSStyleSheet.rules`
// (présent dans Chromium/Electron) utilisé par ProseMirror au collage.
if (!('rules' in CSSStyleSheet.prototype)) {
  Object.defineProperty(CSSStyleSheet.prototype, 'rules', {
    get(this: CSSStyleSheet) {
      return this.cssRules;
    },
  });
}

const editors: Editor[] = [];

function mountedEditor(): Editor {
  const element = document.createElement('div');
  document.body.append(element);
  const editor = new Editor({ element, extensions: createEditorExtensions(), content: '<p></p>' });
  editors.push(editor);
  return editor;
}

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
  document.body.innerHTML = '';
});

const HOSTILE = [
  ['script', '<p>Avant</p><script>window.__pwned = true</script><p>Après</p>'],
  ['image distante', '<p>Texte</p><img src="https://example.invalid/pixel.png" alt="x">'],
  ['gestionnaire onerror', '<p><img src="x" onerror="window.__pwned = true">Texte</p>'],
  ['lien javascript:', '<p><a href="javascript:window.__pwned = true">Clic</a></p>'],
  ['iframe', '<p>Texte</p><iframe src="https://example.invalid"></iframe>'],
  ['style distant', '<style>@import url(https://example.invalid/x.css)</style><p>Texte</p>'],
  ['attribut onclick', '<p onclick="window.__pwned = true">Texte</p>'],
  ['objet embarqué', '<object data="https://example.invalid/x.swf"></object><p>Texte</p>'],
  ['formulaire', '<form action="https://example.invalid"><input value="x"></form><p>Texte</p>'],
  ['SVG avec script', '<svg><script>window.__pwned = true</script></svg><p>Texte</p>'],
  ['vidéo distante', '<video src="https://example.invalid/v.mp4"></video><p>Texte</p>'],
  ['balise base', '<base href="https://example.invalid/"><p>Texte</p>'],
] as const;

describe('CRIT-045/046/047 — contenus hostiles collés : 12 cas', () => {
  test.each(HOSTILE)('%s : aucun élément actif ni ressource externe', (_label, html) => {
    const editor = mountedEditor();

    // happy-dom signale sur la console Node qu'il refuse de charger une
    // iframe collée : c'est le comportement attendu, on le rend silencieux.
    const silenced = vi.spyOn(nodeConsole, 'error').mockImplementation(() => undefined);
    editor.view.pasteHTML(html);
    silenced.mockRestore();

    const dom = editor.view.dom.innerHTML;
    const json = JSON.stringify(editor.getJSON());

    expect(dom).not.toMatch(
      /<(script|img|iframe|object|embed|video|style|form|input|base|svg)\b/iu,
    );
    expect(dom).not.toMatch(/\son[a-z]+=/iu);
    expect(dom).not.toMatch(/javascript:/iu);
    expect(json).not.toMatch(/javascript:|example\.invalid|onerror|onclick/iu);
    expect((window as unknown as { __pwned?: boolean }).__pwned).toBeUndefined();
  });
});

describe('CRIT-009 — collage depuis Word', () => {
  test('Le texte, l’ordre et les mises en forme sémantiques sont conservés', () => {
    const editor = mountedEditor();

    // Extrait typique du presse-papiers de Word (styles Mso, balises o:p).
    editor.view.pasteHTML(`
      <html xmlns:o="urn:schemas-microsoft-com:office:office">
      <body>
        <h1 style="mso-style-name:Titre1">Chapitre premier</h1>
        <p class="MsoNormal" style="text-indent:1cm;font-family:Garamond">
          <b>Il était</b> une <i>fois</i>, à l’orée d’une forêt.<o:p></o:p>
        </p>
        <p class="MsoNormal"><u>Fin</u> du passage.<o:p></o:p></p>
      </body></html>
    `);

    const { blocks, losses } = toRsBlocks(editor.getJSON());
    const text = blocks
      .map((block) =>
        'content' in block.node && Array.isArray(block.node.content)
          ? block.node.content.map((inline) => ('text' in inline ? inline.text : '')).join('')
          : '',
      )
      .filter(Boolean);

    expect(blocks[0]?.node.type).toBe('heading');
    expect(text.join(' | ').replace(/\s+/gu, ' ')).toBe(
      'Chapitre premier | Il était une fois, à l’orée d’une forêt. | Fin du passage.',
    );
    expect(JSON.stringify(blocks)).toMatch(/"bold".*"italic".*"underline"/u);
    expect(losses.filter((loss) => loss.element.includes('sans identifiant'))).toEqual([]);
  });
});
