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
        className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-[#B89F82] dark:border-amber-500/25 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-4 py-3 border-b border-[#B89F82]/80 dark:border-zinc-800 bg-[#FAF7F2]/90 dark:bg-zinc-900 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2C2218] dark:text-zinc-100">
            <AlertTriangle className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
            <span>{t("duplicateModal.title")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("duplicateModal.cancel")}
            className="p-1 rounded-md text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          <p className="text-xs leading-relaxed text-[#5C4936] dark:text-zinc-300">
            {t("duplicateModal.description", { count: totalDuplicateFrames })}
          </p>

          {affectedRolls.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-xl border border-[#B89F82]/75 dark:border-zinc-800 bg-[#FAF7F2] dark:bg-zinc-950/60 divide-y divide-[#B89F82]/45 dark:divide-zinc-800/80">
              {affectedRolls.map((item) => (
                <div
                  key={item.rollId}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[#2C2218] dark:text-zinc-200 truncate">
                    {item.rollName}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.6875rem] font-mono font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-[#B89F82] dark:border-amber-500/30 shrink-0 tabular-nums">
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
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#5C4936] dark:text-zinc-300 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800 transition"
            >
              {t("duplicateModal.cancel")}
            </button>
            <button
              type="button"
              data-testid="export-anyway-btn"
              onClick={onExportAnyway}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#B89F82] dark:border-zinc-700 text-[#2C2218] dark:text-zinc-200 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800 transition"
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
