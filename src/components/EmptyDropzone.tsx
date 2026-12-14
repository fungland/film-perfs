import React, { useRef } from "react";
import { CloudDownload, FolderPlus, ImagePlus, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type BatchProgressEvent } from "../types/exif";
import { ViewfinderReticle } from "./ViewfinderReticle";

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

  const isLoading = isBusy || Boolean(progress);

  return (
    <div
      data-testid="empty-dropzone-view"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex-1 min-h-0 flex flex-col items-center justify-between overflow-hidden select-none bg-[#F7F2E9] dark:bg-[#0F0D0B]"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.tif,.tiff,.webp,.png,.dng,.zip,image/*,application/zip"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onBrowserFilesDropped(e.target.files);
            e.target.value = "";
          }
        }}
      />

      {/* Optical Condenser Illumination Overlay (Ground-Glass Center Brightness) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none ${
          isDragHovering ? "opacity-100" : "opacity-80"
        }`}
        style={{
          background: isDragHovering
            ? "radial-gradient(circle at 50% 46%, rgba(245, 158, 11, 0.14) 0%, rgba(217, 119, 6, 0.04) 42%, transparent 76%)"
            : "radial-gradient(circle at 50% 46%, rgba(217, 119, 6, 0.06) 0%, transparent 64%)",
        }}
      />

      {/* Subtle Optical Ground-Glass Corner Brackets (Lock Inward on Drag Hover) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-7 sm:inset-11"
      >
        {/* Top-Left */}
        <span
          className={`absolute top-0 left-0 w-7 h-7 border-t-[1.5px] border-l-[1.5px] transition-[transform,border-color] duration-200 ease-out motion-reduce:transition-none ${
            isDragHovering
              ? "translate-x-2 translate-y-2 border-amber-500"
              : "translate-x-0 translate-y-0 border-[#8B7355]/45 dark:border-zinc-700/80"
          }`}
        />
        {/* Top-Right */}
        <span
          className={`absolute top-0 right-0 w-7 h-7 border-t-[1.5px] border-r-[1.5px] transition-[transform,border-color] duration-200 ease-out motion-reduce:transition-none ${
            isDragHovering
              ? "-translate-x-2 translate-y-2 border-amber-500"
              : "translate-x-0 translate-y-0 border-[#8B7355]/45 dark:border-zinc-700/80"
          }`}
        />
        {/* Bottom-Left */}
        <span
          className={`absolute bottom-0 left-0 w-7 h-7 border-b-[1.5px] border-l-[1.5px] transition-[transform,border-color] duration-200 ease-out motion-reduce:transition-none ${
            isDragHovering
              ? "translate-x-2 -translate-y-2 border-amber-500"
              : "translate-x-0 translate-y-0 border-[#8B7355]/45 dark:border-zinc-700/80"
          }`}
        />
        {/* Bottom-Right */}
        <span
          className={`absolute bottom-0 right-0 w-7 h-7 border-b-[1.5px] border-r-[1.5px] transition-[transform,border-color] duration-200 ease-out motion-reduce:transition-none ${
            isDragHovering
              ? "-translate-x-2 -translate-y-2 border-amber-500"
              : "translate-x-0 translate-y-0 border-[#8B7355]/45 dark:border-zinc-700/80"
          }`}
        />

        {/* Faint Frame Edge Center Registration Marks (Top / Left / Right — Bottom Anchored by Control Dock) */}
        <span className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-2.5 bg-[#8B7355]/30 dark:bg-zinc-700/70" />
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-px w-2.5 bg-[#8B7355]/30 dark:bg-zinc-700/70" />
        <span className="absolute right-0 top-1/2 -translate-y-1/2 h-px w-2.5 bg-[#8B7355]/30 dark:bg-zinc-700/70" />
      </div>

      {/* Top Spacer for True Optical Centering */}
      <div className="h-12 shrink-0" aria-hidden="true" />

      {/* Center Viewfinder Stage: Clickable Split-Image Focusing Screen + Concise Title */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
        <button
          type="button"
          disabled={isBusy}
          onClick={onImportFolders}
          data-testid="dropzone-focus-trigger"
          aria-label={
            isDragHovering
              ? t("dropzone.releaseToImport")
              : t("dropzone.title")
          }
          className="rounded-full p-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70 disabled:cursor-default"
        >
          <ViewfinderReticle isFocused={isDragHovering} isBusy={isLoading} />
        </button>

        {isLoading ? (
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-[#B89F82] dark:border-amber-500/25 text-xs font-mono tabular-nums text-[#8C5A1E] dark:text-amber-300">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>
              {progress
                ? `${progress.completed}/${progress.total}`
                : t("header.loadingRolls")}
            </span>
          </div>
        ) : (
          <h1
            className={`mt-3 text-base font-medium tracking-tight transition-colors duration-200 motion-reduce:transition-none ${
              isDragHovering
                ? "text-[#8C5A1E] dark:text-amber-400"
                : "text-[#2C2218] dark:text-zinc-100"
            }`}
          >
            {isDragHovering
              ? t("dropzone.releaseToImport")
              : t("dropzone.title")}
          </h1>
        )}
      </div>

      {/* Bottom Viewfinder Control Bar */}
      <div className="relative z-10 pb-8 pt-2 px-4">
        <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-full border border-[#B89F82]/75 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/80 backdrop-blur-md shadow-sm">
          <button
            type="button"
            disabled={isBusy}
            onClick={onImportFolders}
            data-testid="import-folders-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors duration-150 disabled:opacity-50"
          >
            <FolderPlus className="w-3.5 h-3.5 shrink-0" />
            <span>{t("dropzone.importFolders")}</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onImportPhotos}
            data-testid="import-photos-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#2C2218] dark:text-zinc-200 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800/80 transition-colors duration-150 disabled:opacity-50"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <span>{t("dropzone.importPhotos")}</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onImportGDrive}
            data-testid="import-gdrive-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#2C2218] dark:text-zinc-200 hover:bg-[#F5F0E8] dark:hover:bg-zinc-800/80 transition-colors duration-150 disabled:opacity-50"
          >
            <CloudDownload className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <span>{t("dropzone.importGDrive")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
