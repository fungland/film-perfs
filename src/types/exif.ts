import defaultCatalogJson from "../data/default_catalog.json";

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
  looseIndex?: number;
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

export interface CatalogCamera {
  make: string;
  model: string;
  group?: string | null;
  format?: string | null;
  fixedLensModel?: string | null;
  fixedFocalLength?: number | null;
  fixedAperture?: number | null;
  fixedShutter?: string | null;
  fixedFilm?: string | null;
  fixedIso?: number | null;
}

export interface CatalogLens {
  group: string;
  make: string;
  model: string;
  focalLength?: number | null;
  maxAperture?: number | null;
}

export interface CatalogFilm {
  group: string;
  brand: string;
  name: string;
  iso: number;
  process: string;
}

export interface GearCatalog {
  version: number;
  lastSyncedAt: string | null;
  cameras: CatalogCamera[];
  lenses: CatalogLens[];
  films: CatalogFilm[];
}

export interface CatalogSyncResult {
  catalog: GearCatalog;
  synced: boolean;
  addedCameras: number;
  addedLenses: number;
  addedFilms: number;
  statusMessage: string;
}

export type CustomGearCategory = "camera" | "lens" | "film";

export interface AddCustomGearInput {
  category: CustomGearCategory;
  make: string;
  model: string;
  focalLength?: number | null;
  aperture?: number | null;
  iso?: number | null;
}

export type ThemeMode = "system" | "light" | "dark";

export type AppWorkflowState =
  | "EmptyDropzone"
  | "RollWorkspace"
  | "CompletionModal";

export function getBundledDefaultCatalog(): GearCatalog {
  return defaultCatalogJson as GearCatalog;
}

/**
 * Extracts focal length (mm) and maximum aperture (f-number) from a lens model string
 * such as "AI-S Nikkor 50mm f/1.4", "OM Zuiko 28mm 1:2.8", or "Nokton 40/1.4".
 */
export function extractLensOpticsFromModel(
  modelStr: string,
  explicitFocal?: number | null,
  explicitAperture?: number | null
): { focalLength: number | null; maxAperture: number | null } {
  let focalLength: number | null = explicitFocal ?? null;
  let maxAperture: number | null = explicitAperture ?? null;

  if (focalLength == null) {
    const mmMatch = modelStr.match(/(\d+(?:\.\d+)?)(?:\s*-\s*\d+(?:\.\d+)?)?\s*mm\b/i);
    if (mmMatch) {
      const parsed = parseFloat(mmMatch[1]);
      if (!Number.isNaN(parsed) && parsed >= 4 && parsed <= 2000) {
        focalLength = parsed;
      }
    } else {
      const slashPair = modelStr.match(/\b(\d{2,3})\s*\/\s*(\d+(?:\.\d+)?)\b/);
      if (slashPair) {
        const fl = parseFloat(slashPair[1]);
        if (!Number.isNaN(fl) && fl >= 8 && fl <= 600) {
          focalLength = fl;
        }
      }
    }
  }

  if (maxAperture == null) {
    const apMatch =
      modelStr.match(/(?:f\/|1:|F\/|\bf)(\d+(?:\.\d+)?)/) ||
      modelStr.match(/\b\d{2,3}\s*\/\s*(\d+(?:\.\d+)?)\b/);
    if (apMatch) {
      const parsed = parseFloat(apMatch[1]);
      if (!Number.isNaN(parsed) && parsed >= 0.7 && parsed <= 64) {
        maxAperture = parsed;
      }
    }
  }

  return { focalLength, maxAperture };
}

export function defaultBaseDateTimeString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}T10:00`;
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
 * Checkbox-free rule: any field with a non-empty value is automatically enabled for EXIF writing;
 * any empty field is skipped cleanly.
 */
export function normalizeCheckboxFreeConfig(
  config: RollExifConfig
): RollExifConfig {
  return {
    make: {
      enabled: config.make.value.trim().length > 0,
      value: config.make.value,
    },
    model: {
      enabled: config.model.value.trim().length > 0,
      value: config.model.value,
    },
    lensMake: {
      enabled: config.lensMake.value.trim().length > 0,
      value: config.lensMake.value,
    },
    lensModel: {
      enabled: config.lensModel.value.trim().length > 0,
      value: config.lensModel.value,
    },
    focalLength: {
      enabled: config.focalLength.value != null,
      value: config.focalLength.value,
    },
    fNumber: {
      enabled: config.fNumber.value != null,
      value: config.fNumber.value,
    },
    exposureTime: {
      enabled: config.exposureTime.value.trim().length > 0,
      value: config.exposureTime.value,
    },
    filmStock: {
      enabled: config.filmStock.value.trim().length > 0,
      value: config.filmStock.value,
    },
    iso: {
      enabled: config.iso.value != null,
      value: config.iso.value,
    },
    dateTime: {
      enabled: config.dateTime.baseDateTime.trim().length > 0,
      baseDateTime: config.dateTime.baseDateTime,
      autoIncrementPerFrame: config.dateTime.autoIncrementPerFrame,
    },
    userComment: {
      enabled: config.userComment.value.trim().length > 0,
      value: config.userComment.value,
    },
    stripGps: config.stripGps,
  };
}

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
  return `${dt.getFullYear()}:${pad(dt.getMonth() + 1)}:${pad(
    dt.getDate()
  )} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

export function formatFilmDescriptionPreview(
  config: RollExifConfig
): string | null {
  const rawStock = config.filmStock.enabled ? config.filmStock.value.trim() : "";
  const filmPart = rawStock
    ? rawStock.toLowerCase().startsWith("film:")
      ? rawStock
      : `Film: ${rawStock}`
    : "";
  const notePart = config.userComment.enabled
    ? config.userComment.value.trim()
    : "";
  if (filmPart && notePart) return `${filmPart} — ${notePart}`;
  if (filmPart) return filmPart;
  if (notePart) return notePart;
  return null;
}
