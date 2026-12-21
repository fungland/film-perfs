import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getFileManagerKey,
  getPrimaryModLabel,
  isMacPlatform,
} from "../utils/platform";
import { OnboardingArtwork } from "./OnboardingArtwork";
import { PerfsLogo } from "./PerfsLogo";

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onComplete,
  onSkip,
}) => {
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const isMacOS = isMacPlatform();
  const modKey = getPrimaryModLabel();
  const fileManager = t(`platform.fileManager.${getFileManagerKey()}`);

  const steps = [
    {
      title: t("onboarding.step1Title"),
      description: t("onboarding.step1Desc"),
      bullets: [
        t("onboarding.step1Bullet1"),
        isMacOS
          ? t("onboarding.step1Bullet2")
          : t("onboarding.step1Bullet2Windows"),
        t("onboarding.step1Bullet3"),
      ],
    },
    {
      title: t("onboarding.step2Title"),
      description: t("onboarding.step2Desc"),
      bullets: [
        t("onboarding.step2Bullet1"),
        t("onboarding.step2Bullet2", { modKey }),
        t("onboarding.step2Bullet3"),
      ],
    },
    {
      title: t("onboarding.step3Title"),
      description: t("onboarding.step3Desc"),
      bullets: [
        t("onboarding.step3Bullet1"),
        t("onboarding.step3Bullet2"),
        t("onboarding.step3Bullet3"),
      ],
    },
    {
      title: t("onboarding.step4Title"),
      description: t("onboarding.step4Desc"),
      bullets: [
        t("onboarding.step4Bullet1"),
        t("onboarding.step4Bullet2"),
        isMacOS
          ? t("onboarding.step4Bullet3")
          : t("onboarding.step4Bullet3NonMac", { fileManager }),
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
        onSkip();
      } else if (e.key === "ArrowRight") {
        setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onSkip, steps.length]);

  if (!isOpen) return null;

  const currentStep = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      data-testid="onboarding-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col">
        {/* Full-Bleed Top Geometric Stage with Borderless Overlay Header */}
        <div className="relative overflow-hidden border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-gradient-to-b from-[#F4EDE1] to-[#FAF7F2] dark:from-[#171310] dark:to-[#120F0D]">
          <div className="absolute top-0 inset-x-0 px-5 pt-4 flex items-center justify-between z-10">
            <div className="flex items-center gap-2 select-none">
              <PerfsLogo size="sm" className="shadow-sm" />
              <span className="text-xs font-semibold tracking-tight text-[#2C2218] dark:text-[#F4EFE6]">
                {t("onboarding.headerTitle")}
              </span>
            </div>
            <button
              type="button"
              data-testid="onboarding-skip-btn"
              onClick={onSkip}
              className="text-xs font-medium text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors duration-150"
            >
              {t("onboarding.skip")}
            </button>
          </div>

          <div className="h-[11.5rem] w-full pt-3">
            <div
              key={`art-${stepIndex}`}
              className="w-full h-full perfs-onboarding-enter"
            >
              <OnboardingArtwork step={stepIndex} />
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
                {currentStep.title}
              </h2>
              <p className="text-xs text-[#6E563D] dark:text-[#A89C8E] leading-relaxed">
                {currentStep.description}
              </p>
            </div>

            <ul className="border-t border-[#8B7355]/15 dark:border-[#2C2621] pt-3.5 space-y-2.5">
              {currentStep.bullets.map((bullet, idx) => (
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
          {/* Step Dots + Subtle Counter */}
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label={t("onboarding.headerTitle")}
            >
              {steps.map((_, idx) => {
                const active = idx === stepIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={t("onboarding.stepCounter", {
                      current: idx + 1,
                      total: steps.length,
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
            <span className="text-[0.6875rem] tabular-nums text-[#8B7355] dark:text-[#786D61]">
              {stepIndex + 1} / {steps.length}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                data-testid="onboarding-back-btn"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#25201B] hover:bg-[#EFE8DC]/75 dark:hover:bg-[#2E2822] text-[#2C2218] dark:text-[#F4EFE6] shadow-[0_1px_2px_rgba(44,34,24,0.06)] ring-1 ring-[#8B7355]/15 dark:ring-white/[0.08] transition-colors duration-150"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t("onboarding.back")}</span>
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                data-testid="onboarding-next-btn"
                onClick={() =>
                  setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors duration-150"
              >
                <span>{t("onboarding.next")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="onboarding-finish-btn"
                onClick={onComplete}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition-colors duration-150"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t("onboarding.getStarted")}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
