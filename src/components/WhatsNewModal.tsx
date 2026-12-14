import React, { useEffect } from "react";
import {
  Clock,
  CloudDownload,
  FolderOpen,
  Images,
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
      <div className="w-full max-w-lg max-h-[88vh] rounded-2xl border border-[#B89F82] dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[#B89F82]/80 dark:border-zinc-800/90 bg-[#FAF7F2]/90 dark:bg-zinc-900/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PerfsLogo size="sm" className="shadow-sm shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#2C2218] dark:text-zinc-100 truncate">
                  {t("whatsNewModal.title", { version: release.version })}
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[0.625rem] font-mono font-semibold bg-amber-500/15 text-[#8C5A1E] dark:text-amber-400 border border-[#B89F82] dark:border-amber-500/35 shrink-0">
                  {t("whatsNewModal.badge")}
                </span>
              </div>
              <p className="text-[0.6875rem] text-[#6E563D] dark:text-zinc-400 mt-0.5">
                {t("whatsNewModal.subtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={t("whatsNewModal.closeAria")}
            title={t("whatsNewModal.closeAria")}
            className="p-1 rounded-lg text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-[#ECE4D6] dark:hover:bg-zinc-800 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Highlights List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3">
          {release.highlights.map((item, idx) => {
            const Icon = ICON_MAP[item.icon] ?? Sparkles;
            return (
              <div
                key={idx}
                className="rounded-xl border border-[#B89F82]/80 dark:border-zinc-800 bg-[#FAF7F2]/80 dark:bg-zinc-900/50 p-3.5 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-[#B89F82]/60 dark:border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-xs font-semibold text-[#2C2218] dark:text-zinc-100">
                    {item.title[activeLocale] ?? item.title.en}
                  </h3>
                  <p className="text-[0.6875rem] leading-relaxed text-[#5C4936] dark:text-zinc-400">
                    {item.description[activeLocale] ?? item.description.en}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[#B89F82]/80 dark:border-zinc-800/90 bg-[#FAF7F2]/90 dark:bg-zinc-900/60 flex items-center justify-between gap-3">
          <span className="text-[0.6875rem] font-mono text-[#7A634A] dark:text-zinc-500">
            v{release.version} · {release.date}
          </span>
          <button
            type="button"
            data-testid="whats-new-continue-btn"
            onClick={onDismiss}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition"
          >
            <span>{t("whatsNewModal.continue")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
