import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Aperture,
  Bookmark,
  BookmarkPlus,
  Calendar,
  Camera,
  Check,
  CopyCheck,
  FileUp,
  MapPinOff,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type AddCustomGearInput,
  type AppMetadata,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type CatalogSyncResult,
  type ExifPreset,
  extractLensOpticsFromModel,
  type FilmRoll,
  type GearCatalog,
  type RollExifConfig,
} from "../types/exif";
import { FilmCanisterIcon } from "./FilmCanisterIcon";
import { type ComboboxGroup, GroupedCombobox } from "./GroupedCombobox";

interface BatchInspectorProps {
  roll: FilmRoll;
  totalRolls: number;
  appMeta: AppMetadata | null;
  gearCatalog: GearCatalog;
  isCatalogSyncing: boolean;
  lastSyncResult: CatalogSyncResult | null;
  onSyncCatalog: () => void;
  onSaveCustomGear: (input: AddCustomGearInput) => void;
  onImportCustomJsonFile: (file: File) => void;
  onChangeConfig: (next: RollExifConfig) => void;
  onResetRollConfig: () => void;
  onCopyCameraLensToAllRolls: () => void;
  onExportCurrentRollOnly: () => void;
  presets: ExifPreset[];
  onSelectPreset: (presetId: string) => void;
  onOpenSavePresetModal: () => void;
  onDeletePreset: (presetId: string) => void;
}

/**
 * Resolves the vertical Film Brand accent color bar for the Film Roll card:
 * - Kodak: warm amber/gold
 * - Fujifilm: signature emerald green
 * - Ilford / B&W: monochrome silver
 * - Cinestill: crimson halation red
 */
function resolveFilmAccentBarClass(filmStock: string): string {
  const lower = filmStock.trim().toLowerCase();
  if (!lower) return "bg-amber-500/40 dark:bg-amber-500/35";
  if (
    lower.includes("fuji") ||
    lower.includes("velvia") ||
    lower.includes("provia") ||
    lower.includes("superia") ||
    lower.includes("natura")
  ) {
    return "bg-emerald-500";
  }
  if (
    lower.includes("ilford") ||
    lower.includes("hp5") ||
    lower.includes("fp4") ||
    lower.includes("delta") ||
    lower.includes("kentmere") ||
    lower.includes("tri-x") ||
    lower.includes("t-max") ||
    lower.includes("foma") ||
    lower.includes("rollei") ||
    lower.includes("agfa") ||
    lower.includes("acros")
  ) {
    return "bg-zinc-400 dark:bg-zinc-300";
  }
  if (lower.includes("cinestill")) {
    return "bg-rose-500";
  }
  if (
    lower.includes("kodak") ||
    lower.includes("portra") ||
    lower.includes("gold") ||
    lower.includes("ektar") ||
    lower.includes("ultramax") ||
    lower.includes("vision3")
  ) {
    return "bg-amber-400";
  }
  return "bg-amber-500";
}

