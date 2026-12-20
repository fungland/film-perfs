import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Aperture,
  Camera,
  Check,
  Clock,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Lightbulb,
  MapPin,
  RotateCcw,
  UploadCloud,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  MULTI_SELECT_TIP_DISMISSED_KEY,
  PERFS_TIPS_RESET_EVENT,
} from "../data/whatsNew";
import {
  type CopiedMetadataEntry,
  type FilmRoll,
  formatFrameOffsetBadge,
  formatLensOverridePill,
  type RollTimestampResolution,
  type TimeIncrementStepSeconds,
} from "../types/exif";
import {
  getPrimaryModLabel,
  isMacPlatform,
  isPrimaryModifierPressed,
} from "../utils/platform";
import { ThumbnailContextMenu } from "./ThumbnailContextMenu";

interface FileTableProps {
  roll: FilmRoll;
  incrementStepSeconds: TimeIncrementStepSeconds;
  timestampResolution: RollTimestampResolution;
  isDragHovering: boolean;
  hasAiApiKey: boolean;
  onHtmlDragState: (hovering: boolean) => void;
  onBrowserFilesDropped: (files: FileList) => void;
  onAddLoosePhotos: () => void;
  onResetSession: () => void;
  onFrameClick: (
    framePath: string,
    modifiers: { metaOrCtrl: boolean; shiftKey: boolean }
  ) => void;
  onClearSelection: () => void;
  onOpenAiLocationLookup: (framePath: string) => void;
  onOpenManualLocation: (framePath: string) => void;
  onShowToast: (message: string) => void;
  copiedMetadata: CopiedMetadataEntry | null;
  onStoreCopiedMetadata: (entry: CopiedMetadataEntry) => void;
  onPasteMetadata: (
    targetFramePaths: string[],
    entry: CopiedMetadataEntry
  ) => void;
}

