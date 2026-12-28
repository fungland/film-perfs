import { getVersion } from "@tauri-apps/api/app";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { open, save } from "@tauri-apps/plugin-dialog";
import { normalizeExifOrientation } from "../utils/orientation";
import { getAppPlatform, isMacPlatform } from "../utils/platform";
import {
  type AddCustomGearInput,
  type AppMetadata,
  type ApplePhotosImportResult,
  type ApplePhotosPermissionStatus,
  type AppSettings,
  type BatchProgressEvent,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type CatalogSyncResult,
  createDefaultRollExifConfig,
  type CustomExportTargetPaths,
  type CustomGearCategory,
  type CustomGearMutationResult,
  type CustomGearStore,
  type DiagnosticInfo,
  type ExifPreset,
  type ExportedRollFiles,
  type ExportMetadataPayload,
  type ExportPreferences,
  type ExportTargetId,
  type ExportTargetStatus,
  type ExternalExportTargetId,
  extractLensOpticsFromModel,
  type GDriveDownloadProgress,
  type GearCatalog,
  getBundledDefaultCatalog,
  getDefaultExportTargets,
  type ImageItem,
  type ImportedRollGroup,
  type RollExportInput,
  type RollExportSummary,
  sanitizeDiagnosticText,
} from "../types/exif";

const BROWSER_PRESETS_KEY = "perfs_film_presets_v1";
const LAST_OUTPUT_DIR_KEY = "perfs_last_output_dir_v1";
const BROWSER_CATALOG_CACHE_KEY = "perfs_gear_catalog_cache_v2";
const BROWSER_CUSTOM_GEAR_KEY = "perfs_custom_gear_v1";

interface BrowserCustomGearStore {
  cameras: CatalogCamera[];
  lenses: CatalogLens[];
  films: CatalogFilm[];
}

function readBrowserCustomGear(): BrowserCustomGearStore {
  const raw = localStorage.getItem(BROWSER_CUSTOM_GEAR_KEY);
  if (!raw) return { cameras: [], lenses: [], films: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<BrowserCustomGearStore>;
    return {
      cameras: parsed.cameras ?? [],
      lenses: parsed.lenses ?? [],
      films: parsed.films ?? [],
    };
  } catch {
    return { cameras: [], lenses: [], films: [] };
  }
}

function overlayBrowserCustomGear(base: GearCatalog): GearCatalog {
  const custom = readBrowserCustomGear();
  const cameras = [...base.cameras];
  const lenses = [...base.lenses];
  const films = [...base.films];

  for (const cam of custom.cameras) {
    const idx = cameras.findIndex(
      (c) =>
        c.make.trim().toLowerCase() === cam.make.trim().toLowerCase() &&
        c.model.trim().toLowerCase() === cam.model.trim().toLowerCase()
    );
    if (idx >= 0) {
      cameras[idx] = { ...cameras[idx], ...cam };
    } else {
      cameras.push(cam);
    }
  }

  for (const lens of custom.lenses) {
    const idx = lenses.findIndex(
      (l) =>
        l.make.trim().toLowerCase() === lens.make.trim().toLowerCase() &&
        l.model.trim().toLowerCase() === lens.model.trim().toLowerCase()
    );
    if (idx >= 0) {
      lenses[idx] = { ...lenses[idx], ...lens };
    } else {
      lenses.push(lens);
    }
  }

  for (const film of custom.films) {
    const idx = films.findIndex(
      (f) => f.name.trim().toLowerCase() === film.name.trim().toLowerCase()
    );
    if (idx >= 0) {
      films[idx] = { ...films[idx], ...film };
    } else {
      films.push(film);
    }
  }

  return { ...base, cameras, lenses, films };
}

export const runningInTauri = (): boolean => isTauri();

export function isMacOSPlatform(): boolean {
  return isMacPlatform();
}

