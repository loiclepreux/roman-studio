/**
 * Exportation de Roman Studio (L09). Le module principal n'utilise que ce
 * point d'entrée : la génération du document (`./build`, bibliothèque docx)
 * ne tourne que dans le processus isolé.
 */
export {
  DEFAULT_STYLE,
  EXPORT_FONT,
  EXPORT_MAX_BYTES,
  exportStyleSchema,
  LINE_SPACINGS,
  SCENE_SEPARATORS,
  type ExportStyle,
} from './config.ts';
export {
  EXPORT_ERROR_CODES,
  ExportError,
  exportMessage,
  toExportError,
  type ExportErrorCode,
} from './errors.ts';
export { checkpoint, EXPORT_POINTS, type ExportControl, type ExportPoint } from './faults.ts';
export {
  NodeExportFileSystem,
  sha256,
  type ExportFileSystem,
  type ExportFsOperation,
  type FileFingerprint,
} from './fileSystem.ts';
export {
  partialPath,
  previousPath,
  publishExport,
  recoverExports,
  type PublishInput,
  type PublishResult,
  type RecoveryResult,
} from './publish.ts';
export { exportImages } from './plan.ts';
export {
  exportReport,
  exportReportSchema,
  type ExportFormat,
  type ExportReport,
  type ReportOptions,
} from './report.ts';
export {
  compareExport,
  expectedOutline,
  inspectPackage,
  readOutline,
  type ReadManuscript,
  type ReadReport,
} from './validate.ts';
