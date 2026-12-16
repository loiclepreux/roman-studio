// @vitest-environment jsdom
import { getNonce } from 'get-nonce';
import { afterEach, describe, expect, it } from 'vitest';

import { applyStyleNonce } from '../src/styleNonce.ts';

afterEach(() => {
  document.head.innerHTML = '';
});

const meta = (content: string) => {
  document.head.innerHTML = `<meta name="rs-style-nonce" content="${content}" />`;
};

describe('Code de style du chargement (L05.01)', () => {
  it('repère non remplacé (développement) ou absent : rien n’est transmis', () => {
    meta('__RS_STYLE_NONCE__');
    expect(applyStyleNonce(document)).toBe(false);

    document.head.innerHTML = '';
    expect(applyStyleNonce(document)).toBe(false);
  });

  it('code du chargement : transmis aux composants', () => {
    meta('Q29kZUZpY3RpZjEyMzQ1Njc4');

    expect(applyStyleNonce(document)).toBe(true);
    expect(getNonce()).toBe('Q29kZUZpY3RpZjEyMzQ1Njc4');
  });
});
