import React from "react";
import { useTranslation } from "react-i18next";

interface FilmCanisterIconProps {
  active?: boolean;
  configured?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Custom inline SVG depicting a classic 35mm film cassette/canister:
 * - Top protruding spool spindle nub
 * - Top & bottom rolled metal caps
 * - Cylinder body with DX-code blocks
 * - Protruding 35mm stepped film leader tongue with sprocket holes
 * - Optional green checkmark badge when EXIF settings are configured
 */
export const FilmCanisterIcon: React.FC<FilmCanisterIconProps> = ({
  active = false,
  configured = false,
  size = "md",
  className = "",
}) => {
  const { t } = useTranslation();
  const dims =
    size === "lg"
      ? "w-11 h-11"
      : size === "sm"
      ? "w-4 h-4"
      : "w-5 h-5";

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${dims} ${className}`}>
      <svg
        viewBox="0 0 26 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Protruding 35mm film leader tongue */}
        <path
          d="M15.2 7.5H23.2C23.75 7.5 24.2 7.95 24.2 8.5V13.8C24.2 14.35 23.75 14.8 23.2 14.8H20.8C19.8 14.8 19.3 17.8 17.9 17.8H15.2V7.5Z"
          className={
            active
              ? "fill-amber-500/90 dark:fill-amber-400/90 stroke-amber-700 dark:stroke-amber-300"
              : "fill-zinc-400/75 dark:fill-zinc-500/80 stroke-zinc-600 dark:stroke-zinc-400"
          }
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Film leader top sprocket holes */}
        <rect
          x="17"
          y="8.6"
          width="1.3"
          height="1.2"
          rx="0.25"
          className="fill-white dark:fill-zinc-900"
        />
        <rect
          x="19.4"
          y="8.6"
          width="1.3"
          height="1.2"
          rx="0.25"
          className="fill-white dark:fill-zinc-900"
        />
        <rect
          x="21.8"
          y="8.6"
          width="1.3"
          height="1.2"
          rx="0.25"
          className="fill-white dark:fill-zinc-900"
        />

        {/* Top spool spindle nub */}
        <path
          d="M6.6 1.6H11.4C11.84 1.6 12.2 1.96 12.2 2.4V4.2H5.8V2.4C5.8 1.96 6.16 1.6 6.6 1.6Z"
          className={
            active
              ? "fill-amber-600 dark:fill-amber-400 stroke-amber-800 dark:stroke-amber-200"
              : "fill-zinc-500 dark:fill-zinc-400 stroke-zinc-700 dark:stroke-zinc-300"
          }
          strokeWidth="1.1"
        />

        {/* Canister cylinder body */}
        <rect
          x="3.2"
          y="4.4"
          width="11.6"
          height="16.4"
          rx="1.6"
          className={
            active
              ? "fill-amber-500 dark:fill-amber-500 stroke-amber-800 dark:stroke-amber-200"
              : "fill-zinc-200 dark:fill-zinc-700 stroke-zinc-600 dark:stroke-zinc-300"
          }
          strokeWidth="1.2"
        />

        {/* DX code & film label band on cylinder */}
        <rect
          x="5.1"
          y="7.4"
          width="4.2"
          height="10.4"
          rx="0.7"
          className={
            active
              ? "fill-zinc-900/85 dark:fill-zinc-950/90"
              : "fill-zinc-500/75 dark:fill-zinc-900/80"
          }
        />
        <rect
          x="5.8"
          y="8.3"
          width="2.8"
          height="2.2"
          rx="0.3"
          className={
            active
              ? "fill-amber-200"
              : "fill-zinc-200 dark:fill-zinc-400"
          }
        />
        <rect
          x="5.8"
          y="11.6"
          width="2.8"
          height="2.2"
          rx="0.3"
          className="fill-white/85 dark:fill-zinc-300"
        />

        {/* Top & bottom rolled metal canister caps */}
        <rect
          x="2.4"
          y="4.0"
          width="13.2"
          height="2.1"
          rx="1"
          className={
            active
              ? "fill-zinc-800 dark:fill-zinc-200"
              : "fill-zinc-600 dark:fill-zinc-300"
          }
        />
        <rect
          x="2.4"
          y="19.3"
          width="13.2"
          height="2.1"
          rx="1"
          className={
            active
              ? "fill-zinc-800 dark:fill-zinc-200"
              : "fill-zinc-600 dark:fill-zinc-300"
          }
        />

        {/* Light-trap velvet lip */}
        <rect
          x="14.3"
          y="6.4"
          width="1.5"
          height="12.4"
          rx="0.5"
          className="fill-zinc-800 dark:fill-zinc-950"
        />
      </svg>

      {configured && (
        <span
          data-testid="roll-configured-badge"
          title={t("tabs.configuredTooltip")}
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white dark:border-zinc-900 flex items-center justify-center shadow-sm"
        >
          <svg
            viewBox="0 0 12 12"
            fill="none"
            className="w-2.5 h-2.5 text-white"
          >
            <path
              d="M2.5 6.3L4.9 8.6L9.5 3.6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
    </span>
  );
};
