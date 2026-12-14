import React from "react";

interface ViewfinderReticleProps {
  isFocused: boolean;
  isBusy?: boolean;
}

export const ViewfinderReticle: React.FC<ViewfinderReticleProps> = ({
  isFocused,
  isBusy = false,
}) => {
  const cardinalAngles = [0, 90, 180, 270];
  const subtleTicks = [30, 60, 120, 150, 210, 240, 300, 330];

  return (
    <svg
      viewBox="0 0 220 220"
      className="w-44 h-44 sm:w-48 sm:h-48 block select-none text-[#5C4936] dark:text-zinc-300"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="perfs-vf-halo" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor="#F59E0B"
            stopOpacity={isFocused ? "0.28" : "0.08"}
          />
          <stop
            offset="65%"
            stopColor="#D97706"
            stopOpacity={isFocused ? "0.09" : "0.02"}
          />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
        </radialGradient>

        <clipPath id="perfs-split-top-clip">
          <path d="M 76 110 A 34 34 0 0 1 144 110 Z" />
        </clipPath>
        <clipPath id="perfs-split-bottom-clip">
          <path d="M 76 110 A 34 34 0 0 0 144 110 Z" />
        </clipPath>
      </defs>

      {/* Optical Ambient Focus Halo */}
      <circle cx="110" cy="110" r="102" fill="url(#perfs-vf-halo)" />

      {/* Outer Matte Focusing Ring */}
      <circle
        cx="110"
        cy="110"
        r="92"
        stroke={isFocused ? "#F59E0B" : "currentColor"}
        strokeOpacity={isFocused ? 0.55 : 0.22}
        strokeWidth="1"
        className="transition-colors duration-200 motion-reduce:transition-none"
      />

      {/* Cardinal & Optical Tick Marks */}
      {cardinalAngles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const r1 = 87;
        const r2 = 98;
        return (
          <line
            key={deg}
            x1={110 + r1 * Math.cos(rad)}
            y1={110 + r1 * Math.sin(rad)}
            x2={110 + r2 * Math.cos(rad)}
            y2={110 + r2 * Math.sin(rad)}
            stroke={isFocused ? "#F59E0B" : "currentColor"}
            strokeOpacity={isFocused ? 0.85 : 0.34}
            strokeWidth="1.25"
            strokeLinecap="round"
            className="transition-colors duration-200 motion-reduce:transition-none"
          />
        );
      })}
      {subtleTicks.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const r1 = 90;
        const r2 = 94;
        return (
          <line
            key={deg}
            x1={110 + r1 * Math.cos(rad)}
            y1={110 + r1 * Math.sin(rad)}
            x2={110 + r2 * Math.cos(rad)}
            y2={110 + r2 * Math.sin(rad)}
            stroke="currentColor"
            strokeOpacity={isFocused ? 0.28 : 0.16}
            strokeWidth="1"
            strokeLinecap="round"
            className="transition-colors duration-200 motion-reduce:transition-none"
          />
        );
      })}

      {/* Ground-Glass Microprism Collar Ring */}
      <circle
        cx="110"
        cy="110"
        r="60"
        stroke={isFocused ? "#F59E0B" : "currentColor"}
        strokeOpacity={isFocused ? 0.65 : 0.2}
        strokeWidth="5"
        strokeDasharray="2 4"
        className={`origin-center transition-[transform,stroke,stroke-opacity] duration-200 ease-out motion-reduce:transition-none ${
          isFocused ? "scale-[0.97]" : "scale-100"
        }`}
      />

      {/* Horizontal Viewfinder Axis Hairlines (Left & Right of Microprism Collar) */}
      <line
        x1="18"
        y1="110"
        x2="46"
        y2="110"
        stroke={isFocused ? "#F59E0B" : "currentColor"}
        strokeOpacity={isFocused ? 0.5 : 0.18}
        strokeWidth="1"
        className="transition-colors duration-200 motion-reduce:transition-none"
      />
      <line
        x1="174"
        y1="110"
        x2="202"
        y2="110"
        stroke={isFocused ? "#F59E0B" : "currentColor"}
        strokeOpacity={isFocused ? 0.5 : 0.18}
        strokeWidth="1"
        className="transition-colors duration-200 motion-reduce:transition-none"
      />

      {/* Inner Rangefinder Group (Tightens Slightly on Focus Lock) */}
      <g
        className={`origin-center transition-transform duration-200 ease-out motion-reduce:transition-none ${
          isFocused ? "scale-[0.95]" : "scale-100"
        }`}
      >
        {/* Split-Image Circle Backdrop */}
        <circle
          cx="110"
          cy="110"
          r="34"
          fill="#F59E0B"
          fillOpacity={isFocused ? 0.1 : 0.03}
          stroke={isFocused ? "#F59E0B" : "currentColor"}
          strokeOpacity={isFocused ? 0.92 : 0.42}
          strokeWidth={isFocused ? "1.6" : "1.2"}
          className="transition-[fill-opacity,stroke,stroke-opacity,stroke-width] duration-200 motion-reduce:transition-none"
        />

        {/* Subtle Busy Progress Ring Accent */}
        {isBusy && (
          <circle
            cx="110"
            cy="110"
            r="38"
            stroke="#F59E0B"
            strokeOpacity="0.7"
            strokeWidth="1.5"
            strokeDasharray="32 18"
            className="origin-center animate-spin"
          />
        )}

        {/* Horizontal Optical Split Seam */}
        <line
          x1="77"
          y1="110"
          x2="143"
          y2="110"
          stroke={isFocused ? "#F59E0B" : "currentColor"}
          strokeOpacity={isFocused ? 0.55 : 0.28}
          strokeWidth="0.9"
          className="transition-colors duration-200 motion-reduce:transition-none"
        />

        {/* Top Half Split-Prism Alignment Bar (Offset Left at Rest, Aligns to 0 on Focus) */}
        <g clipPath="url(#perfs-split-top-clip)">
          <g
            style={{
              transform: isFocused ? "translateX(0px)" : "translateX(-7px)",
            }}
            className="transition-transform duration-200 ease-out motion-reduce:transition-none"
          >
            <line
              x1="110"
              y1="78"
              x2="110"
              y2="109"
              stroke={isFocused ? "#F59E0B" : "currentColor"}
              strokeOpacity={isFocused ? 1 : 0.72}
              strokeWidth={isFocused ? "2.4" : "2"}
              strokeLinecap="round"
            />
            <line
              x1="103"
              y1="86"
              x2="103"
              y2="109"
              stroke="currentColor"
              strokeOpacity={isFocused ? 0.25 : 0.14}
              strokeWidth="1"
            />
            <line
              x1="117"
              y1="86"
              x2="117"
              y2="109"
              stroke="currentColor"
              strokeOpacity={isFocused ? 0.25 : 0.14}
              strokeWidth="1"
            />
          </g>
        </g>

        {/* Bottom Half Split-Prism Alignment Bar (Offset Right at Rest, Aligns to 0 on Focus) */}
        <g clipPath="url(#perfs-split-bottom-clip)">
          <g
            style={{
              transform: isFocused ? "translateX(0px)" : "translateX(7px)",
            }}
            className="transition-transform duration-200 ease-out motion-reduce:transition-none"
          >
            <line
              x1="110"
              y1="111"
              x2="110"
              y2="142"
              stroke={isFocused ? "#F59E0B" : "currentColor"}
              strokeOpacity={isFocused ? 1 : 0.72}
              strokeWidth={isFocused ? "2.4" : "2"}
              strokeLinecap="round"
            />
            <line
              x1="103"
              y1="111"
              x2="103"
              y2="134"
              stroke="currentColor"
              strokeOpacity={isFocused ? 0.25 : 0.14}
              strokeWidth="1"
            />
            <line
              x1="117"
              y1="111"
              x2="117"
              y2="134"
              stroke="currentColor"
              strokeOpacity={isFocused ? 0.25 : 0.14}
              strokeWidth="1"
            />
          </g>
        </g>
      </g>
    </svg>
  );
};
