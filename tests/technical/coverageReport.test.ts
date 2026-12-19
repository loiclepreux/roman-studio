/**
 * REQ-FUN-075.04 — Rapport de couverture (L10.02) : chaque fichier compté
 * dans sa zone, le code critique à part, cibles évaluées sans bloquer.
 */
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { aggregate, render } from '../../scripts/coverage-report.mjs';

const base = join('/', 'depot');
const file = (path: string) => join(base, ...path.split('/'));
const metrics = (covered: number, total: number) => ({
  lines: { covered, total },
  branches: { covered: Math.max(covered - 1, 0), total },
});

const summary = {
  total: metrics(60, 100),
  [file('packages/database/src/a.ts')]: metrics(19, 20),
  [file('packages/backup/src/b.ts')]: metrics(9, 10),
  [file('packages/editor/src/c.ts')]: metrics(2, 10),
  [file('apps/desktop/src/renderer/d.tsx')]: metrics(0, 50),
  [file('prototypes/poc/src/e.ts')]: metrics(30, 10),
};

describe('Rapport de couverture (REQ-FUN-075.04)', () => {
  it('chaque fichier dans sa zone ; le code critique additionne ses zones', () => {
    const result = aggregate(summary, base);
    const byName = new Map([...result.zones].map(([zone, sum]) => [zone.name, sum]));
    expect(byName.get('Base de données')?.lines).toEqual([19, 20]);
    expect(byName.get('Fenêtre (écrans)')?.lines).toEqual([0, 50]);
    expect(result.critical.lines).toEqual([28, 30]);
    expect(result.critical.branches).toEqual([26, 30]);
    expect(result.other.lines).toEqual([30, 10]);
    expect(result.total.lines).toEqual([60, 100]);
  });

  it('cibles 85 % et 95 % évaluées, zones « e2e » signalées', () => {
    const text = render(aggregate(summary, base), '2026-12-19');
    expect(text).toContain('| Base de données | 95,0 % | 90,0 % | critique (cible 95 %) |');
    expect(text).toContain('| Fenêtre (écrans) | 0,0 % | 0,0 % | e2e |');
    expect(text).toContain(
      '| **Code critique** | **93,3 %** | **86,7 %** | cible 95 % : non atteinte |',
    );
    expect(text).toContain('| **Total** | **60,0 %** | **59,0 %** | cible 85 % : non atteinte |');
    expect(text).not.toContain('Import Word');
  });

  it('cible atteinte : annoncée comme telle', () => {
    const text = render(
      aggregate(
        { total: metrics(90, 100), [file('packages/core/src/x.ts')]: metrics(96, 100) },
        base,
      ),
      '2026-12-19',
    );
    expect(text).toContain('cible 95 % : atteinte');
    expect(text).toContain('cible 85 % : atteinte');
  });
});
