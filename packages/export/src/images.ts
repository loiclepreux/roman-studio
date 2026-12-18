/**
 * Dimensions d'une image PNG ou JPEG, lues dans son en-tête (sans
 * décodage). Seuls ces deux formats existent dans un roman (L04.03).
 */

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

function pngSize(bytes: Buffer): ImageSize | undefined {
  // Signature (8) + longueur (4) + « IHDR » (4) + largeur + hauteur.
  if (bytes.length < 24 || bytes.toString('latin1', 12, 16) !== 'IHDR') {
    return undefined;
  }

  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function jpegSize(bytes: Buffer): ImageSize | undefined {
  let offset = 2;

  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      return undefined;
    }

    const marker = bytes[offset + 1] ?? 0;
    const length = bytes.readUInt16BE(offset + 2);

    // Début d'image (SOF0 à SOF15, sauf DHT, JPG et DAC).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }

    offset += 2 + length;
  }

  return undefined;
}

/** Dimensions lues, ou un carré par défaut si l'en-tête est inattendu. */
export function imageSize(bytes: Buffer, mediaType: 'image/png' | 'image/jpeg'): ImageSize {
  const size = mediaType === 'image/png' ? pngSize(bytes) : jpegSize(bytes);
  return size !== undefined && size.width > 0 && size.height > 0
    ? size
    : { width: 300, height: 300 };
}
