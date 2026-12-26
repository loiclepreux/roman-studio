/**
 * POC-07 — Les 30 modifications de référence (protocole, § 12) et
 * TEST-ANCH-01 à 03 du cahier des charges. Données fictives.
 */
import { describe, expect, it } from 'vitest';
import { hashQuote, STATE_LABELS } from '../src/anchor.ts';
import { bold } from '../src/schema.ts';
import {
  anchoredText,
  anchorOn,
  at,
  before,
  blockText,
  offsetOf,
  paragraph,
  session,
} from './helpers.ts';
import type { AnchorSession } from '../src/session.ts';

/** Glisser-déposer : une seule transaction (suppression puis insertion). */
function drag(s: AnchorSession, from: number, to: number, target: number): void {
  s.edit((tr) => {
    const slice = tr.doc.slice(from, to);
    tr.delete(from, to);
    const pos = tr.mapping.map(target);
    tr.replace(pos, pos, slice);
  });
}

function expectAttached(s: AnchorSession, id: string, blockId?: string): void {
  const anchor = s.anchor(id);
  expect(STATE_LABELS[anchor.state]).toBe('Attachée');
  expect(anchoredText(s, id)).toBe(anchor.quote);
  expect(blockText(s, anchor.blockId).slice(anchor.from, anchor.to)).toBe(anchor.quote);
  if (blockId) expect(anchor.blockId).toBe(blockId);
}

describe('POC-07 — modèle', () => {
  it('ancre conforme au chapitre 32 (citation, contexte, empreinte)', () => {
    const s = session();
    const a = anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    expect(a).toMatchObject({
      blockId: 'p1',
      revisionId: 0,
      from: 17,
      to: 32,
      quote: 'ouvrit la porte',
      prefix: 'Le matin, Élodie ',
      suffix: '. Le ciel était bleu.',
      state: 'attached',
    });
    expect(a.quoteHash).toBe(hashQuote('ouvrit la porte'));
    expect(a.quoteHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('refuse un passage vide ou hors du bloc', () => {
    const s = session();
    expect(() => s.addAnchor('a', 'p1', 3, 3)).toThrow(/Passage invalide/);
    expect(() => s.addAnchor('a', 'p1', 0, 999)).toThrow(/Passage invalide/);
    expect(() => s.addAnchor('a', 'inconnu', 0, 1)).toThrow(/Bloc inconnu/);
  });
});

describe('POC-07 — déplacements simples (M01 à M08)', () => {
  it('M01 / TEST-ANCH-01 : texte inséré avant le passage → décalage exact', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText('🌙 Ce jour-là, ', at(s, 'p1', 0)));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a').from).toBe(17 + '🌙 Ce jour-là, '.length);
  });

  it('M02 : texte inséré après le passage → inchangé', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText(' Il pleuvait.', at(s, 'p1', blockText(s, 'p1').length)));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a')).toMatchObject({ from: 17, to: 32 });
  });

  it('M03 : paragraphe inséré avant le bloc', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insert(before(s, 'p1'), paragraph('p0', 'Un prologue.')));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a').from).toBe(17);
  });

  it('M04 : texte supprimé avant le passage', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.delete(at(s, 'p1', 0), at(s, 'p1', 'Le matin, '.length)));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a').from).toBe(7);
  });

  it('M05 : bloc déplacé (paragraphe monté) → suit son identifiant', () => {
    const s = session();
    anchorOn(s, 'a', 'p3', 'la lettre');
    const node = s.doc.nodeAt(before(s, 'p3'));
    if (!node) throw new Error('p3 absent');
    s.edit((tr) => {
      const start = before(s, 'p3');
      tr.delete(start, start + node.nodeSize);
      tr.insert(tr.mapping.map(before(s, 'p1')), node);
    });
    expect(s.doc.child(0).child(0).attrs['id']).toBe('p3');
    expectAttached(s, 'a', 'p3');
  });

  it('M06 : insertion au bord gauche → passage non élargi', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText('vite ', at(s, 'p1', 17)));
    expectAttached(s, 'a');
    expect(s.anchor('a').from).toBe(22);
  });

  it('M07 : insertion au bord droit → passage non élargi', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText(' du jardin', at(s, 'p1', 32)));
    expectAttached(s, 'a');
    expect(s.anchor('a')).toMatchObject({ from: 17, to: 32 });
  });

  it('M08 : mise en gras du passage', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.addMark(at(s, 'p1', 10), at(s, 'p1', 40), bold()));
    expectAttached(s, 'a');
    expect(s.anchor('a')).toMatchObject({ from: 17, to: 32 });
  });
});

