import React, { useMemo } from "react";
import {
  BookmarkPlus,
  Camera,
  Clock,
  CopyCheck,
  Database,
  Film,
  MapPinOff,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  type AddCustomGearInput,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  countRollActiveFields,
  type ExifPreset,
  extractLensOpticsFromModel,
  type FilmRoll,
  formatFilmDescriptionPreview,
  formatSequentialFramePreview,
  type GearCatalog,
  type RollExifConfig,
} from "../types/exif";
import { type ComboboxGroup, GroupedCombobox } from "./GroupedCombobox";

interface BatchInspectorProps {
  roll: FilmRoll;
  totalRolls: number;
  gearCatalog: GearCatalog;
  isCatalogSyncing: boolean;
  catalogSyncStatus: string | null;
  onSyncCatalog: () => void;
  onSaveCustomGear: (input: AddCustomGearInput) => void;
  onChangeConfig: (next: RollExifConfig) => void;
  onResetRollConfig: () => void;
  onCopyCameraLensToAllRolls: () => void;
  presets: ExifPreset[];
  onSelectPreset: (presetId: string) => void;
  onOpenSavePresetModal: () => void;
  onDeletePreset: (presetId: string) => void;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return "Bundled offline seed";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Bundled offline seed";
  return `Synced ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

export const BatchInspector: React.FC<BatchInspectorProps> = ({
  roll,
  totalRolls,
  gearCatalog,
  isCatalogSyncing,
  catalogSyncStatus,
  onSyncCatalog,
  onSaveCustomGear,
  onChangeConfig,
  onResetRollConfig,
  onCopyCameraLensToAllRolls,
  presets,
  onSelectPreset,
  onOpenSavePresetModal,
  onDeletePreset,
}) => {
  const { config, selectedPresetId, frames } = roll;
  const activeCount = countRollActiveFields(config);
  const filmPreview = formatFilmDescriptionPreview(config);

  // Build grouped Camera Model options grouped by Camera Make (prioritizing matching Make if typed)
  const cameraGroups = useMemo<ComboboxGroup<CatalogCamera>[]>(() => {
    const map = new Map<string, ComboboxGroup<CatalogCamera>>();
    for (const cam of gearCatalog.cameras) {
      let grp = map.get(cam.make);
      if (!grp) {
        grp = { label: cam.make, options: [] };
        map.set(cam.make, grp);
      }
      grp.options.push({
        id: `cam-${cam.make}-${cam.model}`,
        label: cam.model,
        value: cam.model,
        badge: cam.format ?? undefined,
        searchKeywords: `${cam.make} ${cam.model}`,
        meta: cam,
      });
    }
    const groups = Array.from(map.values());
    const activeMake = config.make.value.trim().toLowerCase();
    if (activeMake) {
      groups.sort((a, b) => {
        const aMatch = a.label.toLowerCase() === activeMake ? -1 : 0;
        const bMatch = b.label.toLowerCase() === activeMake ? -1 : 0;
        return aMatch - bMatch;
      });
    }
    return groups;
  }, [gearCatalog.cameras, config.make.value]);

  // Build grouped Lens Model options grouped by Mount / Lens Make
  const lensGroups = useMemo<ComboboxGroup<CatalogLens>[]>(() => {
    const map = new Map<string, ComboboxGroup<CatalogLens>>();
    for (const lens of gearCatalog.lenses) {
      const groupName = lens.group || lens.make;
      let grp = map.get(groupName);
      if (!grp) {
        grp = { label: groupName, options: [] };
        map.set(groupName, grp);
      }
      const badgeParts: string[] = [];
      if (lens.focalLength != null) badgeParts.push(`${lens.focalLength}mm`);
      if (lens.maxAperture != null) badgeParts.push(`f/${lens.maxAperture}`);
      grp.options.push({
        id: `lens-${groupName}-${lens.make}-${lens.model}`,
        label: lens.model,
        value: lens.model,
        badge: badgeParts.join(" ") || lens.make,
        searchKeywords: `${lens.make} ${groupName} ${lens.model}`,
        meta: lens,
      });
    }
    return Array.from(map.values());
  }, [gearCatalog.lenses]);

  // Build grouped Film Stock options grouped by Brand / Type
  const filmGroups = useMemo<ComboboxGroup<CatalogFilm>[]>(() => {
    const map = new Map<string, ComboboxGroup<CatalogFilm>>();
    for (const film of gearCatalog.films) {
      let grp = map.get(film.group);
      if (!grp) {
        grp = { label: film.group, options: [] };
        map.set(film.group, grp);
      }
      grp.options.push({
        id: `film-${film.name}`,
        label: film.name,
        value: film.name,
        badge: `ISO ${film.iso} · ${film.process}`,
        searchKeywords: `${film.brand} ${film.group} ${film.name} ${film.iso}`,
        meta: film,
      });
    }
    return Array.from(map.values());
  }, [gearCatalog.films]);

  const setStringField = (
    key: "make" | "model" | "lensMake" | "lensModel" | "exposureTime" | "userComment",
    value: string
  ) => {
    onChangeConfig({
      ...config,
      [key]: {
        enabled: value.trim().length > 0,
        value,
      },
    });
  };

  const toggleField = (
    key:
      | "make"
      | "model"
      | "lensMake"
      | "lensModel"
      | "focalLength"
      | "fNumber"
      | "exposureTime"
      | "filmStock"
      | "iso"
      | "userComment",
    enabled: boolean
  ) => {
    onChangeConfig({
      ...config,
      [key]: {
        ...config[key],
        enabled,
      },
    });
  };

  const setNumberField = (
    key: "focalLength" | "fNumber" | "iso",
    raw: string
  ) => {
    const parsed =
      raw.trim() === ""
        ? null
        : key === "iso"
        ? parseInt(raw, 10)
        : parseFloat(raw);
    const cleanVal = parsed !== null && Number.isNaN(parsed) ? null : parsed;
    onChangeConfig({
      ...config,
      [key]: {
        enabled: cleanVal !== null,
        value: cleanVal,
      },
    });
  };

  const handleSelectCameraOption = (cam: CatalogCamera) => {
    const shouldFillMake = !config.make.value.trim();
    onChangeConfig({
      ...config,
      make: shouldFillMake
        ? { enabled: true, value: cam.make }
        : config.make,
      model: { enabled: true, value: cam.model },
    });
  };

  const handleSelectLensOption = (lens: CatalogLens) => {
    const { focalLength, maxAperture } = extractLensOpticsFromModel(
      lens.model,
      lens.focalLength,
      lens.maxAperture
    );
    onChangeConfig({
      ...config,
      lensMake: { enabled: true, value: lens.make },
      lensModel: { enabled: true, value: lens.model },
      focalLength:
        focalLength != null
          ? { enabled: true, value: focalLength }
          : config.focalLength,
      fNumber:
        maxAperture != null
          ? { enabled: true, value: maxAperture }
          : config.fNumber,
    });
  };

  const handleCustomLensInput = (rawModel: string) => {
    const { focalLength } = extractLensOpticsFromModel(rawModel);
    onChangeConfig({
      ...config,
      lensModel: {
        enabled: rawModel.trim().length > 0,
        value: rawModel,
      },
      focalLength:
        !config.focalLength.enabled && focalLength != null
          ? { enabled: true, value: focalLength }
          : config.focalLength,
    });
  };

  const handleSelectFilmOption = (film: CatalogFilm) => {
    onChangeConfig({
      ...config,
      filmStock: { enabled: true, value: film.name },
      iso: { enabled: true, value: film.iso },
    });
  };

  const handleCustomFilmInput = (rawName: string) => {
    const matched = gearCatalog.films.find(
      (f) => f.name.toLowerCase() === rawName.trim().toLowerCase()
    );
    onChangeConfig({
      ...config,
      filmStock: {
        enabled: rawName.trim().length > 0,
        value: rawName,
      },
      iso: matched ? { enabled: true, value: matched.iso } : config.iso,
    });
  };

  const firstFrameTs =
    config.dateTime.enabled && frames.length > 0
      ? formatSequentialFramePreview(
          config.dateTime.baseDateTime,
          0,
          config.dateTime.autoIncrementPerFrame
        )
      : null;

  const isCameraInCatalog = useMemo(() => {
    const modelLower = config.model.value.trim().toLowerCase();
    if (!modelLower) return false;
    const makeLower = config.make.value.trim().toLowerCase();
    return gearCatalog.cameras.some(
      (c) =>
        c.model.trim().toLowerCase() === modelLower &&
        (!makeLower || c.make.trim().toLowerCase() === makeLower)
    );
  }, [gearCatalog.cameras, config.make.value, config.model.value]);

  const isLensInCatalog = useMemo(() => {
    const modelLower = config.lensModel.value.trim().toLowerCase();
    if (!modelLower) return false;
    const makeLower = config.lensMake.value.trim().toLowerCase();
    return gearCatalog.lenses.some(
      (l) =>
        l.model.trim().toLowerCase() === modelLower &&
        (!makeLower || l.make.trim().toLowerCase() === makeLower)
    );
  }, [gearCatalog.lenses, config.lensMake.value, config.lensModel.value]);

  const isFilmInCatalog = useMemo(() => {
    const filmLower = config.filmStock.value.trim().toLowerCase();
    if (!filmLower) return false;
    return gearCatalog.films.some(
      (f) => f.name.trim().toLowerCase() === filmLower
    );
  }, [gearCatalog.films, config.filmStock.value]);

  const handleSaveCameraToCatalog = () => {
    const model = config.model.value.trim();
    if (!model) return;
    onSaveCustomGear({
      category: "camera",
      make: config.make.value.trim(),
      model,
    });
  };

  const handleSaveLensToCatalog = () => {
    const model = config.lensModel.value.trim();
    if (!model) return;
    onSaveCustomGear({
      category: "lens",
      make: config.lensMake.value.trim(),
      model,
      focalLength: config.focalLength.value,
      aperture: config.fNumber.value,
    });
  };

  const handleSaveFilmToCatalog = () => {
    const filmName = config.filmStock.value.trim();
    if (!filmName) return;
    const tokens = filmName.split(/\s+/).filter(Boolean);
    const inferredBrand = tokens.length > 1 ? tokens[0] : "";
    onSaveCustomGear({
      category: "film",
      make: inferredBrand,
      model: filmName,
      iso: config.iso.value,
    });
  };

  const lastFrameTs =
    config.dateTime.enabled && frames.length > 1
      ? formatSequentialFramePreview(
          config.dateTime.baseDateTime,
          frames.length - 1,
          config.dateTime.autoIncrementPerFrame
        )
      : null;

  return (
    <aside className="w-[364px] lg:w-[384px] xl:w-[416px] shrink-0 border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 flex flex-col min-h-0">
      {/* Top Roll Context, Catalog Sync Bar & Reusable Presets */}
      <div className="shrink-0 p-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/85 dark:bg-zinc-900/95 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-100 truncate">
                Roll Settings
              </h2>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 shrink-0">
                {activeCount} active
              </span>
            </div>
            <p
              title={roll.folderName}
              className="text-[11px] font-medium text-amber-700 dark:text-amber-400 truncate mt-0.5"
            >
              {roll.folderName} ({frames.length} frames)
            </p>
          </div>

          <button
            type="button"
            onClick={onResetRollConfig}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 shrink-0 transition"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Roll
          </button>
        </div>

        {/* Offline-First Gear Catalog Status + Sync Button */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-zinc-800/70 border border-zinc-200/80 dark:border-zinc-700/70 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 text-zinc-500 dark:text-zinc-400">
            <Database className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
            <span
              title={`${gearCatalog.cameras.length} film cameras · ${gearCatalog.lenses.length} lenses · ${gearCatalog.films.length} films`}
              className="truncate"
            >
              {catalogSyncStatus || formatSyncTime(gearCatalog.lastSyncedAt)}
            </span>
          </div>

          <button
            type="button"
            disabled={isCatalogSyncing}
            data-testid="sync-catalog-btn"
            onClick={onSyncCatalog}
            title="Sync film cameras (Wikidata) and vintage lenses (Lensfun) into offline catalog"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-950/60 transition shrink-0 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3 h-3 ${isCatalogSyncing ? "animate-spin" : ""}`}
            />
            {isCatalogSyncing ? "Syncing…" : "Sync Catalog"}
          </button>
        </div>

        {/* Preset Dropdown + Save / Delete */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Select Film Setup Preset"
            data-testid="preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 outline-none focus:border-amber-500"
          >
            <option value="">Load Camera/Film Preset…</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenSavePresetModal}
            title="Save this roll's setup as a reusable Preset"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 shrink-0 transition"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save
          </button>

          {selectedPresetId && (
            <button
              type="button"
              onClick={() => onDeletePreset(selectedPresetId)}
              title="Delete selected preset"
              aria-label="Delete selected preset"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Film Roll Editor Sections */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5">
        {/* 1. Camera & Lens */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              <Camera className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Camera &amp; Lens
            </div>
            {totalRolls > 1 && (
              <button
                type="button"
                onClick={onCopyCameraLensToAllRolls}
                title="Copy Camera & Lens fields from this roll to all imported rolls"
                className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
              >
                <CopyCheck className="w-3 h-3" />
                Copy to all rolls
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <CheckableTextField
              label="Camera Make"
              placeholder="e.g. Olympus"
              testId="camera-make-input"
              enabled={config.make.enabled}
              value={config.make.value}
              onToggle={(en) => toggleField("make", en)}
              onChange={(v) => setStringField("make", v)}
            />
            <div className="col-span-2">
              <GroupedCombobox<CatalogCamera>
                label="Camera Model"
                placeholder="Search or type camera…"
                testId="camera-model-combobox"
                value={config.model.value}
                enabled={config.model.enabled}
                groups={cameraGroups}
                isInCatalog={isCameraInCatalog}
                onSaveToCatalog={handleSaveCameraToCatalog}
                onToggleEnabled={(en) => toggleField("model", en)}
                onInputChange={(v) => setStringField("model", v)}
                onSelectOption={(opt) => {
                  if (opt.meta) handleSelectCameraOption(opt.meta);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <CheckableTextField
              label="Lens Make"
              placeholder="e.g. Olympus"
              testId="lens-make-input"
              enabled={config.lensMake.enabled}
              value={config.lensMake.value}
              onToggle={(en) => toggleField("lensMake", en)}
              onChange={(v) => setStringField("lensMake", v)}
            />
            <div className="col-span-2">
              <GroupedCombobox<CatalogLens>
                label="Lens Model"
                placeholder="Search mount/lens or type custom…"
                testId="lens-model-combobox"
                value={config.lensModel.value}
                enabled={config.lensModel.enabled}
                groups={lensGroups}
                isInCatalog={isLensInCatalog}
                onSaveToCatalog={handleSaveLensToCatalog}
                onToggleEnabled={(en) => toggleField("lensModel", en)}
                onInputChange={handleCustomLensInput}
                onSelectOption={(opt) => {
                  if (opt.meta) handleSelectLensOption(opt.meta);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <CheckableNumberField
              label="Focal (mm)"
              placeholder="50"
              testId="focal-length-input"
              step="0.1"
              min="0"
              enabled={config.focalLength.enabled}
              value={config.focalLength.value}
              onToggle={(en) => toggleField("focalLength", en)}
              onChange={(raw) => setNumberField("focalLength", raw)}
            />
            <CheckableNumberField
              label="Default f/"
              placeholder="1.4"
              testId="aperture-input"
              step="0.1"
              min="0"
              enabled={config.fNumber.enabled}
              value={config.fNumber.value}
              onToggle={(en) => toggleField("fNumber", en)}
              onChange={(raw) => setNumberField("fNumber", raw)}
            />
            <CheckableTextField
              label="Shutter"
              placeholder="1/250"
              enabled={config.exposureTime.enabled}
              value={config.exposureTime.value}
              onToggle={(en) => toggleField("exposureTime", en)}
              onChange={(v) => setStringField("exposureTime", v)}
            />
          </div>
        </div>

        {/* 2. Film Stock & ISO */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
            <Film className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Film Stock &amp; Box / Rated ISO
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <GroupedCombobox<CatalogFilm>
                label="Film Stock"
                placeholder="Search film or type custom…"
                testId="film-stock-combobox"
                value={config.filmStock.value}
                enabled={config.filmStock.enabled}
                groups={filmGroups}
                isInCatalog={isFilmInCatalog}
                onSaveToCatalog={handleSaveFilmToCatalog}
                onToggleEnabled={(en) => toggleField("filmStock", en)}
                onInputChange={handleCustomFilmInput}
                onSelectOption={(opt) => {
                  if (opt.meta) handleSelectFilmOption(opt.meta);
                }}
              />
            </div>
            <CheckableNumberField
              label="ISO Rating"
              placeholder="400"
              testId="film-iso-input"
              step="1"
              min="1"
              enabled={config.iso.enabled}
              value={config.iso.value}
              onToggle={(en) => toggleField("iso", en)}
              onChange={(raw) => setNumberField("iso", raw)}
            />
          </div>

          <CheckableTextField
            label="Optional Roll / Lab Note"
            placeholder="e.g. Noritsu HS-1800 · Higashiyama"
            enabled={config.userComment.enabled}
            value={config.userComment.value}
            onToggle={(en) => toggleField("userComment", en)}
            onChange={(v) => setStringField("userComment", v)}
          />

          {filmPreview && (
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-[11px] font-mono text-amber-900 dark:text-amber-200 truncate">
              Tag: {filmPreview}
            </div>
          )}
        </div>

        {/* 3. Sequential Frame Timestamp */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Sequential Roll Timestamp
            </span>
            <input
              type="checkbox"
              checked={config.dateTime.enabled}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: e.target.checked,
                  },
                })
              }
              className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
            />
          </label>

          <div>
            <span className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              Roll Start Date &amp; Time (Frame #01)
            </span>
            <input
              type="datetime-local"
              value={config.dateTime.baseDateTime}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: true,
                    baseDateTime: e.target.value,
                  },
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500"
            />
          </div>

          <label className="flex items-start gap-2 p-2 rounded-lg bg-white/80 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              data-testid="auto-increment-checkbox"
              checked={config.dateTime.autoIncrementPerFrame}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: true,
                    autoIncrementPerFrame: e.target.checked,
                  },
                })
              }
              className="mt-0.5 rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 shrink-0"
            />
            <div className="text-[11px] leading-snug">
              <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                Auto-increment +1 minute per frame
              </div>
              <div className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                Preserves exact roll frame sequence in Apple Photos &amp; Lightroom.
              </div>
            </div>
          </label>

          {firstFrameTs && (
            <div className="text-[10px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 px-1 truncate">
              #01 → {firstFrameTs}
              {lastFrameTs
                ? ` · #${String(frames.length).padStart(2, "0")} → ${lastFrameTs}`
                : ""}
            </div>
          )}
        </div>

        {/* 4. Privacy */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3">
          <button
            type="button"
            role="switch"
            data-testid="strip-gps-switch"
            aria-checked={config.stripGps}
            onClick={() =>
              onChangeConfig({ ...config, stripGps: !config.stripGps })
            }
            className={`w-full flex items-center justify-between gap-2.5 p-2.5 rounded-lg border text-left transition ${
              config.stripGps
                ? "border-emerald-400 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100"
                : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-200"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <MapPinOff
                className={`w-4 h-4 shrink-0 ${
                  config.stripGps
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-zinc-400"
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold">Strip all GPS tags</div>
                <div className="text-[10px] opacity-80 leading-snug">
                  Enabled by default to clean lab/scanner location tags
                </div>
              </div>
            </div>
            <div
              className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                config.stripGps
                  ? "bg-emerald-600"
                  : "bg-zinc-300 dark:bg-zinc-700"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  config.stripGps ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
};

interface CheckableTextFieldProps {
  label: string;
  placeholder: string;
  enabled: boolean;
  value: string;
  testId?: string;
  onToggle: (enabled: boolean) => void;
  onChange: (value: string) => void;
}

const CheckableTextField: React.FC<CheckableTextFieldProps> = ({
  label,
  placeholder,
  enabled,
  value,
  testId,
  onToggle,
  onChange,
}) => (
  <div>
    <label className="flex items-center justify-between gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1 cursor-pointer">
      <span className="truncate">{label}</span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 shrink-0"
      />
    </label>
    <input
      type="text"
      data-testid={testId}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-2.5 py-1.5 rounded-lg text-xs border outline-none transition ${
        enabled
          ? "bg-white dark:bg-zinc-900 border-amber-400 dark:border-amber-500 text-zinc-900 dark:text-zinc-100 ring-1 ring-amber-500/20"
          : "bg-white/70 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 placeholder-zinc-400 dark:placeholder-zinc-500"
      }`}
    />
  </div>
);

interface CheckableNumberFieldProps {
  label: string;
  placeholder: string;
  step: string;
  min: string;
  enabled: boolean;
  value: number | null;
  testId?: string;
  onToggle: (enabled: boolean) => void;
  onChange: (raw: string) => void;
}

const CheckableNumberField: React.FC<CheckableNumberFieldProps> = ({
  label,
  placeholder,
  step,
  min,
  enabled,
  value,
  testId,
  onToggle,
  onChange,
}) => (
  <div>
    <label className="flex items-center justify-between gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1 cursor-pointer">
      <span className="truncate">{label}</span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 shrink-0"
      />
    </label>
    <input
      type="number"
      data-testid={testId}
      step={step}
      min={min}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums border outline-none transition ${
        enabled
          ? "bg-white dark:bg-zinc-900 border-amber-400 dark:border-amber-500 text-zinc-900 dark:text-zinc-100 ring-1 ring-amber-500/20"
          : "bg-white/70 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 placeholder-zinc-400 dark:placeholder-zinc-500"
      }`}
    />
  </div>
);
