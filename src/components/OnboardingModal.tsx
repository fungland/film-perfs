import React, { useEffect, useState } from "react";
import {
  Aperture,
  ArrowLeft,
  ArrowRight,
  Check,
  FolderInput,
  Images,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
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

  const steps = [
    {
      icon: FolderInput,
      title: t("onboarding.step1Title"),
      description: t("onboarding.step1Desc"),
      bullets: [
        t("onboarding.step1Bullet1"),
        t("onboarding.step1Bullet2"),
        t("onboarding.step1Bullet3"),
      ],
    },
    {
      icon: Aperture,
      title: t("onboarding.step2Title"),
      description: t("onboarding.step2Desc"),
      bullets: [
        t("onboarding.step2Bullet1"),
        t("onboarding.step2Bullet2"),
        t("onboarding.step2Bullet3"),
      ],
    },
    {
      icon: Images,
      title: t("onboarding.step3Title"),
      description: t("onboarding.step3Desc"),
      bullets: [
        t("onboarding.step3Bullet1"),
        t("onboarding.step3Bullet2"),
        t("onboarding.step3Bullet3"),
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
  const StepIcon = currentStep.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      data-testid="onboarding-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#B89F82] dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-[#B89F82]/80 dark:border-zinc-800/90 bg-[#FAF7F2]/90 dark:bg-zinc-900/60 flex items-center justify-between">
          <div className="flex items-center gap-2 select-none">
            <PerfsLogo size="sm" className="shadow-sm" />
            <span className="text-xs font-semibold tracking-tight text-[#2C2218] dark:text-zinc-100">
              {t("onboarding.headerTitle")}
            </span>
          </div>
          <button
            type="button"
            data-testid="onboarding-skip-btn"
            onClick={onSkip}
            className="text-xs font-medium text-[#7A634A] hover:text-[#2C2218] dark:text-zinc-400 dark:hover:text-zinc-200 transition"
          >
            {t("onboarding.skip")}
          </button>
        </div>

        {/* Step Content */}
        <div className="p-6 space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl border border-[#B89F82]/80 dark:border-amber-500/30 bg-[#FAF7F2] dark:bg-amber-500/10 flex items-center justify-center shadow-sm">
              <StepIcon className="w-7 h-7 text-[#8C5A1E] dark:text-amber-400" />
            </div>

            <div className="space-y-1.5">
              <div className="text-[0.6875rem] font-mono uppercase tracking-wider text-[#8C5A1E] dark:text-amber-400/90">
                {t("onboarding.stepCounter", {
                  current: stepIndex + 1,
                  total: steps.length,
                })}
              </div>
              <h2 className="text-base font-semibold tracking-tight text-[#2C2218] dark:text-zinc-100">
                {currentStep.title}
              </h2>
              <p className="text-xs text-[#5C4936] dark:text-zinc-400 leading-relaxed max-w-md mx-auto">
                {currentStep.description}
              </p>
            </div>
          </div>

          <ul className="rounded-xl border border-[#B89F82]/75 dark:border-zinc-800 bg-[#FAF7F2]/75 dark:bg-zinc-900/50 divide-y divide-[#B89F82]/45 dark:divide-zinc-800/70">
            {currentStep.bullets.map((bullet, idx) => (
              <li
                key={idx}
                className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#2C2218] dark:text-zinc-200"
              >
                <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="leading-snug">{bullet}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3.5 border-t border-[#B89F82]/80 dark:border-zinc-800/90 bg-[#FAF7F2]/90 dark:bg-zinc-900/60 flex items-center justify-between gap-3">
          {/* Step Dots */}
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
                  className={`h-2 rounded-full transition-all ${
                    active
                      ? "w-5 bg-amber-500"
                      : "w-2 bg-[#B89F82]/60 dark:bg-zinc-700 hover:bg-amber-500/60"
                  }`}
                />
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                data-testid="onboarding-back-btn"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#B89F82] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#2C2218] dark:text-zinc-200 hover:bg-[#ECE4D6] dark:hover:bg-zinc-800 transition"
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
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition"
              >
                <span>{t("onboarding.next")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="onboarding-finish-btn"
                onClick={onComplete}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 shadow-sm transition"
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
