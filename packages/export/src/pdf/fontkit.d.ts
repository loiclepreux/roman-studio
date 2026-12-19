/** Déclaration minimale de fontkit (paquet sans types ; L09.03). */
declare module 'fontkit' {
  export interface FontkitFont {
    readonly characterSet: readonly number[];
  }
  export function create(buffer: Buffer): FontkitFont;
}
