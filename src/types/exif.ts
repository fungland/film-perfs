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
  orientation?: number | null;
  hasGps: boolean;
  gpsSummary: string | null;
  rawTags: RawExifTag[];
}

export interface FrameLensOverride {
  lensMake: string;
  lensModel: string;
  focalLength: string;
  aperture: string;
  shutterSpeed: string;
}

export type NegativeKind = "color" | "monochrome" | "unknown";

export interface NegativeChannelStats {
  rLow: number;
  rHigh: number;
  gLow: number;
  gHigh: number;
  bLow: number;
  bHigh: number;
  lLow: number;
  lHigh: number;
}

export interface NegativeHint {
  isLikelyNegative: boolean;
  confidence: number;
  kind: NegativeKind;
  channelStats?: NegativeChannelStats | null;
}

export type NegativePreviewMode = "auto" | "original" | "inverted";
export type NegativeColorMode = "auto" | "color" | "monochrome";

export interface ImageItem {
  path: string;
  fileName: string;
  fileSize: number;
  dimensions: [number, number] | null;
  thumbnail: string | null;
  exif: ExifMetadata;
  originalOrientation: number;
  targetOrientation: number;
  error: string | null;
  lensOverride?: FrameLensOverride | null;
  timestampOverride?: string | null;
  gpsOverride?: FrameGpsOverride | null;
  negativeHint?: NegativeHint | null;
  negativePreviewOverride?: NegativePreviewMode | null;
  negativeColorOverride?: NegativeColorMode | null;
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
  selectedFrameIds: string[];
  lastSelectedFrameId: string | null;
  negativePreviewMode?: NegativePreviewMode;
  negativeColorMode?: NegativeColorMode;
  negativePromptAccepted?: boolean;
  negativePromptDismissed?: boolean;
}

export interface RollExportInput {
  rollId: string;
  folderName: string;
  framePaths: string[];
  config: RollExifConfig;
  frameOverrides?: Record<string, FrameLensOverride>;
  frameTimestamps?: Record<string, string>;
  frameGps?: Record<string, FrameGpsOverride>;
  frameOrientations?: Record<string, number>;
}

export interface ResolvedFrameTimestamp {
  framePath: string;
  exifTimestamp: string | null;
  writeTimestamp: string | null;
  inputValue: string;
  isOverride: boolean;
  isDuplicate: boolean;
}

export interface RollTimestampResolution {
  byPath: Record<string, ResolvedFrameTimestamp>;
  duplicatePaths: string[];
  duplicateFrameCount: number;
  duplicateGroupCount: number;
}

export interface BatchFileFailure {
  rollName: string;
  path: string;
  fileName: string;
  reason: string;
}

export interface ExportedRollFiles {
  rollId: string;
  rollName: string;
  exportedPaths: string[];
}

export interface ApplePhotosImportResult {
  albumName: string;
  importedCount: number;
}

export type ApplePhotosPermissionStatus =
  | "authorized"
  | "denied"
  | "unknown"
  | "unsupported";

export interface ApplePhotosExportSummary {
  attempted: boolean;
  importedAlbums: string[];
  importedCount: number;
  permissionDenied: boolean;
  errorMessage: string | null;
}

export interface RollExportSummary {
  rollsProcessed: number;
  totalFrames: number;
  succeededFrames: number;
  failedFrames: number;
  outputDir: string;
  rollSubfolders: string[];
  exportedRolls?: ExportedRollFiles[];
  applePhotos?: ApplePhotosExportSummary;
  failures: BatchFileFailure[];
  xmpFilesWritten?: number;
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

export interface DiagnosticCatalogStats {
  bundledCameras: number;
  bundledLenses: number;
  bundledFilms: number;
  syncedCameras: number;
  syncedLenses: number;
  syncedFilms: number;
  customCameras: number;
  customLenses: number;
  customFilms: number;
}

export interface DiagnosticInfo {
  appVersion: string;
  buildNumber: string;
  osPlatform: string;
  osVersion: string;
  cpuArch: string;
  catalogStats: DiagnosticCatalogStats;
  sanitizedError: string | null;
}

export type ReportIssueCategory = "bug" | "missing_gear" | "suggestion";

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

export interface CustomGearStore {
  cameras: CatalogCamera[];
  lenses: CatalogLens[];
  films: CatalogFilm[];
}

export interface CustomGearMutationResult {
  customGear: CustomGearStore;
  catalog: GearCatalog;
}

export type ThemeMode = "system" | "light" | "dark";
export type TimeIncrementStepSeconds = 10 | 30 | 60 | 120 | 300;
export type ScannerExifMode =
  | "replace"
  | "preserve_in_description"
  | "keep";
export type AiProviderId =
  | "gemini"
  | "openai"
  | "openrouter"
  | "cloudflare"
  | "custom";
export type GeminiBackendMode = "ai_studio" | "vertex_api_key" | "vertex_project";
export type CloudflareBackendMode = "workers_ai" | "ai_gateway";
export type EffectiveAiProviderId =
  | "gemini"
  | "vertex_api_key"
  | "vertex_project"
  | "openai"
  | "openrouter"
  | "cloudflare_workers_ai"
  | "cloudflare_ai_gateway"
  | "custom";

export interface CloudflareModelOption {
  id: string;
  description: string;
}

export const CURATED_AI_VISION_MODELS: Record<
  EffectiveAiProviderId,
  readonly string[]
> = {
  gemini: ["gemini-2.5-flash", "gemini-2.5-pro"],
  vertex_api_key: ["gemini-2.5-flash", "gemini-2.5-pro"],
  vertex_project: ["gemini-2.5-flash", "gemini-2.5-pro"],
  openai: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"],
  openrouter: [
    "google/gemini-2.5-flash",
    "openai/gpt-4o-mini",
    "anthropic/claude-3.5-sonnet",
  ],
  cloudflare_workers_ai: [
    "@cf/meta/llama-4-scout-17b-16e-instruct",
    "@cf/google/gemma-3-12b-it",
    "@cf/mistralai/mistral-small-3.1-24b-instruct",
    "@cf/meta/llama-3.2-11b-vision-instruct",
  ],
  cloudflare_ai_gateway: [
    "workers-ai/@cf/meta/llama-4-scout-17b-16e-instruct",
    "workers-ai/@cf/google/gemma-3-12b-it",
    "google-ai-studio/gemini-2.5-flash",
    "openai/gpt-4o-mini",
  ],
  custom: [],
};

export interface FrameGpsOverride {
  latitude: number;
  longitude: number;
  headingDeg?: number | null;
  locationName?: string | null;
  region?: string | null;
}

export type CopiedMetadataType =
  | "camera"
  | "lens"
  | "film"
  | "date"
  | "location"
  | "all";

export interface CopiedMetadataPayload {
  camera?: { make: string; model: string };
  lens?: FrameLensOverride;
  film?: { filmStock: string; iso: number | null };
  date?: { timestampOverride: string };
  location?: FrameGpsOverride;
}

export interface CopiedMetadataEntry {
  type: CopiedMetadataType;
  payload: CopiedMetadataPayload;
  label: string;
}

export interface RedactedPreview {
  dataUrl: string;
  imageBase64: string;
  width: number;
  height: number;
  byteSize: number;
  facesRedactedCount: number;
  faceDetectionAvailable: boolean;
  faceDetectionRan: boolean;
  faceDetectionNote: string | null;
  ocrHints: string[];
}

export interface AiLocationResult {
  locationName: string;
  region: string;
  latitude: number;
  longitude: number;
  headingDeg: number | null;
  confidence: "high" | "medium" | "low";
  reason: string;
  geocodedCalibrated?: boolean;
  aiRawLatitude?: number;
  aiRawLongitude?: number;
  calibrationDistanceKm?: number;
}

export interface GeocodingSearchResult {
  displayName: string;
  shortName: string;
  region: string;
  latitude: number;
  longitude: number;
}

export function parseCoordinatePairInput(
  raw: string
): { latitude: number; longitude: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match =
    /^([+-]?\d+(?:\.\d+)?)\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)$/.exec(trimmed);
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }
  return {
    latitude: Math.round(latitude * 1_000_000) / 1_000_000,
    longitude: Math.round(longitude * 1_000_000) / 1_000_000,
  };
}