describe('POC-07 — passage modifié (M09 à M14)', () => {
  it('M09 / TEST-ANCH-02 : « bleu » devient « vert » → Obsolète', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'Le ciel était bleu');
    const from = at(s, 'p1', offsetOf(s, 'p1', 'bleu'));
    s.edit((tr) => tr.insertText('vert', from, from + 4));
    expect(s.anchor('a').state).toBe('stale');
    expect(anchoredText(s, 'a')).toBe('Le ciel était vert');
  });

  it('M10 : caractère inséré au milieu → Obsolète', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText('X', at(s, 'p1', 20)));
    expect(s.anchor('a').state).toBe('stale');
  });

  it('M11 : passage retapé à l’identique → Attachée', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText('ouvrit la porte', at(s, 'p1', 17), at(s, 'p1', 32)));
    expectAttached(s, 'a');
  });

  it('M12 : accent ajouté → Obsolète', () => {
    const s = session();
    anchorOn(s, 'a', 'p3', 'Elle prit');
    s.edit((tr) => tr.insertText('É', at(s, 'p3', 0), at(s, 'p3', 1)));
    expect(s.anchor('a').state).toBe('stale');
  });

  it('M13 : caractère combiné normalisé autrement → Obsolète', () => {
    const s = session();
    anchorOn(s, 'a', 'p5', 'cafe\u0301');
    const e = at(s, 'p5', offsetOf(s, 'p5', 'e\u0301'));
    s.edit((tr) => tr.insertText('é', e, e + 2));
    expect(blockText(s, 'p5').normalize('NFC')).toBe('Le café était froid.');
    expect(s.anchor('a').state).toBe('stale');
  });

  it('M14 : émoji composé modifié → Obsolète (positions UTF-16)', () => {
    const s = session();
    const a = anchorOn(s, 'a', 'p4', '👩‍👧 rentraient');
    expect(a.to - a.from).toBe('👩‍👧 rentraient'.length);
    const girl = at(s, 'p4', offsetOf(s, 'p4', '👧'));
    s.edit((tr) => tr.insertText('👦', girl, girl + 2));
    expect(s.anchor('a').state).toBe('stale');
  });
});

describe('POC-07 — divisions et fusions (M15 à M20)', () => {
  it('M15 : bloc scindé avant le passage → suit dans le nouveau bloc', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.split(at(s, 'p1', 'Le matin, '.length)));
    const a = s.anchor('a');
    expect(a.blockId).not.toBe('p1');
    expectAttached(s, 'a');
    expect(a.from).toBe(7);
    expect(s.registry.splits.get(a.blockId)).toBe('p1');
  });

  it('M16 : bloc scindé après le passage → reste dans le bloc d’origine', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.split(at(s, 'p1', 33)));
    expectAttached(s, 'a', 'p1');
  });

  it('M17 : bloc scindé au milieu du passage → Obsolète', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.split(at(s, 'p1', 24)));
    expect(s.anchor('a').state).toBe('stale');
  });

  it('M18 : bloc fusionné avec le précédent → alias conservé', () => {
    const s = session();
    anchorOn(s, 'a', 'p2', 'près du puits');
    s.edit((tr) => tr.join(before(s, 'p2')));
    expectAttached(s, 'a', 'p1');
    expect(s.registry.aliases.get('p2')).toBe('p1');
    expect(s.registry.resolve('p2')).toBe('p1');
  });

  it('M19 : bloc fusionné avec le suivant', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.join(before(s, 'p2')));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a')).toMatchObject({ from: 17, to: 32 });
  });

  it('M20 : scène scindée au curseur, passage dans la suite', () => {
    const s = session();
    anchorOn(s, 'a', 'p2', 'près du puits');
    s.edit((tr) => tr.split(at(s, 'p2', 'Marc '.length), 2));
    expectAttached(s, 'a');
    expect(s.doc.childCount).toBe(3);
    const scene = s.doc.child(1);
    expect(scene.attrs['id']).not.toBe('sc-1');
    expect(scene.child(0).attrs['id']).toBe(s.anchor('a').blockId);
  });
});