function svgFilmFrameThumb(
  c1: string,
  c2: string,
  accent: string,
  frameNum: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="108" viewBox="0 0 160 108">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="160" height="108" rx="6" fill="#18181b"/>
    <rect x="6" y="12" width="148" height="84" rx="4" fill="url(#g)"/>
    <circle cx="122" cy="34" r="12" fill="${accent}" fill-opacity="0.88"/>
    <path d="M6 82 L48 52 L88 76 L120 58 L154 82 L154 96 L6 96 Z" fill="rgba(9,9,11,0.46)"/>
    <text x="12" y="90" fill="rgba(255,255,255,0.9)" font-family="ui-monospace, SFMono-Regular, monospace" font-size="10" font-weight="700">${frameNum}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildDemoFrame(
  folder: string,
  fileName: string,
  c1: string,
  c2: string,
  accent: string,
  frameBadge: string,
  hasGps = false
): ImageItem {
  return {
    path: `/Users/photographer/LabScans/${folder}/${fileName}`,
    fileName,
    fileSize: 16_420_800,
    dimensions: [5444, 3648],
    thumbnail: svgFilmFrameThumb(c1, c2, accent, frameBadge),
    originalOrientation: 1,
    targetOrientation: 1,
    error: null,
    exif: {
      make: "NORITSU KOKI",
      model: "EZ Controller / HS-1800",
      lensMake: null,
      lensModel: null,
      focalLength: null,
      fNumber: null,
      exposureTime: null,
      iso: null,
      dateTimeOriginal: "2026:12:04 18:12:00",
      createDate: "2026:12:04 18:12:00",
      userComment: null,
      imageDescription: null,
      orientation: 1,
      hasGps,
      gpsSummary: hasGps ? "Scanner Lab Location Tag" : null,
      rawTags: [
        { group: "IFD0", name: "Make", value: "NORITSU KOKI" },
        { group: "IFD0", name: "Model", value: "EZ Controller / HS-1800" },
        { group: "ExifIFD", name: "DateTimeOriginal", value: "2026:12:04 18:12:00" },
      ],
    },
  };
}

export function getBrowserDemoRollGroups(): ImportedRollGroup[] {
  return [
    {
      folderPath: "/Users/photographer/LabScans/Roll_01_Portra400",
      folderName: "Roll_01_Portra400",
      isLoose: false,
      frames: [
        buildDemoFrame("Roll_01_Portra400", "0001.JPG", "#9a3412", "#d97706", "#fef08a", "01A", true),
        buildDemoFrame("Roll_01_Portra400", "0002.JPG", "#7c2d12", "#b45309", "#fde68a", "02A"),
        buildDemoFrame("Roll_01_Portra400", "0003.JPG", "#1e3a8a", "#0f766e", "#fcd34d", "03A"),
        buildDemoFrame("Roll_01_Portra400", "0004.JPG", "#312e81", "#be185d", "#fde047", "04A"),
        buildDemoFrame("Roll_01_Portra400", "0005.JPG", "#14532d", "#0d9488", "#fef08a", "05A"),
      ],
    },
    {
      folderPath: "/Users/photographer/LabScans/Roll_02_FujiJapan400",
      folderName: "Roll_02_FujiJapan400",
      isLoose: false,
      frames: [
        buildDemoFrame("Roll_02_FujiJapan400", "0001.JPG", "#065f46", "#0284c7", "#bbf7d0", "01"),
        buildDemoFrame("Roll_02_FujiJapan400", "0002.JPG", "#0f766e", "#2563eb", "#a7f3d0", "02"),
        buildDemoFrame("Roll_02_FujiJapan400", "0003.JPG", "#1e40af", "#0891b2", "#fde68a", "03"),
        buildDemoFrame("Roll_02_FujiJapan400", "0004.JPG", "#115e59", "#4f46e5", "#d9f99d", "04"),
      ],
    },
    {
      folderPath: "/Users/photographer/LabScans/Roll_03_Cinestill800T",
      folderName: "Roll_03_Cinestill800T",
      isLoose: false,
      frames: [
        buildDemoFrame("Roll_03_Cinestill800T", "0001.TIF", "#0f172a", "#7f1d1d", "#f87171", "01T"),
        buildDemoFrame("Roll_03_Cinestill800T", "0002.TIF", "#1e1b4b", "#991b1b", "#fb923c", "02T"),
        buildDemoFrame("Roll_03_Cinestill800T", "0003.TIF", "#172554", "#be123c", "#fca5a5", "03T"),
      ],
    },
  ];
}

export function getBrowserDemoLooseRoll(): ImportedRollGroup[] {
  return [
    {
      folderPath: null,
      folderName: "Roll 1 (Loose Files)",
      isLoose: true,
      frames: [
        buildDemoFrame("Loose", "Scan_Frame_01.JPG", "#3f3f46", "#18181b", "#e4e4e7", "L01"),
        buildDemoFrame("Loose", "Scan_Frame_02.JPG", "#52525b", "#27272a", "#f4f4f5", "L02"),
      ],
    },
  ];
}

function getDefaultFilmPresets(): ExifPreset[] {
  const leicaPortra = createDefaultRollExifConfig();
  leicaPortra.make = { enabled: true, value: "Leica" };
  leicaPortra.model = { enabled: true, value: "M6 TTL" };
  leicaPortra.lensMake = { enabled: true, value: "Leica" };
  leicaPortra.lensModel = { enabled: true, value: "Summicron-M 35mm f/2 ASPH" };
  leicaPortra.focalLength = { enabled: true, value: 35 };
  leicaPortra.filmStock = { enabled: true, value: "Kodak Portra 400" };
  leicaPortra.iso = { enabled: true, value: 400 };

  const nikonFuji = createDefaultRollExifConfig();
  nikonFuji.make = { enabled: true, value: "Nikon" };
  nikonFuji.model = { enabled: true, value: "FM3A" };
  nikonFuji.lensMake = { enabled: true, value: "Nikon" };
  nikonFuji.lensModel = { enabled: true, value: "AI-S Nikkor 50mm f/1.4" };
  nikonFuji.focalLength = { enabled: true, value: 50 };
  nikonFuji.filmStock = { enabled: true, value: "Fujifilm Japan 400" };
  nikonFuji.iso = { enabled: true, value: 400 };

  return [
    {
      id: "preset-leica-m6-portra",
      name: "Leica M6 + 35mm Summicron + Portra 400",
      createdAt: "2026-12-05T09:00:00Z",
      config: leicaPortra,
    },
    {
      id: "preset-nikon-fm3a-fuji400",
      name: "Nikon FM3A + 50mm f/1.4 + Fujifilm Japan 400",
      createdAt: "2026-12-05T09:15:00Z",
      config: nikonFuji,
    },
  ];
}

export async function getAppMetadataCommand(): Promise<AppMetadata> {
  if (!isTauri()) {
    return {
      version: typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0",
      buildNumber:
        typeof __APP_BUILD_NUMBER__ !== "undefined" ? __APP_BUILD_NUMBER__ : "1",
    };
  }
  const [meta, runtimeVersion] = await Promise.all([
    invoke<AppMetadata>("get_app_metadata"),
    getVersion().catch(() => null),
  ]);
  return {
    version: runtimeVersion || meta.version,
    buildNumber: meta.buildNumber,
  };
}

function mergeBrowserSeedAndCache(
  seed: GearCatalog,
  cached: GearCatalog
): GearCatalog {
  const cameras = [...seed.cameras];
  for (const cam of cached.cameras ?? []) {
    const exists = cameras.some(
      (c) =>
        c.make.trim().toLowerCase() === cam.make.trim().toLowerCase() &&
        c.model.trim().toLowerCase() === cam.model.trim().toLowerCase()
    );
    if (!exists) cameras.push(cam);
  }

  const lenses = [...seed.lenses];
  for (const lens of cached.lenses ?? []) {
    const exists = lenses.some(
      (l) =>
        l.make.trim().toLowerCase() === lens.make.trim().toLowerCase() &&
        l.model.trim().toLowerCase() === lens.model.trim().toLowerCase()
    );
    if (!exists) lenses.push(lens);
  }

  const films = [...seed.films];
  for (const film of cached.films ?? []) {
    const exists = films.some(
      (f) => f.name.trim().toLowerCase() === film.name.trim().toLowerCase()
    );
    if (!exists) films.push(film);
  }

  return {
    version: seed.version,
    lastSyncedAt: cached.lastSyncedAt ?? seed.lastSyncedAt,
    cameras,
    lenses,
    films,
  };
}

export async function loadGearCatalogCommand(): Promise<GearCatalog> {
  if (!isTauri()) {
    const seed = getBundledDefaultCatalog();
    const cached = localStorage.getItem(BROWSER_CATALOG_CACHE_KEY);
    if (cached) {
      try {
        const merged = mergeBrowserSeedAndCache(
          seed,
          JSON.parse(cached) as GearCatalog
        );
        return overlayBrowserCustomGear(merged);
      } catch {
        // Fall through to bundled default
      }
    }
    return overlayBrowserCustomGear(seed);
  }
  try {
    return await invoke<GearCatalog>("load_gear_catalog");
  } catch {
    return getBundledDefaultCatalog();
  }
}

export async function syncGearCatalogCommand(): Promise<CatalogSyncResult> {
  if (!isTauri()) {
    const base = getBundledDefaultCatalog();
    const updatedBase: GearCatalog = {
      ...base,
      lastSyncedAt: new Date().toISOString(),
    };
    localStorage.setItem(BROWSER_CATALOG_CACHE_KEY, JSON.stringify(updatedBase));
    return {
      catalog: overlayBrowserCustomGear(updatedBase),
      synced: true,
      addedCameras: 0,
      addedLenses: 0,
      addedFilms: 0,
      statusMessage: "Catalog verified (offline seed ready)",
    };
  }
  try {
    return await invoke<CatalogSyncResult>("sync_gear_catalog");
  } catch {
    return {
      catalog: getBundledDefaultCatalog(),
      synced: false,
      addedCameras: 0,
      addedLenses: 0,
      addedFilms: 0,
      statusMessage: "Offline — using local gear catalog",
    };
  }
}

export async function addCustomGearItemCommand(
  input: AddCustomGearInput
): Promise<GearCatalog> {
  const cleanModel = input.model.trim();
  const cleanMake = input.make.trim() || "Custom";

  if (!isTauri()) {
    const store = readBrowserCustomGear();
    if (input.category === "camera") {
      const idx = store.cameras.findIndex(
        (c) =>
          c.make.toLowerCase() === cleanMake.toLowerCase() &&
          c.model.toLowerCase() === cleanModel.toLowerCase()
      );
      if (idx < 0) {
        store.cameras.push({
          make: cleanMake,
          model: cleanModel,
          format: "Custom",
        });
      }
    } else if (input.category === "lens") {
      const parsed = extractLensOpticsFromModel(
        cleanModel,
        input.focalLength,
        input.aperture
      );
      const idx = store.lenses.findIndex(
        (l) =>
          l.make.toLowerCase() === cleanMake.toLowerCase() &&
          l.model.toLowerCase() === cleanModel.toLowerCase()
      );
      if (idx >= 0) {
        store.lenses[idx] = {
          ...store.lenses[idx],
          focalLength: parsed.focalLength ?? store.lenses[idx].focalLength,
          maxAperture: parsed.maxAperture ?? store.lenses[idx].maxAperture,
        };
      } else {
        store.lenses.push({
          group: cleanMake,
          make: cleanMake,
          model: cleanModel,
          focalLength: parsed.focalLength,
          maxAperture: parsed.maxAperture,
        });
      }
    } else {
      const resolvedIso = input.iso && input.iso > 0 ? input.iso : 400;
      const idx = store.films.findIndex(
        (f) => f.name.toLowerCase() === cleanModel.toLowerCase()
      );
      if (idx >= 0) {
        store.films[idx] = { ...store.films[idx], iso: resolvedIso };
      } else {
        store.films.push({
          group: `${cleanMake} · Custom`,
          brand: cleanMake,
          name: cleanModel,
          iso: resolvedIso,
          process: "Custom",
        });
      }
    }
    localStorage.setItem(BROWSER_CUSTOM_GEAR_KEY, JSON.stringify(store));
    return loadGearCatalogCommand();
  }

  return invoke<GearCatalog>("add_custom_gear_item", {
    category: input.category,
    make: cleanMake,
    model: cleanModel,
    focalLength: input.focalLength ?? null,
    aperture: input.aperture ?? null,
    iso: input.iso ?? null,
  });
}

const SAMPLE_CUSTOM_GEAR: CustomGearStore = {
  cameras: [
    {
      make: "Nikon",
      model: "S3 Year 2000 Millennium",
      format: "35mm",
    },
  ],
  lenses: [
    {
      group: "Thypoch",
      make: "Thypoch",
      model: "Simera 35mm f/1.4",
      focalLength: 35,
      maxAperture: 1.4,
    },
  ],
  films: [
    {
      group: "Kodak · Custom",
      brand: "Kodak",
      name: "Kodak Aerocolor IV 2460",
      iso: 125,
      process: "C-41",
    },
  ],
};

export async function getCustomGearCommand(): Promise<CustomGearStore> {
  if (!isTauri()) {
    return readBrowserCustomGear();
  }
  return invoke<CustomGearStore>("get_custom_gear");
}

export async function deleteCustomGearItemCommand(
  category: CustomGearCategory,
  make: string,
  model: string
): Promise<CustomGearMutationResult> {
  if (!isTauri()) {
    const store = readBrowserCustomGear();
    const mk = make.trim().toLowerCase();
    const md = model.trim().toLowerCase();
    if (category === "camera") {
      store.cameras = store.cameras.filter(
        (c) =>
          !(
            c.make.trim().toLowerCase() === mk &&
            c.model.trim().toLowerCase() === md
          )
      );
    } else if (category === "lens") {
      store.lenses = store.lenses.filter(
        (l) =>
          !(
            l.make.trim().toLowerCase() === mk &&
            l.model.trim().toLowerCase() === md
          )
      );
    } else {
      store.films = store.films.filter(
        (f) => f.name.trim().toLowerCase() !== md
      );
    }
    localStorage.setItem(BROWSER_CUSTOM_GEAR_KEY, JSON.stringify(store));
    const catalog = await loadGearCatalogCommand();
    return { customGear: store, catalog };
  }

  return invoke<CustomGearMutationResult>("delete_custom_gear_item", {
    category,
    make,
    model,
  });
}

export async function saveSampleCustomGearJsonCommand(): Promise<
  string | null
> {
  if (!isTauri()) {
    const pretty = JSON.stringify(SAMPLE_CUSTOM_GEAR, null, 2) + "\n";
    const blob = new Blob([pretty], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_custom_gear.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return "sample_custom_gear.json";
  }

  const destPath = await save({
    defaultPath: "sample_custom_gear.json",
    title: "Save Sample Custom Gear JSON",
    filters: [{ name: "JSON", extensions: ["json"] }],
  });
  if (!destPath) return null;
  await invoke("save_sample_custom_gear_json", { destPath });
  return destPath;
}

export async function openDatabaseFolderCommand(): Promise<string> {
  if (!isTauri()) {
    return "~/Library/Application Support/com.fungland.film-perfs";
  }
  return invoke<string>("open_database_folder");
}

export async function openExternalUrlCommand(url: string): Promise<void> {
  if (!isTauri()) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  await invoke("open_external_url", { url });
}

export async function getDiagnosticInfoCommand(
  recentError?: string | null
): Promise<DiagnosticInfo> {
  if (!isTauri()) {
    const bundled = getBundledDefaultCatalog();
    const custom = readBrowserCustomGear();
    const merged = await loadGearCatalogCommand();
    const sanitized = recentError ? sanitizeDiagnosticText(recentError) : "";
    return {
      appVersion:
        typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0",
      buildNumber:
        typeof __APP_BUILD_NUMBER__ !== "undefined" ? __APP_BUILD_NUMBER__ : "1",
      osPlatform: getAppPlatform(),
      osVersion: "browser",
      cpuArch: "unknown",
      catalogStats: {
        bundledCameras: bundled.cameras.length,
        bundledLenses: bundled.lenses.length,
        bundledFilms: bundled.films.length,
        syncedCameras: Math.max(
          0,
          merged.cameras.length - bundled.cameras.length - custom.cameras.length
        ),
        syncedLenses: Math.max(
          0,
          merged.lenses.length - bundled.lenses.length - custom.lenses.length
        ),
        syncedFilms: Math.max(
          0,
          merged.films.length - bundled.films.length - custom.films.length
        ),
        customCameras: custom.cameras.length,
        customLenses: custom.lenses.length,
        customFilms: custom.films.length,
      },
      sanitizedError: sanitized || null,
    };
  }

  return invoke<DiagnosticInfo>("get_diagnostic_info", {
    recentError: recentError ?? null,
  });
}

export async function loadInitialOutputDir(): Promise<string> {
  const cachedLocal = localStorage.getItem(LAST_OUTPUT_DIR_KEY) ?? "";
  if (!isTauri()) {
    return cachedLocal || "/Users/photographer/Exports/Perfs_Archive";
  }
  try {
    const settings = await invoke<AppSettings>("get_app_settings");
    if (settings.lastOutputDir) {
      localStorage.setItem(LAST_OUTPUT_DIR_KEY, settings.lastOutputDir);
      return settings.lastOutputDir;
    }
  } catch {
    // Fallback to localStorage if settings.json doesn't exist yet
  }
  return cachedLocal;
}

export async function persistOutputDir(outputDir: string): Promise<void> {
  localStorage.setItem(LAST_OUTPUT_DIR_KEY, outputDir);
  if (isTauri()) {
    await invoke("save_app_settings", {
      settings: { lastOutputDir: outputDir },
    });
  }
}

export async function pickRollFolders(): Promise<string[]> {
  if (!isTauri()) {
    return ["__BROWSER_DEMO_FOLDERS__"];
  }
  const selected = await open({
    directory: true,
    multiple: true,
    title: "Select Film Roll Folder(s)",
  });
  if (!selected) return [];
  return Array.isArray(selected) ? selected : [selected];
}

export async function pickLoosePhotos(): Promise<string[]> {
  if (!isTauri()) {
    return ["__BROWSER_DEMO_LOOSE__"];
  }
  const selected = await open({
    directory: false,
    multiple: true,
    title: "Select Film Scans or ZIP Archives",
    filters: [
      {
        name: "Film Scans & ZIP Archives",
        extensions: ["jpg", "jpeg", "tif", "tiff", "webp", "png", "dng", "zip"],
      },
    ],
  });
  if (!selected) return [];
  return Array.isArray(selected) ? selected : [selected];
}

export async function pickBaseOutputFolder(currentDir?: string): Promise<string | null> {
  if (!isTauri()) {
    const next = "/Users/photographer/Exports/Perfs_Archive_2026";
    localStorage.setItem(LAST_OUTPUT_DIR_KEY, next);
    return next;
  }
  const selected = await open({
    directory: true,
    multiple: false,
    defaultPath: currentDir || undefined,
    title: "Select Base Output Folder for Exported Rolls",
  });
  if (!selected || Array.isArray(selected)) return null;
  await persistOutputDir(selected);
  return selected;
}

export async function importPathsIntoRollsCommand(
  paths: string[]
): Promise<ImportedRollGroup[]> {
  if (!isTauri()) {
    if (paths.includes("__BROWSER_DEMO_LOOSE__")) {
      return getBrowserDemoLooseRoll();
    }
    return getBrowserDemoRollGroups();
  }
  const groups = await invoke<ImportedRollGroup[]>("import_paths_into_rolls", {
    paths,
  });
  return groups.map((group) => ({
    ...group,
    frames: group.frames.map((frame) => {
      const originalOrientation = normalizeExifOrientation(
        frame.originalOrientation ?? frame.exif?.orientation
      );
      return {
        ...frame,
        originalOrientation,
        targetOrientation: normalizeExifOrientation(
          frame.targetOrientation ?? originalOrientation
        ),
      };
    }),
  }));
}

export async function exportRollsCommand(
  baseOutputDir: string,
  rolls: RollExportInput[],
  exportPreferences?: ExportPreferences,
  onBrowserProgress?: (evt: BatchProgressEvent) => void
): Promise<RollExportSummary> {
  localStorage.setItem(LAST_OUTPUT_DIR_KEY, baseOutputDir);
  const createSubfolders = exportPreferences?.createRollSubfolders ?? true;

  if (!isTauri()) {
    const totalFrames = rolls.reduce((acc, r) => acc + r.framePaths.length, 0);
    let completed = 0;
    const rollSubfolders: string[] = [];
    const exportedRolls: ExportedRollFiles[] = [];
    const baseClean = baseOutputDir.replace(/[\\/]+$/, "");

    for (const r of rolls) {
      const rollOutDir = createSubfolders
        ? `${baseClean}/${r.folderName}`
        : baseClean;
      if (createSubfolders) {
        rollSubfolders.push(rollOutDir);
      }
      const exportedPaths: string[] = [];
      for (const fp of r.framePaths) {
        await new Promise((res) => setTimeout(res, 35));
        completed++;
        const fileName = fp.split(/[\\/]/).pop() ?? fp;
        exportedPaths.push(`${rollOutDir}/${fileName}`);
        onBrowserProgress?.({
          phase: "exporting",
          completed,
          total: totalFrames,
          currentFile: fileName,
        });
      }
      exportedRolls.push({
        rollId: r.rollId,
        rollName: r.folderName,
        exportedPaths,
      });
    }

    return {
      rollsProcessed: rolls.length,
      totalFrames,
      succeededFrames: totalFrames,
      failedFrames: 0,
      outputDir: baseOutputDir,
      rollSubfolders,
      exportedRolls,
      failures: [],
    };
  }

  return invoke<RollExportSummary>("export_rolls", {
    baseOutputDir,
    rolls,
    exportPreferences: exportPreferences ?? null,
  });
}

export async function revealInFinderCommand(path: string): Promise<void> {
  if (!isTauri()) {
    return;
  }
  await invoke("reveal_in_finder", { path });
}

export async function revealInFileManagerCommand(path: string): Promise<void> {
  if (!isTauri()) {
    return;
  }
  await invoke("reveal_in_file_manager", { path });
}

export async function detectExportTargetsCommand(
  customPaths?: CustomExportTargetPaths
): Promise<ExportTargetStatus[]> {
  const cleanedEntries = Object.entries(customPaths ?? {})
    .map(([k, v]) => [k, typeof v === "string" ? v.trim() : ""] as const)
    .filter(([, v]) => v.length > 0);
  const cleanedMap =
    cleanedEntries.length > 0
      ? Object.fromEntries(cleanedEntries)
      : null;

  if (!isTauri()) {
    return getDefaultExportTargets(
      cleanedMap ? (cleanedMap as CustomExportTargetPaths) : undefined
    );
  }

  return invoke<ExportTargetStatus[]>("detect_export_targets", {
    customPaths: cleanedMap,
  });
}

export async function writeXmpSidecarCommand(
  imagePath: string,
  metadata: ExportMetadataPayload,
  targetId?: ExportTargetId
): Promise<string> {
  if (!isTauri()) {
    return targetId === "darktable"
      ? `${imagePath}.xmp`
      : imagePath.replace(/\.[^./\\]+$/, ".xmp");
  }
  return invoke<string>("write_xmp_sidecar", {
    imagePath,
    metadata,
    targetId: targetId ?? null,
  });
}

export async function launchExportTargetCommand(
  targetId: ExportTargetId,
  outputDir: string,
  filePaths: string[],
  customPath?: string | null
): Promise<void> {
  if (!isTauri()) {
    return;
  }
  await invoke("launch_export_target", {
    targetId,
    outputDir,
    filePaths,
    customPath: customPath?.trim() || null,
  });
}

export async function pickExportTargetApp(
  targetId: ExternalExportTargetId
): Promise<string | null> {
  const labelMap: Record<ExternalExportTargetId, string> = {
    lightroom_classic: "Adobe Lightroom Classic",
    lightroom: "Adobe Lightroom",
    darktable: "Darktable",
  };
  const label = labelMap[targetId];
  const platform = getAppPlatform();

  if (!isTauri()) {
    if (platform === "windows") {
      return `C:\\Program Files\\${label}\\app.exe`;
    }
    return `/Applications/${label}.app`;
  }

  const selected = await open({
    directory: false,
    multiple: false,
    defaultPath: platform === "macos" ? "/Applications" : undefined,
    title: `Locate ${label}`,
    filters:
      platform === "windows"
        ? [{ name: "Executable", extensions: ["exe"] }]
        : undefined,
  });
  if (!selected || Array.isArray(selected)) return null;
  return selected;
}

export async function listPresetsCommand(): Promise<ExifPreset[]> {
  if (!isTauri()) {
    const raw = localStorage.getItem(BROWSER_PRESETS_KEY);
    if (!raw) {
      const defaults = getDefaultFilmPresets();
      localStorage.setItem(BROWSER_PRESETS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    try {
      return JSON.parse(raw) as ExifPreset[];
    } catch {
      return getDefaultFilmPresets();
    }
  }
  const loaded = await invoke<ExifPreset[]>("list_presets");
  return loaded;
}

export async function savePresetCommand(preset: ExifPreset): Promise<ExifPreset[]> {
  if (!isTauri()) {
    const current = await listPresetsCommand();
    const idx = current.findIndex(
      (p) => p.id === preset.id || p.name.toLowerCase() === preset.name.toLowerCase()
    );
    const next = [...current];
    if (idx >= 0) {
      next[idx] = preset;
    } else {
      next.push(preset);
    }
    localStorage.setItem(BROWSER_PRESETS_KEY, JSON.stringify(next));
    return next;
  }
  return invoke<ExifPreset[]>("save_preset", { preset });
}

export async function deletePresetCommand(presetId: string): Promise<ExifPreset[]> {
  if (!isTauri()) {
    const current = await listPresetsCommand();
    const next = current.filter((p) => p.id !== presetId);
    localStorage.setItem(BROWSER_PRESETS_KEY, JSON.stringify(next));
    return next;
  }
  return invoke<ExifPreset[]>("delete_preset", { presetId });
}

export async function subscribeBatchProgress(
  onProgress: (event: BatchProgressEvent) => void
): Promise<UnlistenFn> {
  if (!isTauri()) {
    return () => {};
  }
  return listen<BatchProgressEvent>("batch-progress", (evt) => {
    onProgress(evt.payload);
  });
}

export async function subscribeNativeFileDrop(handlers: {
  onDragHover: (hovering: boolean) => void;
  onDropPaths: (paths: string[]) => void;
}): Promise<UnlistenFn> {
  if (!isTauri()) {
    return () => {};
  }
  return getCurrentWebview().onDragDropEvent((event) => {
    if (event.payload.type === "enter" || event.payload.type === "over") {
      handlers.onDragHover(true);
    } else if (event.payload.type === "leave") {
      handlers.onDragHover(false);
    } else if (event.payload.type === "drop") {
      handlers.onDragHover(false);
      if (event.payload.paths.length > 0) {
        handlers.onDropPaths(event.payload.paths);
      }
    }
  });
}

export async function takeOpenedPathsCommand(): Promise<string[]> {
  if (!isTauri()) {
    return [];
  }
  return invoke<string[]>("take_opened_paths");
}

export async function subscribeFilesOpened(
  onPaths: (paths: string[]) => void
): Promise<UnlistenFn> {
  if (!isTauri()) {
    return () => {};
  }
  return listen<string[]>("files-opened", (evt) => {
    if (Array.isArray(evt.payload) && evt.payload.length > 0) {
      onPaths(evt.payload);
    }
  });
}

export async function getDefaultGDriveImportDirCommand(): Promise<string> {
  if (!isTauri()) {
    return "~/Pictures/Perfs Imports";
  }
  return invoke<string>("get_default_gdrive_import_dir");
}

export async function pickGDriveImportFolder(
  currentDir?: string
): Promise<string | null> {
  if (!isTauri()) {
    return "/Users/photographer/Pictures/Perfs Imports";
  }
  const selected = await open({
    directory: true,
    multiple: false,
    defaultPath: currentDir || undefined,
    title: "Select Cloud Import Folder",
  });
  if (!selected || Array.isArray(selected)) return null;
  return selected;
}

export async function subscribeGDriveProgress(
  onProgress: (evt: GDriveDownloadProgress) => void
): Promise<UnlistenFn> {
  if (!isTauri()) {
    return () => {};
  }
  return listen<GDriveDownloadProgress>("gdrive-download-progress", (evt) => {
    onProgress(evt.payload);
  });
}

export async function importFromGDriveUrlCommand(
  url: string,
  customDestDir?: string | null,
  onBrowserProgress?: (evt: GDriveDownloadProgress) => void
): Promise<string[]> {
  if (!isTauri()) {
    const isZipArchiveProvider =
      /dropbox\.com|\/s\/[A-Za-z0-9_-]+|\.zip(?:$|[?#&])|format=zip/i.test(url);
    const providerTitle = /dropbox\.com/i.test(url)
      ? "Dropbox"
      : /\/s\/[A-Za-z0-9_-]+/i.test(url)
      ? "Nextcloud"
      : isZipArchiveProvider
      ? "Cloud ZIP"
      : "Google Drive";

    onBrowserProgress?.({
      phase: "scanning",
      currentRoll: providerTitle,
      fileName: "",
      completedFiles: 0,
      totalFiles: 0,
      bytesDownloaded: 0,
      totalBytes: null,
    });
    await new Promise((r) => setTimeout(r, 220));

    if (isZipArchiveProvider) {
      const totalBytes = 42_000_000;
      const steps = [10_500_000, 24_000_000, totalBytes];
      for (const downloaded of steps) {
        onBrowserProgress?.({
          phase: "downloading",
          currentRoll: providerTitle,
          fileName: "Lab_Scans_Batch.zip",
          completedFiles: 0,
          totalFiles: 0,
          bytesDownloaded: downloaded,
          totalBytes,
        });
        await new Promise((r) => setTimeout(r, 180));
      }
      onBrowserProgress?.({
        phase: "extracting",
        currentRoll: "Roll_01_Portra400",
        fileName: "0001.JPG",
        completedFiles: 6,
        totalFiles: 12,
        bytesDownloaded: totalBytes,
        totalBytes,
      });
      await new Promise((r) => setTimeout(r, 200));
      onBrowserProgress?.({
        phase: "extracting",
        currentRoll: "Roll_02_FujiJapan400",
        fileName: "0004.JPG",
        completedFiles: 12,
        totalFiles: 12,
        bytesDownloaded: totalBytes,
        totalBytes,
      });
      await new Promise((r) => setTimeout(r, 140));
      return ["__BROWSER_DEMO_FOLDERS__"];
    }

    const demoFiles = [
      { roll: "Roll_01_Portra400", name: "0001.JPG", bytes: 4_200_000 },
      { roll: "Roll_01_Portra400", name: "0002.JPG", bytes: 8_500_000 },
      { roll: "Roll_02_FujiJapan400", name: "0001.JPG", bytes: 12_900_000 },
    ];
    for (let i = 0; i < demoFiles.length; i++) {
      onBrowserProgress?.({
        phase: "downloading",
        currentRoll: demoFiles[i].roll,
        fileName: demoFiles[i].name,
        completedFiles: i,
        totalFiles: demoFiles.length,
        bytesDownloaded: demoFiles[i].bytes,
        totalBytes: null,
      });
      await new Promise((r) => setTimeout(r, 180));
    }
    onBrowserProgress?.({
      phase: "downloading",
      currentRoll: "Roll_02_FujiJapan400",
      fileName: "0001.JPG",
      completedFiles: demoFiles.length,
      totalFiles: demoFiles.length,
      bytesDownloaded: 12_900_000,
      totalBytes: null,
    });
    return ["__BROWSER_DEMO_FOLDERS__"];
  }

  return invoke<string[]>("import_from_cloud_url", {
    url,
    customDestDir: customDestDir?.trim() || null,
  });
}

export const importFromCloudUrlCommand = importFromGDriveUrlCommand;

export async function cancelGDriveImportCommand(): Promise<void> {
  if (!isTauri()) {
    return;
  }
  await invoke("cancel_gdrive_import");
}

export async function cleanupTempZipCacheCommand(): Promise<void> {
  if (!isTauri()) {
    return;
  }
  await invoke("cleanup_temp_zip_cache");
}

export async function checkApplePhotosPermissionCommand(): Promise<ApplePhotosPermissionStatus> {
  if (!isTauri()) {
    return isMacOSPlatform() ? "authorized" : "unsupported";
  }
  const status = await invoke<string>("check_apple_photos_permission");
  if (
    status === "authorized" ||
    status === "denied" ||
    status === "unknown" ||
    status === "unsupported"
  ) {
    return status;
  }
  return "unknown";
}

export async function importRollToApplePhotosCommand(
  albumName: string,
  filePaths: string[]
): Promise<ApplePhotosImportResult> {
  if (!isTauri()) {
    await new Promise((r) => setTimeout(r, 250));
    return {
      albumName,
      importedCount: filePaths.length,
    };
  }
  return invoke<ApplePhotosImportResult>("import_roll_to_apple_photos", {
    albumName,
    filePaths,
  });
}

export async function detectDateImprintsCommand(
  paths: string[],
  dateOrder: import("../types/exif").DateImprintOrder
): Promise<import("../types/exif").DateImprintMatch[]> {
  if (!isTauri()) {
    await new Promise((r) => setTimeout(r, 220));
    return paths.map((p, idx) => ({
      path: p,
      detectedDate: `1998-12-${String(Math.min(28, 10 + idx)).padStart(2, "0")}`,
      rawText: "'98 12 16",
      error: null,
    }));
  }
  return invoke<import("../types/exif").DateImprintMatch[]>(
    "detect_date_imprints",
    {
      paths,
      dateOrder,
    }
  );
}

export async function subscribeDateImprintProgress(
  onProgress: (
    event: import("../types/exif").DateImprintProgressEvent
  ) => void
): Promise<UnlistenFn> {
  if (!isTauri()) {
    return () => {};
  }
  return listen<import("../types/exif").DateImprintProgressEvent>(
    "date-imprint-progress",
    (evt) => {
      onProgress(evt.payload);
    }
  );
}

// Ephemeral in-memory keyring mock ONLY for pure browser preview mode (never persisted to localStorage)
const browserEphemeralAiKeys = new Map<string, string>();

function maskBrowserMockKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length >= 10) {
    return `${trimmed.slice(0, 4)}...${trimmed.slice(-3)}`;
  }
  return "••••";
}

export async function setApiKeyCommand(
  provider: import("../types/exif").KeyringProviderId,
  key: string
): Promise<void> {
  if (!isTauri()) {
    browserEphemeralAiKeys.set(provider, key.trim());
    return;
  }
  await invoke("set_api_key", { provider, key });
}

export async function hasApiKeyCommand(
  provider: import("../types/exif").KeyringProviderId
): Promise<boolean> {
  if (!isTauri()) {
    return (browserEphemeralAiKeys.get(provider)?.length ?? 0) > 0;
  }
  return invoke<boolean>("has_api_key", { provider });
}

export async function deleteApiKeyCommand(
  provider: import("../types/exif").KeyringProviderId
): Promise<void> {
  if (!isTauri()) {
    browserEphemeralAiKeys.delete(provider);
    return;
  }
  await invoke("delete_api_key", { provider });
}

export async function getApiKeyPreviewCommand(
  provider: import("../types/exif").KeyringProviderId
): Promise<string | null> {
  if (!isTauri()) {
    const val = browserEphemeralAiKeys.get(provider);
    return val ? maskBrowserMockKey(val) : null;
  }
  return invoke<string | null>("get_api_key_preview", { provider });
}

export async function fetchCartoTileCommand(
  style: "carto_voyager" | "carto_positron",
  z: number,
  x: number,
  y: number,
  retina: boolean
): Promise<string> {
  if (!isTauri()) {
    const key = browserEphemeralAiKeys.get("carto")?.trim();
    if (!key) {
      throw new Error("CARTO_KEY_MISSING: No CARTO API key configured.");
    }
    const layer =
      style === "carto_positron" ? "light_all" : "rastertiles/voyager";
    const scale = retina ? "@2x" : "";
    let resp = await fetch(
      `https://basemaps.cartocdn.com/${layer}/${z}/${x}/${y}${scale}.png?key=${encodeURIComponent(key)}`
    );
    if (retina && (resp.status === 400 || resp.status === 404)) {
      resp = await fetch(
        `https://basemaps.cartocdn.com/${layer}/${z}/${x}/${y}.png?key=${encodeURIComponent(key)}`
      );
    }
    if (resp.status === 401 || resp.status === 403) {
      throw new Error("CARTO_KEY_INVALID: CARTO rejected the API key.");
    }
    if (!resp.ok) {
      throw new Error(`CARTO_TILE_FAILED: HTTP ${resp.status}`);
    }
    const blob = await resp.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("CARTO_TILE_FAILED"));
      reader.readAsDataURL(blob);
    });
  }
  return invoke<string>("fetch_carto_tile", { style, z, x, y, retina });
}

export async function testApiKeyCommand(
  provider: import("../types/exif").EffectiveAiProviderId,
  model?: string,
  baseUrl?: string,
  vertexProjectId?: string,
  vertexLocation?: string,
  cloudflareAccountId?: string,
  cloudflareGatewayId?: string
): Promise<import("../types/exif").ApiKeyTestResult> {
  if (!isTauri()) {
    const val = browserEphemeralAiKeys.get(provider);
    if (
      !val &&
      provider !== "custom" &&
      provider !== "cloudflare_ai_gateway"
    ) {
      return {
        ok: false,
        statusCode: 0,
        message: "AI_KEY_MISSING: No API key configured.",
      };
    }
    if (provider === "custom" && !baseUrl?.trim()) {
      return {
        ok: false,
        statusCode: 0,
        message: "AI_INVALID_CONFIG: Base URL is required for custom endpoints.",
      };
    }
    if (
      provider === "vertex_project" &&
      (!vertexProjectId?.trim() || !vertexLocation?.trim())
    ) {
      return {
        ok: false,
        statusCode: 0,
        message:
          "AI_INVALID_CONFIG: Vertex AI Project ID and Location are required.",
      };
    }
    if (provider === "cloudflare_workers_ai" && !cloudflareAccountId?.trim()) {
      return {
        ok: false,
        statusCode: 0,
        message: "AI_INVALID_CONFIG: Cloudflare Account ID is required.",
      };
    }
    if (
      provider === "cloudflare_ai_gateway" &&
      (!cloudflareAccountId?.trim() || !cloudflareGatewayId?.trim())
    ) {
      return {
        ok: false,
        statusCode: 0,
        message:
          "AI_INVALID_CONFIG: Cloudflare Account ID and Gateway ID are required.",
      };
    }
    await new Promise((r) => setTimeout(r, 250));
    return {
      ok: true,
      statusCode: 200,
      message: "Connected (Browser Preview)",
    };
  }
  return invoke<import("../types/exif").ApiKeyTestResult>("test_api_key", {
    provider,
    model: model?.trim() || null,
    baseUrl: baseUrl?.trim() || null,
    vertexProjectId: vertexProjectId?.trim() || null,
    vertexLocation: vertexLocation?.trim() || null,
    cloudflareAccountId: cloudflareAccountId?.trim() || null,
    cloudflareGatewayId: cloudflareGatewayId?.trim() || null,
  });
}

export async function prepareLocationLookupImageCommand(
  path: string,
  redactFaces: boolean
): Promise<import("../types/exif").RedactedPreview> {
  if (!isTauri()) {
    await new Promise((r) => setTimeout(r, 200));
    const blankB64 = "";
    return {
      dataUrl:
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="426"><rect width="640" height="426" fill="#231d18"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#d97706" font-family="sans-serif" font-size="18">Redacted Preview (Browser Mock)</text></svg>`
        ),
      imageBase64: blankB64,
      width: 1280,
      height: 853,
      byteSize: 94_200,
      facesRedactedCount: redactFaces ? 1 : 0,
      faceDetectionAvailable: isMacOSPlatform(),
      faceDetectionRan: redactFaces && isMacOSPlatform(),
      faceDetectionNote: redactFaces ? null : "DISABLED_BY_USER",
      ocrHints: ["Des Voeux Rd Central", "Tram 118"],
    };
  }
  return invoke<import("../types/exif").RedactedPreview>(
    "prepare_location_lookup_image",
    {
      path,
      redactFaces,
    }
  );
}

