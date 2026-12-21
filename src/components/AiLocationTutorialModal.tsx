import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { AiLocationTutorialArtwork } from "./AiLocationTutorialArtwork";

interface AiLocationTutorialModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onOpenAiSettings: () => void;
  onContinue: () => void;
}

export const AiLocationTutorialModal: React.FC<
  AiLocationTutorialModalProps
> = ({ isOpen, onCancel, onOpenAiSettings, onContinue }) => {
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);

  const slides = [
    {
      title: t("aiLocationTutorial.slide1Title"),
      subtitle: t("aiLocationTutorial.slide1Subtitle"),
      bullets: [
        t("aiLocationTutorial.slide1Bullet1"),
        t("aiLocationTutorial.slide1Bullet2"),
        t("aiLocationTutorial.slide1Bullet3"),
      ],
    },
    {
      title: t("aiLocationTutorial.slide2Title"),
      subtitle: t("aiLocationTutorial.slide2Subtitle"),
      bullets: [
        t("aiLocationTutorial.slide2Bullet1"),
        t("aiLocationTutorial.slide2Bullet2"),
        t("aiLocationTutorial.slide2Bullet3"),
      ],
    },
    {
      title: t("aiLocationTutorial.slide3Title"),
      subtitle: t("aiLocationTutorial.slide3Subtitle"),
      bullets: [
        t("aiLocationTutorial.slide3Bullet1"),
        t("aiLocationTutorial.slide3Bullet2"),
        t("aiLocationTutorial.slide3Bullet3"),
      ],
    },
  ];

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      } else if (e.key === "ArrowRight") {
        setStepIndex((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onCancel, slides.length]);

  if (!isOpen) return null;

  const currentSlide = slides[stepIndex] ?? slides[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === slides.length - 1;

  return (
    <div
      data-testid="ai-location-tutorial-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col">
        {/* Full-Bleed Top Geometric Stage with Borderless Overlay Header */}
        <div className="relative overflow-hidden border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-gradient-to-b from-[#F4EDE1] to-[#FAF7F2] dark:from-[#171310] dark:to-[#120F0D]">
          <div className="absolute top-0 inset-x-0 px-5 pt-4 flex items-center justify-between z-10">
            <div className="flex items-center gap-2 select-none">
              <span className="w-6 h-6 rounded-md bg-amber-500/15 text-[#8C5A1E] dark:text-amber-400 flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-semibold tracking-tight text-[#2C2218] dark:text-[#F4EFE6]">
                {t("aiLocationTutorial.headerTitle")}
              </span>
            </div>
            <button
              type="button"
              data-testid="ai-tutorial-skip-btn"
              onClick={onCancel}
              className="text-xs font-medium text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors duration-150"
            >
              {t("aiLocationTutorial.skip")}
            </button>
          </div>

          <div className="h-[11.5rem] w-full pt-3">
            <div
              key={`art-${stepIndex}`}
              className="w-full h-full perfs-onboarding-enter"
            >
              <AiLocationTutorialArtwork step={stepIndex} />
            </div>
          </div>
        </div>

        {/* Borderless Editorial Copy & Highlights */}
        <div className="px-6 pt-5 pb-5">
          <div
            key={`copy-${stepIndex}`}
            className="perfs-onboarding-enter space-y-4"
          >
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold tracking-tight text-[#2C2218] dark:text-[#F4EFE6]">
                {currentSlide.title}
              </h2>
              <p className="text-xs text-[#6E563D] dark:text-[#A89C8E] leading-relaxed">
                {currentSlide.subtitle}
              </p>
            </div>

            <ul className="border-t border-[#8B7355]/15 dark:border-[#2C2621] pt-3.5 space-y-2.5">
              {currentSlide.bullets.map((bullet, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-[#2C2218] dark:text-[#F4EFE6]"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-[0.38rem]"
                  />
                  <span className="leading-snug">{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3.5 border-t border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between gap-3">
          {/* Step Dots + Counter */}
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label={t("aiLocationTutorial.headerTitle")}
            >
              {slides.map((_, idx) => {
                const active = idx === stepIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={t("aiLocationTutorial.stepCounter", {
                      current: idx + 1,
                      total: slides.length,
                    })}
                    onClick={() => setStepIndex(idx)}
                    className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                      active
                        ? "w-5 bg-amber-500"
                        : "w-1.5 bg-[#8B7355]/35 dark:bg-[#3A322B] hover:bg-amber-500/60"
                    }`}
                  />
                );
              })}
            </div>
            <span className="text-[0.6875rem] tabular-nums text-[#8B7355] dark:text-[#786D61] whitespace-nowrap">
              {stepIndex + 1} / {slides.length}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {!isFirst && (
              <button
                type="button"
                data-testid="ai-tutorial-back-btn"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors duration-150 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>{t("aiLocationTutorial.back")}</span>
              </button>
            )}

            {isLast && (
              <button
                type="button"
                data-testid="ai-tutorial-open-settings-btn"
                onClick={onOpenAiSettings}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#8C5A1E] dark:text-amber-300 hover:bg-amber-500/10 transition-colors duration-150 whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>{t("aiLocationTutorial.openSettingsBtn")}</span>
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                data-testid="ai-tutorial-next-btn"
                onClick={() =>
                  setStepIndex((prev) => Math.min(slides.length - 1, prev + 1))
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors duration-150 whitespace-nowrap"
              >
                <span>{t("aiLocationTutorial.next")}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="ai-tutorial-continue-btn"
                onClick={onContinue}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors duration-150 whitespace-nowrap"
              >
                <span>{t("aiLocationTutorial.continueBtn")}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
