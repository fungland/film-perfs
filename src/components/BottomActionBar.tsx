import React from "react";
import { Folder, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface BottomActionBarProps {
  baseOutputDir: string;
  totalRollsCount: number;
  isBusy: boolean;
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
  onChooseBaseOutputDir,
  onPrimaryExport,
}) => {
  const { t } = useTranslation();
  const folderShort = getFolderBasename(baseOutputDir);

  const ctaLabel =
    totalRollsCount <= 1
      ? t("exportBar.exportSingle")
      : t("exportBar.exportAll", { count: totalRollsCount });

  return (
    <footer className="shrink-0 h-12 border-t border-zinc-200/80 dark:border-zinc-800/90 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md px-4 flex items-center justify-between gap-3">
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
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200/90 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50 hover:text-zinc-900 dark:hover:text-white transition max-w-[60%] min-w-0 disabled:opacity-50"
      >
        <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <span className="truncate">
          {folderShort || t("exportBar.chooseFolder")}
        </span>
      </button>

      {/* Right: Single Primary Amber CTA Button */}
      <button
        type="button"
        disabled={isBusy || totalRollsCount === 0}
        data-testid="primary-export-btn"
        onClick={onPrimaryExport}
        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition disabled:opacity-45 tabular-nums shrink-0"
      >
        {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {ctaLabel}
      </button>
    </footer>
  );
};
