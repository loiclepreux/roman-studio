import { assetIdOf, type ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import type { Analysis } from './analyze.ts';

/** Illustrations effectivement exportées : ressource préparée et position connue. */
export function exportedImageCount(
  source: ValidatedSource,
  analysis: Pick<Analysis, 'images'>,
): number {
  return (source.annex?.images ?? []).filter((image) => {
    const id = assetIdOf(image);
    return (
      id !== undefined &&
      analysis.images.has(id) &&
      image.position !== undefined &&
      source.nodes.has(image.position.blockId)
    );
  }).length;
}
