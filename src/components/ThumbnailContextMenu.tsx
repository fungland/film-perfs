import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Aperture,
  Braces,
  Camera,
  ClipboardPaste,
  Clock,
  Contrast,
  Copy,
  Film,
  MapPin,
  MapPinned,
  RotateCcwSquare,
  RotateCwSquare,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type CopiedMetadataEntry,
  type CopiedMetadataPayload,
  type CopiedMetadataType,
  formatDateToLocalInput,
  formatGpsCoordinates,
  formatHeadingCardinal,
  type FrameGpsOverride,
  type FrameLensOverride,
  type ImageItem,
  type NegativePreviewMode,
  parseLocalDateTime,
  resolveEffectiveFrameLens,
  type ResolvedFrameTimestamp,
  type RollExifConfig,
} from "../types/exif";
import {
  isMirroredOrientation,
  isOrientationModified,
  isRotatableOrientation,
  type RotationDirection,
} from "../utils/orientation";

export interface FrameCopyMetadata {
  camera: string | null;
  lens: string | null;
  film: string | null;
  iso: number | null;
  dateTime: string | null;
  location: string | null;
  locationPayload: {
    name: string | null;
    region: string | null;
    latitude: number | null;
    longitude: number | null;
    headingDeg: number | null;
    summary: string;
  } | null;
  cameraPayload: { make: string; model: string } | null;
  lensPayload: FrameLensOverride | null;
  filmPayload: { filmStock: string; iso: number | null } | null;
  datePayload: { timestampOverride: string } | null;
  locationPayloadRaw: FrameGpsOverride | null;
  allPayload: CopiedMetadataPayload | null;
  summary: string | null;
  json: string | null;
}

function joinMakeAndModel(makeRaw: string, modelRaw: string): string {
  const make = makeRaw.trim();
  const model = modelRaw.trim();
  if (!make) return model;
  if (!model) return make;
  if (model.toLowerCase().startsWith(make.toLowerCase())) {
    return model;
  }
  return `${make} ${model}`;
}

function normalizeExifTimestamp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "—") return null;
  // Convert "YYYY:MM:DD HH:MM:SS" -> "YYYY-MM-DD HH:MM:SS"
  return trimmed.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3");
}

function formatApertureToken(raw: string | number | null | undefined): string {
  if (raw == null) return "";
  const str = String(raw).trim();
  if (!str) return "";
  return /^f\//i.test(str) ? str : `f/${str}`;
}

function formatFocalToken(raw: string | number | null | undefined): string {
  if (raw == null) return "";
  const str = String(raw).trim();
  if (!str) return "";
  return /mm$/i.test(str) ? str : `${str}mm`;
}

