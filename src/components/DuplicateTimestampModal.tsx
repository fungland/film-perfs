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
        className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-4 py-3 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
            <AlertTriangle className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
            <span>{t("duplicateModal.title")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("duplicateModal.cancel")}
            className="p-1 rounded-md text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          <p className="text-xs leading-relaxed text-[#6E563D] dark:text-[#A89C8E]">
            {t("duplicateModal.description", { count: totalDuplicateFrames })}
          </p>

          {affectedRolls.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915] divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
              {affectedRolls.map((item) => (
                <div
                  key={item.rollId}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6] truncate">
                    {item.rollName}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.6875rem] font-mono font-semibold bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300 shrink-0 tabular-nums">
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
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
            >
              {t("duplicateModal.cancel")}
            </button>
            <button
              type="button"
              data-testid="export-anyway-btn"
              onClick={onExportAnyway}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors"
            >
              {t("duplicateModal.exportAnyway")}
            </button>
            <button
              type="button"
              data-testid="auto-stagger-export-btn"
              onClick={onAutoStaggerAndExport}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors"
            >
              {t("duplicateModal.autoStaggerAndExport")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
