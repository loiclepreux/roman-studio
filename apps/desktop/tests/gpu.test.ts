import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/**
 * Accélération graphique coupée (L09.05 ; constat L09-C2). Electron exige
 * l'appel avant que l'application soit prête. L'essai de bout en bout
 * (e2e/gpu.e2e.ts) et check:packaged le vérifient sur un poste équipé
 * d'une carte graphique ; ici, l'ordre des appels est contrôlé partout.
 */
describe('Accélération graphique (L09-C2)', () => {
  it('coupée au démarrage, avant que l’application soit prête', () => {
    const source = readFileSync(new URL('../src/main/index.ts', import.meta.url), 'utf8');
    const disabled = source.search(/^app\.disableHardwareAcceleration\(\);$/mu);
    const ready = source.indexOf('app.whenReady()');

    expect(disabled).toBeGreaterThan(0);
    expect(ready).toBeGreaterThan(disabled);
  });
});
