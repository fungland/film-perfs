import React from "react";
import {
  AlertCircle,
  Image as ImageIcon,
  MapPin,
  Search,
  UploadCloud,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type FilmRoll,
  formatFilmDescriptionPreview,
  formatSequentialFramePreview,
} from "../types/exif";

interface FileTableProps {
  roll: FilmRoll;
  focusedPath: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectRowForPreview: (path: string) => void;
  isDragHovering: boolean;
  onHtmlDragState: (hovering: boolean) => void;
  onBrowserFilesDropped: (files: FileList) => void;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "—";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export const FileTable: React.FC<FileTableProps> = ({
  roll,
  focusedPath,
  searchQuery,
  onSearchChange,
  onSelectRowForPreview,
  isDragHovering,
  onHtmlDragState,
  onBrowserFilesDropped,
}) => {
  const { t } = useTranslation();
  const { frames, config } = roll;
  const rollDisplayName = roll.isLoose
    ? t("tabs.looseRollDisplayName", { index: roll.looseIndex ?? 1 })
    : roll.folderName;

  const indexedFrames = frames
    .map((item, idx) => ({ item, frameIndex: idx }))
    .filter(({ item }) => {
      if (!searchQuery.trim()) return true;
      return item.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    });

  const configuredCamera = [
    config.make.enabled ? config.make.value.trim() : "",
    config.model.enabled ? config.model.value.trim() : "",
  ]
    .filter(Boolean)
    .join(" ");

  const configuredLens = [
    config.lensMake.enabled ? config.lensMake.value.trim() : "",
    config.lensModel.enabled ? config.lensModel.value.trim() : "",
    config.focalLength.enabled && config.focalLength.value != null
      ? `${config.focalLength.value}mm`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  // Preserve exact English/ASCII EXIF tag preview ("Film: ...")
  const filmLabel = formatFilmDescriptionPreview(config);
  const configuredIso =
    config.iso.enabled && config.iso.value != null
      ? `ISO ${config.iso.value}`
      : null;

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
      className="relative flex-1 min-h-0 flex flex-col bg-zinc-50/60 dark:bg-zinc-950 overflow-hidden"
    >
      {isDragHovering && (
        <div className="absolute inset-3 z-30 rounded-2xl border-2 border-dashed border-amber-500 bg-amber-500/10 dark:bg-amber-500/15 backdrop-blur-[2px] flex flex-col items-center justify-center pointer-events-none">
          <UploadCloud className="w-10 h-10 text-amber-600 dark:text-amber-400 mb-2" />
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
            {t("table.dropOverlay")}
          </p>
        </div>
      )}

      {/* Roll Frame Header Bar */}
      <div className="shrink-0 px-3.5 py-2 border-b border-zinc-200/80 dark:border-zinc-800/90 bg-white/70 dark:bg-zinc-900/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="font-semibold text-zinc-800 dark:text-zinc-100 truncate">
            {rollDisplayName}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span className="text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
            {t("table.sortedFrames", { count: frames.length })}
          </span>
        </div>

        <div className="relative w-52 max-w-[45%]">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("table.filterPlaceholder")}
            className="w-full pl-8 pr-2.5 py-1 rounded-md text-xs bg-zinc-100 dark:bg-zinc-800/90 border border-transparent focus:border-amber-500 focus:bg-white dark:focus:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 outline-none transition"
          />
        </div>
      </div>

      {/* Frame Sequence Table */}
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full table-fixed text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-zinc-100/95 dark:bg-zinc-900/95 backdrop-blur border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="w-14 py-2 pl-3 pr-1">{t("table.colIndex")}</th>
              <th className="w-16 py-2 px-1.5">{t("table.colScan")}</th>
              <th className="w-[23%] py-2 px-2">{t("table.colFilename")}</th>
              <th className="w-[31%] py-2 px-2">{t("table.colCameraFilm")}</th>
              <th className="w-[24%] py-2 pl-2 pr-3">
                {t("table.colTimestamp")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 text-xs">
            {indexedFrames.map(({ item, frameIndex }) => {
              const isFocused = focusedPath === item.path;
              const existingCam = [item.exif.make, item.exif.model]
                .filter(Boolean)
                .join(" ");

              const targetTs = config.dateTime.enabled
                ? formatSequentialFramePreview(
                    config.dateTime.baseDateTime,
                    frameIndex,
                    config.dateTime.autoIncrementPerFrame
                  )
                : item.exif.dateTimeOriginal || item.exif.createDate || "—";

              const [datePart, timePart] = targetTs.includes(" ")
                ? targetTs.split(" ")
                : [targetTs, ""];

              return (
                <tr
                  key={item.path}
                  onClick={() => onSelectRowForPreview(item.path)}
                  className={`cursor-pointer transition-colors ${
                    isFocused
                      ? "bg-amber-50/90 dark:bg-amber-950/35"
                      : "bg-white/60 dark:bg-zinc-950 hover:bg-zinc-100/70 dark:hover:bg-zinc-900/50"
                  }`}
                >
                  <td className="py-2 pl-3 pr-1 align-middle">
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded font-mono text-[11px] font-semibold tabular-nums bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      {String(frameIndex + 1).padStart(2, "0")}
                    </span>
                  </td>

                  <td className="py-2 px-1.5 align-middle">
                    <div className="w-11 h-8 rounded-md overflow-hidden bg-zinc-200 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center shrink-0">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.fileName}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-zinc-400" />
                      )}
                    </div>
                  </td>

                  <td className="py-2 px-2 align-middle min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        title={item.fileName}
                        className="font-medium text-zinc-900 dark:text-zinc-100 truncate"
                      >
                        {item.fileName}
                      </span>
                      {item.exif.hasGps && !config.stripGps && (
                        <span
                          title={
                            item.exif.gpsSummary ?? t("table.gpsBadgeTooltip")
                          }
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 shrink-0"
                        >
                          <MapPin className="w-2.5 h-2.5" />
                          GPS
                        </span>
                      )}
                      {item.error && (
                        <span
                          title={item.error}
                          className="text-rose-500 shrink-0"
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums truncate">
                      {item.dimensions
                        ? `${item.dimensions[0]}×${item.dimensions[1]} · `
                        : ""}
                      {formatBytes(item.fileSize)}
                    </div>
                  </td>

                  <td className="py-2 px-2 align-middle min-w-0">
                    <div className="text-zinc-800 dark:text-zinc-200 font-medium truncate">
                      {configuredCamera || configuredLens ? (
                        [configuredCamera, configuredLens]
                          .filter(Boolean)
                          .join(" · ")
                      ) : existingCam ? (
                        <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                          {t("table.scannerPrefix", { camera: existingCam })}
                        </span>
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500 font-normal">
                          {t("table.setCameraPrompt")}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-400 truncate">
                      {[filmLabel, configuredIso]
                        .filter(Boolean)
                        .join(" · ") || (
                        <span className="text-zinc-400 dark:text-zinc-500">
                          {t("table.noFilmPrompt")}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-2 pl-2 pr-3 align-middle tabular-nums font-mono text-[11px] min-w-0">
                    <div className="flex items-center gap-1.5 leading-tight">
                      <div className="min-w-0">
                        <div className="text-zinc-800 dark:text-zinc-200 truncate">
                          {datePart}
                        </div>
                        {timePart && (
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {timePart}
                          </div>
                        )}
                      </div>
                      {config.dateTime.enabled &&
                        config.dateTime.autoIncrementPerFrame && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-sans font-semibold bg-emerald-100/85 dark:bg-emerald-950/65 text-emerald-700 dark:text-emerald-300 shrink-0">
                            +{frameIndex}m
                          </span>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
