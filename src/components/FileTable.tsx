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
  type FilmRoll,
  formatFrameOffsetBadge,
  formatLensOverridePill,
  type RollTimestampResolution,
  type TimeIncrementStepSeconds,
} from "../types/exif";

interface FileTableProps {
  roll: FilmRoll;
  incrementStepSeconds: TimeIncrementStepSeconds;
  timestampResolution: RollTimestampResolution;
  isDragHovering: boolean;
  onHtmlDragState: (hovering: boolean) => void;
  onBrowserFilesDropped: (files: FileList) => void;
  onAddLoosePhotos: () => void;
  onResetSession: () => void;
  onFrameClick: (
    framePath: string,
    modifiers: { metaOrCtrl: boolean; shiftKey: boolean }
  ) => void;
  onClearSelection: () => void;
}

function renderTipWithKeycaps(text: string): React.ReactNode {
  const parts = text.split(/(Shift|Cmd)/g);
  return parts.map((part, idx) => {
    if (part === "Shift") {
      return (
        <kbd
          key={idx}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#F5F0E8] dark:bg-zinc-800 border border-[#B89F82]/80 dark:border-zinc-700/90 text-[0.6875rem] font-mono font-medium text-[#6E4A22] dark:text-amber-300 shadow-sm leading-none"
        >
          ⇧ Shift
        </kbd>
      );
    }
    if (part === "Cmd") {
      return (
        <kbd
          key={idx}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#F5F0E8] dark:bg-zinc-800 border border-[#B89F82]/80 dark:border-zinc-700/90 text-[0.6875rem] font-mono font-medium text-[#6E4A22] dark:text-amber-300 shadow-sm leading-none"
        >
          ⌘ Cmd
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
  onHtmlDragState,
  onBrowserFilesDropped,
  onAddLoosePhotos,
  onResetSession,
  onFrameClick,
  onClearSelection,
}) => {
  const { t } = useTranslation();
  const { frames, config, selectedFrameIds } = roll;
  const [openInfoPath, setOpenInfoPath] = useState<string | null>(null);
  const [hasDismissedMultiSelectTip, setHasDismissedMultiSelectTip] =
    useState<boolean>(() => {
      try {
        return localStorage.getItem(MULTI_SELECT_TIP_DISMISSED_KEY) === "true";
      } catch {
        return false;
      }
    });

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
      onClick={() => setOpenInfoPath(null)}
      className="relative flex-1 min-h-0 flex flex-col bg-white dark:bg-zinc-950 overflow-hidden"
    >
      {isDragHovering && (
        <div className="absolute inset-3 z-30 rounded-2xl border-2 border-dashed border-amber-500 bg-amber-500/10 dark:bg-amber-500/15 backdrop-blur-[2px] flex flex-col items-center justify-center pointer-events-none">
          <UploadCloud className="w-9 h-9 text-amber-500 mb-2" />
          <p className="text-xs font-semibold text-amber-900 dark:text-amber-100">
            {t("contactSheet.dropOverlay")}
          </p>
        </div>
      )}

      {/* Roll Visual Summary Strip (Single-Row Gear Pills) */}
      <div className="shrink-0 px-4 py-2 border-b border-[#B89F82] dark:border-zinc-800/90 bg-[#FAF7F2]/50 dark:bg-zinc-900/60 backdrop-blur-sm flex items-center justify-between gap-2 min-h-14">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {/* Camera Pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition ${cameraSummary
              ? "bg-white dark:bg-zinc-800/90 border-[#B89F82]/80 dark:border-zinc-700 text-[#2C2218] dark:text-zinc-100 font-medium"
              : "bg-[#F5F0E8]/80 dark:bg-zinc-900/50 border-[#B89F82]/50 dark:border-zinc-800 text-[#7A634A] dark:text-zinc-500"
              }`}
          >
            <Camera className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <span className="truncate max-w-[10rem]">
              {cameraSummary || t("contactSheet.cameraUnset")}
            </span>
          </span>

          {/* Lens Pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition ${lensSummary
              ? "bg-white dark:bg-zinc-800/90 border-[#B89F82]/80 dark:border-zinc-700 text-[#2C2218] dark:text-zinc-100 font-medium"
              : "bg-[#F5F0E8]/80 dark:bg-zinc-900/50 border-[#B89F82]/50 dark:border-zinc-800 text-[#7A634A] dark:text-zinc-500"
              }`}
          >
            <Aperture className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <span className="truncate max-w-[12.5rem]">
              {lensSummary || t("contactSheet.lensUnset")}
            </span>
          </span>

          {/* Film Stock Pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition ${filmSummary
              ? "bg-white dark:bg-zinc-800/90 border-[#B89F82]/80 dark:border-zinc-700 text-[#2C2218] dark:text-zinc-100 font-medium"
              : "bg-[#F5F0E8]/80 dark:bg-zinc-900/50 border-[#B89F82]/50 dark:border-zinc-800 text-[#7A634A] dark:text-zinc-500"
              }`}
          >
            {filmName ? (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${resolveFilmDotColor(
                  filmName
                )}`}
              />
            ) : (
              <Film className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            )}
            <span className="truncate max-w-[12.5rem]">
              {filmSummary || t("contactSheet.filmUnset")}
            </span>
          </span>
        </div>

        {/* Right: Minimal Utility Icons (Add Loose Photos / Clear Session) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[0.6875rem] font-mono tabular-nums text-[#7A634A] dark:text-zinc-500 px-1.5">
            {t("contactSheet.framesBadge", { count: frames.length })}
          </span>
          <button
            type="button"
            onClick={onAddLoosePhotos}
            title={t("header.addPhotosTooltip")}
            aria-label={t("header.addPhotosTooltip")}
            className="p-1.5 rounded-lg text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-[#ECE4D6] dark:hover:bg-zinc-800 transition"
          >
            <ImagePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetSession}
            title={t("header.newSessionTooltip")}
            aria-label={t("header.newSessionTooltip")}
            className="p-1.5 rounded-lg text-[#7A634A] hover:text-rose-600 dark:text-zinc-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 35mm Contact Sheet Grid */}
      <div
        data-testid="contact-sheet-grid"
        onClick={(e) => {
          setOpenInfoPath(null);
          if (e.target === e.currentTarget) {
            onClearSelection();
          }
        }}
        className="flex-1 min-h-0 overflow-y-auto p-4 grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 content-start shadow-inner shadow-gray-200 dark:shadow-zinc-800/50"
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
                onFrameClick(item.path, {
                  metaOrCtrl: e.metaKey || e.ctrlKey,
                  shiftKey: e.shiftKey,
                });
              }}
              className={`group relative rounded-xl p-1.5 shadow-sm transition select-none cursor-pointer ${isSelected
                ? "bg-white dark:bg-zinc-900 border border-amber-500 ring-2 ring-amber-500"
                : "bg-white dark:bg-zinc-900/95 border border-[#B89F82] dark:border-zinc-800/90 hover:border-amber-600/80 dark:hover:border-amber-500/60"
                }`}
            >
              {/* Top 35mm Film Rebate Strip */}
              <div className="h-5 px-1 mb-1 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[0.625rem] font-mono font-bold tracking-wider text-[#8C5A1E] dark:text-amber-400/95 tabular-nums">
                    {frameNo}
                  </span>
                  <span className="flex items-center gap-0.5 opacity-45">
                    <span className="w-1 h-1 rounded-[1px] bg-[#B89F82] dark:bg-zinc-400" />
                    <span className="w-1 h-1 rounded-[1px] bg-[#B89F82] dark:bg-zinc-400" />
                  </span>
                </div>

                {/* Filename on hover */}
                <span
                  title={item.fileName}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-[0.625rem] font-mono text-[#5C4936] dark:text-zinc-300 truncate"
                >
                  {item.fileName}
                </span>

                {/* Scan Info Popover Trigger (ⓘ) */}
                <div className="flex items-center gap-1 shrink-0">
                  {item.error && (
                    <span title={item.error} className="text-rose-500 dark:text-rose-400">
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
                    className={`p-0.5 rounded transition ${isInfoOpen
                      ? "opacity-100 text-[#8C5A1E] bg-[#F5F0E8] dark:text-amber-400 dark:bg-zinc-800"
                      : "opacity-0 group-hover:opacity-100 text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-100"
                      }`}
                  >
                    <Info className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* 3:2 Negative Thumbnail Frame */}
              <div className="relative aspect-[3/2] w-full rounded-md overflow-hidden bg-[#EFE9DF] dark:bg-zinc-950 flex items-center justify-center">
                {item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt={item.fileName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <ImageIcon className="w-5 h-5 text-[#9C856B] dark:text-zinc-600" />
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

                {/* Minimal Bottom Timestamp Pill */}
                {resolvedTs?.isDuplicate ? (
                  <div
                    data-testid={`frame-duplicate-ts-badge-${frameIndex + 1}`}
                    title={t("contactSheet.duplicateTimestampTooltip", {
                      time: fullTs,
                    })}
                    className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-mono font-semibold text-[0.625rem] tabular-nums ring-1 ring-amber-300/80 shadow-sm"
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
                    className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/80 border border-amber-500/45 backdrop-blur-sm text-[0.625rem] font-mono tabular-nums text-amber-200"
                  >
                    <Clock className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    <span>{shortTime}</span>
                  </div>
                ) : (
                  <div
                    title={fullTs}
                    className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-[0.625rem] font-mono tabular-nums text-zinc-100"
                  >
                    <span>{shortTime}</span>
                    {config.dateTime.autoIncrementPerFrame &&
                      config.dateTime.baseDateTime.trim() && (
                        <span className="text-amber-400 font-semibold">
                          {formatFrameOffsetBadge(
                            frameIndex,
                            incrementStepSeconds
                          )}
                        </span>
                      )}
                  </div>
                )}

                {/* Bottom-Left Per-Frame Lens Override Pill & GPS Badge */}
                {(overrideBadge || (item.exif.hasGps && !config.stripGps)) && (
                  <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 max-w-[62%]">
                    {overrideBadge && (
                      <span
                        data-testid={`frame-override-badge-${frameIndex + 1}`}
                        title={overrideBadge.fullTooltip}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/95 text-zinc-950 text-[0.625rem] font-mono font-bold shadow-sm truncate"
                      >
                        <Aperture className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">
                          {overrideBadge.shortLabel}
                        </span>
                      </span>
                    )}
                    {item.exif.hasGps && !config.stripGps && (
                      <span
                        title={t("contactSheet.gpsPresent")}
                        className="p-0.5 rounded bg-amber-500/85 text-zinc-950 shrink-0"
                      >
                        <MapPin className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Lightweight Floating Scan Info Popover */}
              {isInfoOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-1.5 top-6 z-30 w-52 rounded-xl border border-[#B89F82] dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-2xl p-2.5 text-[0.6875rem] text-[#2C2218] dark:text-zinc-200 space-y-1.5"
                >
                  <div className="font-mono font-semibold text-[#8C5A1E] dark:text-amber-400 truncate border-b border-[#B89F82]/50 dark:border-zinc-800 pb-1">
                    {item.fileName}
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#7A634A] dark:text-zinc-400">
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
                      <span className="text-[#7A634A] dark:text-zinc-400 shrink-0">
                        {t("contactSheet.scanner")}
                      </span>
                      <span className="font-mono truncate text-right">
                        {scannerName}
                      </span>
                    </div>
                  )}
                  {item.exif.dateTimeOriginal && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7A634A] dark:text-zinc-400 shrink-0">
                        {t("contactSheet.scanDate")}
                      </span>
                      <span className="font-mono tabular-nums truncate text-right">
                        {item.exif.dateTimeOriginal}
                      </span>
                    </div>
                  )}
                  <div className="pt-0.5 text-[0.625rem] text-[#7A634A] dark:text-zinc-400 flex items-center gap-1">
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
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-max max-w-[calc(100%-2rem)] transition-all duration-300 ease-out ${showMultiSelectTip
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-4 opacity-0 pointer-events-none"
          }`}
      >
        <div className="bg-white/95 dark:bg-zinc-900/90 backdrop-blur-md border border-[#B89F82] dark:border-amber-500/25 shadow-xl rounded-2xl sm:rounded-full px-4 py-2 flex items-center gap-3 text-xs text-[#2C2218] dark:text-zinc-200">
          <Lightbulb className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
          <span className="leading-snug">
            {renderTipWithKeycaps(t("contactSheet.multiSelectTip"))}
          </span>
          <button
            type="button"
            data-testid="dismiss-multiselect-tip-btn"
            tabIndex={showMultiSelectTip ? 0 : -1}
            onClick={handleDismissMultiSelectTip}
            title={t("contactSheet.dismissMultiSelectTip")}
            aria-label={t("contactSheet.dismissMultiSelectTip")}
            className="p-0.5 rounded-full text-[#7A634A] hover:text-[#2C2218] hover:bg-[#F5F0E8] dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800/80 transition shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