function renderTipWithKeycaps(text: string, isMac: boolean): React.ReactNode {
  const parts = text.split(/(Shift|Cmd|Ctrl)/g);
  return parts.map((part, idx) => {
    if (part === "Shift") {
      return (
        <kbd
          key={idx}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#EFE8DC] dark:bg-[#2A241E] border border-[#8B7355]/20 dark:border-white/[0.08] text-[0.6875rem] font-mono font-medium text-[#6E4A22] dark:text-amber-300 shadow-sm leading-none"
        >
          {isMac ? "⇧ Shift" : "Shift"}
        </kbd>
      );
    }
    if (part === "Cmd" || part === "Ctrl") {
      return (
        <kbd
          key={idx}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#EFE8DC] dark:bg-[#2A241E] border border-[#8B7355]/20 dark:border-white/[0.08] text-[0.6875rem] font-mono font-medium text-[#6E4A22] dark:text-amber-300 shadow-sm leading-none"
        >
          {part === "Cmd" ? "⌘ Cmd" : "Ctrl"}
        </kbd>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "—";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function resolveFilmDotColor(filmStock: string): string {
  const lower = filmStock.toLowerCase();
  if (lower.includes("fuji") || lower.includes("velvia") || lower.includes("provia") || lower.includes("superia") || lower.includes("natura")) {
    return "bg-emerald-500";
  }
  if (lower.includes("ilford") || lower.includes("hp5") || lower.includes("fp4") || lower.includes("delta") || lower.includes("kentmere") || lower.includes("tri-x") || lower.includes("t-max") || lower.includes("foma") || lower.includes("acros")) {
    return "bg-zinc-400 dark:bg-zinc-300";
  }
  if (lower.includes("cinestill")) {
    return "bg-rose-500";
  }
  if (lower.includes("kodak") || lower.includes("portra") || lower.includes("gold") || lower.includes("ektar") || lower.includes("ultramax")) {
    return "bg-amber-400";
  }
  return "bg-amber-500/70";
}

function extractShortTime(exifDateTime: string, showSeconds: boolean): string {
  // "2026:12:06 10:04:30" -> "10:04:30" (when step < 60s) or "10:04"
  const parts = exifDateTime.split(" ");
  if (parts.length >= 2) {
    return parts[1].slice(0, showSeconds ? 8 : 5);
  }
  return exifDateTime;
}

export const FileTable: React.FC<FileTableProps> = ({
  roll,
  incrementStepSeconds,
  timestampResolution,
  isDragHovering,
  hasAiApiKey,
  onHtmlDragState,
  onBrowserFilesDropped,
  onAddLoosePhotos,
  onResetSession,
  onFrameClick,
  onClearSelection,
  onOpenAiLocationLookup,
  onOpenManualLocation,
  onShowToast,
  copiedMetadata,
  onStoreCopiedMetadata,
  onPasteMetadata,
}) => {
  const { t } = useTranslation();
  const { frames, config, selectedFrameIds } = roll;
  const [openInfoPath, setOpenInfoPath] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    framePath: string;
    x: number;
    y: number;
  } | null>(null);
  const [hasDismissedMultiSelectTip, setHasDismissedMultiSelectTip] =
    useState<boolean>(() => {
      try {
        return localStorage.getItem(MULTI_SELECT_TIP_DISMISSED_KEY) === "true";
      } catch {
        return false;
      }
    });

  useEffect(() => {
    setContextMenu(null);
  }, [roll.id, selectedFrameIds]);

  useEffect(() => {
    const onTipsReset = () => setHasDismissedMultiSelectTip(false);
    window.addEventListener(PERFS_TIPS_RESET_EVENT, onTipsReset);
    return () => window.removeEventListener(PERFS_TIPS_RESET_EVENT, onTipsReset);
  }, []);

  const showMultiSelectTip =
    selectedFrameIds.length === 1 && !hasDismissedMultiSelectTip;

  const handleDismissMultiSelectTip = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasDismissedMultiSelectTip(true);
    try {
      localStorage.setItem(MULTI_SELECT_TIP_DISMISSED_KEY, "true");
    } catch {
      // Ignore storage quota restrictions
    }
  };

  const selectedSet = useMemo(
    () => new Set(selectedFrameIds),
    [selectedFrameIds]
  );

  const cameraSummary = [config.make.value.trim(), config.model.value.trim()]
    .filter(Boolean)
    .join(" ");

  const opticsFallback = [
    config.focalLength.value != null ? `${config.focalLength.value}mm` : "",
    config.fNumber.value != null ? `f/${config.fNumber.value}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const lensSummary = config.lensModel.value.trim() || opticsFallback;

  const filmName = config.filmStock.value.trim();
  const filmSummary = [
    filmName,
    config.iso.value != null ? `ISO ${config.iso.value}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onHtmlDragState(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      onHtmlDragState(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onHtmlDragState(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      onBrowserFilesDropped(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => {
        setOpenInfoPath(null);
        setContextMenu(null);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        setContextMenu(null);
      }}
      className="relative flex-1 min-h-0 flex flex-col bg-[#F7F2E9] dark:bg-[#0F0D0B] overflow-hidden"
    >
      {isDragHovering && (
        <div className="absolute inset-4 z-30 rounded-2xl bg-[#F7F2E9]/85 dark:bg-[#0F0D0B]/85 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none">
          <span aria-hidden="true" className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-amber-500 rounded-tl-md" />
          <span aria-hidden="true" className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-amber-500 rounded-tr-md" />
          <span aria-hidden="true" className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-amber-500 rounded-bl-md" />
          <span aria-hidden="true" className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-amber-500 rounded-br-md" />
          <UploadCloud className="w-9 h-9 text-amber-500 mb-2" />
          <p className="text-xs font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
            {t("contactSheet.dropOverlay")}
          </p>
        </div>
      )}

      {/* Roll Visual Summary Strip (Borderless Typographic Optical Readout) */}
      <div className="shrink-0 px-5 py-2 border-b border-[#8B7355]/20 dark:border-[#2C2621] bg-[#FAF7F2]/80 dark:bg-[#161310]/80 backdrop-blur-sm flex items-center justify-between gap-3 min-h-14">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0 text-xs">
          {/* Camera Readout */}
          <span
            className={`inline-flex items-center gap-1.5 transition-colors ${
              cameraSummary
                ? "text-[#2C2218] dark:text-[#F4EFE6] font-medium"
                : "text-[#8B7355]/85 dark:text-[#786D61]"
            }`}
          >
            <Camera
              className={`w-3.5 h-3.5 shrink-0 ${
                cameraSummary
                  ? "text-[#8C5A1E] dark:text-amber-400"
                  : "text-[#8B7355]/75 dark:text-[#786D61]"
              }`}
            />
            <span className="truncate max-w-[10rem]">
              {cameraSummary || t("contactSheet.cameraUnset")}
            </span>
          </span>

          <span
            aria-hidden="true"
            className="text-[#8B7355]/35 dark:text-[#786D61]/45 select-none"
          >
            ·
          </span>

          {/* Lens Readout */}
          <span
            className={`inline-flex items-center gap-1.5 transition-colors ${
              lensSummary
                ? "text-[#2C2218] dark:text-[#F4EFE6] font-medium"
                : "text-[#8B7355]/85 dark:text-[#786D61]"
            }`}
          >
            <Aperture
              className={`w-3.5 h-3.5 shrink-0 ${
                lensSummary
                  ? "text-[#8C5A1E] dark:text-amber-400"
                  : "text-[#8B7355]/75 dark:text-[#786D61]"
              }`}
            />
            <span className="truncate max-w-[12.5rem]">
              {lensSummary || t("contactSheet.lensUnset")}
            </span>
          </span>

          <span
            aria-hidden="true"
            className="text-[#8B7355]/35 dark:text-[#786D61]/45 select-none"
          >
            ·
          </span>

          {/* Film Stock Readout */}
          <span
            className={`inline-flex items-center gap-1.5 transition-colors ${
              filmSummary
                ? "text-[#2C2218] dark:text-[#F4EFE6] font-medium"
                : "text-[#8B7355]/85 dark:text-[#786D61]"
            }`}
          >
            {filmName ? (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${resolveFilmDotColor(
                  filmName
                )}`}
              />
            ) : (
              <Film className="w-3.5 h-3.5 text-[#8B7355]/75 dark:text-[#786D61] shrink-0" />
            )}
            <span className="truncate max-w-[12.5rem]">
              {filmSummary || t("contactSheet.filmUnset")}
            </span>
          </span>
        </div>

        {/* Right: Minimal Utility Icons (Add Loose Photos / Clear Session) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[0.6875rem] font-mono tabular-nums text-[#8B7355] dark:text-[#786D61] px-1.5">
            {t("contactSheet.framesBadge", { count: frames.length })}
          </span>
          <button
            type="button"
            onClick={onAddLoosePhotos}
            title={t("header.addPhotosTooltip")}
            aria-label={t("header.addPhotosTooltip")}
            className="p-1.5 rounded-lg text-[#6E563D] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetSession}
            title={t("header.newSessionTooltip")}
            aria-label={t("header.newSessionTooltip")}
            className="p-1.5 rounded-lg text-[#6E563D] hover:text-rose-600 dark:text-[#A89C8E] dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 35mm Contact Sheet Grid (Borderless Editorial Proof Frames) */}
      <div
        data-testid="contact-sheet-grid"
        onClick={(e) => {
          setOpenInfoPath(null);
          if (e.target === e.currentTarget) {
            onClearSelection();
          }
        }}
        className="flex-1 min-h-0 overflow-y-auto p-5 grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-x-5 gap-y-5 content-start"
      >
        {frames.map((item, frameIndex) => {
          const frameNo = String(frameIndex + 1).padStart(2, "0");
          const isSelected = selectedSet.has(item.path);
          const overrideBadge = item.lensOverride
            ? formatLensOverridePill(item.lensOverride, config)
            : null;
          const resolvedTs = timestampResolution.byPath[item.path];
          const fullTs = resolvedTs?.exifTimestamp ?? "—";
          const showSeconds =
            incrementStepSeconds < 60 ||
            (fullTs !== "—" && !fullTs.endsWith(":00"));
          const shortTime =
            fullTs !== "—" ? extractShortTime(fullTs, showSeconds) : "—";

          const isInfoOpen = openInfoPath === item.path;
          const scannerName = [item.exif.make, item.exif.model]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              key={item.path}
              data-testid={`contact-frame-${frameIndex + 1}`}
              aria-selected={isSelected}
              onClick={(e) => {
                e.stopPropagation();
                setOpenInfoPath(null);
                setContextMenu(null);
                onFrameClick(item.path, {
                  metaOrCtrl: isPrimaryModifierPressed(e),
                  shiftKey: e.shiftKey,
                });
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setOpenInfoPath(null);
                setContextMenu({
                  framePath: item.path,
                  x: e.clientX,
                  y: e.clientY,
                });
              }}
              className="group relative select-none cursor-pointer flex flex-col"
            >
              {/* Thumbnail Stage (outer wrapper allows SLR corner brackets to frame outside image) */}
              <div className="relative">
                {/* 4 SLR Optical Corner Brackets */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 rounded-tl-[3px] transition-opacity duration-150 ${
                    isSelected
                      ? "opacity-100 border-amber-500"
                      : "opacity-0 group-hover:opacity-55 border-[#8B7355] dark:border-[#A89C8E]"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 rounded-tr-[3px] transition-opacity duration-150 ${
                    isSelected
                      ? "opacity-100 border-amber-500"
                      : "opacity-0 group-hover:opacity-55 border-[#8B7355] dark:border-[#A89C8E]"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 rounded-bl-[3px] transition-opacity duration-150 ${
                    isSelected
                      ? "opacity-100 border-amber-500"
                      : "opacity-0 group-hover:opacity-55 border-[#8B7355] dark:border-[#A89C8E]"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 rounded-br-[3px] transition-opacity duration-150 ${
                    isSelected
                      ? "opacity-100 border-amber-500"
                      : "opacity-0 group-hover:opacity-55 border-[#8B7355] dark:border-[#A89C8E]"
                  }`}
                />

                {/* 3:2 Unobstructed Negative/Scan Frame */}
                <div
                  className={`relative aspect-[3/2] w-full rounded-lg overflow-hidden bg-[#EAE2D6] dark:bg-[#1A1613] flex items-center justify-center transition-[box-shadow,transform] duration-200 ${
                    isSelected
                      ? "ring-1 ring-amber-500/70 shadow-[0_0_0_3px_rgba(245,158,11,0.12),0_4px_14px_rgba(44,34,24,0.12)] dark:shadow-[0_0_0_3px_rgba(245,158,11,0.16),0_6px_18px_rgba(0,0,0,0.55)]"
                      : "shadow-[0_2px_8px_rgba(44,34,24,0.08)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.45)] group-hover:shadow-[0_6px_18px_rgba(44,34,24,0.14)] dark:group-hover:shadow-[0_6px_20px_rgba(0,0,0,0.65)]"
                  }`}
                >
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt={item.fileName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-[#8B7355] dark:text-[#786D61]" />
                  )}

                  {/* Selection Checkmark Badge */}
                  {isSelected && (
                    <span
                      data-testid={`frame-selected-check-${frameIndex + 1}`}
                      className="absolute top-1.5 left-1.5 z-10 w-4 h-4 rounded-full bg-amber-500 text-zinc-950 flex items-center justify-center shadow-sm"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}

                  {/* Queued GPS Tag Badge */}
                  {item.gpsOverride && (
                    <span
                      data-testid={`frame-gps-badge-${frameIndex + 1}`}
                      title={
                        item.gpsOverride.locationName?.trim() ||
                        `${item.gpsOverride.latitude.toFixed(4)}, ${item.gpsOverride.longitude.toFixed(4)}`
                      }
                      className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-full bg-black/75 text-amber-300 backdrop-blur-sm inline-flex items-center gap-0.5 text-[0.5625rem] font-mono font-semibold shadow-sm"
                    >
                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                      <span>GPS</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Clean Editorial Metadata Strip Below Thumbnail */}
              <div className="mt-2 px-0.5 flex items-center justify-between gap-2 min-h-[1.25rem]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-[0.6875rem] font-mono font-semibold tracking-wider tabular-nums shrink-0 transition-colors ${
                      isSelected
                        ? "text-[#8C5A1E] dark:text-amber-400"
                        : "text-[#8B7355] dark:text-[#8E8275]"
                    }`}
                  >
                    {frameNo}
                  </span>

                  {overrideBadge ? (
                    <span
                      data-testid={`frame-override-badge-${frameIndex + 1}`}
                      title={overrideBadge.fullTooltip}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300 text-[0.625rem] font-mono font-semibold truncate"
                    >
                      <Aperture className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">
                        {overrideBadge.shortLabel}
                      </span>
                    </span>
                  ) : (
                    <span
                      title={item.fileName}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-[0.625rem] font-mono text-[#6E563D] dark:text-[#A89C8E] truncate"
                    >
                      {item.fileName}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {resolvedTs?.isDuplicate ? (
                    <div
                      data-testid={`frame-duplicate-ts-badge-${frameIndex + 1}`}
                      title={t("contactSheet.duplicateTimestampTooltip", {
                        time: fullTs,
                      })}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 font-mono font-semibold text-[0.625rem] tabular-nums"
                    >
                      <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                      <span>{shortTime}</span>
                    </div>
                  ) : resolvedTs?.isOverride ? (
                    <div
                      data-testid={`frame-override-ts-badge-${frameIndex + 1}`}
                      title={t("contactSheet.customTimestampTooltip", {
                        time: fullTs,
                      })}
                      className="inline-flex items-center gap-1 text-[0.6875rem] font-mono font-medium tabular-nums text-[#8C5A1E] dark:text-amber-400"
                    >
                      <Clock className="w-2.5 h-2.5 shrink-0" />
                      <span>{shortTime}</span>
                    </div>
                  ) : (
                    <div
                      title={fullTs}
                      className="inline-flex items-center gap-1 text-[0.6875rem] font-mono tabular-nums text-[#6E563D] dark:text-[#A89C8E]"
                    >
                      <span>{shortTime}</span>
                      {config.dateTime.autoIncrementPerFrame &&
                        config.dateTime.baseDateTime.trim() && (
                          <span className="text-[#8C5A1E] dark:text-amber-400/90 font-medium">
                            {formatFrameOffsetBadge(
                              frameIndex,
                              incrementStepSeconds
                            )}
                          </span>
                        )}
                    </div>
                  )}

                  {item.exif.hasGps && !config.stripGps && (
                    <span
                      title={t("contactSheet.gpsPresent")}
                      className="text-[#8C5A1E] dark:text-amber-400 shrink-0"
                    >
                      <MapPin className="w-3 h-3" />
                    </span>
                  )}

                  {item.error && (
                    <span
                      title={item.error}
                      className="text-rose-500 dark:text-rose-400 shrink-0"
                    >
                      <AlertCircle className="w-3 h-3" />
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={t("contactSheet.scanInfoTitle")}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenInfoPath(isInfoOpen ? null : item.path);
                    }}
                    className={`p-0.5 rounded transition-opacity transition-colors ${
                      isInfoOpen
                        ? "opacity-100 text-[#8C5A1E] bg-[#EFE8DC] dark:text-amber-400 dark:bg-[#25201B]"
                        : "opacity-0 group-hover:opacity-100 text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6]"
                    }`}
                  >
                    <Info className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Lightweight Floating Scan Info Popover */}
              {isInfoOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 bottom-7 z-30 w-52 rounded-xl border border-[#8B7355]/20 dark:border-white/[0.1] bg-white/95 dark:bg-[#1E1A16]/95 backdrop-blur-md shadow-2xl p-2.5 text-[0.6875rem] text-[#2C2218] dark:text-[#F4EFE6] space-y-1.5"
                >
                  <div className="font-mono font-semibold text-[#8C5A1E] dark:text-amber-400 truncate border-b border-[#8B7355]/15 dark:border-[#2C2621] pb-1">
                    {item.fileName}
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#8B7355] dark:text-[#A89C8E]">
                      {t("contactSheet.dimensions")}
                    </span>
                    <span className="font-mono tabular-nums text-right">
                      {item.dimensions
                        ? `${item.dimensions[0]}×${item.dimensions[1]} · `
                        : ""}
                      {formatBytes(item.fileSize)}
                    </span>
                  </div>
                  {scannerName && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8B7355] dark:text-[#A89C8E] shrink-0">
                        {t("contactSheet.scanner")}
                      </span>
                      <span className="font-mono truncate text-right">
                        {scannerName}
                      </span>
                    </div>
                  )}
                  {item.exif.dateTimeOriginal && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8B7355] dark:text-[#A89C8E] shrink-0">
                        {t("contactSheet.scanDate")}
                      </span>
                      <span className="font-mono tabular-nums truncate text-right">
                        {item.exif.dateTimeOriginal}
                      </span>
                    </div>
                  )}
                  <div className="pt-0.5 text-[0.625rem] text-[#8B7355] dark:text-[#A89C8E] flex items-center gap-1">
                    <MapPin className="w-2.5 h-2.5" />
                    {item.exif.hasGps
                      ? t("contactSheet.gpsPresent")
                      : t("contactSheet.gpsClean")}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Dismissible Slide-Up Multi-Select Tip Banner */}
      <div
        data-testid="multiselect-tip-banner"
        role="status"
        aria-live="polite"
        aria-hidden={!showMultiSelectTip}
        onClick={(e) => e.stopPropagation()}
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-max max-w-[calc(100%-2rem)] transition-[transform,opacity] duration-300 ease-out ${showMultiSelectTip
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-4 opacity-0 pointer-events-none"
          }`}
      >
        <div className="bg-white/95 dark:bg-[#1D1915]/95 backdrop-blur-md border border-[#8B7355]/20 dark:border-amber-500/25 shadow-xl rounded-2xl sm:rounded-full px-4 py-2 flex items-center gap-3 text-xs text-[#2C2218] dark:text-[#F4EFE6]">
          <Lightbulb className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
          <span className="leading-snug">
            {renderTipWithKeycaps(
              t("contactSheet.multiSelectTip", {
                modKey: getPrimaryModLabel(),
              }),
              isMacPlatform()
            )}
          </span>
          <button
            type="button"
            data-testid="dismiss-multiselect-tip-btn"
            tabIndex={showMultiSelectTip ? 0 : -1}
            onClick={handleDismissMultiSelectTip}
            title={t("contactSheet.dismissMultiSelectTip")}
            aria-label={t("contactSheet.dismissMultiSelectTip")}
            className="p-0.5 rounded-full text-[#8B7355] hover:text-[#2C2218] hover:bg-[#EFE8DC] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] dark:hover:bg-[#25201B] transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Custom Right-Click Context Menu */}
      {contextMenu &&
        (() => {
          const target = frames.find((f) => f.path === contextMenu.framePath);
          if (!target) return null;
          return (
            <ThumbnailContextMenu
              frame={target}
              rollConfig={config}
              resolvedTimestamp={timestampResolution.byPath[target.path]}
              selectedFrameIds={selectedFrameIds}
              copiedMetadata={copiedMetadata}
              x={contextMenu.x}
              y={contextMenu.y}
              hasAiApiKey={hasAiApiKey}
              onClose={() => setContextMenu(null)}
              onShowToast={onShowToast}
              onStoreCopiedMetadata={onStoreCopiedMetadata}
              onPasteMetadata={onPasteMetadata}
              onOpenAiLocation={onOpenAiLocationLookup}
              onOpenManualLocation={onOpenManualLocation}
            />
          );
        })()}
    </div>
  );
};
