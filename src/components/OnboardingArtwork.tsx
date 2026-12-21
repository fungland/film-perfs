import React from "react";

interface OnboardingArtworkProps {
  step: number;
}

export const OnboardingArtwork: React.FC<OnboardingArtworkProps> = ({
  step,
}) => {
  if (step === 0) {
    // Step 1: Minimalist 35mm Film Strip & Sprocket Perforations
    const sprocketsX = [
      44, 72, 100, 128, 156, 184, 212, 240, 268, 296, 324, 352, 380, 408, 436,
      464, 492, 520,
    ];
    return (
      <svg
        viewBox="0 0 560 220"
        className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="perfs-step0-glow" cx="50%" cy="59%" r="36%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.18" />
            <stop offset="60%" stopColor="#D97706" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="perfs-step0-rail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="14%" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="86%" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="560" height="220" fill="url(#perfs-step0-glow)" />

        {/* Filmstrip Top & Bottom Outer Rails */}
        <line
          x1="12"
          y1="66"
          x2="548"
          y2="66"
          stroke="url(#perfs-step0-rail)"
          strokeWidth="1"
        />
        <line
          x1="12"
          y1="194"
          x2="548"
          y2="194"
          stroke="url(#perfs-step0-rail)"
          strokeWidth="1"
        />

        {/* Top & Bottom Sprocket Perforations */}
        <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1">
          {sprocketsX.map((x) => {
            const isCenterZone = x >= 210 && x <= 350;
            return (
              <React.Fragment key={x}>
                <rect
                  x={x}
                  y="73"
                  width="11"
                  height="7.5"
                  rx="2"
                  stroke={isCenterZone ? "#F59E0B" : "currentColor"}
                  strokeOpacity={isCenterZone ? 0.5 : 0.22}
                />
                <rect
                  x={x}
                  y="179.5"
                  width="11"
                  height="7.5"
                  rx="2"
                  stroke={isCenterZone ? "#F59E0B" : "currentColor"}
                  strokeOpacity={isCenterZone ? 0.5 : 0.22}
                />
              </React.Fragment>
            );
          })}
        </g>

        {/* Left Muted Frame */}
        <rect
          x="62"
          y="90"
          width="124"
          height="80"
          rx="4"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="1.2"
        />

        {/* Center Highlighted Frame */}
        <rect
          x="218"
          y="90"
          width="124"
          height="80"
          rx="4"
          fill="#F59E0B"
          fillOpacity="0.06"
          stroke="#F59E0B"
          strokeOpacity="0.82"
          strokeWidth="1.5"
        />
        {/* Subtle Diagonal Optical Axis Inside Center Frame */}
        <line
          x1="230"
          y1="158"
          x2="330"
          y2="102"
          stroke="#F59E0B"
          strokeOpacity="0.26"
          strokeWidth="1"
        />
        {/* Center Amber Registration Light Point */}
        <circle cx="280" cy="130" r="14" fill="#F59E0B" fillOpacity="0.14" />
        <circle cx="280" cy="130" r="3.5" fill="#F59E0B" />

        {/* Right Muted Frame */}
        <rect
          x="374"
          y="90"
          width="124"
          height="80"
          rx="4"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  if (step === 1) {
    // Step 2: Precision Lens Aperture & Optical F-Stop Ticks
    const cx = 280;
    const cy = 130;
    const outerR = 72;
    const irisR = 32;
    const tickAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);
    const irisPoints = Array.from({ length: 6 }, (_, i) => {
      const a = ((i * 60 - 90) * Math.PI) / 180;
      return {
        x: cx + irisR * Math.cos(a),
        y: cy + irisR * Math.sin(a),
        tx: cx + (irisR + 22) * Math.cos(a + 0.55),
        ty: cy + (irisR + 22) * Math.sin(a + 0.55),
      };
    });

    return (
      <svg
        viewBox="0 0 560 220"
        className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="perfs-step1-glow" cx="50%" cy="59%" r="32%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.2" />
            <stop offset="65%" stopColor="#D97706" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="560" height="220" fill="url(#perfs-step1-glow)" />

        {/* Subtle Horizontal Optical Datum */}
        <line
          x1="120"
          y1={cy}
          x2="188"
          y2={cy}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1="372"
          y1={cy}
          x2="440"
          y2={cy}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />

        {/* Concentric Optical Barrel Rings */}
        <circle
          cx={cx}
          cy={cy}
          r={outerR}
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <circle
          cx={cx}
          cy={cy}
          r="54"
          stroke="currentColor"
          strokeOpacity="0.26"
          strokeWidth="1.2"
        />
        <circle
          cx={cx}
          cy={cy}
          r="38"
          stroke="#F59E0B"
          strokeOpacity="0.32"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Radial F-Stop / Focus Scale Ticks */}
        {tickAngles.map((deg, idx) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const isMajor = idx % 4 === 0;
          const isActiveTick = idx === 2;
          const r1 = outerR - (isMajor ? 9 : 5);
          const r2 = outerR + (isMajor ? 4 : 1);
          return (
            <line
              key={deg}
              x1={cx + r1 * Math.cos(rad)}
              y1={cy + r1 * Math.sin(rad)}
              x2={cx + r2 * Math.cos(rad)}
              y2={cy + r2 * Math.sin(rad)}
              stroke={isActiveTick ? "#F59E0B" : "currentColor"}
              strokeOpacity={isActiveTick ? 0.95 : isMajor ? 0.42 : 0.2}
              strokeWidth={isActiveTick ? 1.8 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Geometric 6-Blade Aperture Iris */}
        <polygon
          points={irisPoints.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="#F59E0B"
          fillOpacity="0.06"
          stroke="#F59E0B"
          strokeOpacity="0.72"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {irisPoints.map((p, idx) => (
          <line
            key={idx}
            x1={p.x}
            y1={p.y}
            x2={p.tx}
            y2={p.ty}
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1"
            strokeLinecap="round"
          />
        ))}

        {/* Luminous Center Aperture Light Point */}
        <circle cx={cx} cy={cy} r="13" fill="#F59E0B" fillOpacity="0.16" />
        <circle cx={cx} cy={cy} r="4" fill="#F59E0B" />
      </svg>
    );
  }

  if (step === 2) {
    // Step 3: Compass Coordinate Grid + Map Pin & Directional Heading Wedge
    const cx = 280;
    const cy = 128;
    const outerR = 66;
    const tickAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);

    return (
      <svg
        viewBox="0 0 560 220"
        className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="perfs-step2-map-glow" cx="50%" cy="58%" r="34%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.2" />
            <stop offset="65%" stopColor="#D97706" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="560" height="220" fill="url(#perfs-step2-map-glow)" />

        {/* Subtle Latitude / Longitude Coordinate Grid */}
        <g stroke="currentColor" strokeOpacity="0.11" strokeWidth="1">
          <line x1="118" y1={cy - 44} x2="442" y2={cy - 44} strokeDasharray="3 5" />
          <line x1="100" y1={cy} x2="460" y2={cy} />
          <line x1="118" y1={cy + 44} x2="442" y2={cy + 44} strokeDasharray="3 5" />
          <line x1={cx - 104} y1="68" x2={cx - 104} y2="188" strokeDasharray="3 5" />
          <line x1={cx - 52} y1="64" x2={cx - 52} y2="192" strokeDasharray="3 5" />
          <line x1={cx} y1="56" x2={cx} y2="200" />
          <line x1={cx + 52} y1="64" x2={cx + 52} y2="192" strokeDasharray="3 5" />
          <line x1={cx + 104} y1="68" x2={cx + 104} y2="188" strokeDasharray="3 5" />
        </g>

        {/* Concentric Compass Ring */}
        <circle
          cx={cx}
          cy={cy}
          r={outerR}
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <circle
          cx={cx}
          cy={cy}
          r="46"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1.15"
        />
        <circle
          cx={cx}
          cy={cy}
          r="32"
          stroke="#F59E0B"
          strokeOpacity="0.34"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Compass Ticks */}
        {tickAngles.map((deg, idx) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const isCardinal = idx % 4 === 0;
          const isNorth = idx === 0;
          const r1 = outerR - (isCardinal ? 8 : 4);
          const r2 = outerR + (isCardinal ? 4 : 0);
          return (
            <line
              key={deg}
              x1={cx + r1 * Math.cos(rad)}
              y1={cy + r1 * Math.sin(rad)}
              x2={cx + r2 * Math.cos(rad)}
              y2={cy + r2 * Math.sin(rad)}
              stroke={isNorth ? "#F59E0B" : "currentColor"}
              strokeOpacity={isNorth ? 0.95 : isCardinal ? 0.44 : 0.2}
              strokeWidth={isNorth ? 1.8 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Directional Heading FOV Wedge */}
        <path
          d={`M${cx} ${cy} L${cx + 16} ${cy - 48} A50 50 0 0 1 ${cx + 46} ${cy - 18} Z`}
          fill="#F59E0B"
          fillOpacity="0.18"
          stroke="#F59E0B"
          strokeOpacity="0.7"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line
          x1={cx}
          y1={cy}
          x2={cx + 34}
          y2={cy - 34}
          stroke="#F59E0B"
          strokeOpacity="0.92"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Minimalist Map Pin Centered on Crosshair */}
        <path
          d={`M${cx} ${cy + 14} C${cx} ${cy + 14} ${cx - 14} ${cy - 3} ${cx - 14} ${cy - 12} A14 14 0 1 1 ${cx + 14} ${cy - 12} C${cx + 14} ${cy - 3} ${cx} ${cy + 14} ${cx} ${cy + 14} Z`}
          fill="#F59E0B"
          fillOpacity="0.1"
          stroke="#F59E0B"
          strokeOpacity="0.9"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx={cx} cy={cy - 12} r="4.5" fill="#F59E0B" />
      </svg>
    );
  }

  // Step 4: Offset Dual Frames (Untouched Original vs EXIF-Tagged Copy)
  return (
    <svg
      viewBox="0 0 560 220"
      className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="perfs-step2-glow" cx="53%" cy="61%" r="34%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.2" />
          <stop offset="65%" stopColor="#D97706" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="560" height="220" fill="url(#perfs-step2-glow)" />

      {/* Back Frame: Untouched Original Scan (Dashed Hairline) */}
      <rect
        x="184"
        y="72"
        width="148"
        height="98"
        rx="7"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.2"
        strokeDasharray="5 5"
      />

      {/* Front Offset Frame: Exported Copy with EXIF */}
      <rect
        x="228"
        y="90"
        width="148"
        height="98"
        rx="7"
        fill="#F59E0B"
        fillOpacity="0.06"
        stroke="currentColor"
        strokeOpacity="0.58"
        strokeWidth="1.4"
      />

      {/* Minimalist Inner Framing Guide */}
      <rect
        x="240"
        y="102"
        width="124"
        height="74"
        rx="3"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <line
        x1="252"
        y1="158"
        x2="352"
        y2="158"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Warm Amber Top-Right Registration Angle */}
      <path
        d="M 358 90 L 369 90 A 7 7 0 0 1 376 97 L 376 108"
        stroke="#F59E0B"
        strokeOpacity="0.92"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Crisp Amber Light Star / Archival Confirmation Point */}
      <circle cx="302" cy="133" r="16" fill="#F59E0B" fillOpacity="0.15" />
      <path
        d="M 302 123 L 304.2 130.8 L 312 133 L 304.2 135.2 L 302 143 L 299.8 135.2 L 292 133 L 299.8 130.8 Z"
        fill="#F59E0B"
      />
    </svg>
  );
};
