export interface RawExifTag {
  group: string;
  name: string;
  value: string;
}

export interface ExifMetadata {
  make: string | null;
  model: string | null;
  lensMake: string | null;
  lensModel: string | null;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: string | null;
  iso: number | null;
  dateTimeOriginal: string | null;
  createDate: string | null;
  userComment: string | null;
  imageDescription: string | null;
  hasGps: boolean;
  gpsSummary: string | null;
  rawTags: RawExifTag[];
}

export interface ImageItem {
  path: string;
  fileName: string;
  fileSize: number;
  dimensions: [number, number] | null;
  thumbnail: string | null;
  exif: ExifMetadata;
  error: string | null;
}

export interface FieldToggle<T> {
  enabled: boolean;
  value: T;
}

export interface RollDateConfig {
  enabled: boolean;
  baseDateTime: string;
  autoIncrementPerFrame: boolean;
}

export interface RollExifConfig {
  make: FieldToggle<string>;
  model: FieldToggle<string>;
  lensMake: FieldToggle<string>;
  lensModel: FieldToggle<string>;
  focalLength: FieldToggle<number | null>;
  fNumber: FieldToggle<number | null>;
  exposureTime: FieldToggle<string>;
  filmStock: FieldToggle<string>;
  iso: FieldToggle<number | null>;
  dateTime: RollDateConfig;
  userComment: FieldToggle<string>;
  stripGps: boolean;
}

export interface ImportedRollGroup {
  folderPath: string | null;
  folderName: string;
  isLoose: boolean;
  frames: ImageItem[];
}

export interface FilmRoll {
  id: string;
  folderPath: string | null;
  folderName: string;
  isLoose: boolean;
  frames: ImageItem[];
  config: RollExifConfig;
  selectedPresetId: string;
}

export interface RollExportInput {
  rollId: string;
  folderName: string;
  framePaths: string[];
  config: RollExifConfig;
}

export interface BatchFileFailure {
  rollName: string;
  path: string;
  fileName: string;
  reason: string;
}

export interface RollExportSummary {
  rollsProcessed: number;
  totalFrames: number;
  succeededFrames: number;
  failedFrames: number;
  outputDir: string;
  rollSubfolders: string[];
  failures: BatchFileFailure[];
}

export interface ExifPreset {
  id: string;
  name: string;
  createdAt: string;
  config: RollExifConfig;
}

export interface AppSettings {
  lastOutputDir: string | null;
}

export interface BatchProgressEvent {
  phase: "loading" | "exporting" | string;
  completed: number;
  total: number;
  currentFile: string;
}

export interface AppMetadata {
  version: string;
  buildNumber: string;
}

export type ThemeMode = "system" | "light" | "dark";

export type AppWorkflowState = "EmptyDropzone" | "RollWorkspace" | "CompletionModal";

export interface FilmStockOption {
  name: string;
  iso: number;
  process: string;
}

export const FILM_STOCK_CATALOG: FilmStockOption[] = [
  { name: "Fujifilm Japan 400", iso: 400, process: "C-41" },
  { name: "Kodak Portra 400", iso: 400, process: "C-41" },
  { name: "Kodak Portra 160", iso: 160, process: "C-41" },
  { name: "Kodak Portra 800", iso: 800, process: "C-41" },
  { name: "Cinestill 800T", iso: 800, process: "C-41" },
  { name: "Cinestill 400D", iso: 400, process: "C-41" },
  { name: "Cinestill 50D", iso: 50, process: "C-41" },
  { name: "Ilford HP5 Plus 400", iso: 400, process: "B&W" },
  { name: "Ilford Delta 3200", iso: 3200, process: "B&W" },
  { name: "Kodak Gold 200", iso: 200, process: "C-41" },
  { name: "Kodak Ultramax 400", iso: 400, process: "C-41" },
  { name: "Kodak Tri-X 400", iso: 400, process: "B&W" },
  { name: "Fujifilm Superia Premium 400", iso: 400, process: "C-41" },
  { name: "Fujifilm Velvia 50", iso: 50, process: "E-6" },
  { name: "Fujifilm Provia 100F", iso: 100, process: "E-6" },
];

