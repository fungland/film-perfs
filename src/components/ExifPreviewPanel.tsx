import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileCode2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ImageItem } from "../types/exif";

interface ExifPreviewPanelProps {
  item: ImageItem | null;
}

export const ExifPreviewPanel: React.FC<ExifPreviewPanelProps> = ({ item }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  if (!item) {
    return null;
  }

  const { exif } = item;
  const summaryFields: Array<{ label: string; value: string }> = [
    { label: t("preview.scannerMake"), value: exif.make ?? "—" },
    { label: t("preview.model"), value: exif.model ?? "—" },
    { label: t("preview.lensModel"), value: exif.lensModel ?? "—" },
    {
      label: t("preview.focalLength"),
      value: exif.focalLength != null ? `${exif.focalLength} mm` : "—",
    },
    {
      label: t("preview.iso"),
      value: exif.iso != null ? String(exif.iso) : "—",
    },
    { label: t("preview.dateOriginal"), value: exif.dateTimeOriginal ?? "—" },
  ];

  return (
    <section className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 flex flex-col">
      <div className="px-3.5 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 transition min-w-0"
        >
          <FileCode2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="truncate">
            {t("preview.title", { fileName: item.fileName })}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
            {t("preview.tagsCount", { count: exif.rawTags.length })}
          </span>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          )}
        </button>

        {exif.hasGps ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100/90 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 shrink-0">
            <MapPin className="w-3 h-3" />
            {exif.gpsSummary ?? t("preview.hasGps")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-3 h-3" />
            {t("preview.noGps")}
          </span>
        )}
      </div>

      {expanded && (
        <div className="h-40 border-t border-zinc-100 dark:border-zinc-800/80 overflow-y-auto px-3.5 py-2.5 grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2 content-start">
            {summaryFields.map((f) => (
              <div
                key={f.label}
                className="px-2.5 py-1.5 rounded-md bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-800 min-w-0"
              >
                <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 truncate">
                  {f.label}
                </div>
                <div
                  title={f.value}
                  className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate mt-0.5 tabular-nums"
                >
                  {f.value}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-2 overflow-y-auto max-h-32">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-1 px-1">
              {t("preview.rawIfdHeader")}
            </div>
            {exif.rawTags.map((tItem, idx) => (
              <div
                key={`${tItem.group}-${tItem.name}-${idx}`}
                className="flex items-baseline justify-between gap-2 px-1.5 py-0.5 text-[11px]"
              >
                <span className="font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  [{tItem.group}] {tItem.name}
                </span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200 truncate max-w-[55%] text-right">
                  {tItem.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
