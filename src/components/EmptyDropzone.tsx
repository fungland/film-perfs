import React, { useRef } from "react";
import {
  CloudDownload,
  FolderPlus,
  ImagePlus,
  Inbox,
  Loader2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { type BatchProgressEvent } from "../types/exif";

interface EmptyDropzoneProps {
  isDragHovering: boolean;
  isBusy: boolean;
  progress: BatchProgressEvent | null;
  onHtmlDragState: (hovering: boolean) => void;
  onBrowserFilesDropped: (files: FileList) => void;
  onImportFolders: () => void;
  onImportPhotos: () => void;
  onImportGDrive: () => void;
}

export const EmptyDropzone: React.FC<EmptyDropzoneProps> = ({
  isDragHovering,
  isBusy,
  progress,
  onHtmlDragState,
  onBrowserFilesDropped,
  onImportFolders,
  onImportPhotos,
  onImportGDrive,
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onHtmlDragState(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      onHtmlDragState(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onHtmlDragState(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      onBrowserFilesDropped(e.dataTransfer.files);
    }
  };

  return (
    <div
      data-testid="empty-dropzone-view"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex-1 min-h-0 flex items-center justify-center p-6 bg-[#FAF7F2]/50 dark:bg-zinc-950"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.tif,.tiff,.webp,.png,.dng,image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onBrowserFilesDropped(e.target.files);
            e.target.value = "";
          }
        }}
      />

      <div
        className={`absolute inset-6 sm:inset-8 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-8 py-10 text-center transition-all ${isDragHovering
            ? "border-amber-500 bg-amber-500/10 dark:bg-amber-400/10 scale-[1.01]"
            : "border-[#B89F82] dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/40"
          }`}
      >
        {isBusy || progress ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-[#B89F82] dark:border-amber-500/25 text-[0.6875rem] font-mono tabular-nums text-[#8C5A1E] dark:text-amber-300">
            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
            <span>
              {progress
                ? `${progress.completed}/${progress.total}`
                : t("header.loadingRolls")}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="flex justify-center">
              <div
                data-testid="dropzone-box-in-icon"
                className={`w-24 h-24 rounded-2xl border border-[#B89F82] dark:border-amber-500/30 bg-[#F5F0E8] dark:bg-amber-500/10 flex items-center justify-center shadow-lg shadow-amber-950/10 dark:shadow-amber-950/40 transition-transform duration-200 ${isDragHovering ? "scale-105 ring-2 ring-amber-500/60" : ""
                  }`}
              >
                <Inbox className="w-16 h-16 text-[#6E4A22] dark:text-amber-400 stroke-[1.5]" />
              </div>
            </div>

            <h1 className="mt-5 text-base font-medium tracking-tight text-[#2C2218] dark:text-zinc-100">
              {t("dropzone.title")}
            </h1>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={onImportFolders}
                data-testid="import-folders-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition disabled:opacity-50"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {t("dropzone.importFolders")}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={onImportPhotos}
                data-testid="import-photos-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#2C2218] dark:text-zinc-200 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800 transition disabled:opacity-50"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                {t("dropzone.importPhotos")}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={onImportGDrive}
                data-testid="import-gdrive-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#2C2218] dark:text-zinc-200 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800 transition disabled:opacity-50"
              >
                <CloudDownload className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                {t("dropzone.importGDrive")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
