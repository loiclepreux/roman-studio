/**
 * Preuves transmissibles (CONF-012 à CONF-014) : uniquement des
 * comptages, des codes et des durées. Aucun texte du manuscrit, aucun
 * identifiant interne, aucun chemin, aucun nom d'utilisateur.
 */
import type { CompatibilityReport } from './analyze.ts';
import type { ValidationResult } from './validate.ts';

export interface TransmissibleEvidence {
  schemaVersion: 1;
  exportAllowed: boolean;
  blockingReasons: string[];
  limitations: Record<string, number>;
  inventory: Record<string, number>;
  resources: Record<string, number>;
  validation: {
    valid: boolean;
    findings: string[];
    counts: ValidationResult['counts'];
    size: number;
  } | null;
  durationsMs: Record<string, number>;
}

export function transmissibleEvidence(
  report: CompatibilityReport,
  validation: ValidationResult | null,
  durationsMs: Record<string, number> = {},
): TransmissibleEvidence {
  const limitations: Record<string, number> = {};
  for (const limitation of report.limitations)
    limitations[limitation.code] = (limitations[limitation.code] ?? 0) + 1;
  const resources: Record<string, number> = {};
  for (const resource of report.resources)
    resources[`${resource.format}:${resource.status}`] =
      (resources[`${resource.format}:${resource.status}`] ?? 0) + 1;
  return {
    schemaVersion: 1,
    exportAllowed: report.exportAllowed,
    blockingReasons: [...report.blockingReasons],
    limitations,
    inventory: Object.fromEntries(report.inventory.map((item) => [item.element, item.count])),
    resources,
    validation: validation
      ? {
          valid: validation.valid,
          findings: validation.findings.map((finding) => finding.code),
          counts: validation.counts,
          size: validation.size,
        }
      : null,
    durationsMs,
  };
}
