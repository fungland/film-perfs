import React, { useRef } from "react";
import { FolderPlus, ImagePlus } from "lucide-react";
import { useTranslation } from "react-i18next";

interface EmptyDropzoneProps {
  isDragHovering: boolean;
  isBusy: boolean;
  onHtmlDragState: (hovering: boolean) => void;
  onBrowserFilesDropped: (files: FileList) => void;
  onImportFolders: () => void;
  onImportPhotos: () => void;
}

/**
 * Tactile 35mm Film Canister & Perforated Sprocket Strip illustration
 */
const ContactStripIllustration: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 220 76"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-52 h-20 mx-auto"
    aria-hidden="true"
  >
    {/* Perforated 35mm film strip extending from canister */}
    <rect
      x="54"
      y="16"
      width="154"
      height="46"
      rx="4"
      className={
        active
          ? "fill-amber-500/20 stroke-amber-500"
          : "fill-zinc-900 dark:fill-zinc-900 stroke-zinc-700 dark:stroke-zinc-700"
      }
      strokeWidth="1.4"
    />

    {/* Top & bottom sprocket perforations */}
    {[62, 74, 86, 98, 110, 122, 134, 146, 158, 170, 182, 194].map((x) => (
      <React.Fragment key={x}>
        <rect
          x={x}
          y="19.5"
          width="5"
          height="3.5"
          rx="0.8"
          className="fill-zinc-400/50 dark:fill-zinc-600/70"
        />
        <rect
          x={x}
          y="55"
          width="5"
          height="3.5"
          rx="0.8"
          className="fill-zinc-400/50 dark:fill-zinc-600/70"
        />
      </React.Fragment>
    ))}

    {/* Three 35mm negative contact frames */}
    {[
      { x: 64, num: "01" },
      { x: 110, num: "02" },
      { x: 156, num: "03" },
    ].map(({ x, num }) => (
      <g key={num}>
        <rect
          x={x}
          y="26"
          width="40"
          height="26"
          rx="2"
          className="fill-zinc-800 dark:fill-zinc-950 stroke-amber-500/40"
          strokeWidth="1"
        />
        <circle cx={x + 29} cy={34} r="3.5" className="fill-amber-400/60" />
        <path
          d={`M${x + 2} 49 L${x + 14} 39 L${x + 25} 46 L${x + 38} 40 L${x + 38} 51 L${x + 2} 51 Z`}
          className="fill-amber-500/20"
        />
        <text
          x={x + 4}
          y="33"
          className="fill-amber-400/90"
          fontSize="6"
          fontFamily="ui-monospace, SFMono-Regular, monospace"
          fontWeight="700"
        >
          {num}
        </text>
      </g>
    ))}

    {/* 35mm Canister spool & cylinder on left */}
    <rect
      x="22"
      y="6"
      width="16"
      height="7"
      rx="2"
      className="fill-amber-500 stroke-amber-700 dark:stroke-amber-300"
      strokeWidth="1.3"
    />
    <rect
      x="12"
      y="13"
      width="36"
      height="52"
      rx="4"
      className="fill-amber-500 stroke-zinc-800 dark:stroke-amber-200"
      strokeWidth="1.5"
    />
    <rect x="9.5" y="12" width="41" height="5.5" rx="2" className="fill-zinc-800 dark:fill-zinc-200" />
    <rect x="9.5" y="61" width="41" height="5.5" rx="2" className="fill-zinc-800 dark:fill-zinc-200" />
    {/* DX code silver patch */}
    <rect x="17" y="23" width="12" height="31" rx="2" className="fill-zinc-900/90" />
    <rect x="19.5" y="26" width="7" height="6" rx="1" className="fill-amber-200" />
    <rect x="19.5" y="35" width="7" height="6" rx="1" className="fill-zinc-200" />
    {/* Velvet light trap */}
    <rect x="47" y="18" width="4.5" height="42" rx="1.5" className="fill-zinc-950" />
  </svg>
);

export const EmptyDropzone: React.FC<EmptyDropzoneProps> = ({
  isDragHovering,
  isBusy,
  onHtmlDragState,
  onBrowserFilesDropped,
  onImportFolders,
  onImportPhotos,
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
      className="flex-1 min-h-0 flex items-center justify-center p-8 bg-zinc-50 dark:bg-zinc-950"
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
        className={`w-full max-w-md rounded-3xl border border-dashed px-10 py-14 text-center transition-all ${
          isDragHovering
            ? "border-amber-500 bg-amber-500/10 dark:bg-amber-400/10 scale-[1.02]"
            : "border-zinc-300/90 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/40"
        }`}
      >
        <ContactStripIllustration active={isDragHovering} />

        <h1 className="mt-5 text-base font-medium tracking-tight text-zinc-800 dark:text-zinc-100">
          {t("dropzone.title")}
        </h1>

        <div className="mt-6 flex items-center justify-center gap-2.5">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition disabled:opacity-50"
          >
            <ImagePlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            {t("dropzone.importPhotos")}
          </button>
        </div>
      </div>
    </div>
  );
};
