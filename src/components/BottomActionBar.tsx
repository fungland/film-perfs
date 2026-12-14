import React from "react";
import { Folder, Images, Loader2, FilePenLine } from "lucide-react";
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
    <footer className="shrink-0 min-h-[2.6rem] py-1.5 border-t border-[#8B7355]/20 dark:border-[#2C2621] bg-[#FAF7F2]/90 dark:bg-[#161310]/90 backdrop-blur-md px-4 flex items-center justify-between gap-3 min-h-14">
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
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium bg-[#EFE8DC]/70 dark:bg-[#1D1915] hover:bg-[#E8DFCF] dark:hover:bg-[#25201B] text-[#2C2218] dark:text-[#F4EFE6] transition-colors max-w-[50%] min-w-0 disabled:opacity-50"
      >
        <Folder className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
        <span className="truncate">
          {folderShort || t("exportBar.chooseFolder")}
        </span>
      </button>

      {/* Right: Optional macOS Apple Photos Chip + Primary Amber CTA */}
      <div className="flex items-center gap-2 shrink-0">
        {isMacOS && (
          <button
            type="button"
            disabled={isBusy}
            aria-pressed={importToApplePhotos}
            aria-label={
              showPhotosPermissionWarning
                ? t("exportBar.applePhotosPermissionWarningAria")
                : undefined
            }
            data-testid="toggle-apple-photos-chip"
            title={
              showPhotosPermissionWarning
                ? t("exportBar.applePhotosPermissionWarningTooltip")
                : t("exportBar.applePhotosToggleTooltip")
            }
            onClick={
              showPhotosPermissionWarning
                ? onOpenApplePhotosSettings
                : onToggleImportToApplePhotos
            }
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors disabled:opacity-45 shrink-0 ${
              importToApplePhotos
                ? "bg-amber-500/15 dark:bg-amber-500/20 text-[#8C5A1E] dark:text-amber-300 ring-1 ring-amber-500/35"
                : "bg-[#EFE8DC]/70 dark:bg-[#1D1915] text-[#6E563D] dark:text-[#A89C8E] hover:text-[#2C2218] dark:hover:text-[#F4EFE6] hover:bg-[#E8DFCF] dark:hover:bg-[#25201B]"
            }`}
          >
            <Images
              className={`w-3.5 h-3.5 shrink-0 ${
                importToApplePhotos
                  ? "text-[#8C5A1E] dark:text-amber-400"
                  : "text-[#8B7355] dark:text-[#786D61]"
              }`}
            />
            <span>{t("exportBar.applePhotosToggle")}</span>
            {showPhotosPermissionWarning && (
              <span
                data-testid="footer-apple-photos-warning-badge"
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#FAF7F2] dark:ring-[#161310] pointer-events-none"
              />
            )}
          </button>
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