export async function lookupLocationByAiCommand(
  imageBase64: string,
  provider: import("../types/exif").EffectiveAiProviderId,
  model?: string,
  ocrHints?: string[],
  baseUrl?: string,
  vertexProjectId?: string,
  vertexLocation?: string,
  cloudflareAccountId?: string,
  cloudflareGatewayId?: string
): Promise<import("../types/exif").AiLocationResult> {
  if (!isTauri()) {
    await new Promise((r) => setTimeout(r, 500));
    return {
      locationName: "Des Voeux Road Central, Central",
      region: "Hong Kong",
      latitude: 22.2819,
      longitude: 114.1585,
      headingDeg: 315,
      confidence: "high",
      reason:
        "Visible double-decker tramway tracks and surrounding financial district skyline.",
    };
  }
  return invoke<import("../types/exif").AiLocationResult>(
    "lookup_location_by_ai",
    {
      imageBase64,
      provider,
      model: model?.trim() || null,
      baseUrl: baseUrl?.trim() || null,
      vertexProjectId: vertexProjectId?.trim() || null,
      vertexLocation: vertexLocation?.trim() || null,
      cloudflareAccountId: cloudflareAccountId?.trim() || null,
      cloudflareGatewayId: cloudflareGatewayId?.trim() || null,
      ocrHints: ocrHints && ocrHints.length > 0 ? ocrHints : null,
    }
  );
}

