export type RotationDirection = "cw" | "ccw";

export type StandardExifOrientation = 1 | 3 | 6 | 8;

const CW_CYCLE: Record<StandardExifOrientation, StandardExifOrientation> = {
  1: 6,
  6: 3,
  3: 8,
  8: 1,
};

const CCW_CYCLE: Record<StandardExifOrientation, StandardExifOrientation> = {
  1: 8,
  8: 3,
  3: 6,
  6: 1,
};

/**
 * Normalizes a raw EXIF Orientation value into the valid 1..=8 range,
 * defaulting missing or out-of-range values to 1 (0° upright).
 */
export function normalizeExifOrientation(
  raw: number | null | undefined
): number {
  if (typeof raw === "number" && Number.isInteger(raw) && raw >= 1 && raw <= 8) {
    return raw;
  }
  return 1;
}

/**
 * Returns true for standard non-mirrored EXIF Orientation values (1, 3, 6, 8)
 * that map cleanly to lossless 90° clockwise/counter-clockwise rotations.
 */
export function isRotatableOrientation(
  exif: number
): exif is StandardExifOrientation {
  return exif === 1 || exif === 3 || exif === 6 || exif === 8;
}

/**
 * Returns true for mirrored EXIF Orientation values (2, 4, 5, 7) which are
 * preserved untouched rather than forcibly rotated.
 */
export function isMirroredOrientation(exif: number): boolean {
  return exif === 2 || exif === 4 || exif === 5 || exif === 7;
}

/**
 * Converts a standard EXIF Orientation (1, 6, 3, 8) into clockwise degrees.
 */
export function orientationToDeg(exif: number): number {
  switch (exif) {
    case 1:
      return 0;
    case 6:
      return 90;
    case 3:
      return 180;
    case 8:
      return 270;
    default:
      return 0;
  }
}

/**
 * Rotates an EXIF Orientation 90° CW or CCW.
 * - CW cycle:  1 -> 6 -> 3 -> 8 -> 1
 * - CCW cycle: 1 -> 8 -> 3 -> 6 -> 1
 * Mirrored orientations (2, 4, 5, 7) are returned unchanged.
 */
export function rotateOrientation(
  current: number,
  direction: RotationDirection
): number {
  const normalized = normalizeExifOrientation(current);
  if (!isRotatableOrientation(normalized)) {
    return normalized;
  }
  return direction === "cw" ? CW_CYCLE[normalized] : CCW_CYCLE[normalized];
}

/**
 * Computes the preview CSS rotation delta in degrees between the original
 * orientation (already upright via Rust thumbnail normalization or WebView
 * `image-orientation: from-image`) and the user's target orientation.
 * Always returns 0 when `target === original` or when mirrored.
 */
export function getPreviewDeltaDeg(original: number, target: number): number {
  const orig = normalizeExifOrientation(original);
  const tgt = normalizeExifOrientation(target);
  if (
    orig === tgt ||
    !isRotatableOrientation(orig) ||
    !isRotatableOrientation(tgt)
  ) {
    return 0;
  }
  return (orientationToDeg(tgt) - orientationToDeg(orig) + 360) % 360;
}

/**
 * Returns true when the frame's target EXIF orientation differs from its original.
 */
export function isOrientationModified(
  original: number | null | undefined,
  target: number | null | undefined
): boolean {
  const orig = normalizeExifOrientation(original);
  const tgt = normalizeExifOrientation(target ?? orig);
  return orig !== tgt;
}

/**
 * Formats a non-zero preview delta angle into a compact darkroom badge label.
 */
export function formatDeltaDegBadge(deltaDeg: number): string {
  const norm = ((deltaDeg % 360) + 360) % 360;
  if (norm === 90) return "+90°";
  if (norm === 180) return "180°";
  if (norm === 270) return "-90°";
  return "";
}

/**
 * Computes the next continuous (unwrapped) visual angle in degrees so CSS
 * `transform: rotate(...)` always takes the shortest path (±90° / ±180°)
 * instead of spinning 270° backwards across the 0°/360° boundary.
 */
export function resolveShortestVisualAngle(
  prevVisualDeg: number,
  nextModDeg: number
): number {
  const prevMod = ((prevVisualDeg % 360) + 360) % 360;
  const targetMod = ((nextModDeg % 360) + 360) % 360;
  let diff = targetMod - prevMod;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return prevVisualDeg + diff;
}
