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
import { useTranslation } from "react-i18next";
import {
  type AddCustomGearInput,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type CatalogSyncResult,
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
  lastSyncResult: CatalogSyncResult | null;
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

export const BatchInspector: React.FC<BatchInspectorProps> = ({
  roll,
  totalRolls,
  gearCatalog,
  isCatalogSyncing,
  lastSyncResult,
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
  const { t } = useTranslation();
  const { config, selectedPresetId, frames } = roll;
  const activeCount = countRollActiveFields(config);
  const filmPreview = formatFilmDescriptionPreview(config);
  const rollDisplayName = roll.isLoose
    ? t("tabs.looseRollDisplayName", { index: roll.looseIndex ?? 1 })
    : roll.folderName;

  const localizeGroupLabel = (rawGroup: string): string => {
    if (rawGroup === "Custom" || rawGroup === "Custom · Custom") {
      return t("inspector.customGroup");
    }
    if (rawGroup.endsWith(" · Custom")) {
      const brand = rawGroup.slice(0, -" · Custom".length);
      return t("inspector.customBrandSuffix", { brand });
    }
    return rawGroup;
  };

  const catalogStatusLabel = useMemo(() => {
    if (lastSyncResult && !lastSyncResult.synced) {
      return t("inspector.catalogOffline");
    }
    if (gearCatalog.lastSyncedAt) {
      const d = new Date(gearCatalog.lastSyncedAt);
      if (!Number.isNaN(d.getTime())) {
        const timeStr = d.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        return t("inspector.catalogSyncedAt", { time: timeStr });
      }
    }
    return t("inspector.catalogBundled");
  }, [gearCatalog.lastSyncedAt, lastSyncResult, t]);

  const cameraGroups = useMemo<ComboboxGroup<CatalogCamera>[]>(() => {
    const map = new Map<string, ComboboxGroup<CatalogCamera>>();
    for (const cam of gearCatalog.cameras) {
      const label = localizeGroupLabel(cam.make);
      let grp = map.get(label);
      if (!grp) {
        grp = { label, options: [] };
        map.set(label, grp);
      }
      grp.options.push({
        id: `cam-${cam.make}-${cam.model}`,
        label: cam.model,
        value: cam.model,
        badge:
          cam.format === "Custom" ? t("inspector.customGroup") : cam.format ?? undefined,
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
  }, [gearCatalog.cameras, config.make.value, t]);

  const lensGroups = useMemo<ComboboxGroup<CatalogLens>[]>(() => {
    const map = new Map<string, ComboboxGroup<CatalogLens>>();
    for (const lens of gearCatalog.lenses) {
      const rawGroup = lens.group || lens.make;
      const groupName = localizeGroupLabel(rawGroup);
      let grp = map.get(groupName);
      if (!grp) {
        grp = { label: groupName, options: [] };
        map.set(groupName, grp);
      }
      const badgeParts: string[] = [];
      if (lens.focalLength != null) badgeParts.push(`${lens.focalLength}mm`);
      if (lens.maxAperture != null) badgeParts.push(`f/${lens.maxAperture}`);
      grp.options.push({
        id: `lens-${rawGroup}-${lens.make}-${lens.model}`,
        label: lens.model,
        value: lens.model,
        badge: badgeParts.join(" ") || localizeGroupLabel(lens.make),
        searchKeywords: `${lens.make} ${rawGroup} ${lens.model}`,
        meta: lens,
      });
    }
    return Array.from(map.values());
  }, [gearCatalog.lenses, t]);

  const filmGroups = useMemo<ComboboxGroup<CatalogFilm>[]>(() => {
    const map = new Map<string, ComboboxGroup<CatalogFilm>>();
    for (const film of gearCatalog.films) {
      const groupLabel = localizeGroupLabel(film.group);
      let grp = map.get(groupLabel);
      if (!grp) {
        grp = { label: groupLabel, options: [] };
        map.set(groupLabel, grp);
      }
      const processBadge =
        film.process === "Custom" ? t("inspector.customGroup") : film.process;
      grp.options.push({
        id: `film-${film.name}`,
        label: film.name,
        value: film.name,
        badge: `ISO ${film.iso} · ${processBadge}`,
        searchKeywords: `${film.brand} ${film.group} ${film.name} ${film.iso}`,
        meta: film,
      });
    }
    return Array.from(map.values());
  }, [gearCatalog.films, t]);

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

  const lastFrameTs =
    config.dateTime.enabled && frames.length > 1
      ? formatSequentialFramePreview(
          config.dateTime.baseDateTime,
          frames.length - 1,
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

  return (
    <aside className="w-[364px] lg:w-[388px] xl:w-[420px] shrink-0 border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 flex flex-col min-h-0">
      {/* Top Roll Context, Catalog Sync Bar & Reusable Presets */}
      <div className="shrink-0 p-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/85 dark:bg-zinc-900/95 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-100 truncate">
                {t("inspector.title")}
              </h2>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 shrink-0">
                {t("inspector.activeCount", { count: activeCount })}
              </span>
            </div>
            <p
              title={rollDisplayName}
              className="text-[11px] font-medium text-amber-700 dark:text-amber-400 truncate mt-0.5"
            >
              {t("inspector.framesLabel", {
                name: rollDisplayName,
                count: frames.length,
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={onResetRollConfig}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 shrink-0 transition"
          >
            <RotateCcw className="w-3 h-3" />
            {t("inspector.resetRoll")}
          </button>
        </div>

        {/* Offline-First Gear Catalog Status + Sync Button */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-zinc-800/70 border border-zinc-200/80 dark:border-zinc-700/70 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 text-zinc-500 dark:text-zinc-400">
            <Database className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
            <span
              title={t("inspector.catalogSummaryTooltip", {
                cameras: gearCatalog.cameras.length,
                lenses: gearCatalog.lenses.length,
                films: gearCatalog.films.length,
              })}
              className="truncate"
            >
              {catalogStatusLabel}
            </span>
          </div>

          <button
            type="button"
            disabled={isCatalogSyncing}
            data-testid="sync-catalog-btn"
            onClick={onSyncCatalog}
            title={t("inspector.syncTooltip")}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-950/60 transition shrink-0 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3 h-3 ${isCatalogSyncing ? "animate-spin" : ""}`}
            />
            {isCatalogSyncing
              ? t("inspector.syncing")
              : t("inspector.syncCatalog")}
          </button>
        </div>

        {/* Preset Dropdown + Save / Delete */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label={t("inspector.presetPlaceholder")}
            data-testid="preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 outline-none focus:border-amber-500"
          >
            <option value="">{t("inspector.presetPlaceholder")}</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenSavePresetModal}
            title={t("inspector.savePresetTooltip")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 shrink-0 transition"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {t("inspector.savePreset")}
          </button>

          {selectedPresetId && (
            <button
              type="button"
              onClick={() => onDeletePreset(selectedPresetId)}
              title={t("inspector.deletePresetTooltip")}
              aria-label={t("inspector.deletePresetTooltip")}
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
              {t("inspector.cameraLensSection")}
            </div>
            {totalRolls > 1 && (
              <button
                type="button"
                onClick={onCopyCameraLensToAllRolls}
                title={t("inspector.copyToAllRollsTooltip")}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
              >
                <CopyCheck className="w-3 h-3" />
                {t("inspector.copyToAllRolls")}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <CheckableTextField
              label={t("inspector.cameraMake")}
              placeholder={t("inspector.cameraMakePlaceholder")}
              testId="camera-make-input"
              enabled={config.make.enabled}
              value={config.make.value}
              onToggle={(en) => toggleField("make", en)}
              onChange={(v) => setStringField("make", v)}
            />
            <div className="col-span-2">
              <GroupedCombobox<CatalogCamera>
                label={t("inspector.cameraModel")}
                placeholder={t("inspector.cameraModelPlaceholder")}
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
              label={t("inspector.lensMake")}
              placeholder={t("inspector.lensMakePlaceholder")}
              testId="lens-make-input"
              enabled={config.lensMake.enabled}
              value={config.lensMake.value}
              onToggle={(en) => toggleField("lensMake", en)}
              onChange={(v) => setStringField("lensMake", v)}
            />
            <div className="col-span-2">
              <GroupedCombobox<CatalogLens>
                label={t("inspector.lensModel")}
                placeholder={t("inspector.lensModelPlaceholder")}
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
              label={t("inspector.focalLength")}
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
              label={t("inspector.defaultAperture")}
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
              label={t("inspector.shutter")}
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
            {t("inspector.filmSection")}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <GroupedCombobox<CatalogFilm>
                label={t("inspector.filmStock")}
                placeholder={t("inspector.filmStockPlaceholder")}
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
              label={t("inspector.isoRating")}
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
            label={t("inspector.rollNote")}
            placeholder={t("inspector.rollNotePlaceholder")}
            enabled={config.userComment.enabled}
            value={config.userComment.value}
            onToggle={(en) => toggleField("userComment", en)}
            onChange={(v) => setStringField("userComment", v)}
          />

          {filmPreview && (
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-[11px] font-mono text-amber-900 dark:text-amber-200 truncate">
              {t("inspector.exifTagPreview", { tag: filmPreview })}
            </div>
          )}
        </div>

        {/* 3. Sequential Frame Timestamp */}
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-2.5">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {t("inspector.timestampSection")}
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
              {t("inspector.rollStartDateTime")}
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
                {t("inspector.autoIncrementTitle")}
              </div>
              <div className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t("inspector.autoIncrementDesc")}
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
                <div className="text-xs font-semibold">
                  {t("inspector.stripGpsTitle")}
                </div>
                <div className="text-[10px] opacity-80 leading-snug">
                  {t("inspector.stripGpsDesc")}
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