export interface ApiKeyTestResult {
  ok: boolean;
  statusCode: number;
  message: string;
}

export type ExportTargetId =
  | "folder"
  | "lightroom_classic"
  | "lightroom"
  | "darktable";

export type ExternalExportTargetId = Exclude<ExportTargetId, "folder">;

export const EXTERNAL_EXPORT_TARGET_IDS: readonly ExternalExportTargetId[] = [
  "lightroom_classic",
  "lightroom",
  "darktable",
] as const;

export interface ExportTargetStatus {
  id: ExportTargetId;
  label: string;
  detected: boolean;
  resolvedPath: string | null;
  isCustomPath: boolean;
  supportsXmp: boolean;
}

export interface ExportMetadataPayload {
  make?: string | null;
  model?: string | null;
  lensMake?: string | null;
  lensModel?: string | null;
  focalLength?: number | null;
  fNumber?: number | null;
  exposureTime?: string | null;
  iso?: number | null;
  dateTimeOriginal?: string | null;
  createDate?: string | null;
  description?: string | null;
  filmStock?: string | null;
  userComment?: string | null;
  gpsLatitude?: number | null;
  gpsLongitude?: number | null;
  gpsHeadingDeg?: number | null;
  locationName?: string | null;
  orientation?: number | null;
}

export type CustomExportTargetPaths = Partial<
  Record<ExternalExportTargetId, string>
>;

export interface ExportPreferences {
  createRollSubfolders: boolean;
  incrementStepSeconds: TimeIncrementStepSeconds;
  scannerExifMode: ScannerExifMode;
  generateXmpSidecar?: boolean;
  exportTargetId?: ExportTargetId;
}

export type MapStyleId = "osm" | "carto_voyager" | "carto_positron";

export type KeyringProviderId = EffectiveAiProviderId | "carto";

export interface AppPreferences {
  themeMode: ThemeMode;
  mapStyle: MapStyleId;
  revealInFinderAfterExport: boolean;
  importToApplePhotosAfterExport: boolean;
  applePhotosAlbumTemplate: string;
  createRollSubfolders: boolean;
  incrementStepSeconds: TimeIncrementStepSeconds;
  scannerExifMode: ScannerExifMode;
  defaultNote: string;
  autoSyncCatalogOnLaunch: boolean;
  autoCheckUpdates: boolean;
  gdriveImportDir: string;
  aiProvider: AiProviderId;
  aiGeminiMode: GeminiBackendMode;
  aiVertexProjectId: string;
  aiVertexLocation: string;
  aiCloudflareMode: CloudflareBackendMode;
  aiCloudflareAccountId: string;
  aiCloudflareGatewayId: string;
  aiModel: string;
  aiCustomBaseUrl: string;
  aiRedactFaces: boolean;
  hasSeenAiLocationTutorial: boolean;
  lastExportTargetId: ExportTargetId;
  customExportTargetPaths: CustomExportTargetPaths;
  generateXmpSidecar: boolean;
  skipExportModal: boolean;
}

export const APPLE_PHOTOS_AUTOMATION_SETTINGS_URL =
  "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation";

export const APPLE_PHOTOS_ALBUM_PRESETS = [
  "{roll}",
  "{date} - {roll}",
  "{date} | {film}",
  "{film} ({camera})",
] as const;

export const APPLE_PHOTOS_ALBUM_TOKENS = [
  "{roll}",
  "{date}",
  "{film}",
  "{camera}",
  "{lab}",
] as const;

export interface ApplePhotosAlbumTokenValues {
  roll: string;
  date?: string;
  film?: string;
  camera?: string;
  lab?: string;
}

export type CloudProviderId =
  | "gdrive"
  | "dropbox"
  | "nextcloud"
  | "direct_zip"
  | "wetransfer"
  | "onedrive"
  | "unknown";

export interface CloudLinkInspection {
  status: "valid" | "browser_required" | "invalid";
  provider: CloudProviderId;
  normalizedUrl: string;
  reason?: "empty" | "gdrive_single_file" | "browser_required" | "invalid";
}

export interface GDriveDownloadProgress {
  phase: "scanning" | "downloading" | "extracting" | string;
  currentRoll: string;
  fileName: string;
  completedFiles: number;
  totalFiles: number;
  bytesDownloaded: number;
  totalBytes?: number | null;
}

export type CloudDownloadProgress = GDriveDownloadProgress;

