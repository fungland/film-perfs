import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Aperture,
  Bookmark,
  BookmarkPlus,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Compass,
  Contrast,
  CopyCheck,
  Film,
  Layers,
  Loader2,
  Lock,
  MapPin,
  MapPinOff,
  MoreHorizontal,
  RotateCcw,
  RotateCcwSquare,
  RotateCwSquare,
  ScanLine,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type AddCustomGearInput,
  type CatalogCamera,
  type CatalogFilm,
  type CatalogLens,
  type DateImprintOrder,
  type DateImprintProgressEvent,
  type ExifPreset,
  extractLensOpticsFromModel,
  type FilmRoll,
  formatGpsCoordinates,
  formatHeadingCardinal,
  formatStepShortLabel,
  type FrameLensOverride,
  type GearCatalog,
  type NegativeColorMode,
  type NegativePreviewMode,
  resolveEffectiveFrameLens,
  resolveFrameNegativePreview,
  type RollExifConfig,
  type RollTimestampResolution,
  summarizeRollNegativeDetection,
  type TimeIncrementStepSeconds,
} from "../types/exif";
import {
  formatDeltaDegBadge,
  getPreviewDeltaDeg,
  isMirroredOrientation,
  isOrientationModified,
  isRotatableOrientation,
  type RotationDirection,
} from "../utils/orientation";
import { getPrimaryModLabel } from "../utils/platform";
import { type ComboboxGroup, GroupedCombobox } from "./GroupedCombobox";

interface BatchInspectorProps {
  roll: FilmRoll;
  totalRolls: number;
  incrementStepSeconds: TimeIncrementStepSeconds;
  timestampResolution: RollTimestampResolution;
  gearCatalog: GearCatalog;
  onSaveCustomGear: (input: AddCustomGearInput) => void;
  onChangeConfig: (next: RollExifConfig) => void;
  onPatchSelectedFramesLens: (patch: Partial<FrameLensOverride>) => void;
  onResetSelectedFramesLens: () => void;
  onSetSingleFrameTimestamp: (nextDateTime: string) => void;
  onApplyMultiFrameTimestamps: (
    startDateTime: string,
    autoIncrement: boolean
  ) => void;
  onResetSelectedFramesTimestamp: () => void;
  onAutoStaggerRollTimestamps: () => void;
  dateImprintOrder: DateImprintOrder;
  onChangeDateImprintOrder: (next: DateImprintOrder) => void;
  isDetectingDateImprints: boolean;
  dateImprintProgress: DateImprintProgressEvent | null;
  onDetectDateImprints: () => void;
  hasAiApiKey: boolean;
  onOpenAiLocationLookup: (framePath: string) => void;
  onOpenManualLocation: (framePath: string) => void;
  onOpenAiSettings: () => void;
  onClearFramesGps: (framePaths: string[]) => void;
  onClearFrameSelection: () => void;
  onResetRollConfig: () => void;
  onCopyCameraLensToAllRolls: () => void;
  onExportCurrentRollOnly: () => void;
  presets: ExifPreset[];
  onSelectPreset: (presetId: string) => void;
  onOpenSavePresetModal: () => void;
  onDeletePreset: (presetId: string) => void;
  onSetRollNegativePreviewMode: (mode: NegativePreviewMode) => void;
  onSetFramesNegativePreviewOverride: (
    targetFramePaths: string[],
    mode: NegativePreviewMode
  ) => void;
  onSetRollNegativeColorMode: (mode: NegativeColorMode) => void;
  onSetFramesNegativeColorOverride: (
    targetFramePaths: string[],
    mode: NegativeColorMode
  ) => void;
  onRestoreOriginalNegativePreview: () => void;
  onRotateFrames: (
    targetFramePaths: string[],
    direction: RotationDirection
  ) => void;
  onResetFramesOrientation: (targetFramePaths: string[]) => void;
}