describe('POC-07 — déplacements, copies et ambiguïtés (M21 à M26)', () => {
  it('M21 : passage glissé-déposé ailleurs dans le bloc → relocalisé', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    drag(s, at(s, 'p1', 17), at(s, 'p1', 32), at(s, 'p1', 0));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a').from).toBe(0);
  });

  it('M22 : passage copié-collé → reste sur l’original', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText(' ouvrit la porte', at(s, 'p1', blockText(s, 'p1').length)));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a').from).toBe(17);
  });

  it('M23 : paragraphe remplacé par un collage qui le contient deux fois → À résoudre', () => {
    const s = session();
    anchorOn(s, 'a', 'p3', 'la lettre');
    const text = blockText(s, 'p3');
    const start = before(s, 'p3');
    s.edit((tr) =>
      tr.replaceWith(start, start + text.length + 2, [
        paragraph('x1', text),
        paragraph('x2', text),
      ]),
    );
    expect(s.anchor('a').state).toBe('ambiguous');
    expect(s.range('a')).toBeNull();
  });

  it('M24 : passage glissé dans un bloc précédent → Orpheline', () => {
    const s = session();
    anchorOn(s, 'a', 'p2', 'près du puits');
    const from = offsetOf(s, 'p2', 'près du puits');
    drag(s, at(s, 'p2', from), at(s, 'p2', from + 13), at(s, 'p1', 0));
    expect(blockText(s, 'p1').startsWith('près du puits')).toBe(true);
    expect(s.anchor('a').state).toBe('orphaned');
  });

  it('M25 : phrase identique ailleurs, passage modifié → jamais rattachée à l’autre', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'Le ciel était bleu');
    const bleu = at(s, 'p1', offsetOf(s, 'p1', 'bleu'));
    s.edit((tr) => tr.insertText('gris', bleu, bleu + 4));
    expect(s.anchor('a').state).toBe('stale');
    expect(s.anchor('a').blockId).toBe('p1');

    const t = session();
    anchorOn(t, 'b', 'p1', 'Le ciel était bleu');
    const from = at(t, 'p1', offsetOf(t, 'p1', 'Le ciel'));
    t.edit((tr) => tr.delete(from, from + 'Le ciel était bleu'.length));
    expect(blockText(t, 'p2')).toContain('Le ciel était bleu');
    expect(t.anchor('b').state).toBe('orphaned');
  });

  it('M26 : contexte modifié, passage intact → Attachée', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.insertText('Lina', at(s, 'p1', 10), at(s, 'p1', 16)));
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a').prefix).toBe('Le matin, Élodie ');
  });
});

describe('POC-07 — suppressions et historique (M27 à M30)', () => {
  it('M27 : passage supprimé → Orpheline', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.delete(at(s, 'p1', 10), at(s, 'p1', 33)));
    expect(s.anchor('a').state).toBe('orphaned');
    expect(s.range('a')).toBeNull();
  });

  it('M28 / TEST-ANCH-03 : bloc supprimé → Orpheline, historique consultable', () => {
    const s = session();
    anchorOn(s, 'a', 'p3', 'la lettre');
    const start = before(s, 'p3');
    s.edit((tr) => tr.delete(start, start + blockText(s, 'p3').length + 2));
    const a = s.anchor('a');
    expect(a.state).toBe('orphaned');
    expect(a.quote).toBe('la lettre');
    expect(a.history[0]).toMatchObject({ state: 'attached', blockId: 'p3', from: 10, to: 19 });
    expect(a.history.at(-1)).toMatchObject({ state: 'orphaned', revisionId: 1 });
    expect(s.registry.removed.get('p3')).toBe(1);
  });

  it('M29 : suppression annulée → Attachée de nouveau', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'ouvrit la porte');
    s.edit((tr) => tr.delete(at(s, 'p1', 10), at(s, 'p1', 33)));
    expect(s.anchor('a').state).toBe('orphaned');
    expect(s.undo()).toBe(true);
    expectAttached(s, 'a', 'p1');
    expect(s.anchor('a')).toMatchObject({ from: 17, to: 32 });

    anchorOn(s, 'b', 'p3', 'la lettre');
    const start = before(s, 'p3');
    s.edit((tr) => tr.delete(start, start + blockText(s, 'p3').length + 2));
    expect(s.anchor('b').state).toBe('orphaned');
    s.undo();
    expectAttached(s, 'b', 'p3');
    expect(s.registry.removed.has('p3')).toBe(false);
  });

  it('M30 : annuler puis rétablir une modification du passage', () => {
    const s = session();
    anchorOn(s, 'a', 'p1', 'Le ciel était bleu');
    const bleu = at(s, 'p1', offsetOf(s, 'p1', 'bleu'));
    s.edit((tr) => tr.insertText('vert', bleu, bleu + 4));
    expect(s.anchor('a').state).toBe('stale');
    s.undo();
    expectAttached(s, 'a', 'p1');
    s.redo();
    expect(s.anchor('a').state).toBe('stale');
    expect(s.anchor('a').history.map((h) => h.state)).toEqual([
      'attached',
      'stale',
      'attached',
      'stale',
    ]);
  });
});