export function inspectCloudLinkInput(raw: string): CloudLinkInspection {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      status: "invalid",
      provider: "unknown",
      normalizedUrl: "",
      reason: "empty",
    };
  }

  const lower = trimmed.toLowerCase();

  if (lower.includes("we.tl/") || lower.includes("wetransfer.com/")) {
    return {
      status: "browser_required",
      provider: "wetransfer",
      normalizedUrl: /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`,
      reason: "browser_required",
    };
  }

  if (
    lower.includes("1drv.ms/") ||
    lower.includes("onedrive.live.com/") ||
    lower.includes("sharepoint.com/")
  ) {
    return {
      status: "browser_required",
      provider: "onedrive",
      normalizedUrl: /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`,
      reason: "browser_required",
    };
  }

  if (
    trimmed.includes("/file/d/") ||
    trimmed.includes("/document/d/") ||
    trimmed.includes("/spreadsheets/d/")
  ) {
    return {
      status: "invalid",
      provider: "gdrive",
      normalizedUrl: trimmed,
      reason: "gdrive_single_file",
    };
  }

  if (
    /\/drive\/(?:u\/\d+\/)?(?:mobile\/)?folders\/[A-Za-z0-9_-]{10,}/i.test(
      trimmed
    ) ||
    /(?:embeddedfolderview|folderview|open)\?[^#\s]*\bid=[A-Za-z0-9_-]{10,}/i.test(
      trimmed
    ) ||
    /^[A-Za-z0-9_-]{15,64}$/.test(trimmed)
  ) {
    return {
      status: "valid",
      provider: "gdrive",
      normalizedUrl: trimmed,
    };
  }

  if (
    /^https?:\/\/(?:www\.|dl\.)?dropbox(?:usercontent)?\.com\/(?:scl\/fo|scl\/fi|sh|s)\//i.test(
      trimmed
    )
  ) {
    return {
      status: "valid",
      provider: "dropbox",
      normalizedUrl: trimmed,
    };
  }

  if (
    /^https?:\/\/[^/]+(?:\/[^?#]*?)?\/(?:index\.php\/)?s\/[A-Za-z0-9_-]+(?:\/download)?\/?(?:\?[^#]*)?(?:#.*)?$/i.test(
      trimmed
    )
  ) {
    return {
      status: "valid",
      provider: "nextcloud",
      normalizedUrl: trimmed,
    };
  }

  const noFrag = trimmed.split("#")[0] ?? trimmed;
  const pathPart = noFrag.split("?")[0] ?? "";
  if (
    /^https?:\/\//i.test(trimmed) &&
    (pathPart.toLowerCase().endsWith(".zip") ||
      lower.includes("format=zip") ||
      lower.includes(".zip&"))
  ) {
    return {
      status: "valid",
      provider: "direct_zip",
      normalizedUrl: trimmed,
    };
  }

  return {
    status: "invalid",
    provider: "unknown",
    normalizedUrl: trimmed,
    reason: "invalid",
  };
}

export function isValidGDriveFolderInput(raw: string): {
  valid: boolean;
  reason?: "empty" | "single_file" | "invalid";
} {
  const inspected = inspectCloudLinkInput(raw);
  if (inspected.status === "valid") return { valid: true };
  if (inspected.reason === "empty") return { valid: false, reason: "empty" };
  if (inspected.reason === "gdrive_single_file") {
    return { valid: false, reason: "single_file" };
  }
  return { valid: false, reason: "invalid" };
}

export type AppUpdaterPhase =
  | "idle"
  | "checking"
  | "downloading"
  | "ready"
  | "upToDate"
  | "error";

export interface AppUpdateState {
  phase: AppUpdaterPhase;
  availableVersion: string | null;
  downloadedBytes: number;
  totalBytes: number | null;
}

export const APP_PREFERENCES_STORAGE_KEY = "perfs_app_preferences_v1";

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  themeMode: "dark",
  mapStyle: "osm",
  revealInFinderAfterExport: false,
  importToApplePhotosAfterExport: false,
  applePhotosAlbumTemplate: "{roll}",
  createRollSubfolders: true,
  incrementStepSeconds: 60,
  scannerExifMode: "replace",
  defaultNote: "",
  autoSyncCatalogOnLaunch: true,
  autoCheckUpdates: true,
  gdriveImportDir: "",
  aiProvider: "gemini",
  aiGeminiMode: "ai_studio",
  aiVertexProjectId: "",
  aiVertexLocation: "global",
  aiCloudflareMode: "workers_ai",
  aiCloudflareAccountId: "",
  aiCloudflareGatewayId: "",
  aiModel: "",
  aiCustomBaseUrl: "",
  aiRedactFaces: true,
  hasSeenAiLocationTutorial: false,
  lastExportTargetId: "folder",
  customExportTargetPaths: {},
  generateXmpSidecar: false,
  skipExportModal: false,
};

const VALID_EXPORT_TARGET_IDS: readonly ExportTargetId[] = [
  "folder",
  "lightroom_classic",
  "lightroom",
  "darktable",
];

function sanitizeCustomExportPaths(
  raw: unknown
): CustomExportTargetPaths {
  if (!raw || typeof raw !== "object") return {};
  const input = raw as Record<string, unknown>;
  const out: CustomExportTargetPaths = {};
  for (const id of EXTERNAL_EXPORT_TARGET_IDS) {
    const val = input[id];
    if (typeof val === "string" && val.trim().length > 0) {
      out[id] = val.trim();
    }
  }
  return out;
}

export function getDefaultExportTargets(
  customPaths?: CustomExportTargetPaths
): ExportTargetStatus[] {
  const clean = customPaths ?? {};
  return [
    {
      id: "folder",
      label: "Save to Folder",
      detected: true,
      resolvedPath: null,
      isCustomPath: false,
      supportsXmp: false,
    },
    {
      id: "lightroom_classic",
      label: "Adobe Lightroom Classic",
      detected: Boolean(clean.lightroom_classic?.trim()),
      resolvedPath: clean.lightroom_classic?.trim() || null,
      isCustomPath: Boolean(clean.lightroom_classic?.trim()),
      supportsXmp: true,
    },
    {
      id: "lightroom",
      label: "Adobe Lightroom",
      detected: Boolean(clean.lightroom?.trim()),
      resolvedPath: clean.lightroom?.trim() || null,
      isCustomPath: Boolean(clean.lightroom?.trim()),
      supportsXmp: false,
    },
    {
      id: "darktable",
      label: "Darktable",
      detected: Boolean(clean.darktable?.trim()),
      resolvedPath: clean.darktable?.trim() || null,
      isCustomPath: Boolean(clean.darktable?.trim()),
      supportsXmp: true,
    },
  ];
}

function getParentDirPath(filePath: string): string | null {
  const trimmed = filePath.trim().replace(/[\\/]+$/, "");
  if (!trimmed) return null;
  const lastSlash = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  if (lastSlash <= 0) return null;
  return trimmed.slice(0, lastSlash);
}

function joinDirChild(dirPath: string, childName: string): string {
  const cleaned = dirPath.trim().replace(/[\\/]+$/, "");
  if (!cleaned) return "";
  const sep = cleaned.includes("\\") && !cleaned.includes("/") ? "\\" : "/";
  return `${cleaned}${sep}${childName}`;
}

