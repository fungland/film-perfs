import React from "react";

interface AiLocationTutorialArtworkProps {
  step: number;
}

export const AiLocationTutorialArtwork: React.FC<
  AiLocationTutorialArtworkProps
> = ({ step }) => {
  if (step === 0) {
    // Slide 1: Film Frame connecting via dashed lines to a Compass / Pin Radar Ring
    const rCx = 368;
    const rCy = 128;
    const tickAngles = [0, 45, 90, 135, 180, 225, 270, 315];

    return (
      <svg
        viewBox="0 0 560 220"
        className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ai-tut-step0-glow" cx="65%" cy="58%" r="34%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.2" />
            <stop offset="65%" stopColor="#D97706" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="560" height="220" fill="url(#ai-tut-step0-glow)" />

        {/* Subtle Horizontal Datum Line */}
        <line
          x1="76"
          y1={rCy}
          x2="124"
          y2={rCy}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1="444"
          y1={rCy}
          x2="486"
          y2={rCy}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />

        {/* Left Film Frame / Photo Preview */}
        <rect
          x="126"
          y="78"
          width="136"
          height="98"
          rx="6"
          fill="#F59E0B"
          fillOpacity="0.04"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.25"
        />
        {/* Subtle inner crop corners */}
        <g stroke="#F59E0B" strokeOpacity="0.72" strokeWidth="1.4" strokeLinecap="round">
          <path d="M138 96 V88 H146" />
          <path d="M242 88 H250 V96" />
          <path d="M138 156 V164 H146" />
          <path d="M242 164 H250 V156" />
        </g>
        {/* Minimal horizon / landmark silhouette inside frame */}
        <path
          d="M148 144 L172 118 L192 136 L212 112 L240 144"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="222" cy="105" r="5" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="1.2" />

        {/* Dashed Signal Lines Connecting Frame -> Radar Pin */}
        <line
          x1="264"
          y1="112"
          x2={rCx - 54}
          y2={rCy - 12}
          stroke="#F59E0B"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <line
          x1="264"
          y1="128"
          x2={rCx - 58}
          y2={rCy}
          stroke="#F59E0B"
          strokeOpacity="0.75"
          strokeWidth="1.3"
          strokeDasharray="4 4"
        />
        <line
          x1="264"
          y1="144"
          x2={rCx - 54}
          y2={rCy + 12}
          stroke="#F59E0B"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {/* Right Concentric Compass / Pin Radar Rings */}
        <circle
          cx={rCx}
          cy={rCy}
          r="58"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <circle
          cx={rCx}
          cy={rCy}
          r="42"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1.15"
        />
        <circle
          cx={rCx}
          cy={rCy}
          r="27"
          stroke="#F59E0B"
          strokeOpacity="0.4"
          strokeWidth="1.1"
          strokeDasharray="3 4"
        />

        {/* Compass Ticks */}
        {tickAngles.map((deg, idx) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const isCardinal = idx % 2 === 0;
          const r1 = 58 - (isCardinal ? 8 : 5);
          const r2 = 58 + (isCardinal ? 3 : 0);
          return (
            <line
              key={deg}
              x1={rCx + r1 * Math.cos(rad)}
              y1={rCy + r1 * Math.sin(rad)}
              x2={rCx + r2 * Math.cos(rad)}
              y2={rCy + r2 * Math.sin(rad)}
              stroke={idx === 0 ? "#F59E0B" : "currentColor"}
              strokeOpacity={idx === 0 ? 0.92 : isCardinal ? 0.38 : 0.2}
              strokeWidth={idx === 0 ? 1.6 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Minimal Map Pin Centered in Radar */}
        <path
          d={`M${rCx} ${rCy + 19} C${rCx} ${rCy + 19} ${rCx - 14} ${rCy + 2} ${rCx - 14} ${rCy - 7} A14 14 0 1 1 ${rCx + 14} ${rCy - 7} C${rCx + 14} ${rCy + 2} ${rCx} ${rCy + 19} ${rCx} ${rCy + 19} Z`}
          fill="#F59E0B"
          fillOpacity="0.1"
          stroke="#F59E0B"
          strokeOpacity="0.88"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx={rCx} cy={rCy - 7} r="4.5" fill="#F59E0B" />
      </svg>
    );
  }

  if (step === 1) {
    // Slide 2: Minimal Shield with Eye-Slash inside Concentric Aperture-Style Rings
    const cx = 280;
    const cy = 128;
    const tickAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);

    return (
      <svg
        viewBox="0 0 560 220"
        className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ai-tut-step1-glow" cx="50%" cy="58%" r="32%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#D97706" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="560" height="220" fill="url(#ai-tut-step1-glow)" />

        {/* Subtle Horizontal Datum Lines */}
        <line
          x1="120"
          y1={cy}
          x2="192"
          y2={cy}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          x1="368"
          y1={cy}
          x2="440"
          y2={cy}
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />

        {/* Concentric Precision Rings */}
        <circle
          cx={cx}
          cy={cy}
          r="70"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <circle
          cx={cx}
          cy={cy}
          r="54"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
        <circle
          cx={cx}
          cy={cy}
          r="44"
          stroke="#F59E0B"
          strokeOpacity="0.32"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Subtle Radial Ticks Matching Welcome Aperture SVG */}
        {tickAngles.map((deg, idx) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const isMajor = idx % 4 === 0;
          const r1 = 70 - (isMajor ? 8 : 4);
          const r2 = 70 + (isMajor ? 3 : 0);
          return (
            <line
              key={deg}
              x1={cx + r1 * Math.cos(rad)}
              y1={cy + r1 * Math.sin(rad)}
              x2={cx + r2 * Math.cos(rad)}
              y2={cy + r2 * Math.sin(rad)}
              stroke="currentColor"
              strokeOpacity={isMajor ? 0.36 : 0.18}
              strokeWidth="1"
              strokeLinecap="round"
            />
          );
        })}

        {/* Minimal Geometric Shield */}
        <path
          d={`M${cx} ${cy - 30} L${cx + 26} ${cy - 20} V${cy - 1} C${cx + 26} ${cy + 16} ${cx + 15} ${cy + 27} ${cx} ${cy + 33} C${cx - 15} ${cy + 27} ${cx - 26} ${cy + 16} ${cx - 26} ${cy - 1} V${cy - 20} Z`}
          fill="#F59E0B"
          fillOpacity="0.06"
          stroke="#F59E0B"
          strokeOpacity="0.82"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Minimal Eye-Slash Inside Shield */}
        <path
          d={`M${cx - 14} ${cy + 1} C${cx - 10} ${cy - 7} ${cx - 5} ${cy - 10} ${cx} ${cy - 10} C${cx + 5} ${cy - 10} ${cx + 10} ${cy - 7} ${cx + 14} ${cy + 1} C${cx + 10} ${cy + 9} ${cx + 5} ${cy + 12} ${cx} ${cy + 12} C${cx - 5} ${cy + 12} ${cx - 10} ${cy + 9} ${cx - 14} ${cy + 1} Z`}
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <circle cx={cx} cy={cy + 1} r="4" fill="#F59E0B" fillOpacity="0.85" />
        <line
          x1={cx - 13}
          y1={cy + 12}
          x2={cx + 13}
          y2={cy - 10}
          stroke="#F59E0B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Slide 3: Map Pin with Compass Wedge Above Frame-Strip Range Ticks
  const px = 280;
  const py = 108;
  const frameTicks = [132, 168, 204, 240, 276, 312, 348, 384, 420];

  return (
    <svg
      viewBox="0 0 560 220"
      className="w-full h-full block select-none text-[#5C4936] dark:text-zinc-300"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="ai-tut-step2-glow" cx="50%" cy="50%" r="36%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.18" />
          <stop offset="65%" stopColor="#D97706" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="560" height="220" fill="url(#ai-tut-step2-glow)" />

      {/* Subtle Ground Orbit Arc */}
      <ellipse
        cx={px}
        cy={py + 19}
        rx="44"
        ry="10"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Directional Compass FOV Wedge */}
      <path
        d={`M${px} ${py} L${px + 28} ${py - 46} A54 54 0 0 1 ${px + 54} ${py - 12} Z`}
        fill="#F59E0B"
        fillOpacity="0.16"
        stroke="#F59E0B"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <line
        x1={px}
        y1={py}
        x2={px + 42}
        y2={py - 32}
        stroke="#F59E0B"
        strokeOpacity="0.88"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Minimalist Map Pin */}
      <path
        d={`M${px} ${py + 18} C${px} ${py + 18} ${px - 15} ${py} ${px - 15} ${py - 10} A15 15 0 1 1 ${px + 15} ${py - 10} C${px + 15} ${py} ${px} ${py + 18} ${px} ${py + 18} Z`}
        fill="#F59E0B"
        fillOpacity="0.08"
        stroke="#F59E0B"
        strokeOpacity="0.88"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx={px} cy={py - 10} r="4.5" fill="#F59E0B" />

      {/* Filmstrip Range Track Below Pin */}
      <line
        x1="108"
        y1="168"
        x2="452"
        y2="168"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Frame-Strip Vertical Range Ticks */}
      {frameTicks.map((x) => {
        const inRange = x >= 204 && x <= 348;
        const isAnchor = x === 276;
        return (
          <React.Fragment key={x}>
            <rect
              x={x - 10}
              y="148"
              width="20"
              height="12"
              rx="2"
              fill={inRange ? "#F59E0B" : "none"}
              fillOpacity={isAnchor ? 0.22 : inRange ? 0.1 : 0}
              stroke={inRange ? "#F59E0B" : "currentColor"}
              strokeOpacity={isAnchor ? 0.9 : inRange ? 0.6 : 0.2}
              strokeWidth={isAnchor ? 1.4 : 1}
            />
            <line
              x1={x}
              y1="164"
              x2={x}
              y2="172"
              stroke={inRange ? "#F59E0B" : "currentColor"}
              strokeOpacity={inRange ? 0.85 : 0.25}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </React.Fragment>
        );
      })}

      {/* Highlighted Active Range Segment + Dual Handles */}
      <line
        x1="204"
        y1="168"
        x2="348"
        y2="168"
        stroke="#F59E0B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle
        cx="204"
        cy="168"
        r="5.5"
        fill="#FAF7F2"
        stroke="#F59E0B"
        strokeWidth="2"
      />
      <circle
        cx="348"
        cy="168"
        r="5.5"
        fill="#FAF7F2"
        stroke="#F59E0B"
        strokeWidth="2"
      />
    </svg>
  );
};
