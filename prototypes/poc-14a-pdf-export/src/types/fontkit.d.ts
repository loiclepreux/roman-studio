/** Déclarations minimales de fontkit 2.0.4 (paquet sans types). */
declare module 'fontkit' {
  export interface FontkitFont {
    postscriptName: string | null;
    familyName: string | null;
    characterSet: number[];
    hasGlyphForCodePoint(codePoint: number): boolean;
    'OS/2'?: {
      fsType?: {
        noEmbedding?: boolean;
        viewOnly?: boolean;
        editable?: boolean;
        noSubsetting?: boolean;
        bitmapOnly?: boolean;
      };
    };
  }
  export function create(buffer: Buffer | Uint8Array, postscriptName?: string): FontkitFont;
  const fontkit: { create: typeof create };
  export default fontkit;
}
