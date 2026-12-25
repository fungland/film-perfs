import React, { useEffect, useMemo, useRef, useState } from "react";
import { Folder, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  ApplePhotosPermissionStatus,
  ExportTargetId,
  ExportTargetStatus,
} from "../types/exif";

interface ExportModalProps {
  isOpen: boolean;
  isMacOS: boolean;
  photoCount: number;
  initialOutputDir: string;
  initialTargetId: ExportTargetId;
  initialGenerateXmp: boolean;
  initialImportToApplePhotos: boolean;
  applePhotosPermissionStatus: ApplePhotosPermissionStatus | "idle";
  exportTargets: ExportTargetStatus[];
  onChooseOutputDir: (currentDir: string) => Promise<string | null>;
  onOpenExportSettings: () => void;
  onClose: () => void;
  onConfirm: (options: {
    outputDir: string;
    targetId: ExportTargetId;
    generateXmpSidecar: boolean;
    importToApplePhotos: boolean;
    dontAskAgain: boolean;
  }) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  isMacOS,
  photoCount,
  initialOutputDir,
  initialTargetId,
  initialGenerateXmp,
  initialImportToApplePhotos,
  applePhotosPermissionStatus,
  exportTargets,
  onChooseOutputDir,
  onOpenExportSettings,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [outputDir, setOutputDir] = useState(initialOutputDir);
  const [selectedTargetId, setSelectedTargetId] =
    useState<ExportTargetId>(initialTargetId);
  const [generateXmpSidecar, setGenerateXmpSidecar] =
    useState(initialGenerateXmp);
  const [importToApplePhotos, setImportToApplePhotos] = useState(
    initialImportToApplePhotos
  );
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setOutputDir(initialOutputDir);
      const matched = exportTargets.find(
        (target) => target.id === initialTargetId && target.detected
      );
      setSelectedTargetId(matched?.id ?? "folder");
      setGenerateXmpSidecar(initialGenerateXmp);
      setImportToApplePhotos(isMacOS && initialImportToApplePhotos);
      setDontAskAgain(false);
    }
    wasOpenRef.current = isOpen;
  }, [
    exportTargets,
    initialGenerateXmp,
    initialImportToApplePhotos,
    initialOutputDir,
    initialTargetId,
    isMacOS,
    isOpen,
  ]);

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

  const orderedTargets = useMemo(() => {
    const folderTarget = exportTargets.find(
      (target) => target.id === "folder"
    ) ?? {
      id: "folder" as ExportTargetId,
      label: t("export.target.folder"),
      detected: true,
      resolvedPath: null,
      isCustomPath: false,
      supportsXmp: false,
    };
    const others = exportTargets.filter((target) => target.id !== "folder");
    return [folderTarget, ...others];
  }, [exportTargets, t]);

  const selectedTarget = useMemo(
    () =>
      orderedTargets.find((target) => target.id === selectedTargetId) ??
      orderedTargets[0],
    [orderedTargets, selectedTargetId]
  );

  if (!isOpen) return null;

  const handleBrowseFolder = async () => {
    const picked = await onChooseOutputDir(outputDir);
    if (picked) {
      setOutputDir(picked);
    }
  };

  const handleConfirm = () => {
    onConfirm({
      outputDir: outputDir.trim(),
      targetId: selectedTargetId,
      generateXmpSidecar: Boolean(
        selectedTarget?.supportsXmp && generateXmpSidecar
      ),
      importToApplePhotos: isMacOS ? importToApplePhotos : false,
      dontAskAgain,
    });
  };

  return (
    <div
      data-testid="export-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
            {t("export.modal.title")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("export.modal.cancel")}
            className="p-1 rounded-md text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Destination Folder */}
          <section className="space-y-2">
            <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
              {t("export.modal.destinationLabel")}
            </div>
            <div className="p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 border border-[#8B7355]/15 dark:border-[#2C2621] flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Folder className="w-4 h-4 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
                <span
                  title={outputDir || undefined}
                  className={`font-mono text-[0.6875rem] truncate ${
                    outputDir
                      ? "text-[#2C2218] dark:text-[#F4EFE6]"
                      : "text-[#8B7355] dark:text-[#786D61] italic"
                  }`}
                >
                  {outputDir || t("export.modal.notSet")}
                </span>
              </div>
              <button
                type="button"
                data-testid="export-modal-change-folder-btn"
                onClick={() => void handleBrowseFolder()}
                className="px-2.5 py-1 rounded-lg text-[0.6875rem] font-semibold bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors shrink-0"
              >
                {t("export.modal.changeFolder")}
              </button>
            </div>
            <p className="flex items-start gap-1.5 text-[0.6875rem] leading-relaxed text-[#6E563D] dark:text-[#A89C8E]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0 mt-0.5" />
              <span>{t("export.modal.safeNotice")}</span>
            </p>
          </section>

          {/* After Export / Open In */}
          <section className="space-y-2">
            <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
              {t("export.modal.openAfter")}
            </div>
            <div
              role="radiogroup"
              aria-label={t("export.modal.openAfter")}
              className="space-y-1.5"
            >
              {orderedTargets.map((target) => {
                const isFolder = target.id === "folder";
                const active = selectedTargetId === target.id;
                const label = isFolder
                  ? t("export.target.folderOnly")
                  : target.label;

                return (
                  <div
                    key={target.id}
                    className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? "bg-amber-500/[0.1] dark:bg-amber-500/[0.12] ring-1 ring-amber-500/45"
                        : target.detected
                          ? "bg-[#FAF7F2] dark:bg-[#1D1915]/80 hover:bg-[#EFE8DC]/85 dark:hover:bg-[#25201B]"
                          : "bg-[#FAF7F2]/60 dark:bg-[#1D1915]/45 opacity-75"
                    }`}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-disabled={!target.detected}
                      disabled={!target.detected}
                      data-testid={`export-modal-target-${target.id}`}
                      onClick={() => setSelectedTargetId(target.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left disabled:cursor-not-allowed"
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                          active
                            ? "border-amber-500 bg-amber-500"
                            : "border-[#8B7355]/50 dark:border-[#786D61]"
                        }`}
                      >
                        {active && (
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-950" />
                        )}
                      </span>
                      <span
                        className={`font-medium truncate ${
                          target.detected
                            ? "text-[#2C2218] dark:text-[#F4EFE6]"
                            : "text-[#8B7355] dark:text-[#786D61]"
                        }`}
                      >
                        {label}
                      </span>
                    </button>

                    {!target.detected && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenExportSettings();
                        }}
                        className="text-[0.625rem] font-medium text-[#8C5A1E] dark:text-amber-400 hover:underline shrink-0"
                      >
                        {t("export.modal.locateInSettings")}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Dynamic XMP Sidecar Option */}
          <div
            className={`transition-all duration-200 overflow-hidden ${
              selectedTarget?.supportsXmp
                ? "max-h-28 opacity-100"
                : "max-h-0 opacity-0 pointer-events-none"
            }`}
            aria-hidden={!selectedTarget?.supportsXmp}
          >
            <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 border border-[#8B7355]/15 dark:border-[#2C2621] space-y-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="export-modal-xmp-checkbox"
                  checked={generateXmpSidecar}
                  onChange={(e) => setGenerateXmpSidecar(e.target.checked)}
                  className="w-3.5 h-3.5 rounded"
                />
                <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                  {t("export.modal.xmpOption")}
                </span>
              </label>
              <p className="pl-5 text-[0.6875rem] leading-relaxed text-[#6E563D] dark:text-[#A89C8E]">
                {t("export.modal.xmpHint")}
              </p>
            </div>
          </div>

          {/* Additive Apple Photos Album Option (macOS) */}
          {isMacOS && (
            <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/80 border border-[#8B7355]/15 dark:border-[#2C2621] space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="export-modal-apple-photos-checkbox"
                  checked={importToApplePhotos}
                  onChange={(e) => setImportToApplePhotos(e.target.checked)}
                  className="w-3.5 h-3.5 rounded"
                />
                <span className="font-medium text-[#2C2218] dark:text-[#F4EFE6]">
                  {t("export.modal.applePhotosOption")}
                </span>
              </label>
              <p className="pl-5 text-[0.6875rem] leading-relaxed text-[#6E563D] dark:text-[#A89C8E]">
                {t("export.modal.applePhotosHint")}
              </p>
              {importToApplePhotos &&
                (applePhotosPermissionStatus === "denied" ||
                  applePhotosPermissionStatus === "unknown") && (
                  <div className="pl-5 pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.6875rem] text-rose-700 dark:text-rose-300">
                    <span className="inline-flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      {t("export.modal.applePhotosPermissionWarning")}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenExportSettings();
                      }}
                      className="font-semibold text-[#8C5A1E] dark:text-amber-400 hover:underline shrink-0"
                    >
                      {t("export.modal.openExportSettings")}
                    </button>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-1.5 text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] cursor-pointer select-none">
            <input
              type="checkbox"
              data-testid="export-modal-dont-ask-checkbox"
              checked={dontAskAgain}
              onChange={(e) => setDontAskAgain(e.target.checked)}
              className="w-3.5 h-3.5 rounded"
            />
            <span>{t("export.modal.dontAskAgain")}</span>
          </label>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
            >
              {t("export.modal.cancel")}
            </button>
            <button
              type="button"
              data-testid="export-modal-confirm-btn"
              onClick={handleConfirm}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors tabular-nums"
            >
              {t("export.modal.confirm", { count: photoCount })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