export function resolveDefaultExportOutputDir(
  baseOutputDir: string,
  targetRolls: FilmRoll[]
): string {
  const explicit = baseOutputDir.trim();
  if (explicit) return explicit;
  if (targetRolls.length === 0) return "";

  const folderPaths = targetRolls
    .map((r) => r.folderPath?.trim() ?? "")
    .filter(Boolean);

  if (folderPaths.length === 1 && targetRolls.length === 1) {
    return joinDirChild(folderPaths[0], "perfs_export");
  }

  if (folderPaths.length > 1) {
    const parents = folderPaths
      .map((fp) => getParentDirPath(fp))
      .filter((p): p is string => Boolean(p));
    if (parents.length === folderPaths.length) {
      const firstParent = parents[0];
      if (parents.every((p) => p === firstParent)) {
        return joinDirChild(firstParent, "perfs_export");
      }
    }
    return joinDirChild(folderPaths[0], "perfs_export");
  }

  for (const roll of targetRolls) {
    if (roll.frames.length > 0) {
      const parent = getParentDirPath(roll.frames[0].path);
      if (parent) {
        return joinDirChild(parent, "perfs_export");
      }
    }
  }

  return "";
}

export function loadAppPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(APP_PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    const validSteps: TimeIncrementStepSeconds[] = [10, 30, 60, 120, 300];
    const step = validSteps.includes(
      parsed.incrementStepSeconds as TimeIncrementStepSeconds
    )
      ? (parsed.incrementStepSeconds as TimeIncrementStepSeconds)
      : 60;
    const theme: ThemeMode =
      parsed.themeMode === "light" ||
      parsed.themeMode === "dark" ||
      parsed.themeMode === "system"
        ? parsed.themeMode
        : "dark";
    const mapStyle: MapStyleId =
      parsed.mapStyle === "carto_voyager" ||
      parsed.mapStyle === "carto_positron"
        ? parsed.mapStyle
        : "osm";
    const scannerMode: ScannerExifMode =
      parsed.scannerExifMode === "keep" ||
      parsed.scannerExifMode === "preserve_in_description"
        ? parsed.scannerExifMode
        : "replace";
    const lastExportTargetId: ExportTargetId = VALID_EXPORT_TARGET_IDS.includes(
      parsed.lastExportTargetId as ExportTargetId
    )
      ? (parsed.lastExportTargetId as ExportTargetId)
      : "folder";

    return {
      themeMode: theme,
      revealInFinderAfterExport: Boolean(parsed.revealInFinderAfterExport),
      importToApplePhotosAfterExport: Boolean(
        parsed.importToApplePhotosAfterExport
      ),
      applePhotosAlbumTemplate:
        typeof parsed.applePhotosAlbumTemplate === "string" &&
        parsed.applePhotosAlbumTemplate.trim().length > 0
          ? parsed.applePhotosAlbumTemplate
          : "{roll}",
      createRollSubfolders:
        typeof parsed.createRollSubfolders === "boolean"
          ? parsed.createRollSubfolders
          : true,
      incrementStepSeconds: step,
      scannerExifMode: scannerMode,
      defaultNote:
        typeof parsed.defaultNote === "string" ? parsed.defaultNote : "",
      autoSyncCatalogOnLaunch:
        typeof parsed.autoSyncCatalogOnLaunch === "boolean"
          ? parsed.autoSyncCatalogOnLaunch
          : true,
      autoCheckUpdates:
        typeof parsed.autoCheckUpdates === "boolean"
          ? parsed.autoCheckUpdates
          : true,
      gdriveImportDir:
        typeof parsed.gdriveImportDir === "string"
          ? parsed.gdriveImportDir
          : "",
      aiProvider:
        parsed.aiProvider === "openai" ||
        parsed.aiProvider === "openrouter" ||
        parsed.aiProvider === "cloudflare" ||
        parsed.aiProvider === "custom"
          ? parsed.aiProvider
          : "gemini",
      aiGeminiMode:
        parsed.aiGeminiMode === "vertex_api_key" ||
        parsed.aiGeminiMode === "vertex_project"
          ? parsed.aiGeminiMode
          : "ai_studio",
      aiVertexProjectId:
        typeof parsed.aiVertexProjectId === "string"
          ? parsed.aiVertexProjectId
          : "",
      aiVertexLocation:
        typeof parsed.aiVertexLocation === "string" &&
        parsed.aiVertexLocation.trim().length > 0
          ? parsed.aiVertexLocation
          : "global",
      aiCloudflareMode:
        parsed.aiCloudflareMode === "ai_gateway" ? "ai_gateway" : "workers_ai",
      aiCloudflareAccountId:
        typeof parsed.aiCloudflareAccountId === "string"
          ? parsed.aiCloudflareAccountId
          : "",
      aiCloudflareGatewayId:
        typeof parsed.aiCloudflareGatewayId === "string"
          ? parsed.aiCloudflareGatewayId
          : "",
      aiModel: typeof parsed.aiModel === "string" ? parsed.aiModel : "",
      aiCustomBaseUrl:
        typeof parsed.aiCustomBaseUrl === "string"
          ? parsed.aiCustomBaseUrl
          : "",
      aiRedactFaces:
        typeof parsed.aiRedactFaces === "boolean" ? parsed.aiRedactFaces : true,
      hasSeenAiLocationTutorial:
        typeof parsed.hasSeenAiLocationTutorial === "boolean"
          ? parsed.hasSeenAiLocationTutorial
          : false,
      lastExportTargetId,
      customExportTargetPaths: sanitizeCustomExportPaths(
        parsed.customExportTargetPaths
      ),
      generateXmpSidecar: Boolean(parsed.generateXmpSidecar),
      skipExportModal: Boolean(parsed.skipExportModal),
      mapStyle,
    };
  } catch {
    return { ...DEFAULT_APP_PREFERENCES };
  }
}

export function saveAppPreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(APP_PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatStepShortLabel(
  stepSeconds: TimeIncrementStepSeconds
): string {
  if (stepSeconds < 60) return `+${stepSeconds}s`;
  return `+${Math.round(stepSeconds / 60)}m`;
}

export function formatFrameOffsetBadge(
  frameIndex: number,
  stepSeconds: TimeIncrementStepSeconds
): string {
  const totalSec = frameIndex * stepSeconds;
  if (stepSeconds < 60 && totalSec % 60 !== 0) {
    return `+${totalSec}s`;
  }
  return `+${Math.round(totalSec / 60)}m`;
}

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

export function createDefaultRollExifConfig(
  defaultNote = ""
): RollExifConfig {
  const trimmedNote = defaultNote.trim();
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
    userComment: {
      enabled: trimmedNote.length > 0,
      value: defaultNote,
    },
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

export function parseLocalDateTime(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /^(\d{4})[-:](\d{2})[-:](\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  const hour = parseInt(match[4], 10);
  const minute = parseInt(match[5], 10);
  const second = match[6] ? parseInt(match[6], 10) : 0;
  const dt = new Date(year, month - 1, day, hour, minute, second, 0);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day ||
    dt.getHours() !== hour ||
    dt.getMinutes() !== minute ||
    dt.getSeconds() !== second
  ) {
    return null;
  }
  return dt;
}

export function formatDateToExifString(dt: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}:${pad(dt.getMonth() + 1)}:${pad(
    dt.getDate()
  )} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

export function formatDateToLocalInput(
  dt: Date,
  includeSeconds = false
): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const base = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
    dt.getDate()
  )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  if (includeSeconds || dt.getSeconds() !== 0) {
    return `${base}:${pad(dt.getSeconds())}`;
  }
  return base;
}

