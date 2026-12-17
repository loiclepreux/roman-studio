import { z } from 'zod';

/**
 * Rapport d'importation Word vu par la fenêtre (L07.03 ; REQ-FUN-031.01) :
 * seuls les champs affichés sont lus ; le processus principal a déjà
 * vérifié le rapport complet à la sortie du worker.
 */

const count = z.number().int().nonnegative();

export const reportSchema = z.object({
  inventory: z.object({
    chapters: count,
    scenes: count,
    paragraphs: count,
    tables: count,
    images: count,
    footnotes: count,
    endnotes: count,
  }),
  losses: z.array(z.object({ code: z.string(), label: z.string(), count })),
  excluded: z.array(
    z.object({ kind: z.string(), label: z.string(), count, names: z.array(z.string()) }),
  ),
  trackedChanges: z.object({
    insertions: count,
    deletions: count,
    moves: count,
    formatting: count,
    authors: z.array(z.string()),
  }),
  noChapter: z.boolean(),
  anomalies: z.array(
    z.object({
      code: z.string(),
      severity: z.enum(['blocking', 'major', 'minor', 'info']),
      message: z.string(),
      count,
    }),
  ),
  activationAllowed: z.boolean(),
});

export type ImportReportView = z.infer<typeof reportSchema>;

export const SEVERITY_LABELS: Readonly<
  Record<ImportReportView['anomalies'][number]['severity'], string>
> = {
  blocking: 'Bloquante',
  major: 'Importante',
  minor: 'Mineure',
  info: 'Information',
};

/** « 1 chapitre », « 2 chapitres » ; le pluriel est donné quand il n'ajoute pas un s. */
export function plural(value: number, singular: string, pluralForm = `${singular}s`): string {
  return `${value.toLocaleString('fr-FR')} ${value > 1 ? pluralForm : singular}`;
}

/** Contenu trouvé, dans l'ordre de lecture du rapport. */
export function inventoryLines(report: ImportReportView): string[] {
  const { inventory } = report;
  return [
    plural(inventory.chapters, 'chapitre'),
    plural(inventory.scenes, 'scène'),
    plural(inventory.paragraphs, 'paragraphe'),
    plural(inventory.images, 'image'),
    plural(inventory.tables, 'tableau', 'tableaux'),
    plural(inventory.footnotes + inventory.endnotes, 'note'),
  ];
}

/** Nombre total de modifications suivies (0 : aucun choix à demander). */
export function trackedTotal(report: ImportReportView): number {
  const { trackedChanges } = report;
  return (
    trackedChanges.insertions +
    trackedChanges.deletions +
    trackedChanges.moves +
    trackedChanges.formatting
  );
}

/** Résumé des modifications suivies, ou undefined s'il n'y en a pas. */
export function trackedSummary(report: ImportReportView): string | undefined {
  const { trackedChanges } = report;

  if (trackedTotal(report) === 0) {
    return undefined;
  }

  const parts = [
    trackedChanges.insertions > 0 ? plural(trackedChanges.insertions, 'ajout') : undefined,
    trackedChanges.deletions > 0 ? plural(trackedChanges.deletions, 'suppression') : undefined,
    trackedChanges.moves > 0 ? plural(trackedChanges.moves, 'déplacement') : undefined,
    trackedChanges.formatting > 0
      ? plural(
          trackedChanges.formatting,
          'changement de mise en forme',
          'changements de mise en forme',
        )
      : undefined,
  ].filter((part): part is string => part !== undefined);

  return `Ce document contient des modifications suivies : ${parts.join(', ')}.`;
}

/** Libellé d'un élément exclu, avec les noms des objets intégrés s'il y en a. */
export function excludedLine(entry: ImportReportView['excluded'][number]): string {
  const names = entry.names.length === 0 ? '' : ` (${entry.names.join(', ')})`;
  return `${entry.label} — ${entry.count.toLocaleString('fr-FR')}${names}`;
}

export const TRACKED_LABELS = {
  none: 'aucune modification suivie',
  accepted: 'modifications suivies acceptées',
  rejected: 'texte d’origine gardé (modifications suivies refusées)',
} as const;
