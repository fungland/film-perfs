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

  const handleFinder = async () => {
    await onShowInFinder(summary.outputDir);
    setFinderClicked(true);
  };

  return (
    <div
      data-testid="completion-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[#B89F82]/80 dark:border-zinc-800 flex items-center justify-between bg-emerald-50/70 dark:bg-emerald-950/30">
          <div className="flex justify-between items-center gap-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-sm font-semibold text-[#2C2218] dark:text-zinc-100 flex items-center gap-1.5">
              {/* <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> */}
              {t("completionModal.title")}
            </h2>
          </div>
          <p className="text-xs text-[#5C4936] dark:text-zinc-400 tabular-nums">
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
            <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#7A634A] dark:text-zinc-500 mb-1">
              {t("completionModal.outputDirectory")}
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-zinc-800/90 border border-[#B89F82]/75 dark:border-zinc-700/80 font-mono text-[#2C2218] dark:text-zinc-200 break-all">
              {summary.outputDir}
            </div>
          </div>

          {summary.rollSubfolders.length > 0 && (
            <div>
              <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#7A634A] dark:text-zinc-500 mb-1">
                {t("completionModal.createdSubfolders", {
                  count: summary.rollSubfolders.length,
                })}
              </div>
              <ul className="max-h-28 overflow-y-auto rounded-lg border border-[#B89F82]/75 dark:border-zinc-800 bg-[#FAF7F2] dark:bg-zinc-950/60 divide-y divide-[#B89F82]/45 dark:divide-zinc-800/60">
                {summary.rollSubfolders.map((folder) => (
                  <li
                    key={folder}
                    className="px-3 py-1.5 font-mono text-[0.6875rem] text-[#5C4936] dark:text-zinc-300 truncate"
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
                  className="rounded-lg border border-emerald-500/35 bg-emerald-50/75 dark:bg-emerald-950/30 p-3 space-y-2"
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
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] font-medium bg-white/85 dark:bg-zinc-900/80 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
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
                  className="rounded-lg border border-amber-400/60 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-2 text-amber-900 dark:text-amber-200"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{t("applePhotos.permissionDeniedTitle")}</span>
                  </div>
                  <p className="text-[0.6875rem] leading-relaxed text-amber-800 dark:text-amber-300">
                    {t("applePhotos.permissionDeniedHint")}
                  </p>
                  {onOpenAutomationSettings && (
                    <button
                      type="button"
                      onClick={onOpenAutomationSettings}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[0.6875rem] font-semibold border border-amber-600/40 dark:border-amber-500/40 bg-white/80 dark:bg-zinc-900/80 text-amber-900 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-zinc-800 transition"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>{t("settings.export.openAutomationSettings")}</span>
                    </button>
                  )}
                </div>
              )}

              {summary.applePhotos.errorMessage &&
                !summary.applePhotos.permissionDenied && (
                  <div
                    data-testid="apple-photos-error-warning"
                    className="rounded-lg border border-amber-400/60 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-1 text-amber-900 dark:text-amber-200"
                  >
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>{t("applePhotos.importFailedTitle")}</span>
                    </div>
                    <p className="text-[0.6875rem] break-words text-amber-800 dark:text-amber-300">
                      {summary.applePhotos.errorMessage}
                    </p>
                  </div>
                )}
            </div>
          )}

          {summary.failures.length > 0 && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-1">
              <div className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t("completionModal.failedFrames", {
                  count: summary.failedFrames,
                })}
              </div>
              <ul className="max-h-24 overflow-y-auto space-y-1 text-[0.6875rem] text-amber-800 dark:text-amber-300">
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
              {t("completionModal.openedInFinder")}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[#B89F82]/80 dark:border-zinc-800 bg-[#FAF7F2] dark:bg-zinc-900/90 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="show-in-finder-btn"
            onClick={() => void handleFinder()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#2C2218] dark:text-zinc-100 hover:bg-[#F5F0E8] dark:hover:bg-zinc-700 transition"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
            {t("completionModal.showInFinder")}
          </button>

          <button
            type="button"
            data-testid="done-reset-btn"
            onClick={onDoneAndReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white shadow-sm transition ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t("completionModal.doneAndReset")}
          </button>
        </div>
      </div>
    </div>
  );
};
