/**
 * Ressources binaires : format réel (signature), dimensions, contrôle
 * des SVG actifs. Aucune ressource n'est décodée ni affichée ici.
 */
export type ResourceFormat =
  'png' | 'jpeg' | 'gif' | 'bmp' | 'tiff' | 'webp' | 'svg' | 'emf' | 'wmf' | 'unknown';

/** Formats affichables par Roman Studio ; les autres sont conservés et signalés (N3). */
export const DISPLAYABLE = new Set<ResourceFormat>(['png', 'jpeg', 'gif', 'webp', 'svg']);

export function sniffFormat(bytes: Buffer): ResourceFormat {
  if (
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return 'jpeg';
  if (bytes.length >= 6 && /^GIF8[79]a$/u.test(bytes.subarray(0, 6).toString('latin1')))
    return 'gif';
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) return 'bmp';
  if (
    bytes.length >= 4 &&
    (bytes.readUInt32BE(0) === 0x49492a00 || bytes.readUInt32BE(0) === 0x4d4d002a)
  )
    return 'tiff';
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString('latin1') === 'RIFF' &&
    bytes.subarray(8, 12).toString('latin1') === 'WEBP'
  )
    return 'webp';
  if (bytes.length >= 44 && bytes.readUInt32LE(0) === 1 && bytes.readUInt32LE(40) === 0x464d4520)
    return 'emf';
  if (
    bytes.length >= 4 &&
    (bytes.readUInt32LE(0) === 0x9ac6cdd7 ||
      bytes.readUInt16LE(0) === 1 ||
      bytes.readUInt16LE(0) === 2) &&
    bytes.length > 18 &&
    bytes.readUInt16LE(2) === 9
  )
    return 'wmf';
  const head = bytes
    .subarray(0, 512)
    .toString('utf8')
    .replace(/^\uFEFF/u, '')
    .trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/iu.test(head)) return 'svg';
  return 'unknown';
}

export const EXTENSIONS: Record<ResourceFormat, string[]> = {
  png: ['png'],
  jpeg: ['jpg', 'jpeg', 'jpe'],
  gif: ['gif'],
  bmp: ['bmp'],
  tiff: ['tif', 'tiff'],
  webp: ['webp'],
  svg: ['svg'],
  emf: ['emf'],
  wmf: ['wmf'],
  unknown: [],
};

export function dimensions(
  bytes: Buffer,
  format: ResourceFormat,
): { width: number; height: number } | undefined {
  try {
    if (format === 'png' && bytes.length >= 24) {
      return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
    }
    if (format === 'gif' && bytes.length >= 10) {
      return { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) };
    }
    if (format === 'bmp' && bytes.length >= 26) {
      return { width: bytes.readInt32LE(18), height: Math.abs(bytes.readInt32LE(22)) };
    }
    if (format === 'jpeg') {
      let offset = 2;
      while (offset + 9 < bytes.length) {
        if (bytes[offset] !== 0xff) return undefined;
        const marker = bytes[offset + 1] ?? 0;
        const length = bytes.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
        }
        offset += 2 + length;
      }
      return undefined;
    }
    if (format === 'svg') {
      const head = bytes.subarray(0, 4096).toString('utf8');
      const tag = /<svg\b[^>]*>/iu.exec(head)?.[0] ?? '';
      const width = /\bwidth\s*=\s*["']([\d.]+)/u.exec(tag)?.[1];
      const height = /\bheight\s*=\s*["']([\d.]+)/u.exec(tag)?.[1];
      if (width && height)
        return { width: Math.round(Number(width)), height: Math.round(Number(height)) };
      const viewBox = /\bviewBox\s*=\s*["'][\d.\s-]*?([\d.]+)\s+([\d.]+)\s*["']/u.exec(tag);
      if (viewBox?.[1] && viewBox[2])
        return { width: Math.round(Number(viewBox[1])), height: Math.round(Number(viewBox[2])) };
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/** SVG actif (SEC-023) : scripts, gestionnaires d'événements, URL actives, contenu étranger, références externes. */
export function svgActiveContent(bytes: Buffer): string | null {
  const text = bytes.toString('utf8');
  if (/<script[\s>]/iu.test(text)) return 'script';
  if (/\son[a-z]+\s*=/iu.test(text)) return 'gestionnaire d’événement';
  if (/(?:href|src)\s*=\s*["']\s*(?:javascript|data|vbscript):/iu.test(text)) return 'URL active';
  if (/<foreignObject[\s>]/iu.test(text)) return 'contenu étranger';
  if (/(?:href|src)\s*=\s*["']\s*(?:https?:|file:|\/\/)/iu.test(text)) return 'référence externe';
  if (/<!DOCTYPE|<!ENTITY/iu.test(text)) return 'DTD';
  return null;
}

/** URL sûre (jamais suivie : simple inventaire). */
export function safeUrl(target: string): boolean {
  return /^(?:https?:|mailto:|#)/iu.test(target.trim());
}
