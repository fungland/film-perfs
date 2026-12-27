import React, { useEffect, useRef, useState } from "react";
import { Check, Image as ImageIcon, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ImageItem } from "../types/exif";
import { getPreviewDeltaDeg } from "../utils/orientation";

interface FrameRangeSelectorProps {
  frames: ImageItem[];
  anchorIndex: number;
  onConfirmRange: (startIdx: number, endIdx: number) => void;
  onCancel: () => void;
}

export const FrameRangeSelector: React.FC<FrameRangeSelectorProps> = ({
  frames,
  anchorIndex,
  onConfirmRange,
  onCancel,
}) => {
  const { t } = useTranslation();
  const maxIdx = Math.max(0, frames.length - 1);
  const safeAnchor = Math.max(0, Math.min(anchorIndex, maxIdx));

  const [startIdx, setStartIdx] = useState<number>(() =>
    Math.max(0, safeAnchor - 2)
  );
  const [endIdx, setEndIdx] = useState<number>(() =>
    Math.min(maxIdx, safeAnchor + 2)
  );

  const anchorTileRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setStartIdx(Math.max(0, safeAnchor - 2));
    setEndIdx(Math.min(maxIdx, safeAnchor + 2));
  }, [safeAnchor, maxIdx]);

  useEffect(() => {
    anchorTileRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [safeAnchor]);

  if (frames.length === 0) return null;

  const selectedCount = Math.max(1, endIdx - startIdx + 1);
  const denom = Math.max(1, maxIdx);
  const leftPercent = (startIdx / denom) * 100;
  const widthPercent = ((endIdx - startIdx) / denom) * 100;
  const anchorPercent = (safeAnchor / denom) * 100;

  const handleTileClick = (idx: number) => {
    if (idx < startIdx) {
      setStartIdx(idx);
    } else if (idx > endIdx) {
      setEndIdx(idx);
    } else {
      const distStart = Math.abs(idx - startIdx);
      const distEnd = Math.abs(endIdx - idx);
      if (startIdx === endIdx) {
        return;
      }
      if (distStart <= distEnd) {
        setStartIdx(Math.min(idx, endIdx));
      } else {
        setEndIdx(Math.max(idx, startIdx));
      }
    }
  };

  return (
    <div
      data-testid="frame-range-selector"
      className="shrink-0 border-t border-[#8B7355]/20 dark:border-[#2C2621] bg-[#F5EFE6] dark:bg-[#191512] px-4 py-3 space-y-2.5 text-xs"
    >
      {/* Header row with live count & presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
          <span className="font-semibold text-[#2C2218] dark:text-[#F4EFE6]">
            {t("locationRange.title")}
          </span>
          <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] font-mono font-semibold bg-amber-500/15 text-[#8C5A1E] dark:text-amber-300 tabular-nums">
            {t("locationRange.rangeSummary", {
              start: String(startIdx + 1).padStart(2, "0"),
              end: String(endIdx + 1).padStart(2, "0"),
              count: selectedCount,
            })}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setStartIdx(Math.max(0, safeAnchor - 2));
              setEndIdx(Math.min(maxIdx, safeAnchor + 2));
            }}
            className="px-2 py-0.5 rounded-md text-[0.625rem] font-mono font-medium bg-[#EFE8DC] dark:bg-[#25201B] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] transition-colors"
          >
            {t("locationRange.presetAdjacent")}
          </button>
          <button
            type="button"
            onClick={() => {
              setStartIdx(0);
              setEndIdx(maxIdx);
            }}
            className="px-2 py-0.5 rounded-md text-[0.625rem] font-mono font-medium bg-[#EFE8DC] dark:bg-[#25201B] text-[#5C4934] dark:text-[#D5C9BA] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] transition-colors"
          >
            {t("locationRange.presetAll")}
          </button>
        </div>
      </div>

      {/* Horizontal visual filmstrip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {frames.map((frame, idx) => {
          const isInRange = idx >= startIdx && idx <= endIdx;
          const isAnchor = idx === safeAnchor;
          const deltaDeg = getPreviewDeltaDeg(
            frame.originalOrientation,
            frame.targetOrientation
          );
          const isQuarterTurn = deltaDeg === 90 || deltaDeg === 270;
          return (
            <button
              key={frame.path}
              ref={isAnchor ? anchorTileRef : undefined}
              type="button"
              onClick={() => handleTileClick(idx)}
              title={`#${String(idx + 1).padStart(2, "0")} · ${frame.fileName}`}
              className={`relative shrink-0 w-12 rounded-lg overflow-hidden border transition-all ${
                isInRange
                  ? "border-amber-500 ring-1 ring-amber-500/40 opacity-100"
                  : "border-[#8B7355]/20 dark:border-[#2C2621] opacity-45 hover:opacity-80"
              }`}
            >
              <div className="w-full aspect-[3/2] overflow-hidden bg-[#EAE2D6] dark:bg-[#120F0D] flex items-center justify-center">
                {frame.thumbnail ? (
                  <img
                    src={frame.thumbnail}
                    alt={frame.fileName}
                    className={`perfs-oriented-img object-contain ${
                      isQuarterTurn
                        ? "w-[66.6667%] h-[150%] shrink-0"
                        : "w-full h-full"
                    }`}
                    style={
                      { "--delta-deg": `${deltaDeg}deg` } as React.CSSProperties
                    }
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <ImageIcon className="w-3 h-3 text-[#8B7355] dark:text-[#786D61]" />
                )}
              </div>
              <div
                className={`py-0.5 text-[0.5625rem] font-mono font-semibold text-center tabular-nums leading-none ${
                  isInRange
                    ? "bg-amber-500/15 text-[#7A4B14] dark:text-amber-200"
                    : "bg-white/80 dark:bg-[#161310] text-[#8B7355] dark:text-[#786D61]"
                }`}
              >
                {String(idx + 1).padStart(2, "0")}
              </div>
              {isAnchor && (
                <span
                  title={t("locationRange.anchorBadge")}
                  className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-500 ring-1 ring-white dark:ring-[#161310]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Dual-thumb contiguous range slider */}
      {maxIdx > 0 && (
        <div className="relative h-5 flex items-center px-1">
          <div className="relative w-full h-1 rounded-full bg-[#8B7355]/25 dark:bg-white/15">
            <div
              className="absolute top-0 bottom-0 rounded-full bg-amber-500"
              style={{
                left: `${leftPercent}%`,
                width: `${widthPercent}%`,
              }}
            />
            <span
              aria-hidden="true"
              title={t("locationRange.anchorBadge")}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-1.5 h-3 rounded-sm bg-[#2C2218]/65 dark:bg-[#F4EFE6]/70"
              style={{ left: `${anchorPercent}%` }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={maxIdx}
            step={1}
            value={startIdx}
            aria-label={t("locationRange.startHandleAria")}
            data-testid="range-start-slider"
            onChange={(e) => {
              const next = Number(e.target.value);
              setStartIdx(Math.min(next, endIdx));
            }}
            className="perfs-dual-range"
            style={{ zIndex: startIdx >= maxIdx - 1 ? 5 : 4 }}
          />
          <input
            type="range"
            min={0}
            max={maxIdx}
            step={1}
            value={endIdx}
            aria-label={t("locationRange.endHandleAria")}
            data-testid="range-end-slider"
            onChange={(e) => {
              const next = Number(e.target.value);
              setEndIdx(Math.max(next, startIdx));
            }}
            className="perfs-dual-range"
            style={{ zIndex: 4 }}
          />
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center justify-end gap-2 pt-0.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 py-1 rounded-lg text-[0.6875rem] font-medium text-[#5C4934] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] transition-colors"
        >
          {t("aiLocationModal.cancel")}
        </button>
        <button
          type="button"
          data-testid="range-confirm-apply-btn"
          onClick={() => onConfirmRange(startIdx, endIdx)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[0.6875rem] font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          <span>
            {t("locationRange.confirmApply", { count: selectedCount })}
          </span>
        </button>
      </div>
    </div>
  );
};
