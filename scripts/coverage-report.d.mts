/** Types de coverage-report.mjs (L10.02), pour les essais. */
interface Metric {
  covered: number;
  total: number;
}
interface FileMetrics {
  lines: Metric;
  branches: Metric;
}
interface Zone {
  prefix: string;
  name: string;
  critical: boolean;
  e2e?: boolean;
}
type Sum = { lines: [number, number]; branches: [number, number] };
interface Aggregate {
  zones: Map<Zone, Sum>;
  critical: Sum;
  other: Sum;
  total: Sum;
}
export declare const ZONES: readonly Zone[];
export declare function aggregate(summary: Record<string, FileMetrics>, base?: string): Aggregate;
export declare function render(aggregate: Aggregate, date: string): string;