export function defaultBaseDateTimeString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T10:00`;
}

export function createDefaultRollExifConfig(): RollExifConfig {
  return {
    make: { enabled: false, value: "" },
    model: { enabled: false, value: "" },
    lensMake: { enabled: false, value: "" },
    lensModel: { enabled: false, value: "" },
    focalLength: { enabled: false, value: null },
    fNumber: { enabled: false, value: null },
    exposureTime: { enabled: false, value: "" },
    filmStock: { enabled: false, value: "" },
    iso: { enabled: false, value: null },
    dateTime: {
      enabled: true,
      baseDateTime: defaultBaseDateTimeString(),
      autoIncrementPerFrame: true,
    },
    userComment: { enabled: false, value: "" },
    stripGps: true,
  };
}

/**
 * Returns true once the user has explicitly configured meaningful camera, lens, or film stock metadata
 * on a roll so its Film Canister tab displays a green configured checkmark badge.
 */
export function isRollConfigured(config: RollExifConfig): boolean {
  return Boolean(
    (config.make.enabled && config.make.value.trim()) ||
      (config.model.enabled && config.model.value.trim()) ||
      (config.lensMake.enabled && config.lensMake.value.trim()) ||
      (config.lensModel.enabled && config.lensModel.value.trim()) ||
      (config.focalLength.enabled && config.focalLength.value != null) ||
      (config.filmStock.enabled && config.filmStock.value.trim()) ||
      (config.iso.enabled && config.iso.value != null) ||
      (config.userComment.enabled && config.userComment.value.trim())
  );
}

export function countRollActiveFields(config: RollExifConfig): number {
  let count = 0;
  if (config.make.enabled && config.make.value.trim()) count++;
  if (config.model.enabled && config.model.value.trim()) count++;
  if (config.lensMake.enabled && config.lensMake.value.trim()) count++;
  if (config.lensModel.enabled && config.lensModel.value.trim()) count++;
  if (config.focalLength.enabled && config.focalLength.value != null) count++;
  if (config.fNumber.enabled && config.fNumber.value != null) count++;
  if (config.exposureTime.enabled && config.exposureTime.value.trim()) count++;
  if (config.filmStock.enabled && config.filmStock.value.trim()) count++;
  if (config.iso.enabled && config.iso.value != null) count++;
  if (config.dateTime.enabled && config.dateTime.baseDateTime.trim()) count++;
  if (config.userComment.enabled && config.userComment.value.trim()) count++;
  if (config.stripGps) count++;
  return count;
}

export function formatSequentialFramePreview(
  baseDateTime: string,
  frameIndex: number,
  autoIncrement: boolean
): string {
  if (!baseDateTime.trim()) return "—";
  const normalized = baseDateTime
    .trim()
    .replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3")
    .replace(" ", "T");
  const base = new Date(normalized);
  if (Number.isNaN(base.getTime())) return baseDateTime;
  const offsetMs = autoIncrement ? frameIndex * 60_000 : 0;
  const dt = new Date(base.getTime() + offsetMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}:${pad(dt.getMonth() + 1)}:${pad(dt.getDate())} ${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

export function formatFilmDescriptionPreview(config: RollExifConfig): string | null {
  const rawStock = config.filmStock.enabled ? config.filmStock.value.trim() : "";
  const filmPart = rawStock
    ? rawStock.toLowerCase().startsWith("film:")
      ? rawStock
      : `Film: ${rawStock}`
    : "";
  const notePart = config.userComment.enabled ? config.userComment.value.trim() : "";
  if (filmPart && notePart) return `${filmPart} — ${notePart}`;
  if (filmPart) return filmPart;
  if (notePart) return notePart;
  return null;
}