export const BatchInspector: React.FC<BatchInspectorProps> = ({
  roll,
  totalRolls,
  appMeta,
  gearCatalog,
  isCatalogSyncing,
  lastSyncResult,
  onSyncCatalog,
  onSaveCustomGear,
  onImportCustomJsonFile,
  onChangeConfig,
  onResetRollConfig,
  onCopyCameraLensToAllRolls,
  onExportCurrentRollOnly,
  presets,
  onSelectPreset,
  onOpenSavePresetModal,
  onDeletePreset,
}) => {
  const { t } = useTranslation();
  const { config, selectedPresetId } = roll;

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [noteExpanded, setNoteExpanded] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  const hasNote = config.userComment.value.trim().length > 0;
  const isNoteVisible = noteExpanded || hasNote;

  useEffect(() => {
    if (!isMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isMenuOpen]);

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
          cam.format === "Custom"
            ? t("inspector.customGroup")
            : cam.format ?? undefined,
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
        config.focalLength.value == null && focalLength != null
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

  const filmAccentClass = resolveFilmAccentBarClass(config.filmStock.value);

  return (
    <aside className="w-[336px] lg:w-[356px] shrink-0 border-l border-zinc-200/80 dark:border-zinc-800/90 bg-white/95 dark:bg-zinc-950/90 flex flex-col min-h-0">
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onImportCustomJsonFile(file);
            e.target.value = "";
          }
        }}
      />

      {/* Minimalist Inspector Header: Preset Dropdown + Save + ••• Menu */}
      <div className="shrink-0 px-3.5 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800/90 flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0 flex items-center">
          <Bookmark className="w-3.5 h-3.5 text-amber-500 absolute left-2.5 pointer-events-none" />
          <select
            aria-label={t("inspector.presetPlaceholder")}
            data-testid="preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="w-full pl-7 pr-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 outline-none focus:border-amber-500/70 truncate"
          >
            <option value="">{t("inspector.presetPlaceholder")}</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenSavePresetModal}
          title={t("inspector.savePresetTooltip")}
          aria-label={t("inspector.savePresetTooltip")}
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 transition shrink-0"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
        </button>

        {selectedPresetId && (
          <button
            type="button"
            onClick={() => onDeletePreset(selectedPresetId)}
            title={t("inspector.deletePresetTooltip")}
            aria-label={t("inspector.deletePresetTooltip")}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-zinc-200/80 dark:border-zinc-800 text-zinc-400 hover:text-rose-500 transition shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}

        {/* ••• Overflow Menu */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            data-testid="inspector-more-menu-btn"
            title={t("inspector.moreMenuTooltip")}
            aria-label={t("inspector.moreMenuTooltip")}
            onClick={() => setIsMenuOpen((v) => !v)}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-8 z-50 w-60 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl py-1.5 text-xs">
              <button
                type="button"
                disabled={isCatalogSyncing}
                data-testid="sync-catalog-btn"
                onClick={() => {
                  onSyncCatalog();
                }}
                className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-amber-500 ${
                      isCatalogSyncing ? "animate-spin" : ""
                    }`}
                  />
                  {isCatalogSyncing
                    ? t("inspector.syncing")
                    : t("inspector.syncCatalog")}
                </span>
              </button>
              <div className="px-8 pb-1.5 text-[10px] text-zinc-400 dark:text-zinc-500 truncate">
                {catalogStatusLabel}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  jsonFileInputRef.current?.click();
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <FileUp className="w-3.5 h-3.5 text-amber-500" />
                {t("inspector.importCustomJson")}
              </button>

              <div className="my-1 border-t border-zinc-200/80 dark:border-zinc-800" />

              {totalRolls > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onCopyCameraLensToAllRolls();
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <CopyCheck className="w-3.5 h-3.5 text-amber-500" />
                    {t("inspector.copyToAllRolls")}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onExportCurrentRollOnly();
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Send className="w-3.5 h-3.5 text-amber-500" />
                    {t("inspector.exportCurrentOnly")}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, stripGps: !config.stripGps })
                }
                className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <span className="inline-flex items-center gap-2">
                  <MapPinOff className="w-3.5 h-3.5 text-emerald-500" />
                  {t("inspector.stripGpsToggle")}
                </span>
                {config.stripGps && (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onResetRollConfig();
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t("inspector.resetRoll")}
              </button>

              {appMeta && (
                <div className="mt-1 pt-1.5 px-3 border-t border-zinc-200/80 dark:border-zinc-800 text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                  Perfs {t("header.versionBadge", {
                    version: appMeta.version,
                    build: appMeta.buildNumber,
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3 Streamlined, Checkbox-Free Visual Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
        {/* Card 1: Gear Card (Camera & Lens) */}
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/55 p-3 space-y-2.5">
          {/* Camera Row */}
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
            <input
              type="text"
              data-testid="camera-make-input"
              aria-label={t("inspector.makePlaceholder")}
              value={config.make.value}
              placeholder={t("inspector.makePlaceholder")}
              onChange={(e) => setStringField("make", e.target.value)}
              className={`w-24 shrink-0 px-2.5 py-1.5 rounded-lg text-xs border outline-none transition ${
                config.make.value.trim()
                  ? "bg-white dark:bg-zinc-900 border-amber-500/60 dark:border-amber-500/50 text-zinc-900 dark:text-zinc-100"
                  : "bg-zinc-50/90 dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-amber-500/60"
              }`}
            />
            <GroupedCombobox<CatalogCamera>
              ariaLabel={t("inspector.cameraModelPlaceholder")}
              placeholder={t("inspector.cameraModelPlaceholder")}
              testId="camera-model-combobox"
              value={config.model.value}
              groups={cameraGroups}
              isInCatalog={isCameraInCatalog}
              onSaveToCatalog={() => {
                const model = config.model.value.trim();
                if (!model) return;
                onSaveCustomGear({
                  category: "camera",
                  make: config.make.value.trim(),
                  model,
                });
              }}
              onInputChange={(v) => setStringField("model", v)}
              onSelectOption={(opt) => {
                if (opt.meta) handleSelectCameraOption(opt.meta);
              }}
            />
          </div>

          {/* Lens Row */}
          <div className="flex items-center gap-2">
            <Aperture className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
            <input
              type="text"
              data-testid="lens-make-input"
              aria-label={t("inspector.lensMakePlaceholder")}
              value={config.lensMake.value}
              placeholder={t("inspector.lensMakePlaceholder")}
              onChange={(e) => setStringField("lensMake", e.target.value)}
              className={`w-24 shrink-0 px-2.5 py-1.5 rounded-lg text-xs border outline-none transition ${
                config.lensMake.value.trim()
                  ? "bg-white dark:bg-zinc-900 border-amber-500/60 dark:border-amber-500/50 text-zinc-900 dark:text-zinc-100"
                  : "bg-zinc-50/90 dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-amber-500/60"
              }`}
            />
            <GroupedCombobox<CatalogLens>
              ariaLabel={t("inspector.lensModelPlaceholder")}
              placeholder={t("inspector.lensModelPlaceholder")}
              testId="lens-model-combobox"
              value={config.lensModel.value}
              groups={lensGroups}
              isInCatalog={isLensInCatalog}
              onSaveToCatalog={() => {
                const model = config.lensModel.value.trim();
                if (!model) return;
                onSaveCustomGear({
                  category: "lens",
                  make: config.lensMake.value.trim(),
                  model,
                  focalLength: config.focalLength.value,
                  aperture: config.fNumber.value,
                });
              }}
              onInputChange={handleCustomLensInput}
              onSelectOption={(opt) => {
                if (opt.meta) handleSelectLensOption(opt.meta);
              }}
            />
          </div>

          {/* Compact Optics Pill Trio: 50 mm · f/ 1.4 · 1/250 s */}
          <div className="pl-6 grid grid-cols-3 gap-2">
            <div className="flex items-center rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/70 px-2.5 py-1 focus-within:border-amber-500/60">
              <input
                type="number"
                step="0.1"
                min="0"
                data-testid="focal-length-input"
                aria-label="mm"
                placeholder="50"
                value={config.focalLength.value ?? ""}
                onChange={(e) => setNumberField("focalLength", e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 outline-none"
              />
              <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 ml-1 shrink-0">
                mm
              </span>
            </div>

            <div className="flex items-center rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/70 px-2.5 py-1 focus-within:border-amber-500/60">
              <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 mr-1 shrink-0">
                f/
              </span>
              <input
                type="number"
                step="0.1"
                min="0"
                data-testid="aperture-input"
                aria-label="f/"
                placeholder="1.4"
                value={config.fNumber.value ?? ""}
                onChange={(e) => setNumberField("fNumber", e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 outline-none"
              />
            </div>

            <div className="flex items-center rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/70 px-2.5 py-1 focus-within:border-amber-500/60">
              <input
                type="text"
                aria-label="s"
                placeholder="1/250"
                value={config.exposureTime.value}
                onChange={(e) => setStringField("exposureTime", e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 outline-none"
              />
              <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 ml-1 shrink-0">
                s
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Film Roll Card (Dynamic Brand Color Accent Bar + ISO Pill + +Note Toggle) */}
        <div className="relative rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/55 p-3 pl-4 space-y-2 overflow-hidden">
          <div
            aria-hidden="true"
            className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors ${filmAccentClass}`}
          />

          <div className="flex items-center gap-2">
            <FilmCanisterIcon
              active={Boolean(config.filmStock.value.trim())}
              size="sm"
            />
            <GroupedCombobox<CatalogFilm>
              ariaLabel={t("inspector.filmStockPlaceholder")}
              placeholder={t("inspector.filmStockPlaceholder")}
              testId="film-stock-combobox"
              value={config.filmStock.value}
              groups={filmGroups}
              isInCatalog={isFilmInCatalog}
              onSaveToCatalog={() => {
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
              }}
              onInputChange={handleCustomFilmInput}
              onSelectOption={(opt) => {
                if (opt.meta) handleSelectFilmOption(opt.meta);
              }}
            />

            {/* Inline Compact ISO Pill */}
            <div className="w-[84px] shrink-0 flex items-center rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/70 px-2 py-1.5 focus-within:border-amber-500/60">
              <span className="text-[10px] font-mono font-semibold text-zinc-400 dark:text-zinc-500 mr-1 shrink-0">
                ISO
              </span>
              <input
                type="number"
                step="1"
                min="1"
                data-testid="film-iso-input"
                aria-label="ISO"
                placeholder="400"
                value={config.iso.value ?? ""}
                onChange={(e) => setNumberField("iso", e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 outline-none"
              />
            </div>
          </div>

          {/* Collapsible + Note Toggle Pill */}
          <div className="pl-6">
            {!isNoteVisible ? (
              <button
                type="button"
                onClick={() => setNoteExpanded(true)}
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                {t("inspector.addNote")}
              </button>
            ) : (
              <div className="relative flex items-center">
                <input
                  type="text"
                  autoFocus={noteExpanded && !hasNote}
                  value={config.userComment.value}
                  placeholder={t("inspector.rollNotePlaceholder")}
                  onChange={(e) =>
                    setStringField("userComment", e.target.value)
                  }
                  className="w-full pl-2.5 pr-6 py-1 rounded-lg text-xs bg-zinc-50/90 dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-500 outline-none focus:border-amber-500/60"
                />
                <button
                  type="button"
                  onClick={() => {
                    setStringField("userComment", "");
                    setNoteExpanded(false);
                  }}
                  className="absolute right-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Sequence Time Card */}
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/55 p-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
            <input
              type="datetime-local"
              value={config.dateTime.baseDateTime}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: e.target.value.trim().length > 0,
                    baseDateTime: e.target.value,
                  },
                })
              }
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums bg-zinc-50/90 dark:bg-zinc-900/70 border border-zinc-200/90 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500/60"
            />
            <button
              type="button"
              data-testid="auto-increment-checkbox"
              title={t("inspector.perFrameTooltip")}
              aria-pressed={config.dateTime.autoIncrementPerFrame}
              onClick={() =>
                onChangeConfig({
                  ...config,
                  dateTime: {
                    ...config.dateTime,
                    enabled: true,
                    autoIncrementPerFrame:
                      !config.dateTime.autoIncrementPerFrame,
                  },
                })
              }
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-mono font-semibold shrink-0 border transition ${
                config.dateTime.autoIncrementPerFrame
                  ? "bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300"
                  : "bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500"
              }`}
            >
              {t("inspector.perFrameToggle")}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