export function resolveFrameCopyMetadata(
  frame: ImageItem,
  config: RollExifConfig,
  resolvedTimestamp?: ResolvedFrameTimestamp
): FrameCopyMetadata {
  // Camera (roll-level configured gear only; avoid leaking lab scanner EXIF)
  const cameraMakeVal = config.make.enabled ? config.make.value.trim() : "";
  const cameraModelVal = config.model.enabled ? config.model.value.trim() : "";
  const cameraStr = joinMakeAndModel(cameraMakeVal, cameraModelVal);
  const camera = cameraStr || null;
  const cameraPayload = camera
    ? { make: cameraMakeVal, model: cameraModelVal }
    : null;

  // Lens (frame override takes precedence over roll default)
  let lens: string | null = null;
  if (frame.lensOverride) {
    const ov = frame.lensOverride;
    const baseLens = joinMakeAndModel(ov.lensMake, ov.lensModel);
    const focalToken = formatFocalToken(ov.focalLength);
    const apertureToken = formatApertureToken(ov.aperture);
    const opticsFallback = [focalToken, apertureToken].filter(Boolean).join(" ");
    if (baseLens) {
      const extras: string[] = [];
      if (
        apertureToken &&
        !baseLens.toLowerCase().includes(apertureToken.toLowerCase())
      ) {
        extras.push(apertureToken);
      }
      if (ov.shutterSpeed.trim()) {
        extras.push(ov.shutterSpeed.trim());
      }
      lens = extras.length > 0 ? `${baseLens} · ${extras.join(" ")}` : baseLens;
    } else if (opticsFallback || ov.shutterSpeed.trim()) {
      lens = [opticsFallback, ov.shutterSpeed.trim()].filter(Boolean).join(" · ");
    }
  } else {
    const baseLens = joinMakeAndModel(
      config.lensMake.enabled ? config.lensMake.value : "",
      config.lensModel.enabled ? config.lensModel.value : ""
    );
    const opticsFallback = [
      config.focalLength.enabled ? formatFocalToken(config.focalLength.value) : "",
      config.fNumber.enabled ? formatApertureToken(config.fNumber.value) : "",
    ]
      .filter(Boolean)
      .join(" ");
    lens = baseLens || opticsFallback || null;
  }
  const lensPayload = lens
    ? resolveEffectiveFrameLens(config, frame.lensOverride)
    : null;

  // Film & ISO
  const filmName = config.filmStock.enabled ? config.filmStock.value.trim() : "";
  const isoValue =
    config.iso.enabled && config.iso.value != null ? config.iso.value : null;
  const film =
    [filmName, isoValue != null ? `ISO ${isoValue}` : ""]
      .filter(Boolean)
      .join(" · ") || null;
  const filmPayload = film ? { filmStock: filmName, iso: isoValue } : null;

  // Date / Time
  const rawDateTime =
    resolvedTimestamp?.exifTimestamp ??
    frame.exif.dateTimeOriginal ??
    frame.exif.createDate;
  const dateTime = normalizeExifTimestamp(rawDateTime);
  let resolvedTimestampOverride = "";
  if (resolvedTimestamp?.inputValue?.trim()) {
    resolvedTimestampOverride = resolvedTimestamp.inputValue.trim();
  } else if (frame.timestampOverride?.trim()) {
    resolvedTimestampOverride = frame.timestampOverride.trim();
  } else if (rawDateTime) {
    const parsed = parseLocalDateTime(rawDateTime);
    if (parsed) {
      resolvedTimestampOverride = formatDateToLocalInput(
        parsed,
        parsed.getSeconds() !== 0
      );
    }
  }
  const datePayload =
    dateTime && resolvedTimestampOverride
      ? { timestampOverride: resolvedTimestampOverride }
      : null;

  // Location / GPS
  let location: string | null = null;
  let locationPayload: FrameCopyMetadata["locationPayload"] = null;
  let locationPayloadRaw: FrameGpsOverride | null = null;
  if (frame.gpsOverride) {
    const g = frame.gpsOverride;
    const name = g.locationName?.trim() || "";
    const region = g.region?.trim() || "";
    const placeParts = [name, region].filter(
      (part, idx, arr) =>
        part &&
        arr.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === idx
    );
    const placeLabel = placeParts.join(", ");
    const coords = formatGpsCoordinates(g.latitude, g.longitude);
    const heading =
      g.headingDeg != null && Number.isFinite(g.headingDeg)
        ? formatHeadingCardinal(g.headingDeg)
        : null;
    const core = placeLabel ? `${placeLabel} (${coords})` : coords;
    location = heading ? `${core} · ${heading}` : core;
    locationPayload = {
      name: name || null,
      region: region || null,
      latitude: g.latitude,
      longitude: g.longitude,
      headingDeg:
        g.headingDeg != null && Number.isFinite(g.headingDeg)
          ? g.headingDeg
          : null,
      summary: location,
    };
    locationPayloadRaw = {
      latitude: g.latitude,
      longitude: g.longitude,
      headingDeg:
        g.headingDeg != null && Number.isFinite(g.headingDeg)
          ? g.headingDeg
          : null,
      locationName: name || null,
      region: region || null,
    };
  } else if (frame.exif.hasGps && !config.stripGps && frame.exif.gpsSummary) {
    location = frame.exif.gpsSummary.trim() || null;
    if (location) {
      locationPayload = {
        name: null,
        region: null,
        latitude: null,
        longitude: null,
        headingDeg: null,
        summary: location,
      };
    }
  }

  const combinedPayload: CopiedMetadataPayload = {};
  if (cameraPayload) combinedPayload.camera = cameraPayload;
  if (lensPayload) combinedPayload.lens = lensPayload;
  if (filmPayload) combinedPayload.film = filmPayload;
  if (datePayload) combinedPayload.date = datePayload;
  if (locationPayloadRaw) combinedPayload.location = locationPayloadRaw;
  const allPayload =
    Object.keys(combinedPayload).length > 0 ? combinedPayload : null;

  const summaryLines: string[] = [];
  if (camera) summaryLines.push(`Camera: ${camera}`);
  if (lens) summaryLines.push(`Lens: ${lens}`);
  if (film) summaryLines.push(`Film: ${film}`);
  if (dateTime) summaryLines.push(`Date: ${dateTime}`);
  if (location) summaryLines.push(`Location: ${location}`);

  const summary = summaryLines.length > 0 ? summaryLines.join("\n") : null;
  const json =
    summaryLines.length > 0
      ? JSON.stringify(
          {
            fileName: frame.fileName,
            camera,
            lens,
            film: filmName || null,
            iso: isoValue,
            dateTime,
            location: locationPayload
              ? {
                  name: locationPayload.name,
                  region: locationPayload.region,
                  latitude: locationPayload.latitude,
                  longitude: locationPayload.longitude,
                  headingDeg: locationPayload.headingDeg,
                }
              : null,
          },
          null,
          2
        )
      : null;

  return {
    camera,
    lens,
    film,
    iso: isoValue,
    dateTime,
    location,
    locationPayload,
    cameraPayload,
    lensPayload,
    filmPayload,
    datePayload,
    locationPayloadRaw,
    allPayload,
    summary,
    json,
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "true");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

interface ThumbnailContextMenuProps {
  frame: ImageItem;
  targetFrames: ImageItem[];
  rollConfig: RollExifConfig;
  resolvedTimestamp?: ResolvedFrameTimestamp;
  selectedFrameIds: string[];
  copiedMetadata: CopiedMetadataEntry | null;
  x: number;
  y: number;
  hasAiApiKey: boolean;
  onClose: () => void;
  onShowToast: (message: string) => void;
  onStoreCopiedMetadata: (entry: CopiedMetadataEntry) => void;
  onPasteMetadata: (
    targetFramePaths: string[],
    entry: CopiedMetadataEntry
  ) => void;
  onOpenAiLocation: (framePath: string) => void;
  onOpenManualLocation: (framePath: string) => void;
  isFrameInverted: boolean;
  onSetPreviewOverride: (
    targetFramePaths: string[],
    mode: NegativePreviewMode
  ) => void;
  onRotateFrames: (
    targetFramePaths: string[],
    direction: RotationDirection
  ) => void;
  onResetFramesOrientation: (targetFramePaths: string[]) => void;
}

const VIEWPORT_PADDING = 8;

function resolveCopiedFieldLabel(
  type: CopiedMetadataType,
  t: (key: string) => string
): string {
  switch (type) {
    case "camera":
      return t("thumbnailContextMenu.fieldCamera");
    case "lens":
      return t("thumbnailContextMenu.fieldLens");
    case "film":
      return t("thumbnailContextMenu.fieldFilm");
    case "date":
      return t("thumbnailContextMenu.fieldDateTime");
    case "location":
      return t("thumbnailContextMenu.fieldLocation");
    case "all":
      return t("thumbnailContextMenu.fieldAll");
  }
}

export const ThumbnailContextMenu: React.FC<ThumbnailContextMenuProps> = ({
  frame,
  targetFrames,
  rollConfig,
  resolvedTimestamp,
  selectedFrameIds,
  copiedMetadata,
  x,
  y,
  hasAiApiKey,
  onClose,
  onShowToast,
  onStoreCopiedMetadata,
  onPasteMetadata,
  onOpenAiLocation,
  onOpenManualLocation,
  isFrameInverted,
  onSetPreviewOverride,
  onRotateFrames,
  onResetFramesOrientation,
}) => {
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<{ left: number; top: number }>({
    left: x,
    top: y,
  });

  const meta = useMemo(
    () => resolveFrameCopyMetadata(frame, rollConfig, resolvedTimestamp),
    [frame, rollConfig, resolvedTimestamp]
  );

  // Viewport-edge clamping so the menu never clips on right/bottom edges
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxLeft = Math.max(
      VIEWPORT_PADDING,
      window.innerWidth - rect.width - VIEWPORT_PADDING
    );
    const maxTop = Math.max(
      VIEWPORT_PADDING,
      window.innerHeight - rect.height - VIEWPORT_PADDING
    );
    const left = Math.max(VIEWPORT_PADDING, Math.min(x, maxLeft));
    const top = Math.max(VIEWPORT_PADDING, Math.min(y, maxTop));
    setPosition({ left, top });
  }, [x, y]);

  // Dismissal handlers: Escape (capture), outside mousedown/contextmenu, scroll, resize, blur
  useLayoutEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    const handlePointerOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleDismiss = () => onClose();

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("mousedown", handlePointerOutside, true);
    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("resize", handleDismiss);
    window.addEventListener("blur", handleDismiss);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("mousedown", handlePointerOutside, true);
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
      window.removeEventListener("blur", handleDismiss);
    };
  }, [onClose]);

  const handleCopy = async (
    value: string | null,
    successMessage: string,
    clipboardEntry?: CopiedMetadataEntry | null
  ) => {
    if (!value) return;
    if (clipboardEntry) {
      onStoreCopiedMetadata(clipboardEntry);
    }
    const ok = await copyTextToClipboard(value);
    onShowToast(ok ? successMessage : t("thumbnailContextMenu.copyFailed"));
    onClose();
  };

  const isFrameInMultiSelection =
    selectedFrameIds.length > 1 && selectedFrameIds.includes(frame.path);
  const pasteTargetPaths = isFrameInMultiSelection
    ? selectedFrameIds
    : [frame.path];
  const effectiveTargetFrames =
    targetFrames.length > 0 ? targetFrames : [frame];
  const hasRotatableTarget = effectiveTargetFrames.some(
    (f) =>
      isRotatableOrientation(f.originalOrientation) &&
      isRotatableOrientation(f.targetOrientation)
  );
  const anyTargetOrientationModified = effectiveTargetFrames.some((f) =>
    isOrientationModified(f.originalOrientation, f.targetOrientation)
  );
  const mirroredOrientationTooltip = !hasRotatableTarget
    ? effectiveTargetFrames.length === 1 &&
      isMirroredOrientation(frame.originalOrientation)
      ? t("orientation.mirroredUnsupportedTooltip", {
          value: frame.originalOrientation,
        })
      : t("orientation.allMirroredTooltip")
    : undefined;
  const batchTargetCountHint =
    pasteTargetPaths.length > 1 ? `×${pasteTargetPaths.length}` : null;

  const isRollLevelPaste =
    copiedMetadata?.type === "camera" || copiedMetadata?.type === "film";
  const pasteFieldName = copiedMetadata
    ? resolveCopiedFieldLabel(copiedMetadata.type, t)
    : "";
  const pasteLabel = !copiedMetadata
    ? t("thumbnailContextMenu.pasteEmpty")
    : isFrameInMultiSelection && !isRollLevelPaste
      ? t("thumbnailContextMenu.pasteToSelected", {
          field: pasteFieldName,
          count: pasteTargetPaths.length,
        })
      : t("thumbnailContextMenu.pasteSingle", {
          field: pasteFieldName,
          label: copiedMetadata.label,
        });
  const pasteHint =
    copiedMetadata && isFrameInMultiSelection && !isRollLevelPaste
      ? copiedMetadata.label
      : null;

  const renderItem = (opts: {
    key: string;
    testId: string;
    icon: React.ReactNode;
    label: string;
    hint?: string | null;
    title?: string;
    disabled?: boolean;
    onClick: () => void;
  }) => (
    <button
      key={opts.key}
      type="button"
      role="menuitem"
      data-testid={opts.testId}
      disabled={opts.disabled}
      title={opts.title ?? opts.hint ?? undefined}
      onClick={(e) => {
        e.stopPropagation();
        if (!opts.disabled) opts.onClick();
      }}
      className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-3 text-left text-[0.6875rem] font-medium text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#2A231E] disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
    >
      <span className="inline-flex items-center gap-2 min-w-0 flex-1">
        <span className="text-[#8C5A1E] dark:text-amber-400 shrink-0">
          {opts.icon}
        </span>
        <span className="truncate">{opts.label}</span>
      </span>
      {opts.hint && !opts.disabled && (
        <span className="font-mono text-[0.5625rem] text-[#8B7355] dark:text-[#8E8173] truncate max-w-[7.5rem] shrink-0">
          {opts.hint}
        </span>
      )}
    </button>
  );

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      data-testid="thumbnail-context-menu"
      style={{ left: `${position.left}px`, top: `${position.top}px` }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-[70] min-w-[14.5rem] max-w-[19rem] rounded-xl border border-[#8B7355]/25 dark:border-white/[0.1] bg-white/95 dark:bg-[#1A1613]/95 backdrop-blur-md shadow-2xl p-1.5 select-none"
    >
      <div className="px-2.5 pt-1 pb-1.5 mb-0.5 border-b border-[#8B7355]/15 dark:border-white/[0.06] flex items-center justify-between gap-2">
        <span className="font-mono text-[0.625rem] font-semibold text-[#8C5A1E] dark:text-amber-400 truncate">
          {frame.fileName}
        </span>
      </div>

      <div className="space-y-0.5">
        {renderItem({
          key: "camera",
          testId: "ctx-copy-camera",
          icon: <Camera className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyCamera"),
          hint: meta.camera,
          disabled: !meta.camera,
          onClick: () =>
            void handleCopy(
              meta.camera,
              t("thumbnailContextMenu.copiedField", {
                field: t("thumbnailContextMenu.fieldCamera"),
              }),
              meta.cameraPayload && meta.camera
                ? {
                    type: "camera",
                    payload: { camera: meta.cameraPayload },
                    label: meta.camera,
                  }
                : null
            ),
        })}
        {renderItem({
          key: "lens",
          testId: "ctx-copy-lens",
          icon: <Aperture className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyLens"),
          hint: meta.lens,
          disabled: !meta.lens,
          onClick: () =>
            void handleCopy(
              meta.lens,
              t("thumbnailContextMenu.copiedField", {
                field: t("thumbnailContextMenu.fieldLens"),
              }),
              meta.lensPayload && meta.lens
                ? {
                    type: "lens",
                    payload: { lens: meta.lensPayload },
                    label: meta.lens,
                  }
                : null
            ),
        })}
        {renderItem({
          key: "film",
          testId: "ctx-copy-film",
          icon: <Film className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyFilm"),
          hint: meta.film,
          disabled: !meta.film,
          onClick: () =>
            void handleCopy(
              meta.film,
              t("thumbnailContextMenu.copiedField", {
                field: t("thumbnailContextMenu.fieldFilm"),
              }),
              meta.filmPayload && meta.film
                ? {
                    type: "film",
                    payload: { film: meta.filmPayload },
                    label: meta.film,
                  }
                : null
            ),
        })}
        {renderItem({
          key: "date",
          testId: "ctx-copy-date",
          icon: <Clock className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyDateTime"),
          hint: meta.dateTime,
          disabled: !meta.dateTime,
          onClick: () =>
            void handleCopy(
              meta.dateTime,
              t("thumbnailContextMenu.copiedField", {
                field: t("thumbnailContextMenu.fieldDateTime"),
              }),
              meta.datePayload && meta.dateTime
                ? {
                    type: "date",
                    payload: { date: meta.datePayload },
                    label: meta.dateTime,
                  }
                : null
            ),
        })}
        {renderItem({
          key: "location",
          testId: "ctx-copy-location",
          icon: <MapPin className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyLocation"),
          hint: meta.location,
          disabled: !meta.location,
          onClick: () =>
            void handleCopy(
              meta.location,
              t("thumbnailContextMenu.copiedField", {
                field: t("thumbnailContextMenu.fieldLocation"),
              }),
              meta.locationPayloadRaw && meta.location
                ? {
                    type: "location",
                    payload: { location: meta.locationPayloadRaw },
                    label:
                      meta.locationPayloadRaw.locationName?.trim() ||
                      formatGpsCoordinates(
                        meta.locationPayloadRaw.latitude,
                        meta.locationPayloadRaw.longitude
                      ),
                  }
                : null
            ),
        })}
      </div>

      <div className="my-1 border-t border-[#8B7355]/15 dark:border-white/[0.06]" />

      <div className="space-y-0.5">
        {renderItem({
          key: "summary",
          testId: "ctx-copy-summary",
          icon: <Copy className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyAllSummary"),
          disabled: !meta.summary,
          onClick: () =>
            void handleCopy(
              meta.summary,
              t("thumbnailContextMenu.copiedAll"),
              meta.allPayload
                ? {
                    type: "all",
                    payload: meta.allPayload,
                    label: frame.fileName,
                  }
                : null
            ),
        })}
        {renderItem({
          key: "json",
          testId: "ctx-copy-json",
          icon: <Braces className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyAsJson"),
          disabled: !meta.json,
          onClick: () =>
            void handleCopy(
              meta.json,
              t("thumbnailContextMenu.copiedJson"),
              meta.allPayload
                ? {
                    type: "all",
                    payload: meta.allPayload,
                    label: frame.fileName,
                  }
                : null
            ),
        })}
      </div>

      <div className="my-1 border-t border-[#8B7355]/15 dark:border-white/[0.06]" />

      <div className="space-y-0.5">
        {renderItem({
          key: "paste",
          testId: "ctx-paste-metadata",
          icon: <ClipboardPaste className="w-3.5 h-3.5" />,
          label: pasteLabel,
          hint: pasteHint,
          title: copiedMetadata
            ? `${pasteLabel}${pasteHint ? ` (${pasteHint})` : ""}`
            : undefined,
          disabled: !copiedMetadata,
          onClick: () => {
            if (!copiedMetadata) return;
            onPasteMetadata(pasteTargetPaths, copiedMetadata);
            onClose();
          },
        })}
      </div>

      <div className="my-1 border-t border-[#8B7355]/15 dark:border-white/[0.06]" />

      <div className="space-y-0.5">
        {renderItem({
          key: "ai-location",
          testId: "ctx-guess-location-ai",
          icon: <Sparkles className="w-3.5 h-3.5" />,
          label: hasAiApiKey
            ? t("thumbnailContextMenu.guessLocationAi")
            : t("inspector.configureAiKeyPrompt"),
          onClick: () => {
            onClose();
            onOpenAiLocation(frame.path);
          },
        })}
        {renderItem({
          key: "manual-location",
          testId: "ctx-manual-location",
          icon: <MapPinned className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.setLocationManual"),
          onClick: () => {
            onClose();
            onOpenManualLocation(frame.path);
          },
        })}
      </div>

      <div className="my-1 border-t border-[#8B7355]/15 dark:border-white/[0.06]" />

      <div className="space-y-0.5">
        {renderItem({
          key: "rotate-cw",
          testId: "ctx-rotate-cw",
          icon: <RotateCwSquare className="w-3.5 h-3.5" />,
          label: t("contextMenu.rotateCW"),
          hint: batchTargetCountHint,
          title: mirroredOrientationTooltip,
          disabled: !hasRotatableTarget,
          onClick: () => {
            onRotateFrames(pasteTargetPaths, "cw");
            onClose();
          },
        })}
        {renderItem({
          key: "rotate-ccw",
          testId: "ctx-rotate-ccw",
          icon: <RotateCcwSquare className="w-3.5 h-3.5" />,
          label: t("contextMenu.rotateCCW"),
          hint: batchTargetCountHint,
          title: mirroredOrientationTooltip,
          disabled: !hasRotatableTarget,
          onClick: () => {
            onRotateFrames(pasteTargetPaths, "ccw");
            onClose();
          },
        })}
        {renderItem({
          key: "reset-orientation",
          testId: "ctx-reset-orientation",
          icon: <Undo2 className="w-3.5 h-3.5" />,
          label: t("contextMenu.resetOrientation"),
          hint: batchTargetCountHint,
          disabled: !anyTargetOrientationModified,
          onClick: () => {
            onResetFramesOrientation(pasteTargetPaths);
            onClose();
          },
        })}
      </div>

      <div className="my-1 border-t border-[#8B7355]/15 dark:border-white/[0.06]" />

      <div className="space-y-0.5">
        {renderItem({
          key: "negative-preview",
          testId: "ctx-toggle-negative-preview",
          icon: <Contrast className="w-3.5 h-3.5" />,
          label: isFrameInverted
            ? t("negativePreview.contextOriginal")
            : t("negativePreview.contextInvert"),
          onClick: () => {
            onClose();
            onSetPreviewOverride(
              pasteTargetPaths,
              isFrameInverted ? "original" : "inverted"
            );
          },
        })}
      </div>
    </div>,
    document.body
  );
};
