import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  Images,
  RotateCcw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { RollExportSummary } from "../types/exif";
import { getFileManagerKey } from "../utils/platform";

interface CompletionModalProps {
  summary: RollExportSummary | null;
  onShowInFinder: (path: string) => Promise<void>;
  onOpenAutomationSettings?: () => void;
  onDoneAndReset: () => void;
  onDismissKeepEditing: () => void;
}

export const CompletionModal: React.FC<CompletionModalProps> = ({
  summary,
  onShowInFinder,
  onOpenAutomationSettings,
  onDoneAndReset,
}) => {
  const { t } = useTranslation();
  const [finderClicked, setFinderClicked] = useState(false);

  if (!summary) return null;

  const fileManager = t(`platform.fileManager.${getFileManagerKey()}`);

  const handleFinder = async () => {
    await onShowInFinder(summary.outputDir);
    setFinderClicked(true);
  };

  return (
    <div
      data-testid="completion-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[#8B7355]/15 dark:border-[#2C2621] flex items-center justify-between bg-emerald-50/70 dark:bg-emerald-950/25">
          <div className="flex justify-between items-center gap-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-sm font-semibold text-[#2C2218] dark:text-[#F4EFE6] flex items-center gap-1.5">
              {t("completionModal.title")}
            </h2>
          </div>
          <p className="text-xs text-[#6E563D] dark:text-[#A89C8E] tabular-nums">
            {t("completionModal.processedSummary", {
              count: summary.rollsProcessed,
              rolls: summary.rollsProcessed,
              succeeded: summary.succeededFrames,
              total: summary.totalFrames,
            })}
          </p>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3.5 text-xs">
          <div>
            <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] mb-1">
              {t("completionModal.outputDirectory")}
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/15 dark:border-[#2C2621] font-mono text-[#2C2218] dark:text-[#F4EFE6] break-all">
              {summary.outputDir}
            </div>
          </div>

          {summary.rollSubfolders.length > 0 && (
            <div>
              <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] mb-1">
                {t("completionModal.createdSubfolders", {
                  count: summary.rollSubfolders.length,
                })}
              </div>
              <ul className="max-h-28 overflow-y-auto rounded-lg bg-[#FAF7F2] dark:bg-[#1D1915] divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
                {summary.rollSubfolders.map((folder) => (
                  <li
                    key={folder}
                    className="px-3 py-1.5 font-mono text-[0.6875rem] text-[#5C4936] dark:text-[#A89C8E] truncate"
                    title={folder}
                  >
                    {folder}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.applePhotos?.attempted && (
            <div className="space-y-2">
              {summary.applePhotos.importedAlbums.length > 0 && (
                <div
                  data-testid="apple-photos-success-badge"
                  className="rounded-r-lg border-l-2 border-emerald-500 bg-emerald-500/[0.08] dark:bg-emerald-500/[0.12] px-3.5 py-3 space-y-2"
                >
                  <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                    <Images className="w-4 h-4 shrink-0" />
                    <span>
                      {t("completionModal.applePhotosImported", {
                        count: summary.applePhotos.importedAlbums.length,
                        photos: summary.applePhotos.importedCount,
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.applePhotos.importedAlbums.map((album) => (
                      <span
                        key={album}
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] font-medium bg-white/85 dark:bg-[#25201B] text-emerald-900 dark:text-emerald-200 ring-1 ring-emerald-500/20"
                      >
                        {album}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {summary.applePhotos.permissionDenied && (
                <div
                  data-testid="apple-photos-permission-warning"
                  className="rounded-r-lg border-l-2 border-amber-500 bg-amber-500/[0.08] dark:bg-amber-500/[0.12] px-3.5 py-3 space-y-2 text-[#7A4B14] dark:text-amber-200"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#8C5A1E] dark:text-amber-400" />
                    <span>{t("applePhotos.permissionDeniedTitle")}</span>
                  </div>
                  <p className="text-[0.6875rem] leading-relaxed text-[#6E563D] dark:text-amber-200/90">
                    {t("applePhotos.permissionDeniedHint")}
                  </p>
                  {onOpenAutomationSettings && (
                    <button
                      type="button"
                      data-testid="completion-open-system-settings-btn"
                      onClick={onOpenAutomationSettings}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[0.6875rem] font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>{t("applePhotos.openSystemSettings")}</span>
                    </button>
                  )}
                </div>
              )}

              {summary.applePhotos.errorMessage &&
                !summary.applePhotos.permissionDenied && (
                  <div
                    data-testid="apple-photos-error-warning"
                    className="rounded-r-lg border-l-2 border-amber-500 bg-amber-500/[0.08] dark:bg-amber-500/[0.12] px-3.5 py-3 space-y-1 text-[#7A4B14] dark:text-amber-200"
                  >
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#8C5A1E] dark:text-amber-400" />
                      <span>{t("applePhotos.importFailedTitle")}</span>
                    </div>
                    <p className="text-[0.6875rem] break-words text-[#6E563D] dark:text-amber-200/90">
                      {summary.applePhotos.errorMessage}
                    </p>
                  </div>
                )}
            </div>
          )}

          {summary.failures.length > 0 && (
            <div className="rounded-r-lg border-l-2 border-amber-500 bg-amber-500/[0.08] dark:bg-amber-500/[0.12] px-3.5 py-3 space-y-1">
              <div className="font-semibold text-[#7A4B14] dark:text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t("completionModal.failedFrames", {
                  count: summary.failedFrames,
                })}
              </div>
              <ul className="max-h-24 overflow-y-auto space-y-1 text-[0.6875rem] text-[#6E563D] dark:text-amber-200/90">
                {summary.failures.map((f) => (
                  <li key={f.path} className="truncate" title={f.reason}>
                    [{f.rollName}] {f.fileName}: {f.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {finderClicked && (
            <p className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-medium">
              {t("completionModal.openedInFinder", { fileManager })}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="show-in-finder-btn"
            onClick={() => void handleFinder()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
            {t("completionModal.showInFinder", { fileManager })}
          </button>

          <button
            type="button"
            data-testid="done-reset-btn"
            onClick={onDoneAndReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t("completionModal.doneAndReset")}
          </button>
        </div>
      </div>
    </div>
  );
};
