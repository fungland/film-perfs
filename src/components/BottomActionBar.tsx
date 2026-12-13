import React from "react";
import { AlertCircle, Folder, Images, Loader2, FilePenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ApplePhotosPermissionStatus } from "../types/exif";

interface BottomActionBarProps {
  baseOutputDir: string;
  totalRollsCount: number;
  isBusy: boolean;
  isMacOS: boolean;
  importToApplePhotos: boolean;
  applePhotosPermissionStatus: ApplePhotosPermissionStatus | "idle";
  busyStatusLabel?: string | null;
  onToggleImportToApplePhotos: () => void;
  onOpenApplePhotosSettings: () => void;
  onChooseBaseOutputDir: () => void;
  onPrimaryExport: () => void;
}

function getFolderBasename(dirPath: string): string {
  const cleaned = dirPath.trim().replace(/[\\/]+$/, "");
  if (!cleaned) return "";
  const parts = cleaned.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? cleaned;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  baseOutputDir,
  totalRollsCount,
  isBusy,
  isMacOS,
  importToApplePhotos,
  applePhotosPermissionStatus,
  busyStatusLabel,
  onToggleImportToApplePhotos,
  onOpenApplePhotosSettings,
  onChooseBaseOutputDir,
  onPrimaryExport,
}) => {
  const { t } = useTranslation();
  const folderShort = getFolderBasename(baseOutputDir);

  const showPhotosPermissionWarning =
    isMacOS &&
    importToApplePhotos &&
    (applePhotosPermissionStatus === "denied" ||
      applePhotosPermissionStatus === "unknown");

  const ctaLabel =
    isBusy && busyStatusLabel
      ? busyStatusLabel
      : totalRollsCount <= 1
        ? t("exportBar.exportSingle")
        : t("exportBar.exportAll", { count: totalRollsCount });

  return (
    <footer className="shrink-0 min-h-[2.6rem] py-1.5 border-t border-[#B89F82] dark:border-zinc-800/90 bg-[#FAF7F2]/50 dark:bg-zinc-950/95 backdrop-blur-md px-4 flex items-center justify-between gap-3 min-h-14">
      {/* Left: Compact Clickable Folder Pill */}
      <button
        type="button"
        disabled={isBusy}
        onClick={onChooseBaseOutputDir}
        title={
          baseOutputDir
            ? t("exportBar.changeFolderTooltip", { path: baseOutputDir })
            : t("exportBar.chooseFolder")
        }
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border border-[#B89F82] dark:border-zinc-800 bg-[#F5F0E8] dark:bg-zinc-900 text-[#2C2218] dark:text-zinc-200 hover:border-amber-600 dark:hover:border-amber-500/50 hover:bg-[#ECE4D6] dark:hover:text-white transition max-w-[50%] min-w-0 disabled:opacity-50"
      >
        <Folder className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
        <span className="truncate">
          {folderShort || t("exportBar.chooseFolder")}
        </span>
      </button>

      {/* Right: Optional macOS Apple Photos Chip + Permission Warning Badge + Primary Amber CTA */}
      <div className="flex items-center gap-2 shrink-0">
        {isMacOS && (
          <div className="inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={isBusy}
              aria-pressed={importToApplePhotos}
              data-testid="toggle-apple-photos-chip"
              title={t("exportBar.applePhotosToggleTooltip")}
              onClick={onToggleImportToApplePhotos}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition disabled:opacity-45 shrink-0 ${
                importToApplePhotos
                  ? "border-amber-600 dark:border-amber-500/70 bg-amber-500/15 text-amber-900 dark:text-amber-300 shadow-sm"
                  : "border-[#B89F82] dark:border-zinc-800 bg-[#F5F0E8] dark:bg-zinc-900 text-[#5C4936] dark:text-zinc-400 hover:text-[#2C2218] dark:hover:text-zinc-200 hover:border-amber-600/60"
              }`}
            >
              <Images
                className={`w-3.5 h-3.5 shrink-0 ${
                  importToApplePhotos
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-[#8B7355] dark:text-zinc-500"
                }`}
              />
              <span>{t("exportBar.applePhotosToggle")}</span>
            </button>

            {showPhotosPermissionWarning && (
              <button
                type="button"
                disabled={isBusy}
                data-testid="footer-apple-photos-warning-btn"
                title={t("exportBar.applePhotosPermissionWarningTooltip")}
                aria-label={t("exportBar.applePhotosPermissionWarningAria")}
                onClick={onOpenApplePhotosSettings}
                className="p-1.5 rounded-full border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 transition disabled:opacity-45 shrink-0"
              >
                <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={isBusy || totalRollsCount === 0}
          data-testid="primary-export-btn"
          onClick={onPrimaryExport}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors transform-gpu disabled:opacity-45 tabular-nums shrink-0"
        >
          <Loader2 className={`w-3.5 h-3.5 animate-spin ${isBusy ? "block" : "hidden"}`} />
          <FilePenLine className={`w-3.5 h-3.5 ${isBusy ? "hidden" : "block"}`} />
          {ctaLabel}
        </button>
      </div>
    </footer>
  );
};