function normalizeBrandToken(raw: string): string {
  return raw
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function doesCameraMatchMake(cam: CatalogCamera, rawQuery: string): boolean {
  const q = normalizeBrandToken(rawQuery);
  if (!q) return false;
  const makeNorm = normalizeBrandToken(cam.make);
  if (makeNorm === q) return true;
  if (q.length >= 3 && makeNorm.startsWith(q)) return true;
  return false;
}

function doesLensMatchMake(lens: CatalogLens, rawQuery: string): boolean {
  const q = normalizeBrandToken(rawQuery);
  if (!q) return false;
  const makeNorm = normalizeBrandToken(lens.make);
  const groupNorm = normalizeBrandToken(lens.group || "");
  const modelNorm = normalizeBrandToken(lens.model);

  if (makeNorm === q || groupNorm === q) return true;
  if (q === "super-takumar" || q === "takumar") {
    return modelNorm.includes("takumar");
  }
  if (q === "helios") {
    return makeNorm === "helios" || modelNorm.includes("helios");
  }
  if (q === "zeiss" || q === "carl zeiss") {
    return makeNorm.includes("zeiss");
  }
  if (q.length >= 3) {
    if (makeNorm.startsWith(q) || groupNorm.startsWith(q)) return true;
    if (modelNorm.startsWith(`${q} `) || modelNorm.startsWith(`${q}-`)) {
      return true;
    }
  }
  return false;
}

function compareGroupLabelsAlpha(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: "base" });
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
  incrementStepSeconds,
  timestampResolution,
  gearCatalog,
  onSaveCustomGear,
  onChangeConfig,
  onPatchSelectedFramesLens,
  onResetSelectedFramesLens,
  onSetSingleFrameTimestamp,
  onApplyMultiFrameTimestamps,
  onResetSelectedFramesTimestamp,
  onAutoStaggerRollTimestamps,
  dateImprintOrder,
  onChangeDateImprintOrder,
  isDetectingDateImprints,
  dateImprintProgress,
  onDetectDateImprints,
  hasAiApiKey,
  onOpenAiLocationLookup,
  onOpenManualLocation,
  onOpenAiSettings,
  onClearFramesGps,
  onClearFrameSelection,
  onResetRollConfig,
  onCopyCameraLensToAllRolls,
  onExportCurrentRollOnly,
  presets,
  onSelectPreset,
  onOpenSavePresetModal,
  onDeletePreset,
  onSetRollNegativePreviewMode,
  onSetFramesNegativePreviewOverride,
  onSetRollNegativeColorMode,
  onSetFramesNegativeColorOverride,
  onRestoreOriginalNegativePreview,
  onRotateFrames,
  onResetFramesOrientation,
}) => {
  const { t } = useTranslation();
  const { config, selectedPresetId } = roll;

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [noteExpanded, setNoteExpanded] = useState(false);
  const [multiFrameIncrement, setMultiFrameIncrement] = useState(true);

  const menuRef = useRef<HTMLDivElement | null>(null);

  const hasNote = config.userComment.value.trim().length > 0;
  const isNoteVisible = noteExpanded || hasNote;

  const selectedFrames = useMemo(() => {
    if (roll.selectedFrameIds.length === 0) return [];
    const idSet = new Set(roll.selectedFrameIds);
    return roll.frames.filter((f) => idSet.has(f.path));
  }, [roll.frames, roll.selectedFrameIds]);

  const isFrameMode = selectedFrames.length > 0;
  const isSingleFrameMode = selectedFrames.length === 1;
  const isMultiFrameMode = selectedFrames.length > 1;
  const selectedOrderKey = selectedFrames.map((f) => f.path).join("|");
  const anySelectedHasTimestampOverride = selectedFrames.some((f) =>
    Boolean(f.timestampOverride?.trim())
  );

  useEffect(() => {
    if (selectedFrames.length <= 1) return;
    const firstKey = timestampResolution.byPath[selectedFrames[0].path]?.exifTimestamp;
    const allIdentical =
      Boolean(firstKey) &&
      selectedFrames.every(
        (f) => timestampResolution.byPath[f.path]?.exifTimestamp === firstKey
      );
    setMultiFrameIncrement(!allIdentical);
    // Sync default multi-frame toggle only when selection set changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll.id, selectedOrderKey]);

  const frameLensConsensus = useMemo(() => {
    if (!isFrameMode) return null;
    const effList = selectedFrames.map((f) =>
      resolveEffectiveFrameLens(config, f.lensOverride)
    );
    const summarize = (key: keyof FrameLensOverride) => {
      const first = effList[0][key];
      const mixed = effList.some((item) => item[key] !== first);
      return { value: mixed ? "" : first, mixed };
    };
    return {
      lensMake: summarize("lensMake"),
      lensModel: summarize("lensModel"),
      focalLength: summarize("focalLength"),
      aperture: summarize("aperture"),
      shutterSpeed: summarize("shutterSpeed"),
      anyHasOverride: selectedFrames.some((f) => f.lensOverride != null),
    };
  }, [isFrameMode, selectedFrames, config]);

  const activeLensMakeValue = isFrameMode
    ? frameLensConsensus?.lensMake.value ?? ""
    : config.lensMake.value;
  const activeLensModelValue = isFrameMode
    ? frameLensConsensus?.lensModel.value ?? ""
    : config.lensModel.value;
  const activeFocalValue = isFrameMode
    ? frameLensConsensus?.focalLength.value ?? ""
    : config.focalLength.value != null
      ? String(config.focalLength.value)
      : "";
  const activeApertureValue = isFrameMode
    ? frameLensConsensus?.aperture.value ?? ""
    : config.fNumber.value != null
      ? String(config.fNumber.value)
      : "";
  const activeShutterValue = isFrameMode
    ? frameLensConsensus?.shutterSpeed.value ?? ""
    : config.exposureTime.value;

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

  const stepShortLabel = formatStepShortLabel(incrementStepSeconds);

  const localizeGroupLabel = (rawGroup: string): string => {
    if (rawGroup === "Disposable Cameras" || rawGroup === "Disposable") {
      return t("inspector.disposableGroup");
    }
    if (rawGroup === "Custom" || rawGroup === "Custom · Custom") {
      return t("inspector.customGroup");
    }
    if (rawGroup.endsWith(" · Custom")) {
      const brand = rawGroup.slice(0, -" · Custom".length);
      return t("inspector.customBrandSuffix", { brand });
    }
    return rawGroup;
  };

  const cameraMakeGroups = useMemo<ComboboxGroup<string>[]>(() => {
    const counts = new Map<string, { display: string; count: number }>();
    for (const cam of gearCatalog.cameras) {
      const clean = cam.make.trim();
      if (!clean) continue;
      const key = normalizeBrandToken(clean);
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { display: clean, count: 1 });
      }
    }

    const sorted = Array.from(counts.values()).sort((a, b) => {
      if (a.display === "Custom") return 1;
      if (b.display === "Custom") return -1;
      return compareGroupLabelsAlpha(a.display, b.display);
    });

    return [
      {
        label: "",
        options: sorted.map(({ display, count }) => ({
          id: `cam-make-${display}`,
          label: localizeGroupLabel(display),
          value: display,
          badge: String(count),
          searchKeywords: `${display} ${normalizeBrandToken(display)}`,
          meta: display,
        })),
      },
    ];
  }, [gearCatalog.cameras, t]);

  const lensMakeGroups = useMemo<ComboboxGroup<string>[]>(() => {
    const entries = new Map<
      string,
      { display: string; count: number; mounts: Set<string> }
    >();

    const upsertEntry = (brand: string, mount?: string) => {
      const clean = brand.trim();
      if (!clean) return;
      const key = normalizeBrandToken(clean);
      let entry = entries.get(key);
      if (!entry) {
        entry = { display: clean, count: 0, mounts: new Set<string>() };
        entries.set(key, entry);
      }
      entry.count += 1;
      if (mount?.trim()) entry.mounts.add(mount.trim());
    };

    let takumarCount = 0;
    let heliosCount = 0;

    for (const lens of gearCatalog.lenses) {
      upsertEntry(lens.make, lens.group);
      const modelNorm = normalizeBrandToken(lens.model);
      const makeNorm = normalizeBrandToken(lens.make);
      if (modelNorm.includes("takumar") && makeNorm !== "super-takumar") {
        takumarCount += 1;
      }
      if (modelNorm.includes("helios") && makeNorm !== "helios") {
        heliosCount += 1;
      }
    }

    if (takumarCount > 0 && !entries.has("super-takumar")) {
      entries.set("super-takumar", {
        display: "Super-Takumar",
        count: takumarCount,
        mounts: new Set(["M42 Screw Mount", "Asahi Pentax"]),
      });
    }
    if (heliosCount > 0 && !entries.has("helios")) {
      entries.set("helios", {
        display: "Helios",
        count: heliosCount,
        mounts: new Set(["M42 Screw Mount", "KMZ"]),
      });
    }

    const sorted = Array.from(entries.values()).sort((a, b) => {
      if (a.display === "Custom") return 1;
      if (b.display === "Custom") return -1;
      return compareGroupLabelsAlpha(a.display, b.display);
    });

    return [
      {
        label: "",
        options: sorted.map(({ display, count, mounts }) => ({
          id: `lens-make-${display}`,
          label: localizeGroupLabel(display),
          value: display,
          badge: String(count),
          searchKeywords: `${display} ${normalizeBrandToken(
            display
          )} ${Array.from(mounts).join(" ")}`,
          meta: display,
        })),
      },
    ];
  }, [gearCatalog.lenses, t]);

  const cameraGroups = useMemo<ComboboxGroup<CatalogCamera>[]>(() => {
    const activeMakeRaw = config.make.value.trim();
    const buildCameraOption = (cam: CatalogCamera, showMakePrefix: boolean) => {
      const rawGroup = cam.group || cam.make;
      const isDisposableGroup =
        rawGroup === "Disposable Cameras" || cam.format === "Disposable";
      const optionLabel = showMakePrefix
        ? `${cam.make} ${cam.model}`
        : cam.model;
      const badge =
        cam.format === "Disposable"
          ? t("inspector.disposableBadge")
          : cam.format === "Custom"
            ? t("inspector.customGroup")
            : cam.format ?? undefined;
      const isUtsurundesu =
        cam.model.includes("Simple Ace") || cam.model.includes("寫ルンです");
      const disposableKeywords = isDisposableGroup
        ? `disposable single use single-use 即棄相機 一次性相機 レンズ付きフィルム ${isUtsurundesu ? "写ルンです 寫ルンです utsurundesu " : ""
        }${cam.fixedFilm ?? ""} ${cam.fixedLensModel ?? ""}`
        : "";

      return {
        id: `cam-${rawGroup}-${cam.make}-${cam.model}`,
        label: optionLabel,
        value: cam.model,
        badge,
        searchKeywords: `${cam.make} ${normalizeBrandToken(cam.make)} ${cam.model
          } ${disposableKeywords}`,
        meta: cam,
      };
    };

    const pinnedOptions: ComboboxGroup<CatalogCamera>["options"] = [];
    let pinnedTitle = activeMakeRaw;
    const remainingMap = new Map<string, ComboboxGroup<CatalogCamera>>();

    for (const cam of gearCatalog.cameras) {
      if (activeMakeRaw && doesCameraMatchMake(cam, activeMakeRaw)) {
        if (
          normalizeBrandToken(cam.make) === normalizeBrandToken(activeMakeRaw)
        ) {
          pinnedTitle = cam.make;
        }
        pinnedOptions.push(buildCameraOption(cam, false));
        continue;
      }

      const rawGroup = cam.group || cam.make;
      const isDisposableGroup =
        rawGroup === "Disposable Cameras" || cam.format === "Disposable";
      const label = localizeGroupLabel(rawGroup);
      let grp = remainingMap.get(label);
      if (!grp) {
        grp = { label, options: [] };
        remainingMap.set(label, grp);
      }
      grp.options.push(buildCameraOption(cam, isDisposableGroup));
    }

    const sortedRemaining = Array.from(remainingMap.values()).sort((a, b) =>
      compareGroupLabelsAlpha(a.label, b.label)
    );

    if (pinnedOptions.length > 0) {
      return [
        {
          label: localizeGroupLabel(pinnedTitle),
          pinned: true,
          options: pinnedOptions,
        },
        ...sortedRemaining,
      ];
    }

    return sortedRemaining;
  }, [gearCatalog.cameras, config.make.value, t]);

  const lensGroups = useMemo<ComboboxGroup<CatalogLens>[]>(() => {
    const activeLensMakeRaw = activeLensMakeValue.trim();

    const buildLensOption = (lens: CatalogLens) => {
      const rawGroup = lens.group || lens.make;
      const badgeParts: string[] = [];
      if (lens.focalLength != null) badgeParts.push(`${lens.focalLength}mm`);
      if (lens.maxAperture != null) badgeParts.push(`f/${lens.maxAperture}`);
      return {
        id: `lens-${rawGroup}-${lens.make}-${lens.model}`,
        label: lens.model,
        value: lens.model,
        badge: badgeParts.join(" ") || localizeGroupLabel(lens.make),
        searchKeywords: `${lens.make} ${normalizeBrandToken(
          lens.make
        )} ${rawGroup} ${lens.model}`,
        meta: lens,
      };
    };

    const pinnedOptions: ComboboxGroup<CatalogLens>["options"] = [];
    let pinnedTitle = activeLensMakeRaw;
    const knownMakeMatch = lensMakeGroups[0]?.options.find(
      (o) =>
        normalizeBrandToken(o.value) === normalizeBrandToken(activeLensMakeRaw)
    );
    if (knownMakeMatch) {
      pinnedTitle = knownMakeMatch.value;
    }

    const remainingMap = new Map<string, ComboboxGroup<CatalogLens>>();

    for (const lens of gearCatalog.lenses) {
      if (activeLensMakeRaw && doesLensMatchMake(lens, activeLensMakeRaw)) {
        pinnedOptions.push(buildLensOption(lens));
        continue;
      }

      const rawGroup = lens.group || lens.make;
      const groupName = localizeGroupLabel(rawGroup);
      let grp = remainingMap.get(groupName);
      if (!grp) {
        grp = { label: groupName, options: [] };
        remainingMap.set(groupName, grp);
      }
      grp.options.push(buildLensOption(lens));
    }

    const sortedRemaining = Array.from(remainingMap.values()).sort((a, b) =>
      compareGroupLabelsAlpha(a.label, b.label)
    );

    if (pinnedOptions.length > 0) {
      return [
        {
          label: localizeGroupLabel(pinnedTitle),
          pinned: true,
          options: pinnedOptions,
        },
        ...sortedRemaining,
      ];
    }

    return sortedRemaining;
  }, [gearCatalog.lenses, activeLensMakeValue, lensMakeGroups, t]);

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
    const currentMake = config.make.value.trim();
    const isCurrentKnownCatalogMake = cameraMakeGroups[0]?.options.some(
      (o) => normalizeBrandToken(o.value) === normalizeBrandToken(currentMake)
    );
    const shouldUpdateMake =
      !currentMake ||
      Boolean(cam.fixedLensModel) ||
      (isCurrentKnownCatalogMake && !doesCameraMatchMake(cam, currentMake));

    const nextMake =
      shouldUpdateMake && cam.make.trim()
        ? { enabled: true, value: cam.make }
        : config.make;

    onChangeConfig({
      ...config,
      make: nextMake,
      model: { enabled: true, value: cam.model },
      lensMake: cam.fixedLensModel
        ? { enabled: true, value: cam.make }
        : config.lensMake,
      lensModel: cam.fixedLensModel
        ? { enabled: true, value: cam.fixedLensModel }
        : config.lensModel,
      focalLength:
        cam.fixedFocalLength != null
          ? { enabled: true, value: cam.fixedFocalLength }
          : config.focalLength,
      fNumber:
        cam.fixedAperture != null
          ? { enabled: true, value: cam.fixedAperture }
          : config.fNumber,
      exposureTime: cam.fixedShutter
        ? { enabled: true, value: cam.fixedShutter }
        : config.exposureTime,
      filmStock: cam.fixedFilm
        ? { enabled: true, value: cam.fixedFilm }
        : config.filmStock,
      iso:
        cam.fixedIso != null
          ? { enabled: true, value: cam.fixedIso }
          : config.iso,
    });
  };

  const handleSelectLensOption = (lens: CatalogLens) => {
    const { focalLength, maxAperture } = extractLensOpticsFromModel(
      lens.model,
      lens.focalLength,
      lens.maxAperture
    );
    const currentLensMake = activeLensMakeValue.trim();
    const isCurrentKnownLensMake = lensMakeGroups[0]?.options.some(
      (o) =>
        normalizeBrandToken(o.value) === normalizeBrandToken(currentLensMake)
    );
    const shouldUpdateLensMake =
      !currentLensMake ||
      Boolean(frameLensConsensus?.lensMake.mixed) ||
      (isCurrentKnownLensMake && !doesLensMatchMake(lens, currentLensMake));

    if (isFrameMode) {
      onPatchSelectedFramesLens({
        ...(shouldUpdateLensMake ? { lensMake: lens.make } : {}),
        lensModel: lens.model,
        ...(focalLength != null ? { focalLength: String(focalLength) } : {}),
        ...(maxAperture != null ? { aperture: String(maxAperture) } : {}),
      });
      return;
    }

    onChangeConfig({
      ...config,
      lensMake: shouldUpdateLensMake
        ? { enabled: true, value: lens.make }
        : config.lensMake,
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
    if (isFrameMode) {
      onPatchSelectedFramesLens({
        lensModel: rawModel,
        ...(!activeFocalValue.trim() && focalLength != null
          ? { focalLength: String(focalLength) }
          : {}),
      });
      return;
    }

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
    const makeNorm = normalizeBrandToken(config.make.value);
    return gearCatalog.cameras.some(
      (c) =>
        c.model.trim().toLowerCase() === modelLower &&
        (!makeNorm || normalizeBrandToken(c.make) === makeNorm)
    );
  }, [gearCatalog.cameras, config.make.value, config.model.value]);

  const isLensInCatalog = useMemo(() => {
    const modelLower = activeLensModelValue.trim().toLowerCase();
    if (!modelLower) return false;
    const makeRaw = activeLensMakeValue.trim();
    const inLenses = gearCatalog.lenses.some(
      (l) =>
        l.model.trim().toLowerCase() === modelLower &&
        (!makeRaw || doesLensMatchMake(l, makeRaw))
    );
    if (inLenses) return true;
    const makeLower = makeRaw.toLowerCase();
    return gearCatalog.cameras.some(
      (c) =>
        c.fixedLensModel?.trim().toLowerCase() === modelLower &&
        (!makeLower || c.make.trim().toLowerCase() === makeLower)
    );
  }, [
    gearCatalog.lenses,
    gearCatalog.cameras,
    activeLensMakeValue,
    activeLensModelValue,
  ]);

  const isFilmInCatalog = useMemo(() => {
    const filmLower = config.filmStock.value.trim().toLowerCase();
    if (!filmLower) return false;
    return gearCatalog.films.some(
      (f) => f.name.trim().toLowerCase() === filmLower
    );
  }, [gearCatalog.films, config.filmStock.value]);

  const filmAccentClass = resolveFilmAccentBarClass(config.filmStock.value);
  const selectedPreset = useMemo(
    () => presets.find((p) => p.id === selectedPresetId) ?? null,
    [presets, selectedPresetId]
  );

  const mixedText = t("inspector.mixedPlaceholder");

  return (
    <aside className="w-[21rem] lg:w-[22rem] shrink-0 border-l border-[#8B7355]/20 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#161310] flex flex-col min-h-0">
      {/* Context-Aware Amber Frame Selection Banner (when selectedFrames > 0) */}
      {isFrameMode && (
        <div
          data-testid="frame-selection-banner"
          className="shrink-0 px-4 py-2 border-b border-amber-500/25 bg-amber-500/[0.11] dark:bg-amber-500/[0.14] flex items-center justify-between gap-2 min-h-14"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Layers className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-[#7A4B14] dark:text-amber-200 truncate tabular-nums">
              {t("inspector.framesSelected", { count: selectedFrames.length })}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="reset-frame-lens-btn"
              disabled={!frameLensConsensus?.anyHasOverride}
              onClick={onResetSelectedFramesLens}
              className="px-2 py-1 rounded-md text-[0.6875rem] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-[#7A4B14] dark:text-amber-200 border-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t("inspector.resetToRollLens")}
            </button>
            <button
              type="button"
              data-testid="clear-frame-selection-btn"
              title={t("inspector.deselectFramesTooltip")}
              aria-label={t("inspector.deselectFramesTooltip")}
              onClick={onClearFrameSelection}
              className="p-1 rounded-md text-[#8C5A1E] dark:text-amber-300 hover:bg-amber-500/25 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Minimalist Inspector Header: Preset Dropdown + Save + ••• Roll Actions Menu */}
      <div
        className={`shrink-0 px-4 py-2.5 border-b border-[#8B7355]/20 dark:border-[#2C2621] min-h-14 flex items-center gap-1.5 transition-opacity ${isFrameMode ? "opacity-45 pointer-events-none select-none" : ""
          }`}
      >
        <div
          data-testid="preset-selector-trigger"
          className="relative flex-1 min-w-0 flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EFE8DC]/70 dark:bg-[#1D1915] hover:bg-[#E8DFCF]/90 dark:hover:bg-[#25201B] border border-transparent focus-within:border-amber-500/60 transition-colors"
        >
          <Bookmark className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0 pointer-events-none" />
          <span
            className={`flex-1 min-w-0 truncate pointer-events-none ${selectedPreset
              ? "text-[#2C2218] dark:text-[#F4EFE6]"
              : "text-[#6E563D] dark:text-[#A89C8E]"
              }`}
          >
            {selectedPreset ? selectedPreset.name : t("inspector.presetPlaceholder")}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-[#8B7355] dark:text-[#786D61] shrink-0 pointer-events-none" />
          <select
            aria-label={t("inspector.presetPlaceholder")}
            data-testid="preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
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
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-[#EFE8DC]/70 dark:bg-[#1D1915] hover:bg-[#E8DFCF]/90 dark:hover:bg-[#25201B] text-[#6E563D] dark:text-[#A89C8E] hover:text-[#8C5A1E] dark:hover:text-amber-400 transition-colors shrink-0"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
        </button>

        {selectedPresetId && (
          <button
            type="button"
            onClick={() => onDeletePreset(selectedPresetId)}
            title={t("inspector.deletePresetTooltip")}
            aria-label={t("inspector.deletePresetTooltip")}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-[#EFE8DC]/70 dark:bg-[#1D1915] hover:bg-rose-500/10 text-[#8B7355] dark:text-[#A89C8E] hover:text-rose-600 dark:hover:text-rose-400 transition-colors shrink-0"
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
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-[#EFE8DC]/70 dark:bg-[#1D1915] hover:bg-[#E8DFCF]/90 dark:hover:bg-[#25201B] text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-8 z-50 w-56 rounded-xl border border-[#8B7355]/20 dark:border-white/[0.1] bg-white/95 dark:bg-[#1E1A16]/95 backdrop-blur-md shadow-2xl py-1.5 text-xs">
              {totalRolls > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onCopyCameraLensToAllRolls();
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#FAF7F2] dark:hover:bg-[#26211C] transition-colors"
                  >
                    <CopyCheck className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                    {t("inspector.copyToAllRolls")}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onExportCurrentRollOnly();
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#FAF7F2] dark:hover:bg-[#26211C] transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500" />
                    {t("inspector.exportCurrentOnly")}
                  </button>

                  <div className="my-1 border-t border-[#8B7355]/15 dark:border-[#2C2621]" />
                </>
              )}

              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, stripGps: !config.stripGps })
                }
                className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#FAF7F2] dark:hover:bg-[#26211C] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <MapPinOff className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500" />
                  {t("inspector.stripGpsToggle")}
                </span>
                {config.stripGps && (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onResetRollConfig();
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t("inspector.resetRoll")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* De-boxed 3 Inspector Sections Separated by Whisper Hairlines */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#8B7355]/20 dark:divide-[#2C2621]">
        {/* Section 1: Gear (Camera & Lens) */}
        <div className="px-4 py-4 space-y-3">
          {/* Camera Row (Locked to Roll-wide in Frame Selection Mode) */}
          <div
            className={`space-y-1 transition-opacity ${isFrameMode ? "opacity-45 pointer-events-none select-none" : ""
              }`}
          >
            {isFrameMode && (
              <div className="flex items-center justify-end">
                <span className="inline-flex items-center gap-1 text-[0.625rem] font-mono text-[#8B7355] dark:text-[#786D61]">
                  <Lock className="w-2.5 h-2.5" />
                  {t("inspector.rollWideBadge")}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#8B7355] dark:text-[#786D61] shrink-0" />
              <GroupedCombobox<string>
                ariaLabel={t("inspector.makePlaceholder")}
                placeholder={t("inspector.makePlaceholder")}
                testId="camera-make-input"
                containerClassName="w-24 shrink-0"
                dropdownAlign="left"
                dropdownWidthPx={192}
                allowClear
                showCatalogStatus={false}
                value={config.make.value}
                groups={cameraMakeGroups}
                onInputChange={(v) => setStringField("make", v)}
                onSelectOption={(opt) => setStringField("make", opt.value)}
              />
              <GroupedCombobox<CatalogCamera>
                ariaLabel={t("inspector.cameraModelPlaceholder")}
                placeholder={t("inspector.cameraModelPlaceholder")}
                testId="camera-model-combobox"
                dropdownAlign="right"
                dropdownWidthPx={320}
                dropdownClassName=""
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
          </div>

          {/* Lens & Optics Subsection (Flat Left Accent Bar in Frame Selection Mode) */}
          <div
            className={
              isFrameMode
                ? "border-l-2 border-amber-500 pl-3 -ml-3 py-1 bg-amber-500/[0.05] dark:bg-amber-500/[0.07] rounded-r-lg space-y-2.5"
                : "space-y-2.5"
            }
          >
            {isFrameMode && (
              <div className="flex items-center justify-between">
                <span className="text-[0.625rem] font-mono font-semibold uppercase tracking-wider text-[#8C5A1E] dark:text-amber-300">
                  {t("inspector.frameLensSectionBadge")}
                </span>
              </div>
            )}

            {/* Lens Row */}
            <div className="flex items-center gap-2">
              <Aperture
                className={`w-4 h-4 shrink-0 ${isFrameMode
                  ? "text-[#8C5A1E] dark:text-amber-400"
                  : "text-[#8B7355] dark:text-[#786D61]"
                  }`}
              />
              <GroupedCombobox<string>
                ariaLabel={t("inspector.lensMakePlaceholder")}
                placeholder={
                  frameLensConsensus?.lensMake.mixed
                    ? mixedText
                    : t("inspector.lensMakePlaceholder")
                }
                testId="lens-make-input"
                containerClassName="w-24 shrink-0"
                dropdownAlign="left"
                dropdownWidthPx={192}
                allowClear
                showCatalogStatus={false}
                value={activeLensMakeValue}
                groups={lensMakeGroups}
                onInputChange={(v) =>
                  isFrameMode
                    ? onPatchSelectedFramesLens({ lensMake: v })
                    : setStringField("lensMake", v)
                }
                onSelectOption={(opt) =>
                  isFrameMode
                    ? onPatchSelectedFramesLens({ lensMake: opt.value })
                    : setStringField("lensMake", opt.value)
                }
              />
              <GroupedCombobox<CatalogLens>
                ariaLabel={t("inspector.lensModelPlaceholder")}
                placeholder={
                  frameLensConsensus?.lensModel.mixed
                    ? mixedText
                    : t("inspector.lensModelPlaceholder")
                }
                testId="lens-model-combobox"
                dropdownAlign="right"
                dropdownWidthPx={320}
                dropdownClassName=""
                value={activeLensModelValue}
                groups={lensGroups}
                isInCatalog={isLensInCatalog}
                onSaveToCatalog={() => {
                  const model = activeLensModelValue.trim();
                  if (!model) return;
                  const flNum = parseFloat(activeFocalValue);
                  const apNum = parseFloat(activeApertureValue);
                  onSaveCustomGear({
                    category: "lens",
                    make: activeLensMakeValue.trim(),
                    model,
                    focalLength: Number.isNaN(flNum) ? null : flNum,
                    aperture: Number.isNaN(apNum) ? null : apNum,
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
              <div className="flex items-center rounded-lg border border-transparent bg-[#EFE8DC]/70 dark:bg-[#1D1915] px-2.5 py-1.5 focus-within:bg-white dark:focus-within:bg-[#221D19] focus-within:border-amber-500/60 transition-colors">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  data-testid="focal-length-input"
                  aria-label="mm"
                  placeholder={
                    frameLensConsensus?.focalLength.mixed ? mixedText : "50"
                  }
                  value={activeFocalValue}
                  onChange={(e) =>
                    isFrameMode
                      ? onPatchSelectedFramesLens({
                        focalLength: e.target.value,
                      })
                      : setNumberField("focalLength", e.target.value)
                  }
                  className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none"
                />
                <span className="text-[0.625rem] font-mono text-[#8B7355] dark:text-[#786D61] ml-1 shrink-0">
                  mm
                </span>
              </div>

              <div className="flex items-center rounded-lg border border-transparent bg-[#EFE8DC]/70 dark:bg-[#1D1915] px-2.5 py-1.5 focus-within:bg-white dark:focus-within:bg-[#221D19] focus-within:border-amber-500/60 transition-colors">
                <span className="text-[0.625rem] font-mono text-[#8B7355] dark:text-[#786D61] mr-1 shrink-0">
                  f/
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  data-testid="aperture-input"
                  aria-label="f/"
                  placeholder={
                    frameLensConsensus?.aperture.mixed ? mixedText : "1.4"
                  }
                  value={activeApertureValue}
                  onChange={(e) =>
                    isFrameMode
                      ? onPatchSelectedFramesLens({ aperture: e.target.value })
                      : setNumberField("fNumber", e.target.value)
                  }
                  className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none"
                />
              </div>

              <div className="flex items-center rounded-lg border border-transparent bg-[#EFE8DC]/70 dark:bg-[#1D1915] px-2.5 py-1.5 focus-within:bg-white dark:focus-within:bg-[#221D19] focus-within:border-amber-500/60 transition-colors">
                <input
                  type="text"
                  data-testid="shutter-speed-input"
                  aria-label="s"
                  placeholder={
                    frameLensConsensus?.shutterSpeed.mixed ? mixedText : "1/250"
                  }
                  value={activeShutterValue}
                  onChange={(e) =>
                    isFrameMode
                      ? onPatchSelectedFramesLens({
                        shutterSpeed: e.target.value,
                      })
                      : setStringField("exposureTime", e.target.value)
                  }
                  className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none"
                />
                <span className="text-[0.625rem] font-mono text-[#8B7355] dark:text-[#786D61] ml-1 shrink-0">
                  s
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Film Roll (Locked to Roll-wide in Frame Selection Mode) */}
        <div
          className={`relative px-4 py-4 space-y-2.5 transition-opacity ${isFrameMode ? "opacity-45 pointer-events-none select-none" : ""
            }`}
        >
          <div
            aria-hidden="true"
            className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full pointer-events-none transition-colors ${filmAccentClass}`}
          />

          <div className="flex items-center gap-2">
            <Film
              className={`w-4 h-4 shrink-0 ${config.filmStock.value.trim()
                ? "text-[#8C5A1E] dark:text-amber-500"
                : "text-[#8B7355] dark:text-[#786D61]"
                }`}
            />
            <GroupedCombobox<CatalogFilm>
              ariaLabel={t("inspector.filmStockPlaceholder")}
              placeholder={t("inspector.filmStockPlaceholder")}
              testId="film-stock-combobox"
              dropdownAlign="left"
              dropdownWidthPx={320}
              dropdownClassName=""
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
            <div className="w-[5.5rem] shrink-0 flex items-center rounded-lg border border-transparent bg-[#EFE8DC]/70 dark:bg-[#1D1915] px-2 py-1.5 focus-within:bg-white dark:focus-within:bg-[#221D19] focus-within:border-amber-500/60 transition-colors">
              <span className="text-[0.625rem] font-mono font-semibold text-[#8B7355] dark:text-[#786D61] mr-1 shrink-0">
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
                className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none"
              />
            </div>
          </div>

          {/* Collapsible + Note Toggle Pill */}
          <div className="pl-6">
            {!isNoteVisible ? (
              <button
                type="button"
                onClick={() => setNoteExpanded(true)}
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[0.6875rem] font-medium text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC]/80 dark:hover:bg-[#25201B] transition-colors"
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
                  className="w-full pl-2.5 pr-6 py-1.5 rounded-lg text-xs bg-[#EFE8DC]/70 dark:bg-[#1D1915] border border-transparent text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none focus:bg-white dark:focus:bg-[#221D19] focus:border-amber-500/60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => {
                    setStringField("userComment", "");
                    setNoteExpanded(false);
                  }}
                  className="absolute right-1.5 text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Context-Aware Sequence Time Section (Roll / Single Frame / Multi-Frame) */}
        <div
          data-testid="sequence-time-card"
          className={`px-4 py-4 space-y-2.5 transition-colors ${isFrameMode
            ? "border-l-2 border-amber-500 bg-amber-500/[0.05] dark:bg-amber-500/[0.07]"
            : ""
            }`}
        >
          {isFrameMode && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.625rem] font-mono font-semibold uppercase tracking-wider text-[#8C5A1E] dark:text-amber-300 truncate">
                {t("inspector.frameTimeSectionBadge", {
                  count: selectedFrames.length,
                })}
              </span>
              <button
                type="button"
                data-testid="reset-frame-time-btn"
                disabled={!anySelectedHasTimestampOverride}
                onClick={onResetSelectedFramesTimestamp}
                className="px-2 py-0.5 rounded-md text-[0.625rem] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-[#7A4B14] dark:text-amber-200 border-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                {isSingleFrameMode
                  ? t("inspector.resetFrameTime")
                  : t("inspector.resetToRollSequence")}
              </button>
            </div>
          )}

          {isSingleFrameMode ? (
            (() => {
              const singleFrame = selectedFrames[0];
              const singleResolved =
                timestampResolution.byPath[singleFrame.path];
              const singleValue = singleResolved?.inputValue ?? "";
              return (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                  <input
                    type="datetime-local"
                    data-testid="frame-timestamp-input"
                    step={
                      incrementStepSeconds < 60 || singleValue.length > 16
                        ? 1
                        : undefined
                    }
                    value={singleValue}
                    onChange={(e) => onSetSingleFrameTimestamp(e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums bg-[#EFE8DC]/70 dark:bg-[#1D1915] border border-transparent text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:bg-white dark:focus:bg-[#221D19] focus:border-amber-500/60 transition-colors"
                  />
                </div>
              );
            })()
          ) : isMultiFrameMode ? (
            (() => {
              const firstSelected = selectedFrames[0];
              const multiStartValue =
                timestampResolution.byPath[firstSelected.path]?.inputValue ||
                config.dateTime.baseDateTime;
              return (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                  <input
                    type="datetime-local"
                    data-testid="multi-frame-timestamp-input"
                    step={
                      incrementStepSeconds < 60 || multiStartValue.length > 16
                        ? 1
                        : undefined
                    }
                    value={multiStartValue}
                    onChange={(e) => {
                      if (e.target.value) {
                        onApplyMultiFrameTimestamps(
                          e.target.value,
                          multiFrameIncrement
                        );
                      }
                    }}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums bg-[#EFE8DC]/70 dark:bg-[#1D1915] border border-transparent text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:bg-white dark:focus:bg-[#221D19] focus:border-amber-500/60 transition-colors"
                  />
                  <button
                    type="button"
                    data-testid="multi-frame-increment-toggle"
                    title={t("inspector.perFrameTooltip", {
                      step: stepShortLabel,
                    })}
                    aria-pressed={multiFrameIncrement}
                    onClick={() => {
                      const nextInc = !multiFrameIncrement;
                      setMultiFrameIncrement(nextInc);
                      if (multiStartValue.trim()) {
                        onApplyMultiFrameTimestamps(multiStartValue, nextInc);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-full text-[0.6875rem] font-mono font-semibold shrink-0 transition-colors ${multiFrameIncrement
                      ? "bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300"
                      : "bg-[#EFE8DC]/70 dark:bg-[#1D1915] text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#E8DFCF] dark:hover:bg-[#25201B]"
                      }`}
                  >
                    {t("inspector.perFrameToggle", { step: stepShortLabel })}
                  </button>
                </div>
              );
            })()
          ) : (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#8B7355] dark:text-[#786D61] shrink-0" />
              <input
                type="datetime-local"
                data-testid="roll-timestamp-input"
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
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums bg-[#EFE8DC]/70 dark:bg-[#1D1915] border border-transparent text-[#2C2218] dark:text-[#F4EFE6] outline-none focus:bg-white dark:focus:bg-[#221D19] focus:border-amber-500/60 transition-colors"
              />
              <button
                type="button"
                data-testid="auto-increment-checkbox"
                title={t("inspector.perFrameTooltip", { step: stepShortLabel })}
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
                className={`px-2.5 py-1.5 rounded-full text-[0.6875rem] font-mono font-semibold shrink-0 transition-colors ${config.dateTime.autoIncrementPerFrame
                  ? "bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300"
                  : "bg-[#EFE8DC]/70 dark:bg-[#1D1915] text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#E8DFCF] dark:hover:bg-[#25201B]"
                  }`}
              >
                {t("inspector.perFrameToggle", { step: stepShortLabel })}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              data-testid="detect-date-imprint-btn"
              disabled={isDetectingDateImprints || roll.frames.length === 0}
              onClick={onDetectDateImprints}
              title={
                isFrameMode
                  ? t("inspector.detectDateImprintTooltipSelected")
                  : t("inspector.detectDateImprintTooltipRoll")
              }
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium bg-[#EFE8DC]/70 dark:bg-[#1D1915] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#E8DFCF] dark:hover:bg-[#26201A] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isDetectingDateImprints ? (
                <Loader2 className="w-3.5 h-3.5 text-amber-500 animate-spin shrink-0" />
              ) : (
                <ScanLine className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
              )}
              <span className="truncate">
                {isDetectingDateImprints && dateImprintProgress
                  ? t("inspector.detectingDateImprint", {
                      completed: dateImprintProgress.completed,
                      total: dateImprintProgress.total,
                    })
                  : t("inspector.detectDateImprint")}
              </span>
            </button>

            <div
              role="group"
              aria-label={t("inspector.dateOrderTooltip")}
              title={t("inspector.dateOrderTooltip")}
              className="inline-flex items-center rounded-lg p-0.5 bg-[#EFE8DC]/70 dark:bg-[#1D1915] shrink-0"
            >
              <button
                type="button"
                data-testid="date-order-ymd"
                disabled={isDetectingDateImprints}
                aria-pressed={dateImprintOrder === "ymd"}
                onClick={() => onChangeDateImprintOrder("ymd")}
                className={`px-1.5 py-1 rounded-md text-[0.625rem] font-mono font-semibold transition-colors ${dateImprintOrder === "ymd"
                  ? "bg-amber-500/20 text-[#8C5A1E] dark:text-amber-300"
                  : "text-[#7D664D] dark:text-[#8E8173] hover:text-[#3A2C1E] dark:hover:text-[#EAE0D2]"
                  }`}
              >
                YY/MM/DD
              </button>
              <button
                type="button"
                data-testid="date-order-dmy"
                disabled={isDetectingDateImprints}
                aria-pressed={dateImprintOrder === "dmy"}
                onClick={() => onChangeDateImprintOrder("dmy")}
                className={`px-1.5 py-1 rounded-md text-[0.625rem] font-mono font-semibold transition-colors ${dateImprintOrder === "dmy"
                  ? "bg-amber-500/20 text-[#8C5A1E] dark:text-amber-300"
                  : "text-[#7D664D] dark:text-[#8E8173] hover:text-[#3A2C1E] dark:hover:text-[#EAE0D2]"
                  }`}
              >
                DD/MM/YY
              </button>
            </div>
          </div>

          {timestampResolution.duplicateFrameCount > 0 && (
            <div
              data-testid="duplicate-timestamp-warning"
              className="rounded-r-lg border-l-2 border-amber-500 bg-amber-500/[0.1] dark:bg-amber-500/[0.14] px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="flex items-start gap-1.5 min-w-0 text-[0.6875rem] text-[#7A4B14] dark:text-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="leading-snug">
                  {t("inspector.duplicateTimestampWarning", {
                    count: timestampResolution.duplicateFrameCount,
                  })}
                </span>
              </div>
              <button
                type="button"
                data-testid="auto-stagger-timestamps-btn"
                onClick={onAutoStaggerRollTimestamps}
                className="px-2 py-1 rounded-lg text-[0.625rem] font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors shrink-0"
              >
                {t("inspector.autoStaggerButton")}
              </button>
            </div>
          )}
        </div>

        {/* Section 4: Privacy-First AI Location & Direction Lookup (BYOK) */}
        <div
          data-testid="location-gps-card"
          className="px-4 py-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.625rem] font-mono font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] inline-flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-[#8C5A1E] dark:text-amber-400" />
              <span>{t("inspector.locationSectionTitle")}</span>
            </span>

            {(() => {
              const targetFrame = selectedFrames[0] ?? roll.frames[0] ?? null;
              const framesWithGps =
                selectedFrames.length > 0
                  ? selectedFrames.filter((f) => Boolean(f.gpsOverride))
                  : roll.frames.filter((f) => Boolean(f.gpsOverride));
              if (framesWithGps.length === 0 && !targetFrame?.gpsOverride) {
                return null;
              }
              return (
                <button
                  type="button"
                  data-testid="clear-frames-gps-btn"
                  onClick={() =>
                    onClearFramesGps(
                      framesWithGps.length > 0
                        ? framesWithGps.map((f) => f.path)
                        : targetFrame
                          ? [targetFrame.path]
                          : []
                    )
                  }
                  className="text-[0.625rem] font-semibold text-[#8C5A1E] dark:text-amber-300 hover:underline shrink-0"
                >
                  {t("inspector.clearGpsBtn")}
                </button>
              );
            })()}
          </div>

          {(() => {
            const targetFrame = selectedFrames[0] ?? roll.frames[0] ?? null;
            const activeGps = targetFrame?.gpsOverride ?? null;
            if (activeGps) {
              return (
                <div className="rounded-lg bg-[#EFE8DC]/60 dark:bg-[#1D1915] px-2.5 py-2 space-y-1 text-[0.6875rem]">
                  {activeGps.locationName && (
                    <div className="font-medium text-[#2C2218] dark:text-[#F4EFE6] truncate">
                      {activeGps.locationName}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[0.625rem] text-[#6E563D] dark:text-[#A89C8E] tabular-nums">
                    <span>
                      {formatGpsCoordinates(
                        activeGps.latitude,
                        activeGps.longitude
                      )}
                    </span>
                    {activeGps.headingDeg != null && (
                      <span className="inline-flex items-center gap-0.5 text-[#8C5A1E] dark:text-amber-300">
                        <Compass className="w-2.5 h-2.5 shrink-0" />
                        {formatHeadingCardinal(activeGps.headingDeg)}
                      </span>
                    )}
                  </div>
                </div>
              );
            }
            return null;
          })()}

          {(() => {
            const targetFrame = selectedFrames[0] ?? roll.frames[0] ?? null;
            return (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="guess-location-ai-btn"
                  disabled={!targetFrame}
                  onClick={() => {
                    if (!targetFrame) return;
                    if (!hasAiApiKey) {
                      onOpenAiSettings();
                    } else {
                      onOpenAiLocationLookup(targetFrame.path);
                    }
                  }}
                  title={
                    hasAiApiKey
                      ? t("inspector.guessLocationTooltip")
                      : t("inspector.guessLocationNeedsKeyTooltip")
                  }
                  className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium bg-[#EFE8DC]/70 dark:bg-[#1D1915] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#E8DFCF] dark:hover:bg-[#26201A] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                  <span className="truncate">
                    {hasAiApiKey
                      ? t("inspector.guessLocationWithAi")
                      : t("inspector.configureAiKeyPrompt")}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="manual-location-btn"
                  disabled={!targetFrame}
                  onClick={() => {
                    if (!targetFrame) return;
                    onOpenManualLocation(targetFrame.path);
                  }}
                  title={t("inspector.manualLocationTooltip")}
                  className="shrink-0 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium bg-white dark:bg-[#161310] border border-[#8B7355]/25 dark:border-[#2C2621] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#FAF7F2] dark:hover:bg-[#26201A] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                  <span className="whitespace-nowrap">
                    {t("inspector.manualLocationBtn")}
                  </span>
                </button>
              </div>
            );
          })()}
        </div>

        {/* Section 4.5: Lossless EXIF Orientation (Selected Frames Only) */}
        {isFrameMode &&
          (() => {
            const targetPaths = selectedFrames.map((f) => f.path);
            const hasRotatable = selectedFrames.some(
              (f) =>
                isRotatableOrientation(f.originalOrientation) &&
                isRotatableOrientation(f.targetOrientation)
            );
            const anyModified = selectedFrames.some((f) =>
              isOrientationModified(f.originalOrientation, f.targetOrientation)
            );
            const deltaBadges = selectedFrames.map((f) =>
              formatDeltaDegBadge(
                getPreviewDeltaDeg(f.originalOrientation, f.targetOrientation)
              )
            );
            const allSameDelta = deltaBadges.every((d) => d === deltaBadges[0]);
            const singleMirrored =
              selectedFrames.length === 1 &&
              isMirroredOrientation(selectedFrames[0].originalOrientation);
            const statusText = !hasRotatable
              ? singleMirrored
                ? t("orientation.mirroredLabel", {
                    value: selectedFrames[0].originalOrientation,
                  })
                : t("orientation.allMirroredTooltip")
              : allSameDelta
                ? deltaBadges[0] || t("orientation.originalLabel")
                : t("orientation.mixedLabel");
            const disabledTooltip = !hasRotatable
              ? singleMirrored
                ? t("orientation.mirroredUnsupportedTooltip", {
                    value: selectedFrames[0].originalOrientation,
                  })
                : t("orientation.allMirroredTooltip")
              : undefined;
            const modKey = getPrimaryModLabel();

            return (
              <div
                data-testid="orientation-inspector-card"
                className="px-4 py-4 border-t border-[#8B7355]/15 dark:border-[#2C2621] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.625rem] font-mono font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] inline-flex items-center gap-1.5">
                    <RotateCwSquare className="w-3 h-3 text-[#8C5A1E] dark:text-amber-400" />
                    <span>{t("orientation.sectionTitle")}</span>
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {anyModified && (
                      <button
                        type="button"
                        data-testid="inspector-reset-orientation-btn"
                        onClick={() => onResetFramesOrientation(targetPaths)}
                        className="text-[0.625rem] font-semibold text-[#8C5A1E] dark:text-amber-300 hover:underline"
                      >
                        {t("orientation.resetBtn")}
                      </button>
                    )}
                    <span
                      data-testid="inspector-orientation-status"
                      className={`text-[0.625rem] font-mono ${
                        anyModified
                          ? "text-[#8C5A1E] dark:text-amber-300 font-semibold"
                          : "text-[#8B7355] dark:text-[#786D61]"
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="inspector-rotate-ccw-btn"
                    disabled={!hasRotatable}
                    title={
                      disabledTooltip ??
                      t("orientation.rotateCCWShortcutTooltip", { modKey })
                    }
                    onClick={() => onRotateFrames(targetPaths, "ccw")}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium bg-white dark:bg-[#161310] border border-[#8B7355]/25 dark:border-[#2C2621] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#FAF7F2] dark:hover:bg-[#26201A] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <RotateCcwSquare className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                    <span className="whitespace-nowrap">
                      {t("orientation.rotateCCWShort")}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="inspector-rotate-cw-btn"
                    disabled={!hasRotatable}
                    title={
                      disabledTooltip ??
                      t("orientation.rotateCWShortcutTooltip", { modKey })
                    }
                    onClick={() => onRotateFrames(targetPaths, "cw")}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-medium bg-white dark:bg-[#161310] border border-[#8B7355]/25 dark:border-[#2C2621] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#FAF7F2] dark:hover:bg-[#26201A] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <RotateCwSquare className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                    <span className="whitespace-nowrap">
                      {t("orientation.rotateCWShort")}
                    </span>
                  </button>
                </div>

                <p className="text-[0.625rem] leading-snug text-[#8B7355] dark:text-[#8E8275]">
                  {t("orientation.helperNote")}
                </p>
              </div>
            );
          })()}

        {/* Section 5: Opt-In Negative Preview (Adaptive SVG Thumbnail-Only, Non-Destructive) */}
        {(() => {
          const anySelectedHasPreviewOverride = selectedFrames.some(
            (f) =>
              f.negativePreviewOverride != null ||
              f.negativeColorOverride != null
          );
          const negativeSummary = summarizeRollNegativeDetection(
            roll,
            gearCatalog.films
          );
          const activeMode: NegativePreviewMode = (() => {
            if (!isFrameMode) {
              return roll.negativePreviewMode ?? "auto";
            }
            const first = selectedFrames[0]?.negativePreviewOverride ?? "auto";
            const allSame = selectedFrames.every(
              (f) => (f.negativePreviewOverride ?? "auto") === first
            );
            return allSame ? first : "auto";
          })();

          const activeColorMode: NegativeColorMode = (() => {
            if (!isFrameMode) {
              return roll.negativeColorMode ?? "auto";
            }
            const first = selectedFrames[0]?.negativeColorOverride ?? "auto";
            const allSame = selectedFrames.every(
              (f) => (f.negativeColorOverride ?? "auto") === first
            );
            return allSame ? first : "auto";
          })();

          const isScopeInverted = isFrameMode
            ? selectedFrames.some(
                (f) =>
                  resolveFrameNegativePreview(f, roll, gearCatalog.films)
                    .isInverted
              )
            : negativeSummary.activeInvertedCount > 0;
          const canRestoreRollPreview =
            negativeSummary.activeInvertedCount > 0 ||
            (roll.negativeColorMode ?? "auto") !== "auto" ||
            roll.frames.some(
              (f) =>
                f.negativePreviewOverride != null ||
                f.negativeColorOverride != null
            );

          const modes: Array<{ id: NegativePreviewMode; label: string }> = [
            { id: "auto", label: t("negativePreview.modeAuto") },
            { id: "original", label: t("negativePreview.modeOriginal") },
            { id: "inverted", label: t("negativePreview.modeInverted") },
          ];

          const colorModes: Array<{ id: NegativeColorMode; label: string }> = [
            { id: "auto", label: t("negativePreview.colorModeAuto") },
            { id: "color", label: t("negativePreview.colorModeColor") },
            { id: "monochrome", label: t("negativePreview.colorModeMono") },
          ];

          return (
            <div
              data-testid="negative-preview-card"
              className="px-4 py-4 border-t border-[#8B7355]/15 dark:border-[#2C2621] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.625rem] font-mono font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] inline-flex items-center gap-1.5">
                  <Contrast className="w-3 h-3 text-[#8C5A1E] dark:text-amber-400" />
                  <span>{t("negativePreview.sectionTitle")}</span>
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isFrameMode && anySelectedHasPreviewOverride && (
                    <button
                      type="button"
                      data-testid="reset-frame-preview-btn"
                      onClick={() => {
                        const paths = selectedFrames.map((f) => f.path);
                        onSetFramesNegativePreviewOverride(paths, "auto");
                        onSetFramesNegativeColorOverride(paths, "auto");
                      }}
                      className="text-[0.625rem] font-semibold text-[#8C5A1E] dark:text-amber-300 hover:underline"
                    >
                      {t("negativePreview.resetFrameOverride")}
                    </button>
                  )}
                  {!isFrameMode && canRestoreRollPreview && (
                    <button
                      type="button"
                      data-testid="reset-roll-preview-btn"
                      onClick={onRestoreOriginalNegativePreview}
                      title={t("negativePreview.restoreOriginalTooltip")}
                      className="text-[0.625rem] font-semibold text-[#8C5A1E] dark:text-amber-300 hover:underline whitespace-nowrap"
                    >
                      {t("negativePreview.restoreOriginalBtn")}
                    </button>
                  )}
                  <span className="text-[0.625rem] font-mono text-[#8B7355] dark:text-[#786D61]">
                    {isFrameMode
                      ? t("inspector.frameTimeSectionBadge", {
                          count: selectedFrames.length,
                        })
                      : t("inspector.rollWideBadge")}
                  </span>
                </div>
              </div>

              <div
                role="tablist"
                aria-label={t("negativePreview.sectionTitle")}
                className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[#EFE8DC]/75 dark:bg-[#1D1915] border border-[#8B7355]/15 dark:border-[#2C2621]"
              >
                {modes.map((m) => {
                  const isActive = activeMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`negative-preview-mode-${m.id}`}
                      onClick={() => {
                        if (isFrameMode) {
                          onSetFramesNegativePreviewOverride(
                            selectedFrames.map((f) => f.path),
                            m.id
                          );
                        } else {
                          onSetRollNegativePreviewMode(m.id);
                        }
                      }}
                      className={`px-2 py-1 rounded-md text-[0.6875rem] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-white dark:bg-[#2A241E] text-[#2C2218] dark:text-amber-200 shadow-sm"
                          : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {isScopeInverted && (
                <div
                  role="tablist"
                  aria-label={t("negativePreview.colorModeAria")}
                  data-testid="negative-color-mode-tabs"
                  className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[#EFE8DC]/55 dark:bg-[#181411] border border-[#8B7355]/15 dark:border-[#2C2621]"
                >
                  {colorModes.map((cm) => {
                    const isActive = activeColorMode === cm.id;
                    return (
                      <button
                        key={cm.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-testid={`negative-color-mode-${cm.id}`}
                        onClick={() => {
                          if (isFrameMode) {
                            onSetFramesNegativeColorOverride(
                              selectedFrames.map((f) => f.path),
                              cm.id
                            );
                          } else {
                            onSetRollNegativeColorMode(cm.id);
                          }
                        }}
                        className={`px-2 py-1 rounded-md text-[0.625rem] font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? "bg-white dark:bg-[#2A241E] text-[#2C2218] dark:text-amber-200 shadow-sm"
                            : "text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6]"
                        }`}
                      >
                        {cm.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="text-[0.625rem] leading-snug text-[#8B7355] dark:text-[#8E8275]">
                {negativeSummary.activeInvertedCount > 0
                  ? t("negativePreview.badgePreviewOnly")
                  : t("negativePreview.helperNote")}
              </p>
            </div>
          );
        })()}
      </div>
    </aside>
  );
};
