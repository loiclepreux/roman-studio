/**
 * REQ-FUN-075.04 — Rapport de couverture (L10.02).
 *
 * Lit `coverage/coverage-summary.json` (produit par `pnpm run
 * coverage:report`) et compare chaque zone aux cibles de l'annexe A19 :
 * 85 % au total, 95 % pour le code critique. Le rapport évalue, il ne
 * bloque pas : la couverture ne mesure pas la qualité des essais, et les
 * cibles ne sont exigées qu'en V1.0 (matrice V0.3).
 *
 * Écrit `coverage/rapport.md` (hors du dépôt) et l'affiche.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET_TOTAL = 85;
const TARGET_CRITICAL = 95;

/** Zones dans l'ordre du rapport ; `critical` : protège le texte de l'auteur. */
export const ZONES = [
  { prefix: 'packages/core/', name: 'Noyau', critical: true },
  { prefix: 'packages/database/', name: 'Base de données', critical: true },
  { prefix: 'packages/writing/', name: 'Écriture', critical: true },
  { prefix: 'packages/shared/', name: 'Schéma partagé (RS-DOC)', critical: true },
  { prefix: 'packages/backup/', name: 'Sauvegardes', critical: true },
  { prefix: 'packages/export/', name: 'Export Word et PDF', critical: true },
  { prefix: 'packages/import/', name: 'Import Word', critical: false },
  { prefix: 'packages/editor/', name: 'Éditeur', critical: false },
  { prefix: 'packages/ui/', name: 'Composants d’interface', critical: false },
  { prefix: 'apps/desktop/src/main/', name: 'Processus principal', critical: false, e2e: true },
  { prefix: 'apps/desktop/src/worker/', name: 'Workers isolés', critical: false, e2e: true },
  { prefix: 'apps/desktop/src/preload/', name: 'Pont de la fenêtre', critical: false, e2e: true },
  { prefix: 'apps/desktop/src/renderer/', name: 'Fenêtre (écrans)', critical: false, e2e: true },
];

const empty = () => ({ lines: [0, 0], branches: [0, 0] });

function add(sum, metrics) {
  sum.lines[0] += metrics.lines.covered;
  sum.lines[1] += metrics.lines.total;
  sum.branches[0] += metrics.branches.covered;
  sum.branches[1] += metrics.branches.total;
}

const percent = ([covered, total]) => (total === 0 ? 100 : (100 * covered) / total);
const show = (value) => `${value.toFixed(1).replace('.', ',')} %`;

export function aggregate(summary, base = root) {
  const zones = new Map(ZONES.map((zone) => [zone, empty()]));
  const critical = empty();
  const other = empty();
  for (const [file, metrics] of Object.entries(summary)) {
    if (file === 'total') continue;
    const path = relative(base, file).split(sep).join('/');
    const zone = ZONES.find(({ prefix }) => path.startsWith(prefix));
    if (!zone) {
      add(other, metrics);
      continue;
    }
    add(zones.get(zone), metrics);
    if (zone.critical) add(critical, metrics);
  }
  const total = empty();
  add(total, summary.total);
  return { zones, critical, other, total };
}

export function render({ zones, critical, total }, date) {
  const status = (value, target) => (value >= target ? 'atteinte' : 'non atteinte');
  const lines = [
    `# Rapport de couverture — ${date}`,
    '',
    'Essais unitaires et d’intégration (`vitest`), sans les essais de bout en',
    'bout : les zones marquées « e2e » sont surtout éprouvées par eux, et',
    'leur couverture mesurée ici est donc sous-estimée. Cibles de l’annexe',
    'A19, évaluées sans être exigées en V0.1 ; la couverture ne mesure pas',
    'la qualité des essais.',
    '',
    '| Zone | Lignes | Branches | Remarque |',
    '| ---- | ------ | -------- | -------- |',
  ];
  for (const [zone, sum] of zones) {
    if (sum.lines[1] === 0) continue;
    const note = zone.critical
      ? `critique (cible ${String(TARGET_CRITICAL)} %)`
      : zone.e2e
        ? 'e2e'
        : '';
    lines.push(
      `| ${zone.name} | ${show(percent(sum.lines))} | ${show(percent(sum.branches))} | ${note} |`,
    );
  }
  lines.push(
    `| **Code critique** | **${show(percent(critical.lines))}** | **${show(percent(critical.branches))}** | cible ${String(TARGET_CRITICAL)} % : ${status(percent(critical.lines), TARGET_CRITICAL)} |`,
    `| **Total** | **${show(percent(total.lines))}** | **${show(percent(total.branches))}** | cible ${String(TARGET_TOTAL)} % : ${status(percent(total.lines), TARGET_TOTAL)} |`,
    '',
  );
  return lines.join('\n');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const summary = JSON.parse(readFileSync(join(root, 'coverage', 'coverage-summary.json'), 'utf8'));
  const text = render(aggregate(summary), new Date().toISOString().slice(0, 10));
  writeFileSync(join(root, 'coverage', 'rapport.md'), text);
  console.log(text);
}