export async function listCloudflareVisionModelsCommand(
  cloudflareAccountId: string
): Promise<import("../types/exif").CloudflareModelOption[]> {
  const trimmed = cloudflareAccountId.trim();
  if (!trimmed) {
    throw new Error("AI_INVALID_CONFIG: Cloudflare Account ID is required.");
  }
  if (!isTauri()) {
    await new Promise((r) => setTimeout(r, 250));
    return [
      {
        id: "@cf/meta/llama-4-scout-17b-16e-instruct",
        description: "Multimodal Llama 4 Scout vision-language model.",
      },
      {
        id: "@cf/google/gemma-3-12b-it",
        description: "Multilingual Gemma 3 multimodal instruction model.",
      },
      {
        id: "@cf/mistralai/mistral-small-3.1-24b-instruct",
        description: "Mistral Small 3.1 vision-capable chat model.",
      },
      {
        id: "@cf/meta/llama-3.2-11b-vision-instruct",
        description: "Lightweight Llama 3.2 vision instruction model.",
      },
    ];
  }
  return invoke<import("../types/exif").CloudflareModelOption[]>(
    "list_cloudflare_vision_models",
    {
      cloudflareAccountId: trimmed,
    }
  );
}

export async function searchLocationPlacesCommand(
  query: string,
  acceptLanguage?: string
): Promise<import("../types/exif").GeocodingSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (!isTauri()) {
    try {
      const params = new URLSearchParams({
        q: trimmed,
        format: "jsonv2",
        limit: "6",
        addressdetails: "1",
      });
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: acceptLanguage?.trim()
            ? { "Accept-Language": acceptLanguage.trim() }
            : undefined,
        }
      );
      if (!resp.ok) {
        throw new Error(`GEOCODE_ERROR: HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as Array<{
        name?: string;
        display_name?: string;
        lat?: string | number;
        lon?: string | number;
        address?: Record<string, string | undefined>;
      }>;
      if (!Array.isArray(data)) return [];
      const results: import("../types/exif").GeocodingSearchResult[] = [];
      for (const item of data) {
        const latitude = Number(item.lat);
        const longitude = Number(item.lon);
        const displayName = (item.display_name ?? "").trim();
        if (
          !displayName ||
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          continue;
        }
        const parts = displayName
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const shortName = item.name?.trim() || parts[0] || displayName;
        const addr = item.address ?? {};
        const locality =
          addr.city || addr.town || addr.village || addr.municipality || addr.county;
        const regionParts = [locality, addr.state, addr.country]
          .map((s) => s?.trim() ?? "")
          .filter((s, idx, arr) => s && s !== shortName && arr.indexOf(s) === idx);
        results.push({
          displayName,
          shortName,
          region:
            regionParts.length > 0
              ? regionParts.join(", ")
              : parts.slice(1, 4).join(", "),
          latitude: Math.round(latitude * 1_000_000) / 1_000_000,
          longitude: Math.round(longitude * 1_000_000) / 1_000_000,
        });
      }
      return results;
    } catch (err) {
      throw new Error(`GEOCODE_OFFLINE: ${String(err)}`);
    }
  }

  return invoke<import("../types/exif").GeocodingSearchResult[]>(
    "search_location_places",
    {
      query: trimmed,
      acceptLanguage: acceptLanguage?.trim() || null,
    }
  );
}