export function formatSequentialFramePreview(
  baseDateTime: string,
  frameIndex: number,
  autoIncrement: boolean,
  stepSeconds: number = 60
): string {
  if (!baseDateTime.trim()) return "—";
  const base = parseLocalDateTime(baseDateTime);
  if (!base) return baseDateTime;
  const offsetMs = autoIncrement ? frameIndex * stepSeconds * 1000 : 0;
  const dt = new Date(base.getTime() + offsetMs);
  return formatDateToExifString(dt);
}

export function resolveRollTimestamps(
  roll: FilmRoll,
  stepSeconds: TimeIncrementStepSeconds
): RollTimestampResolution {
  const byPath: Record<string, ResolvedFrameTimestamp> = {};
  const counts = new Map<string, number>();

  const rollBase = roll.config.dateTime.baseDateTime.trim()
    ? parseLocalDateTime(roll.config.dateTime.baseDateTime)
    : null;
  const includeSecondsByStep = stepSeconds < 60;

  roll.frames.forEach((frame, frameIndex) => {
    const rawOverride = frame.timestampOverride?.trim() ?? "";
    let exifTimestamp: string | null = null;
    let writeTimestamp: string | null = null;
    let inputValue = "";
    let isOverride = false;

    if (rawOverride) {
      isOverride = true;
      const parsed = parseLocalDateTime(rawOverride);
      if (parsed) {
        exifTimestamp = formatDateToExifString(parsed);
        writeTimestamp = exifTimestamp;
        inputValue = formatDateToLocalInput(parsed);
      } else {
        exifTimestamp = rawOverride;
        writeTimestamp = rawOverride;
        inputValue = rawOverride;
      }
    } else if (rollBase) {
      const offsetMs = roll.config.dateTime.autoIncrementPerFrame
        ? frameIndex * stepSeconds * 1000
        : 0;
      const dt = new Date(rollBase.getTime() + offsetMs);
      exifTimestamp = formatDateToExifString(dt);
      writeTimestamp = exifTimestamp;
      inputValue = formatDateToLocalInput(
        dt,
        includeSecondsByStep || rollBase.getSeconds() !== 0
      );
    } else {
      const fallbackRaw =
        frame.exif.dateTimeOriginal?.trim() ||
        frame.exif.createDate?.trim() ||
        "";
      if (fallbackRaw) {
        const parsed = parseLocalDateTime(fallbackRaw);
        if (parsed) {
          exifTimestamp = formatDateToExifString(parsed);
          inputValue = formatDateToLocalInput(parsed);
        } else {
          exifTimestamp = fallbackRaw;
        }
      }
    }

    if (exifTimestamp) {
      counts.set(exifTimestamp, (counts.get(exifTimestamp) ?? 0) + 1);
    }

    byPath[frame.path] = {
      framePath: frame.path,
      exifTimestamp,
      writeTimestamp,
      inputValue,
      isOverride,
      isDuplicate: false,
    };
  });

  const duplicatePaths: string[] = [];
  const collidingKeys = new Set<string>();

  for (const frame of roll.frames) {
    const entry = byPath[frame.path];
    if (entry.exifTimestamp && (counts.get(entry.exifTimestamp) ?? 0) >= 2) {
      entry.isDuplicate = true;
      duplicatePaths.push(frame.path);
      collidingKeys.add(entry.exifTimestamp);
    }
  }

  return {
    byPath,
    duplicatePaths,
    duplicateFrameCount: duplicatePaths.length,
    duplicateGroupCount: collidingKeys.size,
  };
}

export function computeAutoStaggeredRoll(
  roll: FilmRoll,
  stepSeconds: TimeIncrementStepSeconds
): FilmRoll {
  const resolution = resolveRollTimestamps(roll, stepSeconds);
  if (resolution.duplicateFrameCount === 0) {
    return roll;
  }

  const used = new Set<string>();
  const nextFrames = roll.frames.map((frame) => {
    const entry = resolution.byPath[frame.path];
    const currentKey = entry?.exifTimestamp;
    if (!currentKey) {
      return frame;
    }

    if (!used.has(currentKey)) {
      used.add(currentKey);
      return frame;
    }

    const parsed = parseLocalDateTime(currentKey);
    if (!parsed) {
      return frame;
    }

    let candidateMs = parsed.getTime() + 60_000;
    let candidate = new Date(candidateMs);
    let candidateKey = formatDateToExifString(candidate);
    while (used.has(candidateKey)) {
      candidateMs += 60_000;
      candidate = new Date(candidateMs);
      candidateKey = formatDateToExifString(candidate);
    }

    used.add(candidateKey);
    return {
      ...frame,
      timestampOverride: formatDateToLocalInput(candidate),
    };
  });

  return {
    ...roll,
    frames: nextFrames,
  };
}

