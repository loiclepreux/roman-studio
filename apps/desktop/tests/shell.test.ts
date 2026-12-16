import { describe, expect, it } from 'vitest';

import { nextZoom, zoomActionOf, ZOOM_STEPS } from '../src/main/zoom.ts';
import { WORKSHOPS, workshopEntries } from '../src/renderer/workshops.ts';

const ALL = WORKSHOPS.map((workshop) => workshop.module);

describe('Ateliers selon les modules présents (L05.02 ; CA-001.03)', () => {
  it('modules actuels : Écriture et Réglages ouvrent, les autres sont signalés', () => {
    const entries = workshopEntries(['assets', 'files', 'manuscripts', 'privacy', 'system']);

    expect(entries.filter((entry) => entry.available).map((entry) => entry.label)).toEqual([
      'Écriture',
      'Réglages',
    ]);
    expect(entries.filter((entry) => !entry.available)).toHaveLength(5);
  });

  it('module désactivé : seule son entrée devient indisponible, les autres ouvrent', () => {
    const entries = workshopEntries(ALL.filter((module) => module !== 'privacy'));

    expect(entries.find((entry) => entry.id === 'reglages')?.available).toBe(false);
    expect(
      entries.filter((entry) => entry.id !== 'reglages').every((entry) => entry.available),
    ).toBe(true);
  });

  it('identifiants et modules uniques', () => {
    expect(new Set(WORKSHOPS.map((workshop) => workshop.id)).size).toBe(WORKSHOPS.length);
    expect(new Set(ALL).size).toBe(WORKSHOPS.length);
  });
});

describe('Zoom au clavier (L05.02 ; REQ-FUN-024.01)', () => {
  const key = (value: string, extra: Partial<Parameters<typeof zoomActionOf>[0]> = {}) => ({
    type: 'keyDown',
    key: value,
    control: true,
    meta: false,
    alt: false,
    ...extra,
  });

  it('Ctrl + « + », « - », « 0 » ; rien sans Ctrl, avec Alt ou au relâchement', () => {
    expect(zoomActionOf(key('+'))).toBe('in');
    expect(zoomActionOf(key('='))).toBe('in');
    expect(zoomActionOf(key('-'))).toBe('out');
    expect(zoomActionOf(key('0'))).toBe('reset');
    expect(zoomActionOf(key('+', { control: false }))).toBeUndefined();
    expect(zoomActionOf(key('+', { alt: true }))).toBeUndefined();
    expect(zoomActionOf(key('+', { type: 'keyUp' }))).toBeUndefined();
    expect(zoomActionOf(key('a'))).toBeUndefined();
  });

  it('paliers de 50 % à 300 %, bornes respectées, retour à 100 %', () => {
    expect(nextZoom(1, 'in')).toBe(1.1);
    expect(nextZoom(1, 'out')).toBe(0.9);
    expect(nextZoom(3, 'in')).toBe(3);
    expect(nextZoom(0.5, 'out')).toBe(0.5);
    expect(nextZoom(2.5, 'reset')).toBe(1);
    expect(ZOOM_STEPS).toContain(2);

    let zoom = 1;
    for (let step = 0; step < 5; step += 1) {
      zoom = nextZoom(zoom, 'in');
    }
    expect(zoom).toBe(2);
  });
});
