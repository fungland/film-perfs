import React, { useRef } from "react";
import { FolderPlus, ImagePlus, Sparkles, UploadCloud } from "lucide-react";
import { FilmCanisterIcon } from "./FilmCanisterIcon";

interface EmptyDropzoneProps {
  isDragHovering: boolean;
  isBusy: boolean;
  isNative: boolean;
  onHtmlDragState: (hovering: boolean) => void;
  onBrowserFilesDropped: (files: FileList) => void;
  onImportFolders: () => void;
  onImportPhotos: () => void;
}

export const EmptyDropzone: React.FC<EmptyDropzoneProps> = ({
  isDragHovering,
  isBusy,
  isNative,
  onHtmlDragState,
  onBrowserFilesDropped,
  onImportFolders,
  onImportPhotos,
}) => {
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
      className="flex-1 min-h-0 flex items-center justify-center p-6 sm:p-10 bg-zinc-50 dark:bg-zinc-950"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.tif,.tiff,.webp,.png,image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onBrowserFilesDropped(e.target.files);
            e.target.value = "";
          }
        }}
      />

      <div
        className={`w-full max-w-2xl rounded-3xl border-2 border-dashed p-10 sm:p-12 text-center transition-all ${
          isDragHovering
            ? "border-amber-500 bg-amber-500/10 dark:bg-amber-400/10 scale-[1.01] shadow-xl"
            : "border-zinc-300 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/65 shadow-sm"
        }`}
      >
        <div className="mx-auto w-20 h-20 rounded-2xl bg-amber-500/10 dark:bg-amber-400/10 border border-amber-500/25 dark:border-amber-400/25 flex items-center justify-center mb-5">
          {isDragHovering ? (
            <UploadCloud className="w-10 h-10 text-amber-600 dark:text-amber-400 animate-bounce" />
          ) : (
            <FilmCanisterIcon active size="lg" />
          )}
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Welcome to Perfs — Drop Film Rolls or Scans
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-lg mx-auto leading-relaxed">
          Each imported folder automatically becomes a separate{" "}
          <strong className="font-medium text-zinc-800 dark:text-zinc-200">
            35mm / 120 Film Roll tab
          </strong>{" "}
          with its own camera, lens, film stock, and sequential{" "}
          <code className="font-mono text-xs px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">
            +1m
          </code>{" "}
          frame timestamps.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onImportFolders}
            data-testid="import-folders-btn"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white shadow-sm transition disabled:opacity-50"
          >
            <FolderPlus className="w-4 h-4" />
            Import Folder(s)
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onImportPhotos}
            data-testid="import-photos-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700/80 transition disabled:opacity-50"
          >
            <ImagePlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            Import Photos
          </button>
        </div>

        <div className="mt-7 pt-5 border-t border-zinc-200/80 dark:border-zinc-800/80 grid grid-cols-3 gap-3 text-left text-[11px] text-zinc-500 dark:text-zinc-400">
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 p-3">
            <div className="font-semibold text-zinc-800 dark:text-zinc-200 mb-0.5">
              1. Multi-Roll Separation
            </div>
            Subfolders separate into independent canister tabs automatically.
          </div>
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 p-3">
            <div className="font-semibold text-zinc-800 dark:text-zinc-200 mb-0.5">
              2. Film Stock & +1m Order
            </div>
            Tag Portra, Fuji, or HP5 with sequential frame timestamps.
          </div>
          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 p-3">
            <div className="font-semibold text-zinc-800 dark:text-zinc-200 mb-0.5">
              3. One-Click Batch Export
            </div>
            Exports organized roll subfolders ready for Apple Photos & Lightroom.
          </div>
        </div>

        {!isNative && (
          <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
            <Sparkles className="w-3.5 h-3.5" />
            Browser preview mode: clicking &ldquo;Import Folder(s)&rdquo; loads 3 sample lab-scanned film rolls.
          </p>
        )}
      </div>
    </div>
  );
};