export function buildMultiFrameTimestampOverrides(
  startDateTime: string,
  selectedOrderedPaths: string[],
  autoIncrement: boolean,
  stepSeconds: TimeIncrementStepSeconds
): Record<string, string> {
  const start = parseLocalDateTime(startDateTime);
  if (!start) return {};
  const includeSeconds = stepSeconds < 60 || start.getSeconds() !== 0;
  const out: Record<string, string> = {};
  selectedOrderedPaths.forEach((path, idx) => {
    const offsetMs = autoIncrement ? idx * stepSeconds * 1000 : 0;
    const dt = new Date(start.getTime() + offsetMs);
    out[path] = formatDateToLocalInput(dt, includeSeconds);
  });
  return out;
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

export function getRollDefaultLensValues(
  config: RollExifConfig
): FrameLensOverride {
  return {
    lensMake: config.lensMake.value,
    lensModel: config.lensModel.value,
    focalLength:
      config.focalLength.value != null ? String(config.focalLength.value) : "",
    aperture: config.fNumber.value != null ? String(config.fNumber.value) : "",
    shutterSpeed: config.exposureTime.value,
  };
}

export function resolveEffectiveFrameLens(
  config: RollExifConfig,
  override?: FrameLensOverride | null
): FrameLensOverride {
  if (override) {
    return { ...override };
  }
  return getRollDefaultLensValues(config);
}

export function formatLensOverridePill(
  override: FrameLensOverride,
  rollConfig: RollExifConfig
): { shortLabel: string; fullTooltip: string } {
  const namePart = [override.lensMake.trim(), override.lensModel.trim()]
    .filter(Boolean)
    .join(" ");
  const opticsPart = [
    override.focalLength.trim() ? `${override.focalLength.trim()}mm` : "",
    override.aperture.trim() ? `f/${override.aperture.trim()}` : "",
    override.shutterSpeed.trim() ? `${override.shutterSpeed.trim()}s` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const fullTooltip =
    [namePart, opticsPart].filter(Boolean).join(" · ") || "Custom Lens Override";

  const fl = override.focalLength.trim();
  const ap = override.aperture.trim();
  const sh = override.shutterSpeed.trim();
  const md = override.lensModel.trim();

  const rollFl =
    rollConfig.focalLength.value != null
      ? String(rollConfig.focalLength.value)
      : "";
  const rollAp =
    rollConfig.fNumber.value != null ? String(rollConfig.fNumber.value) : "";
  const rollSh = rollConfig.exposureTime.value.trim();

  let shortLabel = "";
  if (fl && fl !== rollFl) {
    shortLabel = `${fl}mm`;
  } else if (fl && md && md !== rollConfig.lensModel.value.trim()) {
    shortLabel = `${fl}mm`;
  } else if (ap && ap !== rollAp) {
    shortLabel = fl ? `${fl}mm f/${ap}` : `f/${ap}`;
  } else if (sh && sh !== rollSh) {
    shortLabel = `${sh}s`;
  } else if (fl) {
    shortLabel = `${fl}mm`;
  } else if (md) {
    shortLabel = md.length > 14 ? `${md.slice(0, 13)}…` : md;
  } else if (ap) {
    shortLabel = `f/${ap}`;
  } else if (sh) {
    shortLabel = `${sh}s`;
  } else {
    shortLabel = "Override";
  }

  return { shortLabel, fullTooltip };
}

/**
 * Strips local filesystem paths (`/Users/...`, `/Volumes/...`, `/home/...`, `~/...`,
 * `file://...`, `C:\...`) so error logs and diagnostics never expose personal paths.
 */
export function sanitizeDiagnosticText(raw: string): string {
  if (!raw || !raw.trim()) return "";
  return raw
    .trim()
    .replace(
      /(["'`])(?:\/Users\/|\/home\/|\/Volumes\/|\/private\/|\/var\/|\/tmp\/|\/opt\/|\/Applications\/|~\/|file:\/\/|[A-Za-z]:[\\/])[^"'`]*\1/gi,
      "$1<redacted-path>$1"
    )
    .replace(
      /(?:\/Users\/|\/home\/|\/Volumes\/|\/private\/|\/var\/|\/tmp\/|\/opt\/|\/Applications\/|~\/|file:\/\/|[A-Za-z]:[\\/])[^\s"'`);,\]]+/gi,
      "<redacted-path>"
    )
    .replace(/<redacted-path>\.(?=\s|$)/g, "<redacted-path>.");
}

/**
 * Formats a customizable Apple Photos album naming template with roll metadata,
 * gracefully collapsing empty tokens, empty parentheses, and redundant separators.
 */
export function formatApplePhotosAlbumName(
  template: string,
  values: ApplePhotosAlbumTokenValues
): string {
  const effectiveTemplate = template.trim() || "{roll}";
  const tokenMap: Record<string, string> = {
    roll: (values.roll ?? "").trim(),
    date: (values.date ?? "").trim(),
    film: (values.film ?? "").trim(),
    camera: (values.camera ?? "").trim(),
    lab: (values.lab ?? "").trim(),
  };

  let out = effectiveTemplate.replace(
    /\{(roll|date|film|camera|lab)\}/gi,
    (_, key: string) => tokenMap[key.toLowerCase()] ?? ""
  );

  // Clean up empty brackets/parentheses and repeated or dangling separators until stable
  let prev = "";
  while (out !== prev) {
    prev = out;
    out = out
      .replace(/\(\s*[-|·•/—–:,]*\s*\)/g, " ")
      .replace(/\[\s*[-|·•/—–:,]*\s*\]/g, " ")
      .replace(/（\s*[-|·•/—–:,]*\s*）/g, " ")
      .replace(/【\s*[-|·•/—–:,]*\s*】/g, " ")
      // Collapse consecutive separator pairs such as " -  - " or " |  · "
      .replace(/\s+([-|·•/—–])\s+(?=[-|·•/—–](?:\s|$))/g, " ")
      .replace(/\s*([-|·•/—–])\s*\1\s*/g, " $1 ")
      // Strip leading/trailing separators (with spaces)
      .replace(/^\s*[-|·•/—–:,]+\s*/, "")
      .replace(/\s*[-|·•/—–:,]+\s*$/, "")
      // Normalize runs of whitespace
      .replace(/\s{2,}/g, " ")
      .trim();

    // Unwrap lone outer parentheses if an adjacent token was empty (e.g. "(Olympus OM-10)")
    if (
      out.startsWith("(") &&
      out.endsWith(")") &&
      out.indexOf("(", 1) === -1 &&
      out.indexOf(")") === out.length - 1
    ) {
      out = out.slice(1, -1).trim();
    } else if (
      out.startsWith("（") &&
      out.endsWith("）") &&
      out.indexOf("（", 1) === -1 &&
      out.indexOf("）") === out.length - 1
    ) {
      out = out.slice(1, -1).trim();
    }
  }

  return out || tokenMap.roll || "Film Roll";
}

/**
 * Extracts roll metadata tokens for formatting the Apple Photos album title.
 */
export function extractRollAlbumTokenValues(
  roll: FilmRoll,
  rollDisplayTitle: string,
  stepSeconds: TimeIncrementStepSeconds
): ApplePhotosAlbumTokenValues {
  const pad = (n: number) => String(n).padStart(2, "0");
  let dateStr = "";
  const baseDt = roll.config.dateTime.baseDateTime.trim()
    ? parseLocalDateTime(roll.config.dateTime.baseDateTime)
    : null;
  if (baseDt) {
    dateStr = `${baseDt.getFullYear()}-${pad(baseDt.getMonth() + 1)}-${pad(
      baseDt.getDate()
    )}`;
  } else if (roll.frames.length > 0) {
    const resolved = resolveRollTimestamps(roll, stepSeconds);
    const firstExif = resolved.byPath[roll.frames[0].path]?.exifTimestamp;
    const firstParsed = firstExif ? parseLocalDateTime(firstExif) : null;
    if (firstParsed) {
      dateStr = `${firstParsed.getFullYear()}-${pad(
        firstParsed.getMonth() + 1
      )}-${pad(firstParsed.getDate())}`;
    }
  }

  const make = roll.config.make.value.trim();
  const model = roll.config.model.value.trim();
  let camera = "";
  if (make && model) {
    camera = model.toLowerCase().startsWith(make.toLowerCase())
      ? model
      : `${make} ${model}`;
  } else {
    camera = model || make;
  }

  return {
    roll: rollDisplayTitle.trim(),
    date: dateStr,
    film: roll.config.filmStock.value.trim(),
    camera,
    lab: roll.config.userComment.value.trim(),
  };
}

export type DateImprintOrder = "ymd" | "dmy";

export interface DateImprintMatch {
  path: string;
  detectedDate: string | null;
  rawText: string | null;
  error: string | null;
}

export interface DateImprintProgressEvent {
  completed: number;
  total: number;
  matched: number;
  currentFile: string;
}

/**
 * Applies an OCR-detected `YYYY-MM-DD` film imprint date to a frame while
 * keeping its existing time-of-day (or sequential step offset if unset).
 */
export function applyDetectedDatePreservingTime(
  detectedDateYmd: string,
  existingLocalInput: string | null | undefined,
  fallbackBaseDateTime: string,
  frameIndex: number,
  autoIncrement: boolean,
  stepSeconds: TimeIncrementStepSeconds
): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(detectedDateYmd.trim());
  if (!m) return existingLocalInput?.trim() || "";
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);

  let hours = 12;
  let minutes = 0;
  let seconds = 0;
  let includeSeconds = stepSeconds < 60;

  const existingParsed = existingLocalInput?.trim()
    ? parseLocalDateTime(existingLocalInput.trim())
    : null;
  const fallbackBaseParsed = fallbackBaseDateTime.trim()
    ? parseLocalDateTime(fallbackBaseDateTime.trim())
    : null;

  if (existingParsed) {
    hours = existingParsed.getHours();
    minutes = existingParsed.getMinutes();
    seconds = existingParsed.getSeconds();
    includeSeconds = includeSeconds || seconds !== 0;
  } else if (fallbackBaseParsed) {
    const offsetMs = autoIncrement ? frameIndex * stepSeconds * 1000 : 0;
    const seq = new Date(fallbackBaseParsed.getTime() + offsetMs);
    hours = seq.getHours();
    minutes = seq.getMinutes();
    seconds = seq.getSeconds();
    includeSeconds = includeSeconds || seconds !== 0;
  } else if (autoIncrement) {
    const baseNoon = new Date(year, month - 1, day, 12, 0, 0);
    const seq = new Date(baseNoon.getTime() + frameIndex * stepSeconds * 1000);
    hours = seq.getHours();
    minutes = seq.getMinutes();
    seconds = seq.getSeconds();
    includeSeconds = includeSeconds || seconds !== 0;
  }

  return formatDateToLocalInput(
    new Date(year, month - 1, day, hours, minutes, seconds),
    includeSeconds
  );
}

export function formatGpsCoordinates(lat: number, lng: number): string {
  const latRef = lat >= 0 ? "N" : "S";
  const lngRef = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latRef}, ${Math.abs(lng).toFixed(
    4
  )}° ${lngRef}`;
}

export function formatHeadingCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(normalized / 45) % 8;
  return `${Math.round(normalized)}° ${dirs[idx]}`;
}

export function resolveEffectiveAiProvider(
  prefs: Pick<
    AppPreferences,
    "aiProvider" | "aiGeminiMode" | "aiCloudflareMode"
  >
): EffectiveAiProviderId {
  if (prefs.aiProvider === "gemini") {
    if (prefs.aiGeminiMode === "vertex_api_key") return "vertex_api_key";
    if (prefs.aiGeminiMode === "vertex_project") return "vertex_project";
    return "gemini";
  }
  if (prefs.aiProvider === "cloudflare") {
    return prefs.aiCloudflareMode === "ai_gateway"
      ? "cloudflare_ai_gateway"
      : "cloudflare_workers_ai";
  }
  return prefs.aiProvider;
}

export function isAiLocationConfigured(
  prefs: AppPreferences,
  hasSavedKey: boolean
): boolean {
  const effective = resolveEffectiveAiProvider(prefs);
  if (effective === "vertex_project") {
    return (
      hasSavedKey &&
      prefs.aiVertexProjectId.trim().length > 0 &&
      prefs.aiVertexLocation.trim().length > 0
    );
  }
  if (effective === "cloudflare_workers_ai") {
    return hasSavedKey && prefs.aiCloudflareAccountId.trim().length > 0;
  }
  if (effective === "cloudflare_ai_gateway") {
    return (
      prefs.aiCloudflareAccountId.trim().length > 0 &&
      prefs.aiCloudflareGatewayId.trim().length > 0
    );
  }
  if (effective === "custom") {
    return (
      prefs.aiCustomBaseUrl.trim().length > 0 && prefs.aiModel.trim().length > 0
    );
  }
  return hasSavedKey;
}

const DEFAULT_C41_STATS: NegativeChannelStats = {
  rLow: 0.14,
  rHigh: 0.88,
  gLow: 0.09,
  gHigh: 0.56,
  bLow: 0.05,
  bHigh: 0.36,
  lLow: 0.08,
  lHigh: 0.88,
};

function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Computes per-channel median stats across a roll (returns null for loose photos or <2 samples).
 */
export function computeRollNegativeBaseStats(
  roll: FilmRoll
): NegativeChannelStats | null {
  if (roll.isLoose) return null;
  const statsList = roll.frames
    .map((f) => f.negativeHint?.channelStats)
    .filter((s): s is NegativeChannelStats => Boolean(s));
  if (statsList.length < 2) return null;
  return {
    rLow: medianOf(statsList.map((s) => s.rLow)),
    rHigh: medianOf(statsList.map((s) => s.rHigh)),
    gLow: medianOf(statsList.map((s) => s.gLow)),
    gHigh: medianOf(statsList.map((s) => s.gHigh)),
    bLow: medianOf(statsList.map((s) => s.bLow)),
    bHigh: medianOf(statsList.map((s) => s.bHigh)),
    lLow: medianOf(statsList.map((s) => s.lLow)),
    lHigh: medianOf(statsList.map((s) => s.lHigh)),
  };
}

export interface SvgNegativeFilterSpec {
  id: string;
  kind: "color" | "monochrome";
  rSlope: number;
  rIntercept: number;
  gSlope: number;
  gIntercept: number;
  bSlope: number;
  bIntercept: number;
}

function linearInvertParams(
  low: number,
  high: number
): { slope: number; intercept: number } {
  const span = Math.max(0.18, high - low);
  const slope = -0.96 / span;
  const intercept = 0.02 + (0.96 * high) / span;
  return { slope, intercept };
}

/**
 * Computes adaptive SVG `<feComponentTransfer>` linear inversion parameters.
 * Uses Hybrid blending (65% roll median / 35% frame high, 30% roll median / 70% frame low)
 * when both frame and roll stats exist; falls back to per-frame or static C-41 defaults.
 */
export function computeSvgNegativeFilterSpec(
  filterId: string,
  kind: "color" | "monochrome",
  frameStats?: NegativeChannelStats | null,
  rollMedianStats?: NegativeChannelStats | null
): SvgNegativeFilterSpec {
  let effective: NegativeChannelStats;
  if (frameStats && rollMedianStats) {
    effective = {
      rLow: 0.3 * rollMedianStats.rLow + 0.7 * frameStats.rLow,
      rHigh: 0.65 * rollMedianStats.rHigh + 0.35 * frameStats.rHigh,
      gLow: 0.3 * rollMedianStats.gLow + 0.7 * frameStats.gLow,
      gHigh: 0.65 * rollMedianStats.gHigh + 0.35 * frameStats.gHigh,
      bLow: 0.3 * rollMedianStats.bLow + 0.7 * frameStats.bLow,
      bHigh: 0.65 * rollMedianStats.bHigh + 0.35 * frameStats.bHigh,
      lLow: 0.3 * rollMedianStats.lLow + 0.7 * frameStats.lLow,
      lHigh: 0.65 * rollMedianStats.lHigh + 0.35 * frameStats.lHigh,
    };
  } else if (frameStats) {
    effective = frameStats;
  } else if (rollMedianStats) {
    effective = rollMedianStats;
  } else {
    effective = DEFAULT_C41_STATS;
  }

  if (kind === "monochrome") {
    const mono = linearInvertParams(effective.lLow, effective.lHigh);
    return {
      id: filterId,
      kind,
      rSlope: mono.slope,
      rIntercept: mono.intercept,
      gSlope: mono.slope,
      gIntercept: mono.intercept,
      bSlope: mono.slope,
      bIntercept: mono.intercept,
    };
  }

  const r = linearInvertParams(effective.rLow, effective.rHigh);
  const g = linearInvertParams(effective.gLow, effective.gHigh);
  const b = linearInvertParams(effective.bLow, effective.bHigh);
  return {
    id: filterId,
    kind,
    rSlope: r.slope,
    rIntercept: r.intercept,
    gSlope: g.slope,
    gIntercept: g.intercept,
    bSlope: b.slope,
    bIntercept: b.intercept,
  };
}

export function isMonochromeFilmStock(
  filmStock: string,
  catalogFilms?: CatalogFilm[]
): boolean {
  const clean = filmStock.trim();
  if (!clean) return false;
  const lower = clean.toLowerCase();
  if (catalogFilms && catalogFilms.length > 0) {
    const matched = catalogFilms.find(
      (f) => f.name.trim().toLowerCase() === lower
    );
    if (matched) {
      const proc = matched.process.trim().toLowerCase();
      const grp = matched.group.trim().toLowerCase();
      if (
        proc.includes("b&w") ||
        proc.includes("bw") ||
        proc.includes("black") ||
        proc.includes("mono") ||
        grp.includes("b&w") ||
        grp.includes("black")
      ) {
        return true;
      }
      if (proc.includes("c-41") || proc.includes("ecn") || proc.includes("e-6")) {
        return false;
      }
    }
  }
  return (
    lower.includes("hp5") ||
    lower.includes("fp4") ||
    lower.includes("delta") ||
    lower.includes("tri-x") ||
    lower.includes("t-max") ||
    lower.includes("kentmere") ||
    lower.includes("fomapan") ||
    lower.includes("acros") ||
    lower.includes("pan f") ||
    lower.includes("double-x") ||
    lower.includes("b&w") ||
    lower.includes("monochrome")
  );
}

export interface ResolvedFrameNegativePreview {
  isInverted: boolean;
  kind: "color" | "monochrome";
  source: "frame" | "roll" | "none";
}

/**
 * Resolves the thumbnail-only adaptive SVG negative preview state.
 * STRICTLY OPT-IN: in "auto" mode, never inverts unless the user explicitly accepted the prompt.
 */
export function resolveFrameNegativePreview(
  frame: ImageItem,
  roll: FilmRoll,
  catalogFilms?: CatalogFilm[]
): ResolvedFrameNegativePreview {
  const frameColor = frame.negativeColorOverride ?? null;
  const rollColor = roll.negativeColorMode ?? "auto";
  const hintKind = frame.negativeHint?.kind;

  let resolvedKind: "color" | "monochrome";
  if (frameColor === "color" || frameColor === "monochrome") {
    resolvedKind = frameColor;
  } else if (rollColor === "color" || rollColor === "monochrome") {
    resolvedKind = rollColor;
  } else if (hintKind === "monochrome" || hintKind === "color") {
    resolvedKind = hintKind;
  } else if (isMonochromeFilmStock(roll.config.filmStock.value, catalogFilms)) {
    resolvedKind = "monochrome";
  } else {
    resolvedKind = "color";
  }

  const frameOverride = frame.negativePreviewOverride ?? null;
  if (frameOverride === "inverted") {
    return { isInverted: true, kind: resolvedKind, source: "frame" };
  }
  if (frameOverride === "original") {
    return { isInverted: false, kind: resolvedKind, source: "frame" };
  }

  const rollMode = roll.negativePreviewMode ?? "auto";
  if (rollMode === "inverted") {
    return { isInverted: true, kind: resolvedKind, source: "roll" };
  }
  if (rollMode === "original") {
    return { isInverted: false, kind: resolvedKind, source: "roll" };
  }

  // "auto": strictly opt-in — only invert flagged negatives after explicit user opt-in.
  if (
    roll.negativePromptAccepted === true &&
    frame.negativeHint?.isLikelyNegative === true
  ) {
    return { isInverted: true, kind: resolvedKind, source: "roll" };
  }

  return { isInverted: false, kind: resolvedKind, source: "none" };
}

export interface RollNegativeDetectionSummary {
  flaggedCount: number;
  totalCount: number;
  isRollFlagged: boolean;
  shouldShowPrompt: boolean;
  activeInvertedCount: number;
}

export function summarizeRollNegativeDetection(
  roll: FilmRoll,
  catalogFilms?: CatalogFilm[]
): RollNegativeDetectionSummary {
  const totalCount = roll.frames.length;
  let flaggedCount = 0;
  let activeInvertedCount = 0;

  for (const frame of roll.frames) {
    if (frame.negativeHint?.isLikelyNegative === true) {
      flaggedCount += 1;
    }
    if (resolveFrameNegativePreview(frame, roll, catalogFilms).isInverted) {
      activeInvertedCount += 1;
    }
  }

  const isRollFlagged = totalCount > 0 && flaggedCount * 2 > totalCount;
  const rollMode = roll.negativePreviewMode ?? "auto";
  const shouldShowPrompt =
    isRollFlagged &&
    rollMode === "auto" &&
    !roll.negativePromptAccepted &&
    !roll.negativePromptDismissed;

  return {
    flaggedCount,
    totalCount,
    isRollFlagged,
    shouldShowPrompt,
    activeInvertedCount,
  };
}
