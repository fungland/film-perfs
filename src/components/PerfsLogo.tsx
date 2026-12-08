import React, { useId } from "react";

export interface PerfsLogoProps {
  /**
   * - `"sm"`: 22×22px (Header brand mark)
   * - `"md"`: 48×48px (Settings > About modal)
   * - `"lg"`: 56×56px (Centered Empty Dropzone)
   */
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PerfsLogoProps["size"]>, string> = {
  sm: "w-[22px] h-[22px]",
  md: "w-12 h-12",
  lg: "w-14 h-14",
};

/**
 * Minimalist geometric Perfs brand mark matching `app-icon.png`:
 * A macOS-proportioned darkroom amber/espresso squircle with a single pure-white
 * 35mm sprocket perforation ("Perf") in the bottom-left quadrant.
 */
export const PerfsLogo: React.FC<PerfsLogoProps> = ({
  size = "sm",
  className = "",
}) => {
  const gradientId = useId();

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="78"
          y1="8"
          x2="18"
          y2="94"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#593800" />
          <stop offset="100%" stopColor="#362100" />
        </linearGradient>
      </defs>

      {/* Darkroom Amber / Espresso Squircle */}
      <rect
        x="0"
        y="0"
        width="100"
        height="100"
        rx="22"
        fill={`url(#${gradientId})`}
      />

      {/* Subtle Warm Inner Hairline Highlight */}
      <rect
        x="0.75"
        y="0.75"
        width="98.5"
        height="98.5"
        rx="21.25"
        stroke="rgba(255, 210, 130, 0.18)"
        strokeWidth="1.5"
      />

      {/* Crisp Pure-White 35mm Sprocket Perforation ("Perf") */}
      <rect
        x="16.5"
        y="42"
        width="27.5"
        height="41.5"
        rx="7.5"
        fill="#FFFFFF"
      />
    </svg>
  );
};
