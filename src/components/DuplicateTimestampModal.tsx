import React, { useEffect } from "react";
import { AlertTriangle, Clock, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface DuplicateAffectedRoll {
  rollId: string;
  rollName: string;
  duplicateCount: number;
}

interface DuplicateTimestampModalProps {
  isOpen: boolean;
  affectedRolls: DuplicateAffectedRoll[];
  totalDuplicateFrames: number;
  onClose: () => void;
  onAutoStaggerAndExport: () => void;
  onExportAnyway: () => void;
}

export const DuplicateTimestampModal: React.FC<DuplicateTimestampModalProps> = ({
  isOpen,
  affectedRolls,
  totalDuplicateFrames,
  onClose,
  onAutoStaggerAndExport,
  onExportAnyway,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="duplicate-timestamp-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-amber-500/30 dark:border-amber-500/25 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{t("duplicateModal.title")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("duplicateModal.cancel")}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {t("duplicateModal.description", { count: totalDuplicateFrames })}
          </p>

          {affectedRolls.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
              {affectedRolls.map((item) => (
                <div
                  key={item.rollId}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                    {item.rollName}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {t("duplicateModal.rollSummary", {
                      count: item.duplicateCount,
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              {t("duplicateModal.cancel")}
            </button>
            <button
              type="button"
              data-testid="export-anyway-btn"
              onClick={onExportAnyway}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              {t("duplicateModal.exportAnyway")}
            </button>
            <button
              type="button"
              data-testid="auto-stagger-export-btn"
              onClick={onAutoStaggerAndExport}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition"
            >
              {t("duplicateModal.autoStaggerAndExport")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
