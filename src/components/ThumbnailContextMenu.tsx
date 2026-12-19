import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Aperture,
  Braces,
  Camera,
  Clock,
  Copy,
  Film,
  MapPin,
  MapPinned,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  formatGpsCoordinates,
  formatHeadingCardinal,
  type ImageItem,
  type ResolvedFrameTimestamp,
  type RollExifConfig,
} from "../types/exif";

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
  const cameraStr = joinMakeAndModel(
    config.make.enabled ? config.make.value : "",
    config.model.enabled ? config.model.value : ""
  );
  const camera = cameraStr || null;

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

  // Film & ISO
  const filmName = config.filmStock.enabled ? config.filmStock.value.trim() : "";
  const isoValue =
    config.iso.enabled && config.iso.value != null ? config.iso.value : null;
  const film =
    [filmName, isoValue != null ? `ISO ${isoValue}` : ""]
      .filter(Boolean)
      .join(" · ") || null;

  // Date / Time
  const dateTime = normalizeExifTimestamp(
    resolvedTimestamp?.exifTimestamp ??
      frame.exif.dateTimeOriginal ??
      frame.exif.createDate
  );

  // Location / GPS
  let location: string | null = null;
  let locationPayload: FrameCopyMetadata["locationPayload"] = null;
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
  rollConfig: RollExifConfig;
  resolvedTimestamp?: ResolvedFrameTimestamp;
  x: number;
  y: number;
  hasAiApiKey: boolean;
  onClose: () => void;
  onShowToast: (message: string) => void;
  onOpenAiLocation: (framePath: string) => void;
  onOpenManualLocation: (framePath: string) => void;
}

const VIEWPORT_PADDING = 8;

export const ThumbnailContextMenu: React.FC<ThumbnailContextMenuProps> = ({
  frame,
  rollConfig,
  resolvedTimestamp,
  x,
  y,
  hasAiApiKey,
  onClose,
  onShowToast,
  onOpenAiLocation,
  onOpenManualLocation,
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
    successMessage: string
  ) => {
    if (!value) return;
    const ok = await copyTextToClipboard(value);
    onShowToast(ok ? successMessage : t("thumbnailContextMenu.copyFailed"));
    onClose();
  };

  const renderItem = (opts: {
    key: string;
    testId: string;
    icon: React.ReactNode;
    label: string;
    hint?: string | null;
    disabled?: boolean;
    onClick: () => void;
  }) => (
    <button
      key={opts.key}
      type="button"
      role="menuitem"
      data-testid={opts.testId}
      disabled={opts.disabled}
      title={opts.hint ?? undefined}
      onClick={(e) => {
        e.stopPropagation();
        if (!opts.disabled) opts.onClick();
      }}
      className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-3 text-left text-[0.6875rem] font-medium text-[#2C2218] dark:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#2A231E] disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
    >
      <span className="inline-flex items-center gap-2 min-w-0 shrink-0">
        <span className="text-[#8C5A1E] dark:text-amber-400 shrink-0">
          {opts.icon}
        </span>
        <span className="whitespace-nowrap">{opts.label}</span>
      </span>
      {opts.hint && !opts.disabled && (
        <span className="font-mono text-[0.5625rem] text-[#8B7355] dark:text-[#8E8173] truncate max-w-[7.5rem]">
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
              })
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
              })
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
              })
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
              })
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
              })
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
            void handleCopy(meta.summary, t("thumbnailContextMenu.copiedAll")),
        })}
        {renderItem({
          key: "json",
          testId: "ctx-copy-json",
          icon: <Braces className="w-3.5 h-3.5" />,
          label: t("thumbnailContextMenu.copyAsJson"),
          disabled: !meta.json,
          onClick: () =>
            void handleCopy(meta.json, t("thumbnailContextMenu.copiedJson")),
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
    </div>,
    document.body
  );
};
