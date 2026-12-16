/**
 * Zoom de la fenêtre (L05.02 ; REQ-FUN-024.01) : Ctrl + « + », Ctrl + « - »
 * et Ctrl + « 0 », par paliers, entre 50 % et 300 %. Fonctions pures,
 * testées sans Electron.
 */

export const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3] as const;

export type ZoomAction = 'in' | 'out' | 'reset';

export interface KeyInput {
  readonly type: string;
  readonly key: string;
  readonly control: boolean;
  readonly meta: boolean;
  readonly alt: boolean;
}

/** Action de zoom demandée par une touche, sinon undefined. */
export function zoomActionOf(input: KeyInput): ZoomAction | undefined {
  if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) {
    return undefined;
  }

  switch (input.key) {
    case '+':
    case '=':
      return 'in';
    case '-':
    case '_':
      return 'out';
    case '0':
      return 'reset';
    default:
      return undefined;
  }
}

/** Palier suivant ; reste aux bornes. */
export function nextZoom(current: number, action: ZoomAction): number {
  if (action === 'reset') {
    return 1;
  }

  if (action === 'in') {
    return (
      ZOOM_STEPS.find((step) => step > current + 0.001) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1] ?? 3
    );
  }

  return [...ZOOM_STEPS].reverse().find((step) => step < current - 0.001) ?? ZOOM_STEPS[0];
}
