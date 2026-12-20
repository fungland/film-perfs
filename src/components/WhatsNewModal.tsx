import React, { useEffect } from "react";
import {
  Clock,
  CloudDownload,
  FolderOpen,
  Images,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { WhatsNewIconName, WhatsNewRelease } from "../data/whatsNew";
import { mapRawLocaleToSupported } from "../i18n";
import { PerfsLogo } from "./PerfsLogo";

interface WhatsNewModalProps {
  release: WhatsNewRelease | null;
  onDismiss: () => void;
}

const ICON_MAP: Record<WhatsNewIconName, React.FC<{ className?: string }>> = {
  CloudDownload,
  Images,
  Sparkles,
  Clock,
  SlidersHorizontal,
  FolderOpen,
  MapPin,
};

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  release,
  onDismiss,
}) => {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!release) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [release, onDismiss]);

  if (!release) return null;

  const activeLocale = mapRawLocaleToSupported(
    i18n.resolvedLanguage ?? i18n.language
  );

  return (
    <div
      data-testid="whats-new-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg max-h-[88vh] rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2]/90 dark:bg-[#120F0D]/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PerfsLogo size="sm" className="shadow-sm shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#2C2218] dark:text-[#F4EFE6] truncate">
                  {t("whatsNewModal.title", { version: release.version })}
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[0.625rem] font-mono font-semibold bg-amber-500/15 text-[#8C5A1E] dark:text-amber-400 shrink-0">
                  {t("whatsNewModal.badge")}
                </span>
              </div>
              <p className="text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E] mt-0.5">
                {t("whatsNewModal.subtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={t("whatsNewModal.closeAria")}
            title={t("whatsNewModal.closeAria")}
            className="p-1 rounded-lg text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Highlights List (De-boxed Clean Divided Rows) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 divide-y divide-[#8B7355]/15 dark:divide-[#2C2621]">
          {release.highlights.map((item, idx) => {
            const Icon = ICON_MAP[item.icon] ?? Sparkles;
            return (
              <div
                key={idx}
                className="py-4 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-xs font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
                    {item.title[activeLocale] ?? item.title.en}
                  </h3>
                  <p className="text-[0.6875rem] leading-relaxed text-[#6E563D] dark:text-[#A89C8E]">
                    {item.description[activeLocale] ?? item.description.en}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2]/90 dark:bg-[#120F0D]/90 flex items-center justify-between gap-3">
          <span className="text-[0.6875rem] font-mono text-[#8B7355] dark:text-[#786D61]">
            v{release.version} · {release.date}
          </span>
          <button
            type="button"
            data-testid="whats-new-continue-btn"
            onClick={onDismiss}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors"
          >
            <span>{t("whatsNewModal.continue")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
