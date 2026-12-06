import React from "react";
import { FolderOutput, Layers, Loader2, Send } from "lucide-react";
import { useTranslation } from "react-i18next";

interface BottomActionBarProps {
  baseOutputDir: string;
  activeRollName: string;
  activeRollFrameCount: number;
  totalRollsCount: number;
  totalFramesCount: number;
  isBusy: boolean;
  onChooseBaseOutputDir: () => void;
  onExportCurrentRoll: () => void;
  onExportAllRolls: () => void;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  baseOutputDir,
  activeRollName,
  activeRollFrameCount,
  totalRollsCount,
  totalFramesCount,
  isBusy,
  onChooseBaseOutputDir,
  onExportCurrentRoll,
  onExportAllRolls,
}) => {
  const { t } = useTranslation();
  const hasOutputDir = baseOutputDir.trim().length > 0;

  return (
    <footer className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
      {/* Left: Remembered Base Output Directory + Roll Subfolder Preview */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          disabled={isBusy}
          onClick={onChooseBaseOutputDir}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition shrink-0 disabled:opacity-50"
        >
          <FolderOutput className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          {hasOutputDir
            ? t("exportBar.changeFolder")
            : t("exportBar.chooseFolder")}
        </button>

        <div className="min-w-0">
          <div
            title={
              hasOutputDir
                ? `${baseOutputDir.replace(/\/$/, "")}/${activeRollName}/`
                : t("exportBar.selectDestinationPrompt")
            }
            className="text-xs font-mono text-zinc-700 dark:text-zinc-300 truncate"
          >
            {hasOutputDir ? (
              <>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {baseOutputDir.replace(/\/$/, "")}/
                </span>
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {activeRollName}/
                </span>
              </>
            ) : (
              <span className="font-sans text-amber-700 dark:text-amber-400">
                {t("exportBar.selectDestinationPrompt")}
              </span>
            )}
          </div>
          <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">
            {t("exportBar.subfolderHint")}
          </div>
        </div>
      </div>

      {/* Right: Export Current Roll & Export All Rolls (N) */}
      <div className="flex items-center gap-2 shrink-0 ml-auto">
        <button
          type="button"
          disabled={isBusy || activeRollFrameCount === 0}
          data-testid="export-current-roll-btn"
          onClick={onExportCurrentRoll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition disabled:opacity-45 tabular-nums"
        >
          <Send className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          {t("exportBar.exportCurrent")}
        </button>

        <button
          type="button"
          disabled={isBusy || totalRollsCount === 0}
          data-testid="export-all-rolls-btn"
          title={t("exportBar.exportAllTooltip", {
            rolls: totalRollsCount,
            frames: totalFramesCount,
          })}
          onClick={onExportAllRolls}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white shadow-sm transition disabled:opacity-45 tabular-nums"
        >
          {isBusy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Layers className="w-4 h-4" />
          )}
          {t("exportBar.exportAll", { count: totalRollsCount })}
        </button>
      </div>
    </footer>
  );
};
