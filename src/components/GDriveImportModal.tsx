import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ClipboardPaste,
  CloudDownload,
  Folder,
  Link2,
  Loader2,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  cancelGDriveImportCommand,
  importFromGDriveUrlCommand,
  subscribeGDriveProgress,
} from "../services/tauriBridge";
import {
  type GDriveDownloadProgress,
  isValidGDriveFolderInput,
} from "../types/exif";

interface GDriveImportModalProps {
  isOpen: boolean;
  importDir: string;
  onClose: () => void;
  onImportComplete: (downloadedPaths: string[]) => void;
}

function formatDownloadBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}

export const GDriveImportModal: React.FC<GDriveImportModalProps> = ({
  isOpen,
  importDir,
  onClose,
  onImportComplete,
}) => {
  const { t } = useTranslation();
  const [url, setUrl] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [progress, setProgress] = useState<GDriveDownloadProgress | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorText(null);
      setProgress(null);
      setIsCancelling(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    subscribeGDriveProgress((evt) => {
      if (!disposed) {
        setProgress(evt);
      }
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlisten = fn;
      }
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDownloading) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isDownloading, onClose]);

  if (!isOpen) return null;

  const mapBackendError = (raw: unknown): string => {
    const msg = String(raw ?? "");
    if (msg.includes("GDRIVE_SINGLE_FILE")) {
      return t("gdriveModal.errorSingleFile");
    }
    if (msg.includes("GDRIVE_INVALID_URL")) {
      return t("gdriveModal.errorInvalidUrl");
    }
    if (msg.includes("GDRIVE_PERMISSION_DENIED")) {
      return t("gdriveModal.errorPermissionDenied");
    }
    if (msg.includes("GDRIVE_NOT_FOUND")) {
      return t("gdriveModal.errorNotFound");
    }
    if (msg.includes("GDRIVE_NO_IMAGES")) {
      return t("gdriveModal.errorNoImages");
    }
    if (msg.includes("GDRIVE_CANCELLED")) {
      return t("gdriveModal.errorCancelled");
    }
    const clean = msg.replace(/^Error:\s*/i, "").trim();
    return clean || t("gdriveModal.errorGeneric");
  };

  const validation = isValidGDriveFolderInput(url);

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setUrl(text.trim());
        setErrorText(null);
      }
    } catch {
      // Clipboard API may be unavailable if unfocused
    }
  };

  const handleStartImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDownloading) return;

    if (!validation.valid) {
      setErrorText(
        validation.reason === "single_file"
          ? t("gdriveModal.errorSingleFile")
          : t("gdriveModal.errorInvalidUrl")
      );
      return;
    }

    setErrorText(null);
    setIsDownloading(true);
    setIsCancelling(false);
    setProgress({
      phase: "scanning",
      currentRoll: "Google Drive",
      fileName: "",
      completedFiles: 0,
      totalFiles: 0,
      bytesDownloaded: 0,
    });

    try {
      const downloadedDirs = await importFromGDriveUrlCommand(
        url.trim(),
        importDir || null,
        (evt) => setProgress(evt)
      );
      setIsDownloading(false);
      setProgress(null);
      setUrl("");
      onImportComplete(downloadedDirs);
    } catch (err) {
      setIsDownloading(false);
      setIsCancelling(false);
      setProgress(null);
      setErrorText(mapBackendError(err));
    }
  };

  const handleCancel = async () => {
    if (!isDownloading) {
      onClose();
      return;
    }
    setIsCancelling(true);
    try {
      await cancelGDriveImportCommand();
    } catch {
      // Ignore cancel invoke error
    }
  };

  const pct =
    progress && progress.totalFiles > 0
      ? Math.min(
          100,
          Math.round((progress.completedFiles / progress.totalFiles) * 100)
        )
      : 0;

  return (
    <div
      data-testid="gdrive-import-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isDownloading) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 min-h-[2.6rem] py-1.5 px-4 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
            <CloudDownload className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <span>{t("gdriveModal.title")}</span>
          </div>
          <button
            type="button"
            disabled={isDownloading}
            onClick={onClose}
            aria-label={t("gdriveModal.closeAria")}
            className="p-1 rounded-lg text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form & Live Progress */}
        <form
          onSubmit={(e) => void handleStartImport(e)}
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs"
        >
          <div className="space-y-1.5">
            <label className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
              {t("gdriveModal.urlLabel")}
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0 flex items-center">
                <Link2 className="w-3.5 h-3.5 text-[#8B7355] dark:text-[#786D61] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  disabled={isDownloading}
                  data-testid="gdrive-url-input"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    if (errorText) setErrorText(null);
                  }}
                  placeholder={t("gdriveModal.urlPlaceholder")}
                  className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-mono bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/20 dark:border-[#2C2621] text-[#2C2218] dark:text-[#F4EFE6] placeholder-[#8B7355]/80 dark:placeholder-[#786D61] outline-none focus:border-amber-500/65 transition-colors disabled:opacity-60"
                />
              </div>
              <button
                type="button"
                disabled={isDownloading}
                data-testid="gdrive-paste-btn"
                onClick={() => void handlePasteClipboard()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors shrink-0 disabled:opacity-50"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                <span>{t("gdriveModal.pasteButton")}</span>
              </button>
            </div>
            <p className="text-[0.6875rem] leading-relaxed text-[#6E563D] dark:text-[#A89C8E]">
              {t("gdriveModal.publicLinkNotice")}
            </p>
          </div>

          {/* Local Save Destination */}
          <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915] px-3 py-2 flex items-center gap-2">
            <Folder className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-500 shrink-0" />
            <span className="text-[0.6875rem] text-[#8B7355] dark:text-[#A89C8E] shrink-0">
              {t("gdriveModal.destinationLabel")}:
            </span>
            <span
              title={importDir}
              className="font-mono text-[0.6875rem] text-[#2C2218] dark:text-[#F4EFE6] truncate"
            >
              {importDir || "~/Pictures/Perfs Imports"}
            </span>
          </div>

          {/* Live Download Progress */}
          {isDownloading && progress && (
            <div
              data-testid="gdrive-progress-box"
              className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915] p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[0.6875rem]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#2C2218] dark:text-[#F4EFE6] truncate">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C5A1E] dark:text-amber-400 shrink-0" />
                  <span className="truncate">
                    {progress.phase === "scanning"
                      ? t("gdriveModal.scanningStatus", {
                          roll: progress.currentRoll,
                        })
                      : t("gdriveModal.downloadingStatus", {
                          roll: progress.currentRoll,
                          file: progress.fileName,
                        })}
                  </span>
                </span>
                {progress.totalFiles > 0 && (
                  <span className="font-mono tabular-nums text-[#8C5A1E] dark:text-amber-400 shrink-0">
                    {t("gdriveModal.filesProgress", {
                      completed: progress.completedFiles,
                      total: progress.totalFiles,
                    })}
                  </span>
                )}
              </div>

              <div className="h-2 w-full rounded-full bg-[#EFE8DC] dark:bg-[#2C2621] overflow-hidden">
                {progress.phase === "scanning" || progress.totalFiles === 0 ? (
                  <div className="h-full w-1/3 rounded-full bg-amber-500 animate-pulse" />
                ) : (
                  <div
                    className="h-full rounded-full bg-amber-500 transition-[width] duration-200"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                )}
              </div>

              {progress.bytesDownloaded > 0 && (
                <div className="text-right font-mono text-[0.625rem] tabular-nums text-[#8B7355] dark:text-[#A89C8E]">
                  {formatDownloadBytes(progress.bytesDownloaded)}
                </div>
              )}
            </div>
          )}

          {/* Error Alert */}
          {errorText && (
            <div
              data-testid="gdrive-error-alert"
              className="rounded-r-lg border-l-2 border-amber-500 bg-amber-500/[0.08] dark:bg-amber-500/[0.12] px-3.5 py-2.5 flex items-start gap-2 text-[0.6875rem] text-[#7A4B14] dark:text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-snug">{errorText}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              data-testid="gdrive-cancel-btn"
              disabled={isCancelling}
              onClick={() => void handleCancel()}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#6E563D] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors disabled:opacity-50"
            >
              {isCancelling ? t("gdriveModal.cancelling") : t("gdriveModal.cancel")}
            </button>

            <button
              type="submit"
              data-testid="gdrive-start-btn"
              disabled={isDownloading || !url.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors disabled:opacity-45"
            >
              {isDownloading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t("gdriveModal.startImport")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
