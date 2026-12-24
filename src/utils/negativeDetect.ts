import type { NegativeChannelStats, NegativeHint } from "../types/exif";

const SAMPLE_MAX_DIM = 64;

function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const clamped = Math.min(1, Math.max(0, p));
  const idx = Math.round((sorted.length - 1) * clamped);
  return sorted[Math.min(sorted.length - 1, Math.max(0, idx))];
}

function isOrangeBasePixel(r: number, g: number, b: number): boolean {
  return r > 95 && r - b >= 28 && r - g >= 10 && g >= b;
}

/**
 * Pure pixel-buffer heuristic matching the Rust thumbnail analyzer.
 * Runs strictly on small downsampled ImageData without modifying any file.
 */
export function analyzeNegativeFromImageData(
  data: Uint8ClampedArray,
  w: number,
  h: number
): NegativeHint {
  if (w <= 0 || h <= 0) {
    return { isLikelyNegative: false, confidence: 0, kind: "unknown" };
  }

  const borderX = Math.max(1, Math.round(w * 0.06));
  const borderY = Math.max(1, Math.round(h * 0.06));
  const topLimit = Math.max(1, Math.round(h * 0.3));
  const bottomStart = Math.min(h - 1, Math.round(h * 0.7));

  const lum: number[] = [];
  const sampleR: number[] = [];
  const sampleG: number[] = [];
  const sampleB: number[] = [];

  const innerAllR: number[] = [];
  const innerAllG: number[] = [];
  const innerAllB: number[] = [];
  const innerAllL: number[] = [];
  const innerNbR: number[] = [];
  const innerNbG: number[] = [];
  const innerNbB: number[] = [];
  const innerNbL: number[] = [];

  let sumL = 0;
  let sumChroma = 0;
  let darkCount30 = 0;
  let orangeMaskCount = 0;

  let borderCount = 0;
  let borderSumL = 0;
  let borderOrangeCount = 0;

  let innerCount = 0;
  let innerSumL = 0;

  let topCount = 0;
  let topSumL = 0;
  let bottomCount = 0;
  let bottomSumL = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const isOrange = isOrangeBasePixel(r, g, b);

      lum.push(l);
      sampleR.push(r);
      sampleG.push(g);
      sampleB.push(b);

      sumL += l;
      sumChroma += chroma;
      if (l < 30) darkCount30++;
      if (isOrange) orangeMaskCount++;

      const isBorder =
        x < borderX || x >= w - borderX || y < borderY || y >= h - borderY;
      if (isBorder) {
        borderCount++;
        borderSumL += l;
        if (isOrange) borderOrangeCount++;
      } else {
        innerCount++;
        innerSumL += l;
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const ln = l / 255;
        innerAllR.push(rn);
        innerAllG.push(gn);
        innerAllB.push(bn);
        innerAllL.push(ln);
        if (r >= 8 || g >= 8 || b >= 8) {
          innerNbR.push(rn);
          innerNbG.push(gn);
          innerNbB.push(bn);
          innerNbL.push(ln);
        }
      }

      if (y < topLimit) {
        topCount++;
        topSumL += l;
      }
      if (y >= bottomStart) {
        bottomCount++;
        bottomSumL += l;
      }
    }
  }

  const n = lum.length;
  if (n === 0) {
    return {
      isLikelyNegative: false,
      confidence: 0,
      kind: "unknown",
      channelStats: null,
    };
  }

  const useNb = innerNbR.length >= 16;
  const cr = (useNb ? innerNbR : innerAllR.length > 0 ? innerAllR : sampleR.map((v) => v / 255)).slice().sort((a, b) => a - b);
  const cg = (useNb ? innerNbG : innerAllG.length > 0 ? innerAllG : sampleG.map((v) => v / 255)).slice().sort((a, b) => a - b);
  const cb = (useNb ? innerNbB : innerAllB.length > 0 ? innerAllB : sampleB.map((v) => v / 255)).slice().sort((a, b) => a - b);
  const cl = (useNb ? innerNbL : innerAllL.length > 0 ? innerAllL : lum.map((v) => v / 255)).slice().sort((a, b) => a - b);
  const channelStats: NegativeChannelStats = {
    rLow: percentileSorted(cr, 0.02),
    rHigh: percentileSorted(cr, 0.98),
    gLow: percentileSorted(cg, 0.02),
    gHigh: percentileSorted(cg, 0.98),
    bLow: percentileSorted(cb, 0.02),
    bHigh: percentileSorted(cb, 0.98),
    lLow: percentileSorted(cl, 0.02),
    lHigh: percentileSorted(cl, 0.98),
  };

  const sorted = [...lum].sort((a, b) => a - b);
  const meanL = sumL / n;
  const meanChroma = sumChroma / n;
  const p10 = percentileSorted(sorted, 0.1);
  const p25 = percentileSorted(sorted, 0.25);
  const p50 = percentileSorted(sorted, 0.5);
  const p75 = percentileSorted(sorted, 0.75);
  const p90 = percentileSorted(sorted, 0.9);

  const darkFrac30 = darkCount30 / n;
  const orangeMaskFrac = orangeMaskCount / n;
  const borderOrangeFrac =
    borderCount > 0 ? borderOrangeCount / borderCount : 0;
  const borderMeanL = borderCount > 0 ? borderSumL / borderCount : meanL;
  const innerMeanL = innerCount > 0 ? innerSumL / innerCount : meanL;
  const topMeanL = topCount > 0 ? topSumL / topCount : meanL;
  const bottomMeanL = bottomCount > 0 ? bottomSumL / bottomCount : meanL;

  let brightCount = 0;
  let brightOrangeCount = 0;
  let darkQCount = 0;
  let cyanHighlightCount = 0;

  for (let idx = 0; idx < n; idx++) {
    const l = lum[idx];
    const r = sampleR[idx];
    const g = sampleG[idx];
    const b = sampleB[idx];
    if (l >= p75) {
      brightCount++;
      if (isOrangeBasePixel(r, g, b)) brightOrangeCount++;
    }
    if (l <= p25) {
      darkQCount++;
      if (b >= r - 5 || g >= r) cyanHighlightCount++;
    }
  }

  const strongOrangeShadowFrac =
    brightCount > 0 ? brightOrangeCount / brightCount : 0;
  const cyanHighlightFrac =
    darkQCount > 0 ? cyanHighlightCount / darkQCount : 0;

  if (meanChroma < 10) {
    let score = 0;
    if (borderMeanL >= 195 && borderMeanL > innerMeanL + 28) score += 0.45;
    if (
      meanL >= 150 &&
      p50 >= 155 &&
      darkFrac30 < 0.06 &&
      p10 < 115 &&
      p90 - p10 >= 55
    ) {
      score += 0.4;
    }
    if (bottomMeanL - topMeanL >= 20) score += 0.25;
    const confidence = Math.min(1, Math.max(0, score));
    return {
      isLikelyNegative: confidence >= 0.68,
      confidence,
      kind: "monochrome",
      channelStats,
    };
  }

  if (strongOrangeShadowFrac < 0.3) {
    const capped = Math.min(0.25, Math.max(0, orangeMaskFrac * 0.25));
    return {
      isLikelyNegative: false,
      confidence: capped,
      kind: "color",
      channelStats,
    };
  }

  let score = 0;
  if (orangeMaskFrac >= 0.45) score += 0.35;
  else if (orangeMaskFrac >= 0.3) score += 0.2;

  if (strongOrangeShadowFrac >= 0.7) score += 0.3;
  else if (strongOrangeShadowFrac >= 0.45) score += 0.18;

  if (borderOrangeFrac >= 0.65) score += 0.2;
  else if (borderOrangeFrac >= 0.4) score += 0.1;

  if (cyanHighlightFrac >= 0.5) score += 0.2;
  else if (cyanHighlightFrac >= 0.3) score += 0.1;

  if (bottomMeanL - topMeanL >= 18 && darkFrac30 < 0.1) score += 0.1;

  const confidence = Math.min(1, Math.max(0, score));
  return {
    isLikelyNegative: confidence >= 0.65,
    confidence,
    kind: "color",
    channelStats,
  };
}

/**
 * Browser fallback analyzer for blob/data preview URLs when Rust `negativeHint` is absent.
 * Downsamples strictly to <= 64x64 offscreen canvas; never blocks rendering or mutates source files.
 */
export function analyzeNegativeFromImageSrc(
  src: string
): Promise<NegativeHint | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        if (!iw || !ih) {
          resolve(null);
          return;
        }
        const scale = Math.min(1, SAMPLE_MAX_DIM / Math.max(iw, ih));
        const w = Math.max(1, Math.round(iw * scale));
        const h = Math.max(1, Math.round(ih * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        resolve(analyzeNegativeFromImageData(imageData.data, w, h));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
